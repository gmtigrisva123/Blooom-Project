import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { startFakeGateway, type FakeGateway } from '../testing/fakeGateway.js';
import {
  AiGateway,
  GatewayError,
  backoffDelay,
  parseRetryAfter,
  type ChatMeta,
  type GatewayConfig,
  type StreamEvent
} from './aiGateway.js';

const NOTE = `- "cu-the" · Cụ thể: Thói quen này đã rõ chưa?
- "de-bat-dau" · Dễ bắt đầu: Có làm xong trong vài phút không?
- "diem-neo" · Có điểm neo: Có gắn vào việc sẵn có không?
- "ngay-xau" · Chịu được ngày xấu: Hôm mệt thì sao?

<ghi_chep>
Tiêu đề: Ngủ sớm
Nội dung:
Dạo này toàn 1 giờ sáng mới ngủ. Kế hoạch là từ mai cố gắng đi ngủ sớm hơn.
</ghi_chep>`;

const request = { messages: [{ role: 'user' as const, content: NOTE }], json: true };

describe('AiGateway against a freellmapi-compatible server', () => {
  let fake: FakeGateway;
  let waits: number[];

  const gateway = (overrides: Partial<GatewayConfig> = {}) =>
    new AiGateway(
      {
        baseUrl: fake.url,
        apiKey: fake.apiKey,
        model: 'auto',
        fallbackModels: ['auto:reliable', 'auto:fast'],
        maxAttempts: 4,
        attemptTimeoutMs: 1_500,
        totalBudgetMs: 8_000,
        firstByteTimeoutMs: 250,
        idleTimeoutMs: 250,
        backoffBaseMs: 100,
        backoffMaxMs: 1_000,
        maxRetryAfterMs: 5_000,
        ...overrides
      },
      {
        // Record the waits the gateway asks for, without actually waiting.
        sleep: async (ms) => {
          waits.push(ms);
        },
        random: () => 1
      }
    );

  const collect = async (g: AiGateway) => {
    const events: StreamEvent[] = [];
    for await (const event of g.stream(request)) events.push(event);
    const text = events.reduce(
      (acc, e) => (e.type === 'reset' ? '' : e.type === 'delta' ? acc + e.text : acc),
      ''
    );
    const meta = events.find((e) => e.type === 'end')?.meta as ChatMeta;
    return { events, text, meta };
  };

  before(async () => {
    fake = await startFakeGateway({ chunkSize: 16 });
  });
  after(() => fake.close());
  beforeEach(() => {
    waits = [];
    fake.calls.length = 0;
    fake.setReadyModels(3);
  });

  test('streams an answer in pieces and reports where it came from', async () => {
    const { events, text, meta } = await collect(gateway());
    assert.ok(events.filter((e) => e.type === 'delta').length > 5, 'arrives in several chunks');
    const json = JSON.parse(text);
    assert.equal(json.criteria.length, 4);
    assert.deepEqual(
      {
        model: meta.model,
        routedVia: meta.routedVia,
        attempts: meta.attempts,
        truncated: meta.truncated
      },
      { model: 'auto', routedVia: 'stub/stub-model-1', attempts: 1, truncated: false }
    );
    assert.ok((meta.completionTokens ?? 0) > 0);
    assert.equal(fake.calls[0]?.hasResponseFormat, true);
    assert.equal(fake.calls[0]?.stream, true);
  });

  test('waits out a 429 for exactly Retry-After, then succeeds on the next routing strategy', async () => {
    fake.enqueue({ kind: 'rate_limited', retryAfterSeconds: 2 });
    const { events, text, meta } = await collect(gateway());
    assert.deepEqual(waits, [2000]);
    assert.deepEqual(
      events.find((e) => e.type === 'wait'),
      { type: 'wait', ms: 2000 }
    );
    assert.equal(meta.attempts, 2);
    assert.deepEqual(
      fake.calls.map((c) => c.model),
      ['auto', 'auto:reliable']
    );
    assert.equal(JSON.parse(text).criteria.length, 4);
  });

  test('backs off exponentially through repeated upstream failures and rotates models', async () => {
    fake.enqueue(
      { kind: 'upstream_error' },
      { kind: 'upstream_error' },
      { kind: 'upstream_error' }
    );
    const { meta } = await collect(gateway());
    assert.deepEqual(waits, [100, 200, 400]);
    assert.equal(meta.attempts, 4);
    assert.deepEqual(
      fake.calls.map((c) => c.model),
      ['auto', 'auto:reliable', 'auto:fast', 'auto']
    );
  });

  test('a stream that drops midway is discarded and restarted cleanly', async () => {
    fake.enqueue({ kind: 'drop' });
    const { events, text, meta } = await collect(gateway());
    const reset = events.findIndex((e) => e.type === 'reset');
    assert.ok(reset > 0, 'partial text was voided');
    assert.ok(events.slice(0, reset).some((e) => e.type === 'delta'));
    assert.equal(meta.attempts, 2);
    assert.equal(
      JSON.parse(text).criteria.length,
      4,
      'final text has no leftovers from the dropped attempt'
    );
  });

  test('a silent connection times out and is retried', async () => {
    fake.enqueue({ kind: 'hang' });
    const { meta } = await collect(gateway());
    assert.equal(meta.attempts, 2);
    assert.equal(waits.length, 1);
  });

  test('retries without response_format when a provider refuses it, at no cost in attempts', async () => {
    fake.enqueue({ kind: 'reject_json_mode' });
    const { meta, text } = await collect(gateway());
    assert.equal(meta.attempts, 1);
    assert.deepEqual(waits, []);
    assert.deepEqual(
      fake.calls.map((c) => c.hasResponseFormat),
      [true, false]
    );
    assert.equal(JSON.parse(text).criteria.length, 4);
  });

  test('gives up when the pool says it will be gone for longer than is worth waiting', async () => {
    fake.enqueue({ kind: 'rate_limited', retryAfterSeconds: 900 });
    const g = gateway();
    await assert.rejects(collect(g), (error: unknown) => {
      assert.ok(error instanceof GatewayError);
      assert.equal(error.code, 'rate_limited');
      assert.equal(error.attempts, 1);
      assert.ok((error.retryAfterMs ?? 0) > 890_000);
      return true;
    });
    assert.deepEqual(waits, []);
    const status = await g.status();
    assert.equal(status.state, 'paused');
    assert.ok(status.retryAt && Date.parse(status.retryAt) > Date.now() + 800_000);
  });

  test('stops after maxAttempts and reports the last failure', async () => {
    fake.enqueue({ kind: 'upstream_error' }, { kind: 'upstream_error' });
    await assert.rejects(collect(gateway({ maxAttempts: 2 })), (error: unknown) => {
      assert.ok(error instanceof GatewayError);
      assert.equal(error.code, 'upstream_error');
      assert.equal(error.attempts, 2);
      return true;
    });
    assert.equal(fake.calls.length, 2);
  });

  test('a wrong key is not retried', async () => {
    const g = new AiGateway({
      baseUrl: fake.url,
      apiKey: 'sai-khoa',
      model: 'auto',
      fallbackModels: [],
      maxAttempts: 4,
      attemptTimeoutMs: 1000,
      totalBudgetMs: 4000
    });
    await assert.rejects(collect(g), (error: unknown) => {
      assert.ok(error instanceof GatewayError);
      assert.equal(error.code, 'unauthorized');
      return true;
    });
    assert.equal((await g.status()).state, 'off');
  });

  test('an aborted request stops at once and is never retried', async () => {
    fake.enqueue({ kind: 'hang' });
    const controller = new AbortController();
    const g = gateway({ firstByteTimeoutMs: 5_000 });
    const pending = (async () => {
      for await (const _ of g.stream({ ...request, signal: controller.signal })) void _;
    })();
    setTimeout(() => controller.abort(), 40);
    await assert.rejects(pending, (error: unknown) => {
      assert.ok(error instanceof GatewayError);
      assert.equal(error.code, 'aborted');
      return true;
    });
    assert.equal(fake.calls.length, 1);
  });

  test('status reads the router’s own view of which models can serve', async () => {
    assert.deepEqual(await gateway().status(), { state: 'ready', retryAt: null });
    fake.setReadyModels(0);
    assert.equal((await gateway().status()).state, 'paused', 'only router entries are listed');
    const unreachable = new AiGateway({
      baseUrl: 'http://127.0.0.1:9/v1',
      apiKey: 'x',
      model: 'auto',
      fallbackModels: [],
      maxAttempts: 1,
      attemptTimeoutMs: 500,
      totalBudgetMs: 1000
    });
    assert.equal((await unreachable.status()).state, 'paused');
    const unset = new AiGateway({
      baseUrl: undefined,
      apiKey: undefined,
      model: 'auto',
      fallbackModels: [],
      maxAttempts: 1,
      attemptTimeoutMs: 500,
      totalBudgetMs: 1000
    });
    assert.deepEqual(await unset.status(), { state: 'off', retryAt: null });
    assert.equal(unset.configured, false);
  });

  test('status turns "busy" right after a request needed a retry', async () => {
    fake.enqueue({ kind: 'upstream_error' });
    const g = gateway();
    await collect(g);
    assert.equal((await g.status()).state, 'busy');
  });
});

test('parseRetryAfter reads seconds and HTTP dates', () => {
  const now = Date.parse('2026-01-01T00:00:00Z');
  assert.equal(parseRetryAfter('30', now), 30_000);
  assert.equal(parseRetryAfter('Thu, 01 Jan 2026 00:01:00 GMT', now), 60_000);
  assert.equal(parseRetryAfter('Thu, 01 Jan 2020 00:00:00 GMT', now), 0);
  assert.equal(parseRetryAfter('soon', now), undefined);
  assert.equal(parseRetryAfter(null, now), undefined);
});

test('backoffDelay doubles up to the cap and jitters within the upper half', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map((n) => backoffDelay(n, 500, 8000, 1)),
    [500, 1000, 2000, 4000, 8000, 8000]
  );
  assert.equal(backoffDelay(2, 500, 8000, 0), 1000);
  for (let i = 0; i < 20; i++) {
    const delay = backoffDelay(1, 500, 8000, Math.random());
    assert.ok(delay >= 500 && delay <= 1000);
  }
});

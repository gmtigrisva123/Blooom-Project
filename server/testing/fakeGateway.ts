/**
 * A stand-in for freellmapi, for tests and for trying the workspace without
 * provider keys. It speaks the same wire protocol the real router does —
 * bearer auth, `POST /v1/chat/completions` as server-sent events,
 * `GET /v1/models?execution_status=ready`, the `{ error: { message, type,
 * code, retryAtMs } }` envelope with `Retry-After`, and the `X-Routed-Via` /
 * `X-Fallback-Attempts` headers — and can be told to misbehave on demand.
 *
 * Its "reviews" are assembled by simple rules from the note in the prompt.
 * They exercise the pipeline; they are not intelligence, and nothing here is
 * loaded by the production server.
 */
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse
} from 'node:http';
import type { AddressInfo } from 'node:net';

export type Fault =
  /** Whole pool exhausted: 429 with Retry-After. */
  | { kind: 'rate_limited'; retryAfterSeconds: number }
  /** A provider fell over and the router gave up: 502. */
  | { kind: 'upstream_error' }
  /** The connection closes after a few chunks. */
  | { kind: 'drop' }
  /** A syntactically broken answer. */
  | { kind: 'garbage' }
  /** Accept the request and never answer. */
  | { kind: 'hang' }
  /** Reject `response_format`, as some providers do. */
  | { kind: 'reject_json_mode' };

export interface FakeCall {
  model: string;
  stream: boolean;
  hasResponseFormat: boolean;
  messages: { role: string; content: string }[];
}

export interface FakeGateway {
  url: string;
  apiKey: string;
  calls: FakeCall[];
  /** Faults are consumed one per chat request, in order. */
  enqueue(...faults: Fault[]): void;
  /** How many models `/models?execution_status=ready` reports. */
  setReadyModels(count: number): void;
  close(): Promise<void>;
}

export interface FakeGatewayOptions {
  port?: number;
  apiKey?: string;
  /** Pause between streamed chunks, to make streaming visible. */
  chunkDelayMs?: number;
  chunkSize?: number;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => (data += chunk));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, body: unknown, headers = {}): void {
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
}

/** Deterministic 0..1 from a string, so the same note always scores the same. */
function seeded(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

function noteFrom(prompt: string): { title: string; content: string } {
  const body = /<ghi_chep>\n([\s\S]*?)\n<\/ghi_chep>/.exec(prompt)?.[1] ?? '';
  const title = /^Tiêu đề: (.*)$/m.exec(body)?.[1] ?? '';
  const content = body.split(/\nNội dung:\n/)[1] ?? '';
  return { title, content };
}

/** A rough reading of how concrete a note is: detail earns points. */
function concreteness(content: string): number {
  const words = content.split(/\s+/).filter(Boolean).length;
  let score = 30 + Math.min(22, words / 5);
  if (/\d/.test(content)) score += 8;
  if (
    /thứ (hai|ba|tư|năm|sáu|bảy)|chủ nhật|hôm nay|ngày mai|tối nay|\d+\s*giờ/i.test(content)
  ) {
    score += 10;
  }
  if (/\[[^\]]+\]/.test(content)) score += 6; // blanks left by an applied rewrite
  if (/nếu .* thì|phòng khi|dự phòng|kẻo/i.test(content)) score += 8;
  if (/trước|sau khi|ngay sau|rồi mới/i.test(content)) score += 4;
  return Math.max(12, Math.min(94, score));
}

function sentences(content: string): string[] {
  return content
    .split(/\n+/)
    .flatMap((p) => p.split(/(?<=[.!?…])\s+/))
    .map((s) => s.trim())
    .filter((s) => s.length > 12);
}

function reviewFor(prompt: string): string {
  const { content } = noteFrom(prompt);
  const ids = [...prompt.matchAll(/^- "([a-z-]+)" · ([^:]+):/gm)].map((m) => ({
    id: m[1]!,
    label: m[2]!.trim()
  }));
  const base = concreteness(content);
  const all = sentences(content);
  const first = all[0] ?? content.slice(0, 80);
  const vague = all.findLast((s) => !/\d/.test(s)) ?? all[all.length - 1];

  if (/"steps"/.test(prompt)) {
    const only = ids[0];
    const score = Math.round(
      Math.max(8, Math.min(97, base + (seeded(content + (only?.id ?? '')) - 0.4) * 22))
    );
    return JSON.stringify({
      score,
      note: `Về "${only?.label ?? 'tiêu chí này'}": ghi chép ${score >= 60 ? 'đã nêu được chi tiết cụ thể' : 'mới nói chung chung'}, nhất là ở câu "${first.slice(0, 48)}".`,
      steps: ['Viết thêm một câu nói rõ việc gì, lúc nào và ở đâu.']
    });
  }

  const criteria = ids.map((c) => {
    const score = Math.round(
      Math.max(8, Math.min(97, base + (seeded(content + c.id) - 0.5) * 26))
    );
    return {
      id: c.id,
      score,
      note:
        score >= 70
          ? `Phần này khá rõ: bạn đã nêu được chi tiết cụ thể trong ghi chép.`
          : score >= 45
            ? `Đã có ý, nhưng còn thiếu một chi tiết cụ thể để chắc chắn hơn.`
            : `Ghi chép chưa nói tới phần này, nên còn khó hình dung.`
    };
  });
  const rewrites = vague
    ? [
        {
          before: vague,
          after: `${vague.replace(/[.!…]+$/, '')}: cụ thể là [việc gì], vào [lúc nào].`,
          reason: 'Câu này còn chung chung, thêm việc và thời điểm cho rõ.'
        }
      ]
    : [];
  return JSON.stringify({
    criteria,
    summary:
      base >= 60
        ? 'Ghi chép đã có hướng đi khá rõ. Chốt thêm thời điểm cụ thể là bạn bắt tay vào làm được.'
        : 'Bạn đã viết ra được điều đang nghĩ, đó là bước đầu. Giờ cần biến nó thành vài việc cụ thể.',
    strengths: [
      `Bạn nêu rõ hoàn cảnh ngay từ đầu: "${first.slice(0, 60)}".`,
      'Bạn tự thấy được chỗ mình còn chưa chắc.'
    ],
    gaps: [
      'Chưa có thời điểm cụ thể cho việc đầu tiên.',
      'Chưa tính tới trường hợp kế hoạch bị đổi.'
    ],
    next_steps: [
      'Chọn một việc nhỏ nhất và làm ngay trong hôm nay.',
      'Ghi rõ ngày giờ cho việc quan trọng nhất.',
      'Nhắn cho một người liên quan để chốt lịch.'
    ],
    rewrites
  });
}

export async function startFakeGateway(options: FakeGatewayOptions = {}): Promise<FakeGateway> {
  const apiKey = options.apiKey ?? 'freellmapi-test-key';
  const chunkDelayMs = options.chunkDelayMs ?? 0;
  const chunkSize = options.chunkSize ?? 24;
  const faults: Fault[] = [];
  const calls: FakeCall[] = [];
  const hanging = new Set<ServerResponse>();
  let readyModels = 3;

  const server: Server = createServer((req, res) => {
    void handle(req, res).catch((error) => {
      if (!res.headersSent)
        sendJson(res, 500, { error: { message: String(error), type: 'server_error' } });
      else res.end();
    });
  });

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (req.headers.authorization !== `Bearer ${apiKey}`) {
      return sendJson(res, 401, {
        error: { message: 'Invalid API key', type: 'authentication_error' }
      });
    }

    if (req.method === 'GET' && url.pathname === '/v1/models') {
      const router = [
        { id: 'auto', object: 'model', owned_by: 'freellmapi' },
        { id: 'fusion', object: 'model', owned_by: 'freellmapi' }
      ];
      const models = Array.from({ length: readyModels }, (_, i) => ({
        id: `stub-model-${i + 1}`,
        object: 'model',
        owned_by: 'stub',
        execution_status: 'ready'
      }));
      return sendJson(res, 200, { object: 'list', data: [...router, ...models] });
    }

    if (req.method !== 'POST' || url.pathname !== '/v1/chat/completions') {
      return sendJson(res, 404, {
        error: { message: 'Not found', type: 'invalid_request_error' }
      });
    }

    const body = JSON.parse(await readBody(req)) as {
      model?: string;
      stream?: boolean;
      response_format?: unknown;
      messages?: { role: string; content: string }[];
    };
    const messages = body.messages ?? [];
    calls.push({
      model: body.model ?? '',
      stream: body.stream === true,
      hasResponseFormat: body.response_format !== undefined,
      messages
    });

    const fault = faults[0];
    if (fault?.kind === 'reject_json_mode') {
      if (body.response_format !== undefined) {
        return sendJson(res, 400, {
          error: { message: 'response_format is not supported', type: 'invalid_request_error' }
        });
      }
      faults.shift();
    } else if (fault) {
      faults.shift();
      if (fault.kind === 'rate_limited') {
        return sendJson(
          res,
          429,
          {
            error: {
              message: 'All models exhausted',
              type: 'rate_limit_error',
              code: 'rate_limit_exceeded',
              retryAtMs: Date.now() + fault.retryAfterSeconds * 1000
            }
          },
          { 'Retry-After': String(fault.retryAfterSeconds) }
        );
      }
      if (fault.kind === 'upstream_error') {
        return sendJson(res, 502, {
          error: { message: 'Every routed provider failed', type: 'provider_error' }
        });
      }
      if (fault.kind === 'hang') {
        hanging.add(res);
        res.on('close', () => hanging.delete(res));
        return;
      }
    }

    // The first user message carries the note; later ones are repair requests.
    const prompt = messages.find((m) => m.role === 'user')?.content ?? '';
    const answer =
      fault?.kind === 'garbage' ? 'Dạ, đây là nhận xét: {"criteria": [' : reviewFor(prompt);

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'X-Routed-Via': 'stub/stub-model-1',
      'X-Fallback-Attempts': '0'
    });
    const frame = (delta: Record<string, unknown>, finish: string | null = null) =>
      `data: ${JSON.stringify({
        id: 'chatcmpl-stub',
        object: 'chat.completion.chunk',
        model: 'stub-model-1',
        choices: [{ index: 0, delta, finish_reason: finish }]
      })}\n\n`;

    res.write(frame({ role: 'assistant', content: '' }));
    // Split on code points so a multi-byte Vietnamese letter is never halved.
    const points = [...answer];
    for (let i = 0; i < points.length; i += chunkSize) {
      if (fault?.kind === 'drop' && i >= chunkSize * 2) {
        // Let the chunks already written reach the client before the cut.
        await sleep(25);
        res.destroy();
        return;
      }
      res.write(frame({ content: points.slice(i, i + chunkSize).join('') }));
      if (chunkDelayMs) await sleep(chunkDelayMs);
    }
    res.write(frame({}, 'stop'));
    res.write(
      `data: ${JSON.stringify({
        id: 'chatcmpl-stub',
        object: 'chat.completion.chunk',
        choices: [],
        usage: {
          prompt_tokens: Math.ceil(prompt.length / 4),
          completion_tokens: Math.ceil(answer.length / 4)
        }
      })}\n\n`
    );
    res.write('data: [DONE]\n\n');
    res.end();
  }

  await new Promise<void>((resolve) => server.listen(options.port ?? 0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${port}/v1`,
    apiKey,
    calls,
    enqueue: (...items) => {
      faults.push(...items);
    },
    setReadyModels: (count) => {
      readyModels = count;
    },
    close: () =>
      new Promise((resolve) => {
        for (const res of hanging) res.destroy();
        server.closeAllConnections();
        server.close(() => resolve());
      })
  };
}

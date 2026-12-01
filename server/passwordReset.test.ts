/**
 * A forgotten password, end to end: the real routes and SQL on an in-memory
 * PostgreSQL, with an outbox standing in for the mail provider so a test can
 * open the message and follow its link the way a person would.
 */
import assert from 'node:assert/strict';
import { after, before, describe, mock, test } from 'node:test';
import { eq } from 'drizzle-orm';
import type { ApiErrorBody, ResetLinkDTO, SessionDTO } from '../shared/types.js';
import { createAccount } from './auth/accounts.js';
import { hashToken } from './auth/sessions.js';
import { passwordResets, users } from './db/schema.js';
import { loadEnv } from './env.js';
import { createMailer } from './services/mail.js';
import { createHarness, type Harness } from './testing/harness.js';

const PASSWORD = 'mat-khau-dai-8+';
const NEW_PASSWORD = 'mat-khau-moi-9+';
const MINUTE = 60 * 1000;
const GONE = 'Liên kết này đã hết hạn hoặc đã được dùng. Bạn xin một liên kết mới nhé.';

async function signUp(h: Harness, email: string, name = 'Minh Anh') {
  const client = h.client();
  const reply = await client.post<SessionDTO>('/api/auth/signup', {
    name,
    email,
    password: PASSWORD
  });
  assert.equal(reply.status, 201);
  return { client, session: reply.body };
}

const forgot = (h: Harness, email: string) =>
  h.client().post<{ ok: boolean } & ApiErrorBody>('/api/auth/password/forgot', { email });

const reset = (h: Harness, body: Record<string, unknown>) =>
  h.client().post<SessionDTO & ApiErrorBody>('/api/auth/password/reset', body);

const check = (h: Harness, token: string) =>
  h.client().post<ResetLinkDTO & ApiErrorBody>('/api/auth/password/check', { token });

const login = (h: Harness, email: string, password: string) =>
  h.client().post('/api/auth/login', { email, password });

/** The newest message to `to`, and the token in its link. */
function newestLink(h: Harness, to: string) {
  const message = h.outbox.messages.findLast((m) => m.to === to);
  assert.ok(message, `expected a message to ${to}`);
  const found = message.text.match(/https?:\/\/\S+/);
  assert.ok(found, 'the plain-text version carries the link');
  const url = new URL(found[0]);
  const token = url.searchParams.get('token');
  assert.ok(token);
  return { message, url, token };
}

describe('forgotten password', () => {
  let h: Harness;
  before(async () => (h = await createHarness()));
  after(() => h.close());

  test('an unknown address gets the same answer as a real one, and no mail', async () => {
    await signUp(h, 'co-that@example.com');
    const unknown = await forgot(h, 'khong-co@example.com');
    assert.equal(unknown.status, 200);
    assert.deepEqual(unknown.body, { ok: true });
    assert.equal(h.outbox.messages.length, 0);

    const known = await forgot(h, 'co-that@example.com');
    assert.equal(known.status, 200);
    assert.deepEqual(known.body, unknown.body, 'the answer gives nothing away');
    assert.equal(h.outbox.messages.length, 1);

    const malformed = await forgot(h, 'khong-phai-email');
    assert.equal(malformed.status, 422);
    assert.ok(malformed.body.error.fields?.email);
  });

  test('the mail carries one working link, and only its hash is stored', async () => {
    const { session } = await signUp(h, 'lan@example.com', 'Lan <b>&</b>');
    const sentBefore = h.outbox.messages.length;
    assert.equal((await forgot(h, '  Lan@Example.COM ')).status, 200);
    assert.equal(h.outbox.messages.length, sentBefore + 1, 'exactly one message');

    const { message, url, token } = newestLink(h, 'lan@example.com');
    assert.equal(message.subject, 'Đặt lại mật khẩu Blooom của bạn');
    assert.equal(url.origin, 'http://localhost:3000');
    assert.equal(url.pathname, '/dat-lai-mat-khau');
    assert.equal(token.length, 43, '32 random bytes, base64url');
    assert.ok(
      message.html.includes('Chào Lan &lt;b&gt;&amp;&lt;/b&gt;,'),
      'the name is escaped'
    );
    assert.ok(!message.html.includes('<b>&</b>'));
    assert.ok(message.html.includes('Đặt mật khẩu mới'));
    assert.ok(message.text.includes('30 phút'));
    assert.ok(
      message.text.includes(
        'Nếu không phải bạn yêu cầu, cứ bỏ qua email này — mật khẩu cũ vẫn giữ nguyên.'
      )
    );

    const rows = await h.deps.db
      .select()
      .from(passwordResets)
      .where(eq(passwordResets.userId, session.user!.id));
    assert.equal(rows.length, 1);
    assert.equal(rows[0]!.tokenHash, hashToken(token));
    assert.ok(!JSON.stringify(rows).includes(token), 'the token itself is never stored');
    assert.equal(rows[0]!.expiresAt.getTime() - rows[0]!.createdAt.getTime(), 30 * MINUTE);
    assert.equal(rows[0]!.usedAt, null);

    const opened = await check(h, token);
    assert.equal(opened.status, 200);
    assert.deepEqual(opened.body, { email: 'lan@example.com' });
  });

  test('a reset signs every device out, then signs in with the new password', async () => {
    const { client: laptop } = await signUp(h, 'doi@example.com');
    const phone = h.client();
    assert.equal(
      (await phone.post('/api/auth/login', { email: 'doi@example.com', password: PASSWORD }))
        .status,
      200
    );
    await forgot(h, 'doi@example.com');
    const { token } = newestLink(h, 'doi@example.com');

    const visitor = h.client();
    const short = await visitor.post<ApiErrorBody>('/api/auth/password/reset', {
      token,
      password: 'ngan'
    });
    assert.equal(short.status, 422, 'the same rules as sign-up');
    assert.match(short.body.error.fields!.password!, /ít nhất 8 ký tự/);
    assert.equal(
      (await check(h, token)).status,
      200,
      'a refused password does not spend the link'
    );

    const done = await visitor.post<SessionDTO>('/api/auth/password/reset', {
      token,
      password: NEW_PASSWORD
    });
    assert.equal(done.status, 200);
    assert.equal(done.body.user?.email, 'doi@example.com');
    assert.equal(done.body.user?.hasPassword, true);
    assert.equal(done.body.workspaces.length, 1, 'the same payload as a sign-in');
    assert.ok(visitor.signedIn);
    assert.equal((await visitor.get('/api/workspaces')).status, 200);

    assert.equal((await laptop.get('/api/workspaces')).status, 401, 'the old session is gone');
    assert.equal(
      (await phone.get('/api/workspaces')).status,
      401,
      'and so is the other device'
    );
    assert.equal((await login(h, 'doi@example.com', PASSWORD)).status, 401);
    assert.equal((await login(h, 'doi@example.com', NEW_PASSWORD)).status, 200);

    const again = await reset(h, { token, password: 'mot-mat-khau-khac' });
    assert.equal(again.status, 400, 'a link works once');
    assert.deepEqual(again.body.error, { code: 'reset_link_invalid', message: GONE });
    assert.equal((await check(h, token)).status, 400);
    assert.equal((await login(h, 'doi@example.com', NEW_PASSWORD)).status, 200);
  });

  test('a new link voids the old one, and every link dies after 30 minutes', async () => {
    await signUp(h, 'het-han@example.com');
    await forgot(h, 'het-han@example.com');
    const first = newestLink(h, 'het-han@example.com').token;
    await forgot(h, 'het-han@example.com');
    const second = newestLink(h, 'het-han@example.com').token;
    assert.notEqual(first, second);

    const old = await reset(h, { token: first, password: NEW_PASSWORD });
    assert.equal(old.status, 400);
    assert.equal(old.body.error.code, 'reset_link_invalid');

    h.advance(31 * MINUTE);
    try {
      const late = await reset(h, { token: second, password: NEW_PASSWORD });
      assert.equal(late.status, 400);
      assert.equal(late.body.error.message, GONE);
      assert.equal((await check(h, second)).status, 400);
    } finally {
      h.advance(-31 * MINUTE);
    }
    assert.equal(
      (await login(h, 'het-han@example.com', PASSWORD)).status,
      200,
      'the old password still works'
    );

    for (const token of [undefined, '', 'x', 'x'.repeat(5000), 42]) {
      const reply = await reset(h, { token, password: NEW_PASSWORD });
      assert.equal(reply.status, 400, `token ${String(token).slice(0, 10)}`);
      assert.equal(reply.body.error.code, 'reset_link_invalid');
    }
  });

  test('an account that only ever used Google or GitHub can set its first password', async () => {
    await createAccount(
      h.deps.db,
      { email: 'chi-oauth@example.com', name: 'Oanh', passwordHash: null },
      new Date()
    );
    assert.equal((await login(h, 'chi-oauth@example.com', NEW_PASSWORD)).status, 401);

    await forgot(h, 'chi-oauth@example.com');
    const { message, token } = newestLink(h, 'chi-oauth@example.com');
    assert.equal(message.subject, 'Đặt mật khẩu cho tài khoản Blooom của bạn');
    assert.match(message.text, /Google hoặc GitHub/);

    const done = await reset(h, { token, password: NEW_PASSWORD });
    assert.equal(done.status, 200);
    assert.equal(done.body.user?.hasPassword, true);
    assert.equal((await login(h, 'chi-oauth@example.com', NEW_PASSWORD)).status, 200);
  });

  test('when the mail provider fails, the answer still looks the same', async () => {
    await signUp(h, 'hong-thu@example.com');
    const logged = mock.method(console, 'error', () => undefined);
    h.outbox.failure = new Error('provider down');
    try {
      const reply = await forgot(h, 'hong-thu@example.com');
      assert.equal(reply.status, 200);
      assert.deepEqual(reply.body, { ok: true });
      assert.equal(logged.mock.callCount(), 1, 'the operator still hears about it');
    } finally {
      h.outbox.failure = undefined;
      logged.mock.restore();
    }
  });

  test('deleting the account takes its links with it', async () => {
    const { client, session } = await signUp(h, 'roi-di@example.com');
    await forgot(h, 'roi-di@example.com');
    const { token } = newestLink(h, 'roi-di@example.com');
    assert.equal((await client.delete('/api/account', { password: PASSWORD })).status, 204);
    const rows = await h.deps.db
      .select()
      .from(passwordResets)
      .where(eq(passwordResets.userId, session.user!.id));
    assert.equal(rows.length, 0);
    assert.equal((await reset(h, { token, password: NEW_PASSWORD })).status, 400);
    const [gone] = await h.deps.db.select().from(users).where(eq(users.id, session.user!.id));
    assert.equal(gone, undefined);
  });
});

describe('forgotten password: limits and configuration', () => {
  test('requests are throttled per address, then per network, and the limit lifts', async () => {
    const h = await createHarness();
    try {
      await signUp(h, 'nhieu-lan@example.com');
      const statuses: number[] = [];
      for (let i = 0; i < 6; i++)
        statuses.push((await forgot(h, 'nhieu-lan@example.com')).status);
      assert.deepEqual(statuses, [200, 200, 200, 200, 200, 429]);
      assert.equal(h.outbox.messages.length, 5);
      const blocked = await forgot(h, 'nhieu-lan@example.com');
      assert.ok(blocked.body.error.retryAt);
      assert.match(blocked.body.error.message, /hộp thư/);

      // Seven requests so far from this network; the cap is twenty an hour.
      for (let i = 0; i < 13; i++) {
        assert.equal((await forgot(h, `nguoi-${i}@example.com`)).status, 200);
      }
      assert.equal((await forgot(h, 'mot-nguoi-nua@example.com')).status, 429);

      h.advance(61 * MINUTE);
      assert.equal((await forgot(h, 'nhieu-lan@example.com')).status, 200);

      // Guessing tokens hits a wall long before it could ever find one.
      const guesses: number[] = [];
      for (let i = 0; i < 61; i++) {
        guesses.push((await reset(h, { token: `doan-${i}`, password: NEW_PASSWORD })).status);
      }
      assert.deepEqual(new Set(guesses.slice(0, 60)), new Set([400]));
      assert.equal(guesses[60], 429);
    } finally {
      await h.close();
    }
  });

  test('without a mail provider in production, every address hears the same refusal', async () => {
    const production = loadEnv({ NODE_ENV: 'production', APP_URL: 'http://localhost:3000' });
    const h = await createHarness(
      { NODE_ENV: 'production' },
      { mail: createMailer(production, () => Promise.reject(new Error('no network'))) }
    );
    try {
      await signUp(h, 'chua-co-thu@example.com');
      const known = await forgot(h, 'chua-co-thu@example.com');
      const unknown = await forgot(h, 'khong-ai@example.com');
      assert.equal(known.status, 503);
      assert.equal(known.body.error.code, 'mail_disabled');
      assert.match(known.body.error.message, /người vận hành/);
      assert.deepEqual(unknown.body, known.body);
      assert.equal(h.outbox.messages.length, 0);
    } finally {
      await h.close();
    }
  });
});

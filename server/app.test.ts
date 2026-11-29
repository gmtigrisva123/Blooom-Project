/**
 * End-to-end tests of the API: the real app and SQL on an in-memory
 * PostgreSQL, with the fake gateway standing in for freellmapi.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { eq } from 'drizzle-orm';
import { KINDS } from '../shared/kinds.js';
import { contentHash } from '../shared/text.js';
import type {
  AccountExport,
  ApiErrorBody,
  ApplyRewriteResult,
  EvalEvent,
  EvaluationDTO,
  OverviewDTO,
  RecordDetail,
  RecordDTO,
  RecordSummary,
  SessionDTO,
  TaskDTO,
  UsageDTO,
  WorkspaceDTO
} from '../shared/types.js';
import { usageLogs, users } from './db/schema.js';
import { createHarness, type Harness, type TestClient } from './testing/harness.js';

const habit = KINDS.find((k) => k.id === 'thoi-quen')!;
const PASSWORD = 'mat-khau-dai-8+';

async function signUp(h: Harness, email: string, name = 'Minh Anh') {
  const client = h.client();
  const reply = await client.post<SessionDTO>('/api/auth/signup', {
    name,
    email,
    password: PASSWORD
  });
  assert.equal(reply.status, 201);
  return { client, session: reply.body, workspaceId: reply.body.currentWorkspaceId! };
}

async function newNote(client: TestClient, workspaceId: string, kind = habit) {
  const reply = await client.post<RecordDetail>(`/api/workspaces/${workspaceId}/records`, {
    kind: kind.id,
    title: kind.sample.title,
    content: kind.sample.content
  });
  assert.equal(reply.status, 201);
  return reply.body.record;
}

const done = (events: EvalEvent[]) => {
  const event = events.find((e) => e.type === 'done');
  assert.ok(
    event && event.type === 'done',
    `expected a "done" event, got ${events.map((e) => e.type)}`
  );
  return event;
};
const failure = (events: EvalEvent[]) => {
  const event = events.at(-1);
  assert.ok(event && event.type === 'error', 'expected the stream to end with an error event');
  return event.error;
};

describe('accounts and sessions', () => {
  let h: Harness;
  before(async () => (h = await createHarness()));
  after(() => h.close());

  test('a signed-out visitor has no session and cannot reach anything private', async () => {
    const client = h.client();
    const session = await client.get<SessionDTO>('/api/auth/session');
    assert.deepEqual(session.body, {
      user: null,
      workspaces: [],
      currentWorkspaceId: null,
      providers: []
    });
    for (const path of [
      '/api/workspaces',
      '/api/account/usage',
      '/api/ai/status',
      '/api/records/rec_x'
    ]) {
      const reply = await client.get<ApiErrorBody>(path);
      assert.equal(reply.status, 401, path);
      assert.equal(reply.body.error.code, 'unauthorized');
    }
    assert.equal((await client.post('/api/workspaces', { name: 'x' })).status, 401);
  });

  test('an unknown API path is a JSON 404, signed in or not', async () => {
    const anonymous = await h.client().get<ApiErrorBody>('/api/khong-co');
    assert.equal(anonymous.status, 401);
    const { client } = await signUp(h, 'lost@example.com');
    const reply = await client.get<ApiErrorBody>('/api/khong-co/duong-nay');
    assert.equal(reply.status, 404);
    assert.equal(reply.body.error.code, 'not_found');
    assert.match(reply.headers.get('content-type') ?? '', /application\/json/);
  });

  test('sign-up validates each field in plain words', async () => {
    const reply = await h.client().post<ApiErrorBody>('/api/auth/signup', {
      name: ' ',
      email: 'khong-phai-email',
      password: 'ngan'
    });
    assert.equal(reply.status, 422);
    assert.deepEqual(Object.keys(reply.body.error.fields ?? {}).sort(), [
      'email',
      'name',
      'password'
    ]);
    assert.match(reply.body.error.fields!.password!, /ít nhất 8 ký tự/);
  });

  test('sign-up creates the account, a session and a first workspace in one step', async () => {
    const { client, session } = await signUp(h, '  Minh.Anh@Example.com ');
    assert.equal(session.user?.email, 'minh.anh@example.com');
    assert.equal(session.user?.hasPassword, true);
    assert.equal(session.workspaces.length, 1);
    assert.equal(session.workspaces[0]?.name, 'Không gian của Minh Anh');
    assert.equal(session.currentWorkspaceId, session.workspaces[0]?.id);
    assert.ok(client.signedIn);

    const again = await client.get<SessionDTO>('/api/auth/session');
    assert.equal(again.body.user?.id, session.user?.id);

    const overview = await client.get<OverviewDTO>(
      `/api/workspaces/${session.currentWorkspaceId}/overview`
    );
    assert.deepEqual(overview.body, {
      recent: [],
      tasks: [],
      trend: [],
      counts: { records: 0, openTasks: 0, doneTasks: 0, reviews: 0 }
    });

    const [row] = await h.deps.db.select().from(users).where(eq(users.id, session.user!.id));
    assert.ok(row?.passwordHash?.startsWith('scrypt:'), 'password is stored hashed');
    assert.ok(!row?.passwordHash?.includes(PASSWORD));
  });

  test('the same e-mail cannot register twice, whatever its capitalisation', async () => {
    const reply = await h.client().post<ApiErrorBody>('/api/auth/signup', {
      name: 'Khác',
      email: 'MINH.ANH@example.com',
      password: PASSWORD
    });
    assert.equal(reply.status, 409);
    assert.equal(reply.body.error.code, 'email_taken');
  });

  test('sign-in, sign-out, and a cookie that stops working once signed out', async () => {
    const client = h.client();
    const wrong = await client.post<ApiErrorBody>('/api/auth/login', {
      email: 'minh.anh@example.com',
      password: 'sai-mat-khau'
    });
    assert.equal(wrong.status, 401);
    assert.equal(wrong.body.error.code, 'invalid_credentials');
    const unknown = await client.post<ApiErrorBody>('/api/auth/login', {
      email: 'khong-co@example.com',
      password: PASSWORD
    });
    assert.deepEqual(
      unknown.body.error,
      wrong.body.error,
      'unknown e-mail and wrong password look the same'
    );

    const ok = await client.post<SessionDTO>('/api/auth/login', {
      email: 'Minh.Anh@example.com',
      password: PASSWORD
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.workspaces.length, 1);
    assert.equal((await client.get('/api/workspaces')).status, 200);

    assert.equal((await client.post('/api/auth/logout')).status, 204);
    assert.equal(client.signedIn, false);
    assert.equal((await client.get('/api/workspaces')).status, 401);
  });

  test('repeated wrong passwords are throttled per e-mail', async () => {
    await signUp(h, 'throttle@example.com');
    const client = h.client();
    const statuses: number[] = [];
    for (let i = 0; i < 9; i++) {
      const reply = await client.post('/api/auth/login', {
        email: 'throttle@example.com',
        password: 'sai' + i
      });
      statuses.push(reply.status);
    }
    assert.deepEqual(statuses, [401, 401, 401, 401, 401, 401, 401, 401, 429]);
    const blocked = await client.post<ApiErrorBody>('/api/auth/login', {
      email: 'throttle@example.com',
      password: PASSWORD
    });
    assert.equal(blocked.status, 429, 'even the right password waits out the window');
    assert.ok(blocked.body.error.retryAt);
    h.advance(11 * 60 * 1000);
    assert.equal(
      (
        await client.post('/api/auth/login', {
          email: 'throttle@example.com',
          password: PASSWORD
        })
      ).status,
      200
    );
    h.advance(-11 * 60 * 1000);
  });

  test('a request from another site is refused even with a valid cookie', async () => {
    const { client, workspaceId } = await signUp(h, 'csrf@example.com');
    const forged = await client.raw(
      'POST',
      `/api/workspaces/${workspaceId}/records`,
      { kind: 'ke-hoach' },
      {
        origin: 'https://evil.example'
      }
    );
    assert.equal(forged.status, 403);
    const crossSite = await client.raw(
      'POST',
      '/api/auth/logout',
      {},
      { 'sec-fetch-site': 'cross-site' }
    );
    assert.equal(crossSite.status, 403);
    assert.equal((await client.get('/api/workspaces')).status, 200, 'still signed in');
  });

  test('one person cannot see or change another person’s data', async () => {
    const a = await signUp(h, 'a@example.com', 'An');
    const b = await signUp(h, 'b@example.com', 'Bình');
    const note = await newNote(a.client, a.workspaceId);
    const task = await a.client.post<{ task: TaskDTO }>(`/api/records/${note.id}/tasks`, {
      text: 'Việc của An'
    });
    const review = done(
      (await a.client.events(`/api/records/${note.id}/evaluations`, { scope: 'full' })).events
    );
    const rewrite = review.evaluation.rewrites[0]!;

    const attempts: [string, string, unknown?][] = [
      ['GET', `/api/workspaces/${a.workspaceId}/overview`],
      ['GET', `/api/workspaces/${a.workspaceId}/records`],
      ['GET', `/api/workspaces/${a.workspaceId}/tasks`],
      ['POST', `/api/workspaces/${a.workspaceId}/records`, { kind: 'ke-hoach' }],
      ['PATCH', `/api/workspaces/${a.workspaceId}`, { name: 'Chiếm' }],
      ['DELETE', `/api/workspaces/${a.workspaceId}`],
      ['GET', `/api/records/${note.id}`],
      ['PATCH', `/api/records/${note.id}`, { title: 'Sửa trộm' }],
      ['DELETE', `/api/records/${note.id}`],
      ['POST', `/api/records/${note.id}/tasks`, { text: 'Chèn việc' }],
      ['POST', `/api/records/${note.id}/evaluations`, { scope: 'full' }],
      ['PATCH', `/api/tasks/${task.body.task.id}`, { done: true }],
      ['DELETE', `/api/tasks/${task.body.task.id}`],
      ['POST', `/api/evaluations/${review.evaluation.id}/rewrites/${rewrite.id}/apply`, {}]
    ];
    for (const [method, path, body] of attempts) {
      const reply = await b.client.call<ApiErrorBody>(method, path, body);
      assert.equal(reply.status, 404, `${method} ${path}`);
    }
    const intact = await a.client.get<RecordDetail>(`/api/records/${note.id}`);
    assert.equal(intact.body.record.title, habit.sample.title);
    assert.equal(intact.body.tasks.length, 1);
  });

  test('password change signs other devices out; deleting the account removes everything', async () => {
    const { client, workspaceId, session } = await signUp(h, 'leave@example.com');
    const note = await newNote(client, workspaceId);
    done(
      (await client.events(`/api/records/${note.id}/evaluations`, { scope: 'full' })).events
    );

    const phone = h.client();
    await phone.post('/api/auth/login', { email: 'leave@example.com', password: PASSWORD });
    const wrong = await client.post<ApiErrorBody>('/api/account/password', {
      current: 'sai',
      next: 'mat-khau-moi-123'
    });
    assert.equal(wrong.status, 422);
    assert.ok(wrong.body.error.fields?.current);
    assert.equal(
      (
        await client.post('/api/account/password', {
          current: PASSWORD,
          next: 'mat-khau-moi-123'
        })
      ).status,
      200
    );
    assert.equal(
      (await phone.get('/api/workspaces')).status,
      401,
      'the other device is signed out'
    );
    assert.equal((await client.get('/api/workspaces')).status, 200);

    const exported = await client.get<AccountExport>('/api/account/export');
    assert.equal(exported.body.workspaces[0]?.records[0]?.evaluations.length, 1);
    assert.equal(exported.body.workspaces[0]?.records[0]?.content, habit.sample.content);
    assert.ok(
      !JSON.stringify(exported.body).includes('scrypt:'),
      'the export never contains the password hash'
    );

    assert.equal((await client.delete('/api/account', { password: 'sai' })).status, 422);
    assert.equal(
      (await client.delete('/api/account', { password: 'mat-khau-moi-123' })).status,
      204
    );
    assert.equal((await client.get('/api/workspaces')).status, 401);
    const gone = await h
      .client()
      .post('/api/auth/login', { email: 'leave@example.com', password: 'mat-khau-moi-123' });
    assert.equal(gone.status, 401);
    const logs = await h.deps.db
      .select()
      .from(usageLogs)
      .where(eq(usageLogs.userId, session.user!.id));
    assert.equal(logs.length, 0, 'usage logs went with the account');
  });
});

describe('workspaces, notes and tasks', () => {
  let h: Harness;
  let client: TestClient;
  let workspaceId: string;
  before(async () => {
    h = await createHarness();
    ({ client, workspaceId } = await signUp(h, 'writer@example.com'));
  });
  after(() => h.close());

  test('workspaces can be added, renamed, chosen and removed — but never the last one', async () => {
    const created = await client.post<WorkspaceDTO>('/api/workspaces', { name: 'Việc nhà' });
    assert.equal(created.status, 201);
    assert.equal(
      (await client.get<SessionDTO>('/api/auth/session')).body.currentWorkspaceId,
      created.body.id
    );

    const renamed = await client.patch<WorkspaceDTO>(`/api/workspaces/${created.body.id}`, {
      name: 'Chuyện gia đình'
    });
    assert.equal(renamed.body.name, 'Chuyện gia đình');
    assert.equal(
      (await client.patch(`/api/workspaces/${created.body.id}`, { name: '' })).status,
      422
    );

    assert.equal((await client.post(`/api/workspaces/${workspaceId}/select`)).status, 204);
    assert.equal(
      (await client.get<SessionDTO>('/api/auth/session')).body.currentWorkspaceId,
      workspaceId
    );

    const removed = await client.delete<{ currentWorkspaceId: string }>(
      `/api/workspaces/${created.body.id}`
    );
    assert.equal(removed.body.currentWorkspaceId, workspaceId);
    const last = await client.delete<ApiErrorBody>(`/api/workspaces/${workspaceId}`);
    assert.equal(last.status, 409);
    assert.equal(last.body.error.code, 'last_workspace');
  });

  test('a note is created, edited, pinned, searched and deleted', async () => {
    const note = await newNote(client, workspaceId);
    const other = await client.post<RecordDetail>(`/api/workspaces/${workspaceId}/records`, {
      kind: 'quyet-dinh',
      title: 'Mua xe máy',
      content: 'Phân vân giữa xe số và xe ga.'
    });

    h.advance(5_000);
    const edited = await client.patch<RecordDTO>(`/api/records/${note.id}`, {
      content: 'Nội dung mới 100%_x'
    });
    assert.equal(edited.body.content, 'Nội dung mới 100%_x');
    assert.ok(edited.body.updatedAt > note.updatedAt);
    const pinned = await client.patch<RecordDTO>(`/api/records/${other.body.record.id}`, {
      pinned: true
    });
    assert.equal(pinned.body.updatedAt, other.body.record.updatedAt, 'pinning is not an edit');

    const list = await client.get<RecordSummary[]>(`/api/workspaces/${workspaceId}/records`);
    assert.deepEqual(
      list.body.map((r) => r.title),
      ['Mua xe máy', habit.sample.title],
      'pinned first'
    );
    assert.equal(list.body[0]?.score, null);
    assert.equal(list.body[0]?.stale, false);

    const byText = await client.get<RecordSummary[]>(
      `/api/workspaces/${workspaceId}/records?q=${encodeURIComponent('100%_x')}`
    );
    assert.deepEqual(
      byText.body.map((r) => r.id),
      [note.id],
      'search treats % and _ literally'
    );
    const byKind = await client.get<RecordSummary[]>(
      `/api/workspaces/${workspaceId}/records?kind=quyet-dinh`
    );
    assert.deepEqual(
      byKind.body.map((r) => r.title),
      ['Mua xe máy']
    );

    assert.equal(
      (await client.patch(`/api/records/${note.id}`, { title: 'x'.repeat(141) })).status,
      422
    );
    assert.equal(
      (await client.post(`/api/workspaces/${workspaceId}/records`, { kind: 'khac' })).status,
      422
    );

    assert.equal((await client.delete(`/api/records/${other.body.record.id}`)).status, 204);
    assert.equal((await client.get(`/api/records/${other.body.record.id}`)).status, 404);
    await client.delete(`/api/records/${note.id}`);
    h.advance(-5_000);
  });

  test('tasks are added, ticked, renamed, listed across the workspace and removed', async () => {
    const note = await newNote(client, workspaceId);
    const first = await client.post<{ task: TaskDTO }>(`/api/records/${note.id}/tasks`, {
      text: '  Đặt báo thức 22:30  '
    });
    assert.equal(first.status, 201);
    assert.equal(first.body.task.text, 'Đặt báo thức 22:30');
    assert.equal(first.body.task.source, 'manual');
    const second = await client.post<{ task: TaskDTO }>(`/api/records/${note.id}/tasks`, {
      text: 'Bỏ cà phê chiều'
    });
    assert.equal(
      (await client.post(`/api/records/${note.id}/tasks`, { text: '   ' })).status,
      422
    );

    const ticked = await client.patch<TaskDTO>(`/api/tasks/${first.body.task.id}`, {
      done: true
    });
    assert.equal(ticked.body.done, true);
    assert.ok(ticked.body.doneAt);
    const renamed = await client.patch<TaskDTO>(`/api/tasks/${second.body.task.id}`, {
      text: 'Bỏ cà phê sau 2 giờ chiều'
    });
    assert.equal(renamed.body.text, 'Bỏ cà phê sau 2 giờ chiều');

    const open = await client.get<TaskDTO[]>(
      `/api/workspaces/${workspaceId}/tasks?status=open`
    );
    assert.deepEqual(
      open.body.map((t) => t.text),
      ['Bỏ cà phê sau 2 giờ chiều']
    );
    assert.equal(open.body[0]?.recordTitle, habit.sample.title);
    const all = await client.get<TaskDTO[]>(`/api/workspaces/${workspaceId}/tasks`);
    assert.deepEqual(
      all.body.map((t) => t.done),
      [false, true],
      'open tasks first'
    );

    const overview = await client.get<OverviewDTO>(`/api/workspaces/${workspaceId}/overview`);
    assert.deepEqual(overview.body.counts, {
      records: 1,
      openTasks: 1,
      doneTasks: 1,
      reviews: 0
    });
    assert.equal(overview.body.recent[0]?.openTasks, 1);

    const unticked = await client.patch<TaskDTO>(`/api/tasks/${first.body.task.id}`, {
      done: false
    });
    assert.equal(unticked.body.doneAt, null);
    assert.equal((await client.delete(`/api/tasks/${second.body.task.id}`)).status, 204);
    assert.equal(
      (await client.get<RecordDetail>(`/api/records/${note.id}`)).body.tasks.length,
      1
    );
    await client.delete(`/api/records/${note.id}`);
  });
});

describe('AI reviews through the gateway', () => {
  let h: Harness;
  let client: TestClient;
  let workspaceId: string;
  let userId: string;
  before(async () => {
    h = await createHarness();
    const signed = await signUp(h, 'reviewer@example.com');
    ({ client, workspaceId } = signed);
    userId = signed.session.user!.id;
  });
  after(() => h.close());

  const logsFor = async () =>
    (await h.deps.db.select().from(usageLogs).where(eq(usageLogs.userId, userId))).sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
    );

  test('a note that is too short is not sent to the model', async () => {
    const reply = await client.post<RecordDetail>(`/api/workspaces/${workspaceId}/records`, {
      kind: 'ke-hoach',
      content: 'Đi chợ.'
    });
    const calls = h.fake.calls.length;
    const review = await client.events(`/api/records/${reply.body.record.id}/evaluations`, {
      scope: 'full'
    });
    assert.equal(review.status, 422);
    assert.equal((review.body as ApiErrorBody).error.code, 'too_short');
    assert.equal(h.fake.calls.length, calls);
  });

  test('a review streams in stages, fills in progressively, and is saved', async () => {
    const note = await newNote(client, workspaceId);
    const { status, events } = await client.events(`/api/records/${note.id}/evaluations`, {
      scope: 'full'
    });
    assert.equal(status, 200);

    const stages = events.flatMap((e) => (e.type === 'stage' ? [e.stage] : []));
    assert.deepEqual(stages, ['reading', 'weighing', 'writing']);
    const partials = events.flatMap((e) => (e.type === 'partial' ? [e.data] : []));
    assert.ok(partials.length > 10, 'many partial snapshots');
    assert.ok(
      partials[0]!.criteria.length <= 1 && partials[0]!.summary === '',
      'starts nearly empty'
    );
    const summaries = partials.map((p) => p.summary);
    assert.ok(
      summaries.every((s, i) => i === 0 || s.startsWith(summaries[i - 1]!)),
      'the summary only ever grows'
    );
    assert.ok(new Set(summaries).size > 3, 'the summary arrives over several chunks');

    const { evaluation, history } = done(events);
    assert.equal(events.at(-1)?.type, 'done');
    assert.equal(evaluation.scope, 'full');
    assert.deepEqual(
      evaluation.criteria.map((c) => c.id),
      habit.criteria.map((c) => c.id)
    );
    assert.equal(
      evaluation.score,
      Math.round(evaluation.criteria.reduce((sum, c) => sum + c.score, 0) / 4),
      'the overall score is the average of the four criteria'
    );
    assert.equal(evaluation.contentHash, contentHash(note.title, note.content));
    assert.ok(evaluation.summary && evaluation.strengths.length && evaluation.gaps.length);
    assert.ok(evaluation.nextSteps.length >= 2);
    assert.ok(
      note.content.includes(evaluation.rewrites[0]!.before),
      'the rewrite quotes the note verbatim'
    );
    assert.deepEqual(
      history.map((p) => p.score),
      [evaluation.score]
    );

    const detail = await client.get<RecordDetail>(`/api/records/${note.id}`);
    assert.deepEqual(
      detail.body.evaluation,
      evaluation,
      'reloading returns the same saved review'
    );
    const list = await client.get<RecordSummary[]>(`/api/workspaces/${workspaceId}/records`);
    assert.equal(list.body.find((r) => r.id === note.id)?.score, evaluation.score);

    const logs = await logsFor();
    assert.deepEqual(
      logs.map((l) => [l.action, l.status, l.model, l.routedVia, l.attempts, l.evaluationId]),
      [['ai.review', 'ok', 'auto', 'stub/stub-model-1', 1, evaluation.id]]
    );
    assert.ok((logs[0]?.completionTokens ?? 0) > 0);

    // The model was given the note as fenced data, in Vietnamese, with the four criteria.
    const prompt = h.fake.calls.at(-1)!.messages;
    assert.equal(prompt[0]?.role, 'system');
    assert.match(
      prompt[1]!.content,
      /<ghi_chep>[\s\S]*Ngủ trước 11 giờ đêm[\s\S]*<\/ghi_chep>/
    );
    for (const c of habit.criteria) assert.ok(prompt[1]!.content.includes(`"${c.id}"`));
  });

  test('a rate limit upstream is waited out without the person losing anything', async () => {
    const note = await newNote(client, workspaceId);
    h.fake.enqueue({ kind: 'rate_limited', retryAfterSeconds: 1 });
    const { events } = await client.events(`/api/records/${note.id}/evaluations`, {
      scope: 'full'
    });
    assert.deepEqual(
      events.find((e) => e.type === 'waiting'),
      { type: 'waiting', seconds: 1 }
    );
    done(events);
    const last = (await logsFor()).at(-1)!;
    assert.deepEqual([last.status, last.attempts, last.model], ['ok', 2, 'auto:reliable']);
    assert.equal((await client.get<{ state: string }>('/api/ai/status')).body.state, 'busy');
  });

  test('a stream that breaks midway restarts and the cards are cleared first', async () => {
    const note = await newNote(client, workspaceId);
    h.fake.enqueue({ kind: 'drop' });
    const { events } = await client.events(`/api/records/${note.id}/evaluations`, {
      scope: 'full'
    });
    const stages = events.flatMap((e) => (e.type === 'stage' ? [e.stage] : []));
    assert.deepEqual(stages.filter((s) => s === 'reading').length, 2, 'went back to "reading"');
    done(events);
  });

  test('an unreadable answer gets one repair attempt; a second one is reported kindly', async () => {
    const note = await newNote(client, workspaceId);
    h.fake.enqueue({ kind: 'garbage' });
    const before = h.fake.calls.length;
    const repaired = await client.events(`/api/records/${note.id}/evaluations`, {
      scope: 'full'
    });
    done(repaired.events);
    assert.equal(h.fake.calls.length - before, 2);
    assert.equal(
      h.fake.calls.at(-1)?.messages.at(-1)?.role,
      'user',
      'the repair request quotes the bad answer'
    );
    assert.equal(h.fake.calls.at(-1)?.messages.at(-2)?.role, 'assistant');

    h.fake.enqueue({ kind: 'garbage' }, { kind: 'garbage' });
    const failed = await client.events(`/api/records/${note.id}/evaluations`, {
      scope: 'full'
    });
    assert.equal(failure(failed.events).code, 'ai_garbled');
    const last = (await logsFor()).at(-1)!;
    assert.deepEqual([last.status, last.errorCode], ['error', 'invalid_output']);
    const detail = await client.get<RecordDetail>(`/api/records/${note.id}`);
    assert.equal(detail.body.history.length, 1, 'the failed run saved nothing');
  });

  test('when every provider is resting, the person is told when to come back', async () => {
    const note = await newNote(client, workspaceId);
    h.fake.enqueue({ kind: 'rate_limited', retryAfterSeconds: 600 });
    const { status, events } = await client.events(`/api/records/${note.id}/evaluations`, {
      scope: 'full'
    });
    assert.equal(status, 200);
    const error = failure(events);
    assert.equal(error.code, 'ai_paused');
    assert.match(error.message, /Ghi chép của bạn vẫn được lưu/);
    assert.ok(error.retryAt && Date.parse(error.retryAt) > Date.now() + 500_000);
    assert.doesNotMatch(
      JSON.stringify(events),
      /stub|auto|429|freellm/i,
      'no plumbing leaks to the person'
    );

    const state = await client.get<{ state: string; retryAt: string | null }>('/api/ai/status');
    assert.equal(state.body.state, 'paused');
    assert.ok(state.body.retryAt);
    const last = (await logsFor()).at(-1)!;
    assert.deepEqual([last.status, last.errorCode], ['error', 'rate_limited']);
    assert.equal(
      (await client.get<RecordDetail>(`/api/records/${note.id}`)).body.record.content,
      note.content
    );

    // The next request that gets through clears the pause.
    done(
      (await client.events(`/api/records/${note.id}/evaluations`, { scope: 'full' })).events
    );
    assert.notEqual(
      (await client.get<{ state: string }>('/api/ai/status')).body.state,
      'paused'
    );
  });

  test('a suggested step becomes a task with one request, once', async () => {
    const note = await newNote(client, workspaceId);
    const { evaluation } = done(
      (await client.events(`/api/records/${note.id}/evaluations`, { scope: 'full' })).events
    );
    const step = evaluation.nextSteps[0]!;
    const body = { evaluationId: evaluation.id, stepId: step.id };
    const added = await client.post<{ task: TaskDTO; evaluation: EvaluationDTO }>(
      `/api/records/${note.id}/tasks`,
      body
    );
    assert.equal(added.status, 201);
    assert.deepEqual([added.body.task.text, added.body.task.source], [step.text, 'ai']);
    assert.equal(added.body.evaluation.nextSteps[0]?.taskId, added.body.task.id);

    const again = await client.post<{ task: TaskDTO }>(`/api/records/${note.id}/tasks`, body);
    assert.equal(
      again.body.task.id,
      added.body.task.id,
      'a double click does not duplicate the task'
    );
    assert.equal(
      (await client.get<RecordDetail>(`/api/records/${note.id}`)).body.tasks.length,
      1
    );

    await client.delete(`/api/tasks/${added.body.task.id}`);
    const detail = await client.get<RecordDetail>(`/api/records/${note.id}`);
    assert.equal(
      detail.body.evaluation?.nextSteps[0]?.taskId,
      null,
      'the suggestion can be added again'
    );
  });

  test('applying a rewrite edits the note, keeps the old text, and can be undone', async () => {
    const note = await newNote(client, workspaceId);
    const { evaluation } = done(
      (await client.events(`/api/records/${note.id}/evaluations`, { scope: 'full' })).events
    );
    const rewrite = evaluation.rewrites[0]!;
    const path = `/api/evaluations/${evaluation.id}/rewrites/${rewrite.id}/apply`;

    const applied = await client.post<ApplyRewriteResult>(path);
    assert.equal(applied.status, 200);
    assert.equal(
      applied.body.record.content,
      note.content.replace(rewrite.before, rewrite.after)
    );
    assert.ok(applied.body.evaluation.rewrites[0]?.appliedAt);
    assert.equal(applied.body.evaluation.rewrites[0]?.revisionId, applied.body.revision.id);
    assert.equal((await client.post<ApiErrorBody>(path)).body.error.code, 'already_applied');

    const summary = (
      await client.get<RecordSummary[]>(`/api/workspaces/${workspaceId}/records`)
    ).body.find((r) => r.id === note.id);
    assert.equal(summary?.stale, true, 'the review now describes an older draft');

    const saved = await client.get<{ content: string }>(
      `/api/records/${note.id}/revisions/${applied.body.revision.id}`
    );
    assert.equal(saved.body.content, note.content);

    const undone = await client.post<RecordDetail>(
      `/api/records/${note.id}/revisions/${applied.body.revision.id}/restore`
    );
    assert.equal(undone.body.record.content, note.content);
    assert.equal(undone.body.evaluation?.rewrites[0]?.appliedAt, null);
    assert.deepEqual(
      undone.body.revisions.map((r) => r.reason),
      ['restore', 'ai-rewrite']
    );

    await client.patch(`/api/records/${note.id}`, {
      content: 'Mình đã viết lại hoàn toàn ghi chép này theo một cách khác hẳn.'
    });
    const stale = await client.post<ApiErrorBody>(path);
    assert.equal(stale.status, 409);
    assert.equal(stale.body.error.code, 'passage_changed');
  });

  test('one criterion can be re-checked against the edited note', async () => {
    const note = await newNote(client, workspaceId);
    const first = done(
      (await client.events(`/api/records/${note.id}/evaluations`, { scope: 'full' })).events
    ).evaluation;
    const content = `${note.content}\n\nTừ mai, 22:30 mình để điện thoại ở phòng khách và đọc 10 trang sách.`;
    await client.patch(`/api/records/${note.id}`, { content });
    const target = habit.criteria[0].id;

    const { events } = await client.events(`/api/records/${note.id}/evaluations`, {
      scope: 'criterion',
      criterionId: target
    });
    const partial = events.flatMap((e) => (e.type === 'partial' ? [e.data] : [])).at(-1)!;
    assert.deepEqual(
      partial.criteria.map((c) => c.id),
      [target]
    );
    const { evaluation, history } = done(events);

    assert.equal(evaluation.scope, 'criterion');
    assert.equal(evaluation.focus, target);
    const hash = contentHash(note.title, content);
    assert.equal(
      evaluation.criteria[0]?.hash,
      hash,
      'the re-checked criterion speaks about the new draft'
    );
    assert.deepEqual(
      evaluation.criteria.slice(1),
      first.criteria.slice(1),
      'the other three are untouched'
    );
    assert.equal(
      evaluation.contentHash,
      first.contentHash,
      'so the review as a whole is still marked as older'
    );
    assert.equal(
      evaluation.score,
      Math.round(evaluation.criteria.reduce((s, c) => s + c.score, 0) / 4)
    );
    assert.equal(evaluation.summary, first.summary);
    assert.equal(history.length, 2);
    assert.equal((await logsFor()).at(-1)?.action, 'ai.recheck');

    const unknown = await client.events(`/api/records/${note.id}/evaluations`, {
      scope: 'criterion',
      criterionId: 'bia-ra'
    });
    assert.equal(failure(unknown.events).code, 'invalid_input');
    const fresh = await newNote(client, workspaceId);
    const none = await client.events(`/api/records/${fresh.id}/evaluations`, {
      scope: 'criterion',
      criterionId: target
    });
    assert.equal(none.status, 409);
  });

  test('one account cannot run a pile of reviews at the same time', async () => {
    const note = await newNote(client, workspaceId);
    const path = `/api/records/${note.id}/evaluations`;
    // Two streams that never get an answer hold both slots…
    h.fake.enqueue({ kind: 'hang' }, { kind: 'hang' }, { kind: 'hang' }, { kind: 'hang' });
    const first = client.events(path, { scope: 'full' });
    const second = client.events(path, { scope: 'full' });
    await new Promise((resolve) => setTimeout(resolve, 60));
    // …so a third is turned away before anything is sent upstream.
    const third = await client.events(path, { scope: 'full' });
    assert.equal(third.status, 429);
    assert.equal((third.body as ApiErrorBody).error.code, 'ai_busy');
    // Each of the two times out, retries into the next "hang", and finally
    // succeeds on its third attempt; the slots are free again afterwards.
    done((await first).events);
    done((await second).events);
    done((await client.events(path, { scope: 'full' })).events);
  });

  test('usage and the overview reflect what actually happened', async () => {
    const usage = await client.get<UsageDTO>('/api/account/usage');
    const ok = (await logsFor()).filter((l) => l.status === 'ok').length;
    assert.equal(usage.body.monthReviews, ok);
    assert.equal(usage.body.totalReviews, ok);
    assert.equal(usage.body.daily.length, 14);
    assert.equal(usage.body.daily.at(-1)?.count, ok);
    assert.deepEqual(usage.body.hourly, { used: ok, limit: 40 });

    const overview = await client.get<OverviewDTO>(`/api/workspaces/${workspaceId}/overview`);
    assert.equal(overview.body.counts.reviews, ok);
    assert.equal(overview.body.trend.length, ok);
    assert.ok(overview.body.trend.every((p) => p.recordTitle === habit.sample.title));
  });
});

describe('limits and configuration', () => {
  test('reviews are capped per hour and the cap lifts on its own', async () => {
    const h = await createHarness({ AI_HOURLY_LIMIT: '2' });
    try {
      const { client, workspaceId } = await signUp(h, 'limit@example.com');
      const note = await newNote(client, workspaceId);
      const path = `/api/records/${note.id}/evaluations`;
      done((await client.events(path, { scope: 'full' })).events);
      h.advance(60_000);
      done((await client.events(path, { scope: 'full' })).events);
      const calls = h.fake.calls.length;
      const blocked = await client.events(path, { scope: 'full' });
      assert.equal(blocked.status, 429);
      const error = (blocked.body as ApiErrorBody).error;
      assert.equal(error.code, 'ai_limit');
      assert.ok(error.retryAt);
      assert.equal(h.fake.calls.length, calls, 'nothing was sent upstream');
      h.advance(60 * 60 * 1000);
      done((await client.events(path, { scope: 'full' })).events);
    } finally {
      await h.close();
    }
  });

  test('without a gateway the workspace still works and says the AI is off', async () => {
    const h = await createHarness({ FREELMAPI_BASE_URL: '', FREELMAPI_API_KEY: '' });
    try {
      const { client, workspaceId } = await signUp(h, 'offline@example.com');
      const note = await newNote(client, workspaceId);
      assert.deepEqual((await client.get('/api/ai/status')).body, {
        state: 'off',
        retryAt: null
      });
      const review = await client.events(`/api/records/${note.id}/evaluations`, {
        scope: 'full'
      });
      assert.equal(review.status, 503);
      assert.equal((review.body as ApiErrorBody).error.code, 'ai_off');
      assert.equal(
        (await client.patch(`/api/records/${note.id}`, { title: 'Vẫn sửa được' })).status,
        200
      );
    } finally {
      await h.close();
    }
  });

  test('the double-L spelling of the gateway variables is accepted too', async () => {
    const h = await createHarness({
      FREELMAPI_BASE_URL: '',
      FREELLMAPI_BASE_URL: 'http://gateway.test/v1/'
    });
    try {
      assert.equal(h.env.ai.baseUrl, 'http://gateway.test/v1');
    } finally {
      await h.close();
    }
  });
});

describe('sign-in with a provider', () => {
  const profile = { verified: true };
  const provider: typeof fetch = async (input, init) => {
    const url = String(input);
    const json = (body: unknown) =>
      new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
    if (url === 'https://oauth2.googleapis.com/token') {
      const form = new URLSearchParams(String(init?.body));
      assert.equal(form.get('client_secret'), 'bi-mat');
      assert.ok(form.get('code_verifier'));
      return form.get('code') === 'ma-hop-le'
        ? json({ access_token: 'tok' })
        : new Response('{}', { status: 400 });
    }
    if (url === 'https://openidconnect.googleapis.com/v1/userinfo') {
      return json({
        sub: 'g-1',
        email: 'Lan@Example.com',
        email_verified: profile.verified,
        name: 'Lan'
      });
    }
    throw new Error(`Unexpected outbound request: ${url}`);
  };

  let h: Harness;
  before(async () => {
    h = await createHarness(
      { GOOGLE_CLIENT_ID: 'id-cong-khai', GOOGLE_CLIENT_SECRET: 'bi-mat' },
      { fetch: provider }
    );
  });
  after(() => h.close());

  const begin = async (client: TestClient) => {
    const start = await client.raw('GET', '/api/auth/oauth/google/start?next=/app/ghi-chep');
    assert.equal(start.status, 302);
    const target = new URL(start.headers.get('location')!);
    assert.equal(target.origin, 'https://accounts.google.com');
    assert.equal(target.searchParams.get('client_id'), 'id-cong-khai');
    assert.equal(
      target.searchParams.get('redirect_uri'),
      'http://localhost:3000/api/auth/oauth/google/callback'
    );
    assert.equal(target.searchParams.get('code_challenge_method'), 'S256');
    return target.searchParams.get('state')!;
  };

  test('only configured providers are offered', async () => {
    assert.deepEqual((await h.client().get<SessionDTO>('/api/auth/session')).body.providers, [
      'google'
    ]);
    const disabled = await h.client().raw('GET', '/api/auth/oauth/github/start');
    assert.equal(disabled.status, 404);
  });

  test('a first sign-in creates the account and its workspace; the next one reuses it', async () => {
    const client = h.client();
    const state = await begin(client);
    const back = await client.raw(
      'GET',
      `/api/auth/oauth/google/callback?code=ma-hop-le&state=${state}`
    );
    assert.equal(back.status, 302);
    assert.equal(back.headers.get('location'), '/app/ghi-chep');
    const session = await client.get<SessionDTO>('/api/auth/session');
    assert.deepEqual(
      [session.body.user?.email, session.body.user?.name, session.body.user?.hasPassword],
      ['lan@example.com', 'Lan', false]
    );
    assert.equal(session.body.workspaces[0]?.name, 'Không gian của Lan');

    const second = h.client();
    const state2 = await begin(second);
    await second.raw('GET', `/api/auth/oauth/google/callback?code=ma-hop-le&state=${state2}`);
    assert.equal(
      (await second.get<SessionDTO>('/api/auth/session')).body.user?.id,
      session.body.user?.id
    );
  });

  test('a forged state, a bad code or an unverified e-mail never signs anyone in', async () => {
    const forged = h.client();
    await begin(forged);
    const reply = await forged.raw(
      'GET',
      '/api/auth/oauth/google/callback?code=ma-hop-le&state=gia-mao'
    );
    assert.equal(reply.headers.get('location'), '/dang-nhap?loi=oauth_failed');
    assert.equal(forged.signedIn, false);

    const badCode = h.client();
    const state = await begin(badCode);
    const failed = await badCode.raw(
      'GET',
      `/api/auth/oauth/google/callback?code=sai&state=${state}`
    );
    assert.equal(failed.headers.get('location'), '/dang-nhap?loi=oauth_failed');

    profile.verified = false;
    const unverified = h.client();
    const state3 = await begin(unverified);
    const refused = await unverified.raw(
      'GET',
      `/api/auth/oauth/google/callback?code=ma-hop-le&state=${state3}`
    );
    assert.equal(refused.headers.get('location'), '/dang-nhap?loi=oauth_unverified_email');
    assert.equal(unverified.signedIn, false);
    profile.verified = true;
  });
});

/**
 * Test harness: the real app, a real (in-memory) PostgreSQL through PGlite,
 * and the fake gateway on a local port. Requests go through `app.request`,
 * so routing, guards, validation and SQL are all the production code.
 */
import type { EvalEvent } from '../../shared/types.js';
import { createApp, type App } from '../app.js';
import { TEST_PARAMS } from '../auth/password.js';
import { openDatabase, type Database } from '../db/client.js';
import { loadEnv, type Env } from '../env.js';
import type { Deps } from '../http.js';
import { AiGateway } from '../services/aiGateway.js';
import type { Mailer, MailMessage } from '../services/mail.js';
import { startFakeGateway, type FakeGateway } from './fakeGateway.js';

export interface Reply<T = unknown> {
  status: number;
  body: T;
  headers: Headers;
}

/** A browser-like client: keeps cookies between requests. */
export class TestClient {
  private cookies = new Map<string, string>();

  constructor(
    private readonly app: App,
    private readonly origin: string
  ) {}

  private headers(extra: Record<string, string> = {}): Record<string, string> {
    const cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    return {
      ...(cookie ? { cookie } : {}),
      origin: this.origin,
      host: new URL(this.origin).host,
      ...extra
    };
  }

  private absorb(response: Response): void {
    for (const line of response.headers.getSetCookie()) {
      const [pair] = line.split(';');
      const [name, ...rest] = (pair ?? '').split('=');
      if (!name) continue;
      const value = rest.join('=');
      if (!value || /max-age=0/i.test(line)) this.cookies.delete(name.trim());
      else this.cookies.set(name.trim(), value);
    }
  }

  get signedIn(): boolean {
    return [...this.cookies.keys()].some((k) => k.endsWith('blooom_session'));
  }

  async raw(
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {}
  ) {
    const response = await this.app.request(path, {
      method,
      headers: this.headers({
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...headers
      }),
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    this.absorb(response);
    return response;
  }

  async call<T = unknown>(method: string, path: string, body?: unknown): Promise<Reply<T>> {
    const response = await this.raw(method, path, body);
    const text = await response.text();
    return {
      status: response.status,
      body: (text ? JSON.parse(text) : null) as T,
      headers: response.headers
    };
  }

  get = <T = unknown>(path: string) => this.call<T>('GET', path);
  post = <T = unknown>(path: string, body: unknown = {}) => this.call<T>('POST', path, body);
  patch = <T = unknown>(path: string, body: unknown) => this.call<T>('PATCH', path, body);
  delete = <T = unknown>(path: string, body?: unknown) => this.call<T>('DELETE', path, body);

  /** POST and read a server-sent event stream to its end. */
  async events(
    path: string,
    body: unknown
  ): Promise<{ status: number; events: EvalEvent[]; body: unknown }> {
    const response = await this.raw('POST', path, body);
    const text = await response.text();
    if (!(response.headers.get('content-type') ?? '').includes('text/event-stream')) {
      return { status: response.status, events: [], body: text ? JSON.parse(text) : null };
    }
    const events: EvalEvent[] = [];
    for (const block of text.split('\n\n')) {
      const data = block
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trim())
        .join('');
      if (data) events.push(JSON.parse(data) as EvalEvent);
    }
    return { status: response.status, events, body: null };
  }
}

/** Keeps every message the app sends, so a test can open it and follow its link. */
export class Outbox implements Mailer {
  readonly enabled = true;
  readonly messages: MailMessage[] = [];
  /** Set to make sends fail the way an unreachable mail provider would. */
  failure: Error | undefined;

  async send(message: MailMessage): Promise<void> {
    if (this.failure) throw this.failure;
    this.messages.push(message);
  }
}

export interface Harness {
  app: App;
  deps: Deps;
  env: Env;
  fake: FakeGateway;
  outbox: Outbox;
  database: Database;
  origin: string;
  client(): TestClient;
  /** Move the app's clock forward. */
  advance(ms: number): void;
  close(): Promise<void>;
}

export async function createHarness(
  overrides: Record<string, string> = {},
  options: { fetch?: typeof fetch; mail?: Mailer } = {}
): Promise<Harness> {
  const fake = await startFakeGateway();
  const origin = 'http://localhost:3000';
  const env = loadEnv({
    NODE_ENV: 'test',
    APP_URL: origin,
    FREELMAPI_BASE_URL: fake.url,
    FREELMAPI_API_KEY: fake.apiKey,
    AI_MAX_ATTEMPTS: '3',
    ...overrides
  });
  const database = await openDatabase({ pgliteDir: 'memory' });
  let offset = 0;
  const outbox = new Outbox();
  const gateway = new AiGateway(
    {
      baseUrl: env.ai.baseUrl,
      apiKey: env.ai.apiKey,
      model: env.ai.model,
      fallbackModels: env.ai.fallbackModels,
      maxAttempts: env.ai.maxAttempts,
      attemptTimeoutMs: 2_000,
      totalBudgetMs: 10_000,
      firstByteTimeoutMs: 400,
      idleTimeoutMs: 400,
      backoffBaseMs: 5,
      backoffMaxMs: 20,
      maxRetryAfterMs: 2_000
    },
    // Waits are real but short, so retry ordering is exercised for real.
    { sleep: (ms) => new Promise((resolve) => setTimeout(resolve, Math.min(ms, 30))) }
  );
  const deps: Deps = {
    env,
    db: database.db,
    gateway,
    now: () => new Date(Date.now() + offset),
    fetch: options.fetch ?? (() => Promise.reject(new Error('No outbound HTTP in tests'))),
    mail: options.mail ?? outbox,
    passwordParams: TEST_PARAMS,
    sleep: () => Promise.resolve()
  };
  const app = createApp(deps);
  return {
    app,
    deps,
    env,
    fake,
    outbox,
    database,
    origin,
    client: () => new TestClient(app, origin),
    advance: (ms) => {
      offset += ms;
    },
    close: async () => {
      await fake.close();
      await database.close();
    }
  };
}

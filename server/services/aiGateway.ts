/**
 * The one door every AI request leaves through.
 *
 * Upstream is freellmapi: an OpenAI-compatible router (`/v1`) that pools the
 * free tiers of many providers and already fails over between them. This
 * layer adds what the application itself must own on top of that:
 *
 *  - Retry with exponential backoff and jitter on 429, 5xx, timeouts and
 *    dropped connections, honouring `Retry-After` when the pool says when it
 *    will be back.
 *  - Rotation through a short list of routing strategies (`auto`, then
 *    `auto:reliable`, then `auto:fast`) so a retry asks the router a
 *    different question instead of the one that just failed.
 *  - Watchdogs for a silent connection: time to first byte, gaps between
 *    chunks, and a ceiling per attempt.
 *  - A small health memory that the workspace turns into one calm badge
 *    ("AI sẵn sàng") without ever naming a model or a provider.
 *
 * Callers see deltas of text and, at the end, where the answer came from.
 * Nothing in here knows what a "note" or a "review" is.
 */
import type { AiState, AiStatusDTO } from '../../shared/types.js';

export interface GatewayConfig {
  baseUrl: string | undefined;
  apiKey: string | undefined;
  model: string;
  fallbackModels: string[];
  maxAttempts: number;
  /** Ceiling for one attempt, connection to last byte. */
  attemptTimeoutMs: number;
  /** Ceiling across all attempts and waits for one request. */
  totalBudgetMs: number;
  /** Longest wait for response headers. */
  firstByteTimeoutMs?: number;
  /** Longest silence between two chunks of a stream. */
  idleTimeoutMs?: number;
  backoffBaseMs?: number;
  backoffMaxMs?: number;
  /** A `Retry-After` longer than this ends the request instead of waiting. */
  maxRetryAfterMs?: number;
}

export interface GatewayRuntime {
  fetch: typeof fetch;
  sleep: (ms: number, signal?: AbortSignal) => Promise<void>;
  now: () => number;
  random: () => number;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  /** Ask the provider for a JSON object (dropped automatically if refused). */
  json?: boolean;
  signal?: AbortSignal | undefined;
}

export interface ChatMeta {
  /** The routing string of the attempt that succeeded, e.g. "auto:reliable". */
  model: string;
  /** `<platform>/<model>` as reported by the router, when it says. */
  routedVia: string | null;
  /** Calls made from here, including the successful one. */
  attempts: number;
  /** Provider hops the router made internally on the successful call. */
  fallbackHops: number;
  latencyMs: number;
  promptTokens: number | null;
  completionTokens: number | null;
  /** The model stopped because it ran out of output budget. */
  truncated: boolean;
}

export type StreamEvent =
  | { type: 'delta'; text: string }
  /** Everything streamed so far is void; a fresh attempt is starting. */
  | { type: 'reset' }
  /** Backing off before the next attempt. */
  | { type: 'wait'; ms: number }
  | { type: 'end'; meta: ChatMeta };

export type GatewayErrorCode =
  | 'not_configured'
  | 'unauthorized'
  | 'bad_request'
  | 'too_large'
  | 'rate_limited'
  | 'upstream_error'
  | 'unreachable'
  | 'timeout'
  | 'empty'
  | 'aborted';

export class GatewayError extends Error {
  readonly code: GatewayErrorCode;
  readonly status: number | undefined;
  readonly retryAfterMs: number | undefined;
  attempts = 1;

  constructor(
    code: GatewayErrorCode,
    message: string,
    extra: { status?: number; retryAfterMs?: number | undefined } = {}
  ) {
    super(message);
    this.name = 'GatewayError';
    this.code = code;
    this.status = extra.status;
    this.retryAfterMs = extra.retryAfterMs;
  }

  /** Worth another attempt: the cause may be gone a moment later. */
  get retryable(): boolean {
    return (
      this.code === 'rate_limited' ||
      this.code === 'upstream_error' ||
      this.code === 'unreachable' ||
      this.code === 'timeout' ||
      this.code === 'empty'
    );
  }
}

const defaultRuntime: GatewayRuntime = {
  fetch: (input, init) => fetch(input, init),
  sleep: (ms, signal) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(new GatewayError('aborted', 'Request was cancelled'));
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(timer);
        reject(new GatewayError('aborted', 'Request was cancelled'));
      };
      signal?.addEventListener('abort', onAbort, { once: true });
    }),
  now: () => Date.now(),
  random: () => Math.random()
};

/** `Retry-After` is either delta-seconds or an HTTP date. */
export function parseRetryAfter(value: string | null, now: number): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}

/** Full-jitter exponential backoff: random in [half, full] of the capped step. */
export function backoffDelay(
  attempt: number,
  base: number,
  max: number,
  random: number
): number {
  const step = Math.min(max, base * 2 ** attempt);
  return Math.round(step * (0.5 + random * 0.5));
}

interface UpstreamErrorBody {
  error?: { message?: unknown; type?: unknown; code?: unknown; retryAtMs?: unknown } | string;
}

interface HealthMemory {
  okAt: number;
  failAt: number;
  failStreak: number;
  /** Last time a request needed a retry or the router needed a fallback hop. */
  bumpyAt: number;
  /** The whole pool reported itself exhausted until this moment. */
  pausedUntil: number;
}

interface Probe {
  at: number;
  ttl: number;
  state: AiState;
}

interface AttemptResult {
  routedVia: string | null;
  fallbackHops: number;
  promptTokens: number | null;
  completionTokens: number | null;
  truncated: boolean;
}

export class AiGateway {
  private readonly cfg: Required<Omit<GatewayConfig, 'baseUrl' | 'apiKey'>> &
    Pick<GatewayConfig, 'baseUrl' | 'apiKey'>;
  private readonly rt: GatewayRuntime;
  private readonly health: HealthMemory = {
    okAt: 0,
    failAt: 0,
    failStreak: 0,
    bumpyAt: 0,
    pausedUntil: 0
  };
  private probe: Probe | undefined;
  private probing: Promise<AiState> | undefined;

  constructor(config: GatewayConfig, runtime: Partial<GatewayRuntime> = {}) {
    this.cfg = {
      firstByteTimeoutMs: 25_000,
      idleTimeoutMs: 20_000,
      backoffBaseMs: 600,
      backoffMaxMs: 8_000,
      maxRetryAfterMs: 20_000,
      ...config,
      baseUrl: config.baseUrl?.replace(/\/+$/, '')
    };
    this.rt = { ...defaultRuntime, ...runtime };
  }

  get configured(): boolean {
    return Boolean(this.cfg.baseUrl);
  }

  /** Routing strings to try, in order; a retry moves to the next one. */
  private get models(): string[] {
    const unique = new Set([this.cfg.model, ...this.cfg.fallbackModels].filter(Boolean));
    return [...unique];
  }

  private headers(extra: Record<string, string> = {}): Record<string, string> {
    return {
      ...(this.cfg.apiKey ? { Authorization: `Bearer ${this.cfg.apiKey}` } : {}),
      ...extra
    };
  }

  /**
   * Stream one chat completion, retrying as described at the top of the file.
   * Yields text as it arrives; the final event carries the call's metadata.
   * Throws GatewayError when every attempt has failed or the caller aborts.
   */
  async *stream(request: ChatRequest): AsyncGenerator<StreamEvent, void, void> {
    if (!this.cfg.baseUrl) {
      throw new GatewayError('not_configured', 'FREELMAPI_BASE_URL is not set');
    }
    const startedAt = this.rt.now();
    const models = this.models;
    let lean = false; // true once a provider refused the optional parameters
    let lastError: GatewayError | undefined;
    let attempt = 0;
    let emitted = false;

    while (attempt < this.cfg.maxAttempts) {
      const model = models[attempt % models.length]!;
      if (emitted) {
        yield { type: 'reset' };
        emitted = false;
      }
      try {
        const run = this.attempt(request, model, lean);
        let step: IteratorResult<string, AttemptResult>;
        try {
          step = await run.next();
          while (!step.done) {
            emitted = true;
            yield { type: 'delta', text: step.value };
            step = await run.next();
          }
        } finally {
          // If the consumer stops listening mid-stream, close the connection
          // and timers of the attempt instead of leaving them to time out.
          await run.return(undefined as unknown as AttemptResult).catch(() => undefined);
        }
        const result = step.value;
        const meta: ChatMeta = {
          model,
          routedVia: result.routedVia,
          attempts: attempt + 1,
          fallbackHops: result.fallbackHops,
          latencyMs: this.rt.now() - startedAt,
          promptTokens: result.promptTokens,
          completionTokens: result.completionTokens,
          truncated: result.truncated
        };
        this.health.okAt = this.rt.now();
        this.health.failStreak = 0;
        this.health.pausedUntil = 0;
        if (attempt > 0 || result.fallbackHops > 0) this.health.bumpyAt = this.rt.now();
        this.probe = undefined;
        yield { type: 'end', meta };
        return;
      } catch (caught) {
        const error = toGatewayError(caught);
        error.attempts = attempt + 1;
        lastError = error;
        if (error.code === 'aborted') throw error;

        // Some providers reject `response_format` or `stream_options`. Ask
        // again without them; this does not count as a failed attempt.
        if (error.code === 'bad_request' && !lean) {
          lean = true;
          continue;
        }
        if (!error.retryable) break;

        attempt += 1;
        if (attempt >= this.cfg.maxAttempts) break;

        const elapsed = this.rt.now() - startedAt;
        const wait =
          error.retryAfterMs ??
          backoffDelay(
            attempt - 1,
            this.cfg.backoffBaseMs,
            this.cfg.backoffMaxMs,
            this.rt.random()
          );
        // The pool has told us when it will be back, and it is not soon:
        // waiting here would only hold the person's screen hostage.
        if (error.retryAfterMs !== undefined && error.retryAfterMs > this.cfg.maxRetryAfterMs)
          break;
        if (elapsed + wait > this.cfg.totalBudgetMs) break;

        this.health.bumpyAt = this.rt.now();
        yield { type: 'wait', ms: wait };
        await this.rt.sleep(wait, request.signal);
      }
    }

    const error = lastError ?? new GatewayError('upstream_error', 'No attempt was made');
    this.health.failAt = this.rt.now();
    this.health.failStreak += 1;
    if (error.code === 'rate_limited') {
      this.health.pausedUntil = this.rt.now() + (error.retryAfterMs ?? 60_000);
    }
    this.probe = undefined;
    throw error;
  }

  /** Non-streaming convenience: the whole answer and its metadata. */
  async complete(request: ChatRequest): Promise<{ text: string; meta: ChatMeta }> {
    let text = '';
    let meta: ChatMeta | undefined;
    for await (const event of this.stream(request)) {
      if (event.type === 'delta') text += event.text;
      else if (event.type === 'reset') text = '';
      else if (event.type === 'end') meta = event.meta;
    }
    if (!meta) throw new GatewayError('upstream_error', 'Stream ended without a result');
    return { text, meta };
  }

  /** One HTTP call. Yields text deltas; returns what the headers and usage said. */
  private async *attempt(
    request: ChatRequest,
    model: string,
    lean: boolean
  ): AsyncGenerator<string, AttemptResult, void> {
    const controller = new AbortController();
    let cause: 'timeout' | 'caller' | undefined;
    const onCallerAbort = () => {
      cause = 'caller';
      controller.abort();
    };
    if (request.signal?.aborted) throw new GatewayError('aborted', 'Request was cancelled');
    request.signal?.addEventListener('abort', onCallerAbort, { once: true });

    let watchdog: ReturnType<typeof setTimeout> | undefined;
    const arm = (ms: number) => {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => {
        cause ??= 'timeout';
        controller.abort();
      }, ms);
    };
    const ceiling = setTimeout(() => {
      cause ??= 'timeout';
      controller.abort();
    }, this.cfg.attemptTimeoutMs);

    try {
      arm(this.cfg.firstByteTimeoutMs);
      const body: Record<string, unknown> = {
        model,
        messages: request.messages,
        stream: true,
        temperature: request.temperature ?? 0.4,
        max_tokens: request.maxTokens ?? 1024
      };
      if (!lean) {
        body.stream_options = { include_usage: true };
        if (request.json) body.response_format = { type: 'json_object' };
      }

      let response: Response;
      try {
        response = await this.rt.fetch(`${this.cfg.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: this.headers({
            'Content-Type': 'application/json',
            Accept: 'text/event-stream'
          }),
          body: JSON.stringify(body),
          signal: controller.signal
        });
      } catch (error) {
        if (cause === 'caller') throw new GatewayError('aborted', 'Request was cancelled');
        if (cause === 'timeout')
          throw new GatewayError('timeout', 'No response from the gateway');
        throw new GatewayError('unreachable', `Gateway unreachable: ${describe(error)}`);
      }

      if (!response.ok) throw await this.errorFrom(response);

      const routedVia = decodeHeader(response.headers.get('x-routed-via'));
      const fallbackHops = Number(response.headers.get('x-fallback-attempts') ?? 0) || 0;
      let promptTokens: number | null = null;
      let completionTokens: number | null = null;
      let truncated = false;
      let produced = 0;

      const readUsage = (usage: unknown) => {
        if (!usage || typeof usage !== 'object') return;
        const u = usage as Record<string, unknown>;
        if (typeof u.prompt_tokens === 'number') promptTokens = u.prompt_tokens;
        if (typeof u.completion_tokens === 'number') completionTokens = u.completion_tokens;
      };

      const type = response.headers.get('content-type') ?? '';
      if (!type.includes('text/event-stream')) {
        // A provider that ignored `stream: true` answers with one JSON body.
        const json = (await response.json().catch(() => null)) as {
          choices?: { message?: { content?: unknown }; finish_reason?: unknown }[];
          usage?: unknown;
        } | null;
        const text = json?.choices?.[0]?.message?.content;
        readUsage(json?.usage);
        truncated = json?.choices?.[0]?.finish_reason === 'length';
        if (typeof text === 'string' && text.trim()) {
          produced = text.length;
          yield text;
        }
      } else {
        if (!response.body) throw new GatewayError('upstream_error', 'Stream had no body');
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let finished = false;
        try {
          while (!finished) {
            let chunk: { done: boolean; value?: Uint8Array | undefined };
            try {
              chunk = await reader.read();
            } catch (error) {
              if (cause === 'caller')
                throw new GatewayError('aborted', 'Request was cancelled');
              if (cause === 'timeout') throw new GatewayError('timeout', 'Stream went silent');
              throw new GatewayError('unreachable', `Stream dropped: ${describe(error)}`);
            }
            if (chunk.done) break;
            arm(this.cfg.idleTimeoutMs);
            buffer += decoder.decode(chunk.value, { stream: true });

            let newline = buffer.indexOf('\n');
            while (newline >= 0) {
              const line = buffer.slice(0, newline).replace(/\r$/, '');
              buffer = buffer.slice(newline + 1);
              newline = buffer.indexOf('\n');
              if (!line.startsWith('data:')) continue;
              const data = line.slice(5).trim();
              if (data === '[DONE]') {
                finished = true;
                break;
              }
              let json: {
                choices?: { delta?: { content?: unknown }; finish_reason?: unknown }[];
                usage?: unknown;
                error?: unknown;
              };
              try {
                json = JSON.parse(data);
              } catch {
                continue; // keep-alive comments and partial frames
              }
              if (json.error) {
                throw new GatewayError('upstream_error', `Stream error: ${messageOf(json)}`);
              }
              readUsage(json.usage);
              const choice = json.choices?.[0];
              if (choice?.finish_reason === 'length') truncated = true;
              const delta = choice?.delta?.content;
              if (typeof delta === 'string' && delta) {
                produced += delta.length;
                yield delta;
              }
            }
          }
        } finally {
          reader.cancel().catch(() => undefined);
        }
      }

      if (produced === 0) throw new GatewayError('empty', 'The model returned no text');
      return { routedVia, fallbackHops, promptTokens, completionTokens, truncated };
    } finally {
      clearTimeout(watchdog);
      clearTimeout(ceiling);
      request.signal?.removeEventListener('abort', onCallerAbort);
    }
  }

  private async errorFrom(response: Response): Promise<GatewayError> {
    const status = response.status;
    const now = this.rt.now();
    const body = (await response.json().catch(() => null)) as UpstreamErrorBody | null;
    const message = body ? messageOf(body) : `HTTP ${status}`;
    let retryAfterMs = parseRetryAfter(response.headers.get('retry-after'), now);
    const error = body && typeof body.error === 'object' ? body.error : undefined;
    if (retryAfterMs === undefined && typeof error?.retryAtMs === 'number') {
      retryAfterMs = Math.max(0, error.retryAtMs - now);
    }
    const extra = { status, retryAfterMs };
    if (status === 401 || status === 403)
      return new GatewayError('unauthorized', message, extra);
    if (status === 413) return new GatewayError('too_large', message, extra);
    if (status === 429) return new GatewayError('rate_limited', message, extra);
    if (status === 408 || status === 425 || status >= 500) {
      return new GatewayError('upstream_error', message, extra);
    }
    return new GatewayError('bad_request', message, extra);
  }

  /**
   * What the workspace badge should say right now. Combines what recent
   * requests experienced with a cheap, cached look at the router's own view
   * of which models can serve a request this second.
   */
  async status(): Promise<AiStatusDTO> {
    if (!this.cfg.baseUrl) return { state: 'off', retryAt: null };
    const now = this.rt.now();
    if (this.health.pausedUntil > now) {
      return { state: 'paused', retryAt: new Date(this.health.pausedUntil).toISOString() };
    }
    let state = await this.probeState();
    // A request went through moments ago: trust that over a failed probe.
    if (state === 'paused' && now - this.health.okAt < 60_000) state = 'busy';
    if (state === 'ready') {
      const bumpy = now - this.health.bumpyAt < 120_000;
      const failing = this.health.failStreak > 0 && now - this.health.failAt < 120_000;
      if (bumpy || failing) state = 'busy';
    }
    return { state, retryAt: null };
  }

  private probeState(): Promise<AiState> {
    const now = this.rt.now();
    if (this.probe && now - this.probe.at < this.probe.ttl)
      return Promise.resolve(this.probe.state);
    this.probing ??= this.runProbe().finally(() => {
      this.probing = undefined;
    });
    return this.probing;
  }

  private async runProbe(): Promise<AiState> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4_000);
    let state: AiState;
    try {
      const response = await this.rt.fetch(
        `${this.cfg.baseUrl}/models?execution_status=ready`,
        {
          headers: this.headers({ Accept: 'application/json' }),
          signal: controller.signal
        }
      );
      if (response.status === 401 || response.status === 403) {
        console.error('[ai] The gateway rejected FREELMAPI_API_KEY. Check the unified key.');
        state = 'off';
      } else if (!response.ok) {
        state = 'paused';
      } else {
        const json = (await response.json().catch(() => null)) as {
          data?: { id?: unknown; owned_by?: unknown }[];
        } | null;
        const list = Array.isArray(json?.data) ? json.data : null;
        if (!list) {
          // Not a freellmapi-style listing; reachable is the best we can say.
          state = 'ready';
        } else {
          // `auto`, `fusion` and profile chains are router entries that are
          // always listed; only real models say whether anything can serve.
          const servable = list.filter((m) => {
            const id = typeof m.id === 'string' ? m.id.toLowerCase() : '';
            return (
              id && m.owned_by !== 'freellmapi' && !id.startsWith('auto') && id !== 'fusion'
            );
          });
          state = servable.length > 0 ? 'ready' : 'paused';
        }
      }
    } catch {
      state = 'paused';
    } finally {
      clearTimeout(timer);
    }
    this.probe = { at: this.rt.now(), ttl: state === 'ready' ? 30_000 : 8_000, state };
    return state;
  }
}

function toGatewayError(error: unknown): GatewayError {
  if (error instanceof GatewayError) return error;
  return new GatewayError('upstream_error', describe(error));
}

function describe(error: unknown): string {
  if (error instanceof Error) {
    const cause = (error as { cause?: unknown }).cause;
    const detail = cause instanceof Error ? ` (${cause.message})` : '';
    return `${error.message}${detail}`;
  }
  return String(error);
}

function messageOf(body: UpstreamErrorBody | { error?: unknown }): string {
  const error = body.error;
  if (typeof error === 'string') return error.slice(0, 300);
  if (error && typeof error === 'object') {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string') return message.slice(0, 300);
  }
  return 'Unknown upstream error';
}

/** The router percent-encodes non-ASCII model ids in its headers. */
function decodeHeader(value: string | null): string | null {
  if (!value) return null;
  try {
    return decodeURIComponent(value).slice(0, 200);
  } catch {
    return value.slice(0, 200);
  }
}

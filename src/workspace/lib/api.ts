/**
 * The only place the workspace talks to the server. Every call is typed by
 * shared/types.ts, cookies ride along automatically, and a failure always
 * surfaces as an ApiFailure carrying a message that is ready to show.
 */
import type { KindId } from '@shared/kinds';
import type {
  AccountExport,
  AiStatusDTO,
  ApiError,
  ApiErrorBody,
  ApplyRewriteResult,
  EvalEvent,
  EvaluationDTO,
  OverviewDTO,
  RecordDetail,
  RecordDTO,
  RecordSummary,
  ResetLinkDTO,
  RevisionDTO,
  SessionDTO,
  TaskDTO,
  UsageDTO,
  UserDTO,
  WorkspaceDTO
} from '@shared/types';

export const BASE = import.meta.env.BASE_URL;
const API = `${BASE}api`;

export class ApiFailure extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;
  readonly retryAt: string | undefined;

  constructor(status: number, error: ApiError) {
    super(error.message);
    this.name = 'ApiFailure';
    this.status = status;
    this.code = error.code;
    this.fields = error.fields ?? {};
    this.retryAt = error.retryAt;
  }
}

const OFFLINE: ApiError = {
  code: 'offline',
  message: 'Không kết nối được tới Blooom. Bạn kiểm tra mạng rồi thử lại nhé.'
};

/** Called when the server says the session is gone, so the app can react once. */
let onSignedOut: (() => void) | undefined;
export function setSignedOutHandler(handler: () => void): void {
  onSignedOut = handler;
}

async function failureFrom(response: Response): Promise<ApiFailure> {
  let error: ApiError | undefined;
  try {
    error = ((await response.json()) as ApiErrorBody).error;
  } catch {
    error = undefined;
  }
  return new ApiFailure(
    response.status,
    error ?? {
      code: 'unexpected',
      message: 'Có trục trặc ở phía Blooom. Bạn thử lại sau một lát nhé.'
    }
  );
}

interface RequestOptions {
  signal?: AbortSignal;
  /** Let the request finish even if the page is closing (deletes on unload). */
  keepalive?: boolean;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {}
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API}${path}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      ...(options.signal ? { signal: options.signal } : {}),
      ...(options.keepalive ? { keepalive: true } : {})
    });
  } catch (error) {
    if ((error as { name?: string }).name === 'AbortError') throw error;
    throw new ApiFailure(0, OFFLINE);
  }
  if (response.status === 401 && !path.startsWith('/auth/')) onSignedOut?.();
  if (!response.ok) throw await failureFrom(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

const get = <T>(path: string, options?: RequestOptions) =>
  request<T>('GET', path, undefined, options);
const post = <T>(path: string, body: unknown = {}, options?: RequestOptions) =>
  request<T>('POST', path, body, options);
const patch = <T>(path: string, body: unknown) => request<T>('PATCH', path, body);
const del = <T>(path: string, body?: unknown, options?: RequestOptions) =>
  request<T>('DELETE', path, body, options);

export const api = {
  session: () => get<SessionDTO>('/auth/session'),
  signup: (input: { name: string; email: string; password: string }) =>
    post<SessionDTO>('/auth/signup', input),
  login: (input: { email: string; password: string }) => post<SessionDTO>('/auth/login', input),
  logout: () => post<void>('/auth/logout'),
  forgotPassword: (email: string) => post<{ ok: true }>('/auth/password/forgot', { email }),
  checkResetLink: (token: string) => post<ResetLinkDTO>('/auth/password/check', { token }),
  resetPassword: (input: { token: string; password: string }) =>
    post<SessionDTO>('/auth/password/reset', input),
  oauthUrl: (provider: string, next: string) =>
    `${API}/auth/oauth/${provider}/start?next=${encodeURIComponent(next)}`,

  updateProfile: (name: string) => patch<UserDTO>('/account', { name }),
  changePassword: (input: { current?: string; next: string }) =>
    post<UserDTO>('/account/password', input),
  revokeOtherSessions: () => post<{ removed: number }>('/account/sessions/revoke-others'),
  usage: () => get<UsageDTO>('/account/usage'),
  exportData: () => get<AccountExport>('/account/export'),
  deleteAccount: (input: { password?: string; confirm?: string }) =>
    del<void>('/account', input),

  createWorkspace: (name: string) => post<WorkspaceDTO>('/workspaces', { name }),
  renameWorkspace: (id: string, name: string) =>
    patch<WorkspaceDTO>(`/workspaces/${id}`, { name }),
  deleteWorkspace: (id: string) =>
    del<{ currentWorkspaceId: string | null }>(`/workspaces/${id}`),
  selectWorkspace: (id: string) => post<void>(`/workspaces/${id}/select`),
  overview: (workspaceId: string) => get<OverviewDTO>(`/workspaces/${workspaceId}/overview`),

  records: (workspaceId: string) => get<RecordSummary[]>(`/workspaces/${workspaceId}/records`),
  createRecord: (
    workspaceId: string,
    input: { kind: KindId; title?: string; content?: string }
  ) => post<RecordDetail>(`/workspaces/${workspaceId}/records`, input),
  record: (id: string) => get<RecordDetail>(`/records/${id}`),
  updateRecord: (
    id: string,
    input: Partial<Pick<RecordDTO, 'kind' | 'title' | 'content' | 'pinned'>>
  ) => patch<RecordDTO>(`/records/${id}`, input),
  deleteRecord: (id: string, options?: RequestOptions) =>
    del<void>(`/records/${id}`, undefined, options),
  revision: (recordId: string, revisionId: string) =>
    get<RevisionDTO>(`/records/${recordId}/revisions/${revisionId}`),
  restoreRevision: (recordId: string, revisionId: string) =>
    post<RecordDetail>(`/records/${recordId}/revisions/${revisionId}/restore`),

  tasks: (workspaceId: string) => get<TaskDTO[]>(`/workspaces/${workspaceId}/tasks`),
  addTask: (recordId: string, text: string) =>
    post<{ task: TaskDTO; evaluation: null }>(`/records/${recordId}/tasks`, { text }),
  adoptStep: (recordId: string, evaluationId: string, stepId: string) =>
    post<{ task: TaskDTO; evaluation: EvaluationDTO }>(`/records/${recordId}/tasks`, {
      evaluationId,
      stepId
    }),
  updateTask: (id: string, input: { done?: boolean; text?: string }) =>
    patch<TaskDTO>(`/tasks/${id}`, input),
  deleteTask: (id: string) => del<void>(`/tasks/${id}`),

  aiStatus: () => get<AiStatusDTO>('/ai/status'),
  applyRewrite: (evaluationId: string, rewriteId: string) =>
    post<ApplyRewriteResult>(`/evaluations/${evaluationId}/rewrites/${rewriteId}/apply`)
};

export type ReviewRequest = { scope: 'full' } | { scope: 'criterion'; criterionId: string };

/**
 * Start a review and feed its events to `onEvent` as they arrive. Resolves
 * when the stream ends. A refusal before the stream opens (too short, limit
 * reached, AI off) is delivered as one `error` event, so callers have a
 * single path for everything that can go wrong.
 */
export async function streamReview(
  recordId: string,
  body: ReviewRequest,
  onEvent: (event: EvalEvent) => void,
  signal: AbortSignal
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API}/records/${recordId}/evaluations`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify(body),
      signal
    });
  } catch (error) {
    if ((error as { name?: string }).name === 'AbortError') return;
    onEvent({ type: 'error', error: OFFLINE });
    return;
  }
  if (response.status === 401) onSignedOut?.();
  if (!response.ok || !response.body) {
    const failure = await failureFrom(response);
    onEvent({
      type: 'error',
      error: {
        code: failure.code,
        message: failure.message,
        ...(failure.retryAt ? { retryAt: failure.retryAt } : {})
      }
    });
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finished = false;
  const flush = (block: string) => {
    const data = block
      .split('\n')
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart())
      .join('\n');
    if (!data) return;
    try {
      const event = JSON.parse(data) as EvalEvent;
      if (event.type === 'done' || event.type === 'error') finished = true;
      onEvent(event);
    } catch {
      // A malformed frame is skipped; the stream carries on.
    }
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      let cut = buffer.indexOf('\n\n');
      while (cut >= 0) {
        flush(buffer.slice(0, cut));
        buffer = buffer.slice(cut + 2);
        cut = buffer.indexOf('\n\n');
      }
    }
    if (buffer.trim()) flush(buffer);
  } catch (error) {
    if ((error as { name?: string }).name === 'AbortError') return;
  }
  // The connection closed without a verdict: say so rather than hang.
  if (!finished && !signal.aborted) {
    onEvent({
      type: 'error',
      error: {
        code: 'stream_cut',
        message: 'Kết nối bị ngắt giữa chừng. Ghi chép của bạn vẫn được lưu — bạn thử lại nhé.'
      }
    });
  }
}

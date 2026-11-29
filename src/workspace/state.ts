/**
 * Everything the workspace knows, as signals, and every way it can change.
 *
 * Edits are optimistic: the screen changes at once, the request follows, and
 * a failure puts things back and says so. Nothing in here is seeded — every
 * list starts as `null` ("not loaded yet") and is filled from the server.
 */
import { batch, computed, effect, signal } from '@preact/signals';
import { LIMITS, type KindId } from '@shared/kinds';
import { contentHash, excerpt } from '@shared/text';
import type {
  AiStatusDTO,
  ApiError,
  EvalStage,
  PartialEvaluation,
  RecordDetail,
  RecordDTO,
  RecordSummary,
  SessionDTO,
  TaskDTO,
  TrendPoint,
  WorkspaceDTO
} from '@shared/types';
import {
  ApiFailure,
  api,
  setSignedOutHandler,
  streamReview,
  type ReviewRequest
} from './lib/api';
import { navigate, paths } from './lib/router';

// ---------------------------------------------------------------- storage

const local = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(`blooom-ws:${key}`);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(`blooom-ws:${key}`, value);
    } catch {
      // Private mode or a full disk: the preference simply does not stick.
    }
  }
};

// ---------------------------------------------------------------- interface

export type ThemeChoice = 'system' | 'dark' | 'light';
const storedTheme = local.get('theme');
export const theme = signal<ThemeChoice>(
  storedTheme === 'dark' || storedTheme === 'light' ? storedTheme : 'system'
);
const systemLight = matchMedia('(prefers-color-scheme: light)');
const systemIsLight = signal(systemLight.matches);
systemLight.addEventListener('change', () => (systemIsLight.value = systemLight.matches));

export const resolvedTheme = computed<'dark' | 'light'>(() =>
  theme.value === 'system' ? (systemIsLight.value ? 'light' : 'dark') : theme.value
);

effect(() => {
  const root = document.documentElement;
  root.dataset.theme = resolvedTheme.value;
  root.style.colorScheme = resolvedTheme.value;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', resolvedTheme.value === 'dark' ? '#08090c' : '#efece5');
});

export function setTheme(choice: ThemeChoice): void {
  theme.value = choice;
  local.set('theme', choice);
}

export const sidebarCollapsed = signal(local.get('sidebar') === 'collapsed');
export const mobileNavOpen = signal(false);
/** The command palette: closed, open on everything, or open on "create". */
export const paletteOpen = signal<false | 'all' | 'create'>(false);
export const accountOpen = signal(false);

export function toggleSidebar(): void {
  sidebarCollapsed.value = !sidebarCollapsed.value;
  local.set('sidebar', sidebarCollapsed.value ? 'collapsed' : 'open');
}

/** Width of the note column in the split view, as a share of the pane. */
export const splitRatio = signal(Number(local.get('split')) || 0.56);
export function setSplitRatio(value: number): void {
  splitRatio.value = Math.min(0.72, Math.max(0.36, value));
  local.set('split', splitRatio.value.toFixed(3));
}

// ---------------------------------------------------------------- toasts

export interface Toast {
  id: number;
  text: string;
  /** ok: it worked. info: worth knowing, nothing is wrong on your side. bad: it failed. */
  tone: 'ok' | 'info' | 'bad';
  action?: { label: string; run: () => void };
}

export const toasts = signal<Toast[]>([]);
let toastSeq = 0;

export function toast(
  text: string,
  options: { tone?: Toast['tone']; action?: Toast['action']; ms?: number } = {}
): number {
  const id = ++toastSeq;
  const item: Toast = {
    id,
    text,
    tone: options.tone ?? 'ok',
    ...(options.action ? { action: options.action } : {})
  };
  toasts.value = [...toasts.value.slice(-2), item];
  setTimeout(() => dismissToast(id), options.ms ?? (options.action ? 6000 : 3600));
  return id;
}

export function dismissToast(id: number): void {
  toasts.value = toasts.value.filter((t) => t.id !== id);
}

/** Say what went wrong, in the server's own (already friendly) words. */
export function explain(error: unknown): string {
  if (error instanceof ApiFailure) return error.message;
  return 'Có trục trặc bất ngờ. Bạn thử lại giúp mình nhé.';
}

function report(error: unknown): void {
  if (error instanceof ApiFailure && error.status === 401) return; // the sign-in page says it
  toast(explain(error), { tone: 'bad' });
}

// ---------------------------------------------------------------- confirm

export interface ConfirmRequest {
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  resolve: (ok: boolean) => void;
}

export const confirmRequest = signal<ConfirmRequest | null>(null);

export function confirm(options: Omit<ConfirmRequest, 'resolve'>): Promise<boolean> {
  return new Promise((resolve) => {
    confirmRequest.value = {
      ...options,
      resolve: (ok) => {
        confirmRequest.value = null;
        resolve(ok);
      }
    };
  });
}

// ---------------------------------------------------------------- session

/** `null` until the first answer from the server. */
export const session = signal<SessionDTO | null>(null);
export const user = computed(() => session.value?.user ?? null);
export const workspaces = computed<WorkspaceDTO[]>(() => session.value?.workspaces ?? []);
export const workspaceId = computed(() => session.value?.currentWorkspaceId ?? null);
export const workspace = computed(
  () => workspaces.value.find((w) => w.id === workspaceId.value) ?? null
);
export const bootError = signal<string | null>(null);

setSignedOutHandler(() => {
  if (session.value?.user) session.value = { ...session.value, user: null };
});

// A hint for the landing page (same origin): it shows "Không gian của bạn"
// instead of "Đăng nhập" without having to ask the server anything.
effect(() => {
  if (session.value) local.set('signed-in', session.value.user ? '1' : '0');
});

export async function boot(): Promise<void> {
  try {
    bootError.value = null;
    session.value = await api.session();
  } catch (error) {
    bootError.value = explain(error);
  }
}

export function acceptSession(next: SessionDTO): void {
  batch(() => {
    resetWorkspaceData();
    session.value = next;
  });
}

export async function signOut(): Promise<void> {
  await flushAll();
  try {
    await api.logout();
  } catch {
    // Signed out locally either way.
  }
  batch(() => {
    resetWorkspaceData();
    if (session.value) {
      session.value = {
        ...session.value,
        user: null,
        workspaces: [],
        currentWorkspaceId: null
      };
    }
  });
  navigate(paths.login, { replace: true });
}

// ---------------------------------------------------------------- data

export const records = signal<RecordSummary[] | null>(null);
export const tasks = signal<TaskDTO[] | null>(null);
export const trend = signal<TrendPoint[] | null>(null);
export const details = signal<Record<string, RecordDetail | undefined>>({});
export const missing = signal<Record<string, true | undefined>>({});
export const loadError = signal<string | null>(null);
export const aiStatus = signal<AiStatusDTO | null>(null);

export type SaveState = 'saved' | 'dirty' | 'saving' | 'error';
export const saveStates = signal<Record<string, SaveState | undefined>>({});

export const openTasks = computed(() => (tasks.value ?? []).filter((t) => !t.done));

function resetWorkspaceData(): void {
  for (const run of Object.values(runs.value)) run?.controller.abort();
  records.value = null;
  tasks.value = null;
  trend.value = null;
  details.value = {};
  missing.value = {};
  runs.value = {};
  saveStates.value = {};
  loadError.value = null;
}

let loadedFor: string | null = null;

/** Load the lists of the current workspace (once per workspace). */
export async function loadWorkspace(force = false): Promise<void> {
  const id = workspaceId.value;
  if (!id || (!force && loadedFor === id && records.value)) return;
  loadedFor = id;
  loadError.value = null;
  try {
    const [list, taskList, overview] = await Promise.all([
      api.records(id),
      api.tasks(id),
      api.overview(id)
    ]);
    if (workspaceId.value !== id) return; // switched away meanwhile
    batch(() => {
      records.value = list;
      tasks.value = taskList;
      trend.value = overview.trend;
    });
  } catch (error) {
    loadedFor = null;
    if (!(error instanceof ApiFailure && error.status === 401))
      loadError.value = explain(error);
  }
}

export async function refreshTrend(): Promise<void> {
  const id = workspaceId.value;
  if (!id) return;
  try {
    const overview = await api.overview(id);
    if (workspaceId.value === id) trend.value = overview.trend;
  } catch {
    // The trend line is a nicety; a stale one is fine.
  }
}

export async function refreshAiStatus(): Promise<void> {
  try {
    aiStatus.value = await api.aiStatus();
  } catch {
    // Keep the last known state.
  }
}

// ---------------------------------------------------------------- workspaces

export async function switchWorkspace(id: string): Promise<void> {
  if (!session.value || id === workspaceId.value) return;
  await flushAll();
  batch(() => {
    resetWorkspaceData();
    session.value = { ...session.value!, currentWorkspaceId: id };
  });
  loadedFor = null;
  navigate(paths.home);
  void api.selectWorkspace(id).catch(() => undefined);
  await loadWorkspace();
}

export async function createWorkspace(name: string): Promise<boolean> {
  try {
    const created = await api.createWorkspace(name);
    await flushAll();
    batch(() => {
      resetWorkspaceData();
      session.value = {
        ...session.value!,
        workspaces: [...workspaces.value, created],
        currentWorkspaceId: created.id
      };
    });
    loadedFor = null;
    navigate(paths.home);
    await loadWorkspace();
    toast(`Đã tạo “${created.name}”.`);
    return true;
  } catch (error) {
    report(error);
    return false;
  }
}

export async function renameWorkspace(id: string, name: string): Promise<boolean> {
  const before = workspaces.value;
  session.value = {
    ...session.value!,
    workspaces: before.map((w) => (w.id === id ? { ...w, name } : w))
  };
  try {
    await api.renameWorkspace(id, name);
    return true;
  } catch (error) {
    session.value = { ...session.value!, workspaces: before };
    report(error);
    return false;
  }
}

export async function deleteWorkspace(id: string): Promise<void> {
  try {
    const result = await api.deleteWorkspace(id);
    batch(() => {
      resetWorkspaceData();
      session.value = {
        ...session.value!,
        workspaces: workspaces.value.filter((w) => w.id !== id),
        currentWorkspaceId: result.currentWorkspaceId
      };
    });
    loadedFor = null;
    navigate(paths.home);
    await loadWorkspace();
    toast('Đã xoá không gian.');
  } catch (error) {
    report(error);
  }
}

// ---------------------------------------------------------------- notes

function summaryOf(detail: RecordDetail): RecordSummary {
  const { record, evaluation } = detail;
  return {
    id: record.id,
    workspaceId: record.workspaceId,
    kind: record.kind,
    title: record.title,
    excerpt: excerpt(record.content),
    pinned: record.pinned,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    score: evaluation?.score ?? null,
    stale: evaluation
      ? evaluation.contentHash !== contentHash(record.title, record.content)
      : false,
    openTasks: detail.tasks.filter((t) => !t.done).length
  };
}

const sortSummaries = (list: RecordSummary[]) =>
  [...list].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt)
  );

/** Put a detail in the cache and keep its row in the list in step with it. */
function putDetail(detail: RecordDetail): void {
  batch(() => {
    details.value = { ...details.value, [detail.record.id]: detail };
    if (records.value && detail.record.workspaceId === workspaceId.value) {
      const summary = summaryOf(detail);
      const others = records.value.filter((r) => r.id !== summary.id);
      records.value = sortSummaries([...others, summary]);
    }
  });
}

function patchDetail(id: string, change: (detail: RecordDetail) => RecordDetail): void {
  const current = details.value[id];
  if (current) putDetail(change(current));
}

export async function openRecord(id: string): Promise<void> {
  if (details.value[id] || missing.value[id]) return;
  try {
    const detail = await api.record(id);
    // A link into another workspace quietly brings that workspace forward.
    if (session.value && detail.record.workspaceId !== workspaceId.value) {
      batch(() => {
        resetWorkspaceData();
        session.value = { ...session.value!, currentWorkspaceId: detail.record.workspaceId };
      });
      loadedFor = null;
      void api.selectWorkspace(detail.record.workspaceId).catch(() => undefined);
      void loadWorkspace();
    }
    putDetail(detail);
  } catch (error) {
    if (error instanceof ApiFailure && error.status === 404) {
      missing.value = { ...missing.value, [id]: true };
    } else {
      report(error);
    }
  }
}

export const creating = signal(false);

export async function createRecord(
  kind: KindId,
  input: { title?: string; content?: string } = {},
  options: { review?: boolean } = {}
): Promise<void> {
  const id = workspaceId.value;
  if (!id || creating.value) return;
  creating.value = true;
  try {
    const detail = await api.createRecord(id, { kind, ...input });
    putDetail(detail);
    navigate(paths.record(detail.record.id));
    if (options.review) void startReview(detail.record.id, { scope: 'full' });
  } catch (error) {
    report(error);
  } finally {
    creating.value = false;
  }
}

// --- autosave: edits land locally at once and are sent after a short pause

type RecordPatch = Partial<Pick<RecordDTO, 'kind' | 'title' | 'content'>>;
const pending = new Map<string, { patch: RecordPatch; timer: number }>();
const inFlight = new Map<string, Promise<void>>();

function setSaveState(id: string, state: SaveState): void {
  saveStates.value = { ...saveStates.value, [id]: state };
}

export function editRecord(id: string, patch: RecordPatch): void {
  const now = new Date().toISOString();
  patchDetail(id, (d) => ({ ...d, record: { ...d.record, ...patch, updatedAt: now } }));
  const queued = pending.get(id);
  if (queued) clearTimeout(queued.timer);
  pending.set(id, {
    patch: { ...queued?.patch, ...patch },
    timer: window.setTimeout(() => void flushRecord(id), 700)
  });
  setSaveState(id, 'dirty');
}

export async function flushRecord(id: string): Promise<void> {
  // Never let two saves of the same note overlap: the later text must win.
  await inFlight.get(id);
  const queued = pending.get(id);
  if (!queued) return;
  clearTimeout(queued.timer);
  pending.delete(id);
  setSaveState(id, 'saving');
  const run = (async () => {
    try {
      const saved = await api.updateRecord(id, queued.patch);
      // Keep whatever was typed while the request was in the air.
      if (!pending.has(id)) {
        patchDetail(id, (d) => ({
          ...d,
          record: { ...d.record, updatedAt: saved.updatedAt }
        }));
        setSaveState(id, 'saved');
      }
    } catch (error) {
      // Put the unsent text back in the queue so a retry sends all of it.
      const later = pending.get(id);
      if (later) clearTimeout(later.timer);
      pending.set(id, { patch: { ...queued.patch, ...later?.patch }, timer: 0 });
      setSaveState(id, 'error');
      if (!(error instanceof ApiFailure && error.status === 401)) {
        toast(`Chưa lưu được ghi chép. ${explain(error)}`, {
          tone: 'bad',
          action: { label: 'Lưu lại', run: () => void flushRecord(id) }
        });
      }
    }
  })();
  inFlight.set(id, run);
  await run;
  inFlight.delete(id);
}

export async function flushAll(): Promise<void> {
  await Promise.all([...pending.keys()].map((id) => flushRecord(id)));
}

export function hasUnsavedWork(): boolean {
  return pending.size > 0 || inFlight.size > 0;
}

export async function togglePin(id: string): Promise<void> {
  const summary = records.value?.find((r) => r.id === id);
  const pinned = !(details.value[id]?.record.pinned ?? summary?.pinned ?? false);
  const apply = (value: boolean) =>
    batch(() => {
      patchDetail(id, (d) => ({ ...d, record: { ...d.record, pinned: value } }));
      if (records.value) {
        records.value = sortSummaries(
          records.value.map((r) => (r.id === id ? { ...r, pinned: value } : r))
        );
      }
    });
  apply(pinned);
  try {
    await api.updateRecord(id, { pinned });
  } catch (error) {
    apply(!pinned);
    report(error);
  }
}

// --- delete with a grace period: the row goes at once, the request waits

const doomed = new Map<string, { timer: number; summary: RecordSummary | undefined }>();

export function removeRecord(id: string): void {
  const summary = records.value?.find((r) => r.id === id);
  const title = summary?.title || details.value[id]?.record.title || 'Ghi chép';
  stopReview(id);
  const queued = pending.get(id);
  if (queued) clearTimeout(queued.timer);
  pending.delete(id);
  batch(() => {
    if (records.value) records.value = records.value.filter((r) => r.id !== id);
    if (tasks.value) tasks.value = tasks.value.filter((t) => t.recordId !== id);
  });
  const timer = window.setTimeout(() => void commitDelete(id), 5200);
  doomed.set(id, { timer, summary });
  toast(`Đã xoá “${excerpt(title, 36)}”.`, {
    ms: 5000,
    action: { label: 'Hoàn tác', run: () => void undoDelete(id) }
  });
}

async function commitDelete(id: string, keepalive = false): Promise<void> {
  const entry = doomed.get(id);
  if (!entry) return;
  clearTimeout(entry.timer);
  doomed.delete(id);
  try {
    await api.deleteRecord(id, { keepalive });
    const { [id]: _gone, ...rest } = details.value;
    details.value = rest;
  } catch (error) {
    if (entry.summary && records.value) {
      records.value = sortSummaries([...records.value, entry.summary]);
    }
    report(error);
  }
}

async function undoDelete(id: string): Promise<void> {
  const entry = doomed.get(id);
  if (!entry) return;
  clearTimeout(entry.timer);
  doomed.delete(id);
  if (entry.summary && records.value) {
    records.value = sortSummaries([...records.value, entry.summary]);
  }
  const id2 = workspaceId.value;
  if (id2) {
    try {
      tasks.value = await api.tasks(id2);
    } catch {
      // The task list refreshes on the next load.
    }
  }
}

/** Closing the tab must not cancel a delete the person already asked for. */
addEventListener('pagehide', () => {
  for (const id of [...doomed.keys()]) void commitDelete(id, true);
  for (const [id, queued] of pending) {
    clearTimeout(queued.timer);
    void fetch(`${import.meta.env.BASE_URL}api/records/${id}`, {
      method: 'PATCH',
      credentials: 'same-origin',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(queued.patch)
    }).catch(() => undefined);
  }
});

// ---------------------------------------------------------------- tasks

function setTasksOf(recordId: string, change: (list: TaskDTO[]) => TaskDTO[]): void {
  batch(() => {
    const detail = details.value[recordId];
    if (detail) putDetail({ ...detail, tasks: change(detail.tasks) });
    if (tasks.value) {
      const own = change(tasks.value.filter((t) => t.recordId === recordId));
      const record = detail?.record;
      const summary = records.value?.find((r) => r.id === recordId);
      const labelled = own.map((t) => ({
        ...t,
        recordTitle: t.recordTitle ?? record?.title ?? summary?.title ?? '',
        recordKind: t.recordKind ?? record?.kind ?? summary?.kind
      })) as TaskDTO[];
      tasks.value = [...labelled, ...tasks.value.filter((t) => t.recordId !== recordId)];
    }
    // Keep the open-task count on the list row right even without a cached detail.
    if (!detail && records.value) {
      const open = (tasks.value ?? []).filter((t) => t.recordId === recordId && !t.done).length;
      records.value = records.value.map((r) =>
        r.id === recordId ? { ...r, openTasks: open } : r
      );
    }
  });
}

let tempSeq = 0;

export async function addTask(recordId: string, text: string): Promise<void> {
  const clean = text.trim().slice(0, LIMITS.task);
  if (!clean) return;
  const tempId = `tmp_${++tempSeq}`;
  const temp: TaskDTO = {
    id: tempId,
    recordId,
    text: clean,
    done: false,
    doneAt: null,
    source: 'manual',
    createdAt: new Date().toISOString()
  };
  setTasksOf(recordId, (list) => [...list, temp]);
  try {
    const { task } = await api.addTask(recordId, clean);
    setTasksOf(recordId, (list) => list.map((t) => (t.id === tempId ? { ...t, ...task } : t)));
  } catch (error) {
    setTasksOf(recordId, (list) => list.filter((t) => t.id !== tempId));
    report(error);
  }
}

export async function toggleTask(task: TaskDTO): Promise<void> {
  if (task.id.startsWith('tmp_')) return;
  const done = !task.done;
  const apply = (value: boolean) =>
    setTasksOf(task.recordId, (list) =>
      list.map((t) =>
        t.id === task.id
          ? { ...t, done: value, doneAt: value ? new Date().toISOString() : null }
          : t
      )
    );
  apply(done);
  try {
    await api.updateTask(task.id, { done });
  } catch (error) {
    apply(!done);
    report(error);
  }
}

export async function removeTask(task: TaskDTO): Promise<void> {
  if (task.id.startsWith('tmp_')) return;
  let snapshot: TaskDTO[] = [];
  setTasksOf(task.recordId, (list) => {
    snapshot = list;
    return list.filter((t) => t.id !== task.id);
  });
  // The suggestion it came from becomes available again.
  patchDetail(task.recordId, (d) =>
    d.evaluation
      ? {
          ...d,
          evaluation: {
            ...d.evaluation,
            nextSteps: d.evaluation.nextSteps.map((s) =>
              s.taskId === task.id ? { ...s, taskId: null } : s
            )
          }
        }
      : d
  );
  try {
    await api.deleteTask(task.id);
  } catch (error) {
    setTasksOf(task.recordId, () => snapshot);
    report(error);
  }
}

/** Turn one suggested next step into a task on the note. */
export async function adoptStep(recordId: string, stepId: string): Promise<void> {
  const detail = details.value[recordId];
  const evaluation = detail?.evaluation;
  const step = evaluation?.nextSteps.find((s) => s.id === stepId);
  if (!detail || !evaluation || !step || step.taskId) return;
  const tempId = `tmp_${++tempSeq}`;
  const markStep = (taskId: string | null) =>
    patchDetail(recordId, (d) =>
      d.evaluation
        ? {
            ...d,
            evaluation: {
              ...d.evaluation,
              nextSteps: d.evaluation.nextSteps.map((s) =>
                s.id === stepId ? { ...s, taskId } : s
              )
            }
          }
        : d
    );
  batch(() => {
    markStep(tempId);
    setTasksOf(recordId, (list) => [
      ...list,
      {
        id: tempId,
        recordId,
        text: step.text,
        done: false,
        doneAt: null,
        source: 'ai',
        createdAt: new Date().toISOString()
      }
    ]);
  });
  try {
    const { task } = await api.adoptStep(recordId, evaluation.id, stepId);
    batch(() => {
      markStep(task.id);
      setTasksOf(recordId, (list) =>
        list.map((t) => (t.id === tempId ? { ...t, ...task } : t))
      );
    });
  } catch (error) {
    batch(() => {
      markStep(null);
      setTasksOf(recordId, (list) => list.filter((t) => t.id !== tempId));
    });
    report(error);
  }
}

export async function adoptAllSteps(recordId: string): Promise<void> {
  const steps = details.value[recordId]?.evaluation?.nextSteps.filter((s) => !s.taskId) ?? [];
  for (const step of steps) await adoptStep(recordId, step.id);
  if (steps.length) toast(`Đã thêm ${steps.length} việc vào danh sách.`);
}

// ---------------------------------------------------------------- reviews

export interface ReviewRun {
  request: ReviewRequest;
  stage: EvalStage;
  partial: PartialEvaluation | null;
  /** Seconds the gateway is waiting before trying again, while it waits. */
  waiting: number | null;
  error: ApiError | null;
  controller: AbortController;
}

export const runs = signal<Record<string, ReviewRun | undefined>>({});

function setRun(recordId: string, change: (run: ReviewRun) => ReviewRun): void {
  const run = runs.value[recordId];
  if (run) runs.value = { ...runs.value, [recordId]: change(run) };
}

export function clearRun(recordId: string): void {
  const { [recordId]: _run, ...rest } = runs.value;
  runs.value = rest;
}

export function stopReview(recordId: string): void {
  const run = runs.value[recordId];
  if (!run) return;
  run.controller.abort();
  clearRun(recordId);
}

export async function startReview(recordId: string, request: ReviewRequest): Promise<void> {
  const existing = runs.value[recordId];
  if (existing && !existing.error) return; // already running
  const controller = new AbortController();
  runs.value = {
    ...runs.value,
    [recordId]: {
      request,
      stage: 'reading',
      partial: null,
      waiting: null,
      error: null,
      controller
    }
  };
  // The server must review exactly what is on screen.
  await flushRecord(recordId);
  if (controller.signal.aborted) return;

  await streamReview(
    recordId,
    request,
    (event) => {
      if (controller.signal.aborted) return;
      switch (event.type) {
        case 'stage':
          setRun(recordId, (run) => ({ ...run, stage: event.stage, waiting: null }));
          break;
        case 'partial':
          setRun(recordId, (run) => ({ ...run, partial: event.data, waiting: null }));
          break;
        case 'waiting':
          setRun(recordId, (run) => ({ ...run, waiting: event.seconds }));
          break;
        case 'done':
          batch(() => {
            patchDetail(recordId, (d) => ({
              ...d,
              evaluation: event.evaluation,
              history: event.history
            }));
            clearRun(recordId);
          });
          void refreshAiStatus();
          void refreshTrend();
          break;
        case 'error':
          setRun(recordId, (run) => ({ ...run, error: event.error, waiting: null }));
          void refreshAiStatus();
          break;
      }
    },
    controller.signal
  );
}

export const applying = signal<string | null>(null);

/** Swap the quoted passage for the suggested one. The old text is kept. */
export async function applyRewrite(recordId: string, rewriteId: string): Promise<void> {
  const evaluation = details.value[recordId]?.evaluation;
  if (!evaluation || applying.value) return;
  applying.value = rewriteId;
  try {
    await flushRecord(recordId);
    const result = await api.applyRewrite(evaluation.id, rewriteId);
    patchDetail(recordId, (d) => ({
      ...d,
      record: result.record,
      evaluation: result.evaluation,
      revisions: [result.revision, ...d.revisions]
    }));
    setSaveState(recordId, 'saved');
    toast('Đã thay câu này trong ghi chép.', {
      action: {
        label: 'Hoàn tác',
        run: () => void restoreRevision(recordId, result.revision.id)
      }
    });
  } catch (error) {
    report(error);
  } finally {
    applying.value = null;
  }
}

export async function restoreRevision(recordId: string, revisionId: string): Promise<void> {
  try {
    await flushRecord(recordId);
    const detail = await api.restoreRevision(recordId, revisionId);
    putDetail(detail);
    setSaveState(recordId, 'saved');
    toast('Đã đưa ghi chép về bản trước đó.');
  } catch (error) {
    report(error);
  }
}

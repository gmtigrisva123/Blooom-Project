/**
 * The wire contract between the workspace (browser) and the API. Every
 * response body and every stream event is one of these shapes; neither side
 * defines its own copy.
 */
import type { KindId } from './kinds.js';

export type OAuthProviderId = 'google' | 'github';

export interface UserDTO {
  id: string;
  email: string;
  name: string;
  /** False for an account created through OAuth that never set a password. */
  hasPassword: boolean;
  createdAt: string;
}

export interface WorkspaceDTO {
  id: string;
  name: string;
  createdAt: string;
}

export interface SessionDTO {
  user: UserDTO | null;
  workspaces: WorkspaceDTO[];
  currentWorkspaceId: string | null;
  /** Sign-in providers the operator has configured. */
  providers: OAuthProviderId[];
}

/** A password reset link that can still be used, and the account it is for. */
export interface ResetLinkDTO {
  email: string;
}

export interface RecordDTO {
  id: string;
  workspaceId: string;
  kind: KindId;
  title: string;
  content: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RecordSummary {
  id: string;
  workspaceId: string;
  kind: KindId;
  title: string;
  excerpt: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  /** Latest "Độ sáng tỏ", or null when the note has never been reviewed. */
  score: number | null;
  /** True when the note changed after its latest review. */
  stale: boolean;
  openTasks: number;
}

export interface TaskDTO {
  id: string;
  recordId: string;
  text: string;
  done: boolean;
  doneAt: string | null;
  source: 'ai' | 'manual';
  createdAt: string;
  /** Present on workspace-wide task lists. */
  recordTitle?: string;
  recordKind?: KindId;
}

export interface CriterionResult {
  id: string;
  score: number;
  /** One sentence: why this score. */
  note: string;
  /** Fingerprint of the note this criterion was weighed against. */
  hash: string;
}

export interface NextStep {
  id: string;
  text: string;
  /** Set once the step has been added to the note's to-do list. */
  taskId: string | null;
}

export interface Rewrite {
  id: string;
  /** A passage quoted from the note, verbatim. */
  before: string;
  after: string;
  reason: string;
  appliedAt: string | null;
  /** The saved copy of the note from just before this rewrite was applied. */
  revisionId: string | null;
}

export type EvaluationScope = 'full' | 'criterion';

export interface EvaluationDTO {
  id: string;
  recordId: string;
  scope: EvaluationScope;
  /** Criterion id when scope is 'criterion'. */
  focus: string | null;
  contentHash: string;
  score: number;
  summary: string;
  criteria: CriterionResult[];
  strengths: string[];
  gaps: string[];
  nextSteps: NextStep[];
  rewrites: Rewrite[];
  createdAt: string;
}

/** What has arrived so far while an evaluation is still streaming. */
export interface PartialEvaluation {
  criteria: { id: string; score: number | null; note: string }[];
  summary: string;
  strengths: string[];
  gaps: string[];
  nextSteps: string[];
  rewrites: { before: string; after: string; reason: string }[];
}

export interface EvaluationPoint {
  id: string;
  score: number;
  scope: EvaluationScope;
  createdAt: string;
}

export interface RevisionMeta {
  id: string;
  reason: 'ai-rewrite' | 'restore';
  createdAt: string;
}

export interface RevisionDTO extends RevisionMeta {
  title: string;
  content: string;
}

export interface RecordDetail {
  record: RecordDTO;
  tasks: TaskDTO[];
  evaluation: EvaluationDTO | null;
  /** Oldest first, for the trend line. */
  history: EvaluationPoint[];
  /** Newest first. */
  revisions: RevisionMeta[];
}

export interface TrendPoint {
  recordId: string;
  recordTitle: string;
  score: number;
  createdAt: string;
}

export interface OverviewDTO {
  recent: RecordSummary[];
  tasks: TaskDTO[];
  /** Oldest first. */
  trend: TrendPoint[];
  counts: { records: number; openTasks: number; doneTasks: number; reviews: number };
}

export interface UsageDTO {
  /** Reviews completed in the current calendar month. */
  monthReviews: number;
  totalReviews: number;
  /** Last 14 days, oldest first. */
  daily: { date: string; count: number }[];
  hourly: { used: number; limit: number };
}

/**
 * - ready: reviews can run now
 * - busy: reviews run, but the free model pool is under load and may be slow
 * - paused: every provider is resting; try again at `retryAt`
 * - off: the operator has not connected an AI gateway
 */
export type AiState = 'ready' | 'busy' | 'paused' | 'off';

export interface AiStatusDTO {
  state: AiState;
  retryAt: string | null;
}

export type EvalStage = 'reading' | 'weighing' | 'writing';

export type EvalEvent =
  | { type: 'stage'; stage: EvalStage }
  | { type: 'partial'; data: PartialEvaluation }
  /** The gateway is switching model or waiting out a limit; nothing is lost. */
  | { type: 'waiting'; seconds: number }
  | { type: 'done'; evaluation: EvaluationDTO; history: EvaluationPoint[] }
  | { type: 'error'; error: ApiError };

export interface ApiError {
  /** Stable machine-readable code, e.g. 'invalid_credentials'. */
  code: string;
  /** Plain Vietnamese, ready to show. */
  message: string;
  /** Per-field messages for forms. */
  fields?: Record<string, string>;
  retryAt?: string;
}

export interface ApiErrorBody {
  error: ApiError;
}

export interface ApplyRewriteResult {
  record: RecordDTO;
  evaluation: EvaluationDTO;
  revision: RevisionMeta;
}

export interface AccountExport {
  exportedAt: string;
  user: UserDTO;
  workspaces: (WorkspaceDTO & {
    records: (RecordDTO & {
      tasks: TaskDTO[];
      evaluations: EvaluationDTO[];
    })[];
  })[];
}

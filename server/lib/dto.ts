/** Database rows → the shapes promised in shared/types.ts. */
import { excerpt } from '../../shared/text.js';
import type {
  EvaluationDTO,
  EvaluationPoint,
  RecordDTO,
  RecordSummary,
  RevisionMeta,
  TaskDTO,
  UserDTO,
  WorkspaceDTO
} from '../../shared/types.js';
import type {
  EvaluationRow,
  RecordRow,
  RevisionRow,
  TaskRow,
  UserRow,
  WorkspaceRow
} from '../db/schema.js';

export const toUser = (row: UserRow): UserDTO => ({
  id: row.id,
  email: row.email,
  name: row.name,
  hasPassword: row.passwordHash !== null,
  createdAt: row.createdAt.toISOString()
});

export const toWorkspace = (row: WorkspaceRow): WorkspaceDTO => ({
  id: row.id,
  name: row.name,
  createdAt: row.createdAt.toISOString()
});

export const toRecord = (row: RecordRow): RecordDTO => ({
  id: row.id,
  workspaceId: row.workspaceId,
  kind: row.kind,
  title: row.title,
  content: row.content,
  pinned: row.pinned,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString()
});

export const toSummary = (
  row: RecordRow,
  extra: { score: number | null; reviewedHash: string | null; openTasks: number }
): RecordSummary => ({
  id: row.id,
  workspaceId: row.workspaceId,
  kind: row.kind,
  title: row.title,
  excerpt: excerpt(row.content),
  pinned: row.pinned,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
  score: extra.score,
  stale: extra.reviewedHash !== null && extra.reviewedHash !== row.contentHash,
  openTasks: extra.openTasks
});

export const toTask = (
  row: TaskRow,
  record?: { title: string; kind: RecordRow['kind'] }
): TaskDTO => ({
  id: row.id,
  recordId: row.recordId,
  text: row.text,
  done: row.done,
  doneAt: row.doneAt?.toISOString() ?? null,
  source: row.source,
  createdAt: row.createdAt.toISOString(),
  ...(record ? { recordTitle: record.title, recordKind: record.kind } : {})
});

export const toEvaluation = (row: EvaluationRow): EvaluationDTO => ({
  id: row.id,
  recordId: row.recordId,
  scope: row.scope,
  focus: row.focus,
  contentHash: row.contentHash,
  score: row.score,
  summary: row.summary,
  criteria: row.criteria,
  strengths: row.strengths,
  gaps: row.gaps,
  nextSteps: row.nextSteps,
  rewrites: row.rewrites,
  createdAt: row.createdAt.toISOString()
});

export const toPoint = (
  row: Pick<EvaluationRow, 'id' | 'score' | 'scope' | 'createdAt'>
): EvaluationPoint => ({
  id: row.id,
  score: row.score,
  scope: row.scope,
  createdAt: row.createdAt.toISOString()
});

export const toRevisionMeta = (
  row: Pick<RevisionRow, 'id' | 'reason' | 'createdAt'>
): RevisionMeta => ({
  id: row.id,
  reason: row.reason,
  createdAt: row.createdAt.toISOString()
});

/**
 * From whatever the model wrote to a review the interface can trust.
 *
 * Free models are uneven: one returns clean JSON, another wraps it in prose,
 * invents a fifth criterion, or "quotes" a sentence the note never had.
 * Nothing reaches the database or the screen without passing through here:
 * unknown criteria are dropped, scores are clamped, lists are capped, and a
 * suggested rewrite survives only if its "before" really occurs in the note.
 */
import { kindOf, type KindId } from '../../shared/kinds.js';
import { clampScore, overallScore } from '../../shared/score.js';
import { locatePassage } from '../../shared/text.js';
import type {
  CriterionResult,
  NextStep,
  PartialEvaluation,
  Rewrite
} from '../../shared/types.js';
import { newId } from '../lib/ids.js';

const MAX = { note: 260, summary: 420, item: 240, step: 220, passage: 900, reason: 160 };
const CAP = { strengths: 3, gaps: 3, nextSteps: 4, rewrites: 2 };

export class InvalidModelOutput extends Error {
  constructor(reason: string) {
    super(`Model output rejected: ${reason}`);
    this.name = 'InvalidModelOutput';
  }
}

function asText(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  const text = value
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:[-•*]\s+|\d{1,2}[.)]\s+)/, ''); // "- " and "1. " list markers
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function asList(value: unknown, max: number, cap: number): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    // Some models answer [{"text": "..."}] instead of ["..."].
    const raw =
      item && typeof item === 'object' ? ((item as Record<string, unknown>).text ?? '') : item;
    const text = asText(raw, max);
    const key = text.toLowerCase();
    if (!text || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= cap) break;
  }
  return out;
}

function field(source: unknown, ...keys: string[]): unknown {
  if (!source || typeof source !== 'object') return undefined;
  const object = source as Record<string, unknown>;
  for (const key of keys) if (key in object) return object[key];
  return undefined;
}

/** What can be shown while the answer is still arriving. Never throws. */
export function readPartial(raw: unknown, kind: KindId): PartialEvaluation {
  const known = kindOf(kind).criteria;
  const rows = field(raw, 'criteria');
  const criteria: PartialEvaluation['criteria'] = [];
  if (Array.isArray(rows)) {
    for (const row of rows) {
      const id = field(row, 'id');
      if (typeof id !== 'string' || !known.some((c) => c.id === id)) continue;
      if (criteria.some((c) => c.id === id)) continue;
      criteria.push({
        id,
        score: clampScore(field(row, 'score')),
        note: asText(field(row, 'note'), MAX.note)
      });
    }
  }
  const rewrites: PartialEvaluation['rewrites'] = [];
  const suggested = field(raw, 'rewrites');
  if (Array.isArray(suggested)) {
    for (const item of suggested.slice(0, CAP.rewrites)) {
      const before =
        typeof field(item, 'before') === 'string' ? String(field(item, 'before')) : '';
      const after =
        typeof field(item, 'after') === 'string' ? String(field(item, 'after')) : '';
      if (!before.trim()) continue;
      rewrites.push({
        before: before.trim(),
        after: after.trim(),
        reason: asText(field(item, 'reason'), MAX.reason)
      });
    }
  }
  return {
    criteria,
    summary: asText(field(raw, 'summary'), MAX.summary),
    strengths: asList(field(raw, 'strengths'), MAX.item, CAP.strengths),
    gaps: asList(field(raw, 'gaps'), MAX.item, CAP.gaps),
    nextSteps: asList(field(raw, 'next_steps', 'nextSteps'), MAX.step, CAP.nextSteps),
    rewrites
  };
}

export interface FinalReview {
  score: number;
  summary: string;
  criteria: CriterionResult[];
  strengths: string[];
  gaps: string[];
  nextSteps: NextStep[];
  rewrites: Rewrite[];
}

/**
 * The finished review, or InvalidModelOutput if the answer is not usable
 * (a missing criterion, no summary, nothing to do next).
 */
export function finalizeReview(
  raw: unknown,
  input: { kind: KindId; content: string; hash: string }
): FinalReview {
  const partial = readPartial(raw, input.kind);
  const criteria: CriterionResult[] = [];
  for (const criterion of kindOf(input.kind).criteria) {
    const found = partial.criteria.find((c) => c.id === criterion.id);
    if (!found || found.score === null) {
      throw new InvalidModelOutput(`criterion "${criterion.id}" is missing or has no score`);
    }
    criteria.push({ id: criterion.id, score: found.score, note: found.note, hash: input.hash });
  }
  if (!partial.summary) throw new InvalidModelOutput('summary is empty');
  if (partial.nextSteps.length === 0) throw new InvalidModelOutput('no next steps');

  const rewrites: Rewrite[] = [];
  for (const candidate of partial.rewrites) {
    const located = locatePassage(input.content, candidate.before);
    const after = candidate.after.trim();
    if (!located || !after || after === located.text) continue;
    if (located.text.length > MAX.passage || after.length > MAX.passage) continue;
    // Two suggestions for the same sentence cannot both be applied.
    if (rewrites.some((r) => r.before === located.text)) continue;
    rewrites.push({
      id: newId('rw'),
      before: located.text,
      after,
      reason: candidate.reason,
      appliedAt: null,
      revisionId: null
    });
  }

  return {
    score: overallScore(criteria.map((c) => c.score)),
    summary: partial.summary,
    criteria,
    strengths: partial.strengths,
    gaps: partial.gaps,
    nextSteps: partial.nextSteps.map((text) => ({ id: newId('step'), text, taskId: null })),
    rewrites
  };
}

export interface FinalRecheck {
  score: number;
  note: string;
  steps: string[];
}

export function readPartialRecheck(raw: unknown): { score: number | null; note: string } {
  return { score: clampScore(field(raw, 'score')), note: asText(field(raw, 'note'), MAX.note) };
}

export function finalizeRecheck(raw: unknown): FinalRecheck {
  const score = clampScore(field(raw, 'score'));
  const note = asText(field(raw, 'note'), MAX.note);
  if (score === null) throw new InvalidModelOutput('score is missing');
  if (!note) throw new InvalidModelOutput('note is empty');
  return { score, note, steps: asList(field(raw, 'steps', 'next_steps'), MAX.step, 2) };
}

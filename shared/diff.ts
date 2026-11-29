/**
 * Word-level before/after comparison for the "So sánh trước / sau" view.
 *
 * Edits to a note are almost always local (one sentence rewritten), so the
 * common head and tail are peeled off first and only the middle goes through
 * a longest-common-subsequence table. A middle too large to table cheaply is
 * shown as one replaced block instead of freezing the page.
 */

export type DiffOp = 'same' | 'del' | 'add';

export interface DiffPart {
  op: DiffOp;
  text: string;
}

const MAX_CELLS = 2_000_000;

/** Words, runs of whitespace and single punctuation marks. */
export function tokenize(text: string): string[] {
  return text.match(/\s+|[\p{L}\p{N}\p{M}_]+|[^\s\p{L}\p{N}\p{M}_]/gu) ?? [];
}

function push(parts: DiffPart[], op: DiffOp, text: string): void {
  if (!text) return;
  const last = parts[parts.length - 1];
  if (last && last.op === op) last.text += text;
  else parts.push({ op, text });
}

export function diffWords(before: string, after: string): DiffPart[] {
  if (before === after) return before ? [{ op: 'same', text: before }] : [];
  const a = tokenize(before);
  const b = tokenize(after);

  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    a[a.length - 1 - tail] === b[b.length - 1 - tail]
  ) {
    tail++;
  }

  const midA = a.slice(head, a.length - tail);
  const midB = b.slice(head, b.length - tail);
  const parts: DiffPart[] = [];
  push(parts, 'same', a.slice(0, head).join(''));

  const n = midA.length;
  const m = midB.length;
  if (!n || !m || n * m > MAX_CELLS) {
    push(parts, 'del', midA.join(''));
    push(parts, 'add', midB.join(''));
  } else {
    // lcs[i][j] = length of the LCS of midA[i..] and midB[j..], flattened.
    const width = m + 1;
    const lcs = new Uint32Array((n + 1) * width);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        lcs[i * width + j] =
          midA[i] === midB[j]
            ? lcs[(i + 1) * width + j + 1]! + 1
            : Math.max(lcs[(i + 1) * width + j]!, lcs[i * width + j + 1]!);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (midA[i] === midB[j]) {
        push(parts, 'same', midA[i]!);
        i++;
        j++;
      } else if (lcs[(i + 1) * width + j]! >= lcs[i * width + j + 1]!) {
        push(parts, 'del', midA[i]!);
        i++;
      } else {
        push(parts, 'add', midB[j]!);
        j++;
      }
    }
    push(parts, 'del', midA.slice(i).join(''));
    push(parts, 'add', midB.slice(j).join(''));
  }

  push(parts, 'same', a.slice(a.length - tail).join(''));
  return tidy(parts);
}

/**
 * A lone space kept between two changed words reads as confetti
 * ("~~a~~ ~~b~~"). Fold whitespace-only "same" parts into their changed
 * neighbours so each rewrite shows as one removed run and one added run.
 */
function tidy(parts: DiffPart[]): DiffPart[] {
  const out: DiffPart[] = [];
  for (let k = 0; k < parts.length; k++) {
    const part = parts[k]!;
    const prev = parts[k - 1];
    const next = parts[k + 1];
    const bridgesTwoChanges =
      part.op === 'same' &&
      /^[ \t]+$/.test(part.text) &&
      prev !== undefined &&
      prev.op !== 'same' &&
      next !== undefined &&
      next.op !== 'same';
    // The space exists in both versions, so it joins both sides of the change.
    if (bridgesTwoChanges)
      out.push({ op: 'del', text: part.text }, { op: 'add', text: part.text });
    else out.push(part);
  }
  return regroup(out);
}

/** Within one run of changes, show everything removed, then everything added. */
function regroup(parts: DiffPart[]): DiffPart[] {
  const out: DiffPart[] = [];
  let del = '';
  let add = '';
  const flush = () => {
    if (del) out.push({ op: 'del', text: del });
    if (add) out.push({ op: 'add', text: add });
    del = '';
    add = '';
  };
  for (const part of parts) {
    if (part.op === 'same') {
      flush();
      out.push(part);
    } else if (part.op === 'del') del += part.text;
    else add += part.text;
  }
  flush();
  return out;
}

/** Counts for the summary line under a comparison. */
export function diffStats(parts: readonly DiffPart[]): { added: number; removed: number } {
  const words = (text: string) => (text.match(/[\p{L}\p{N}\p{M}_]+/gu) ?? []).length;
  let added = 0;
  let removed = 0;
  for (const part of parts) {
    if (part.op === 'add') added += words(part.text);
    else if (part.op === 'del') removed += words(part.text);
  }
  return { added, removed };
}

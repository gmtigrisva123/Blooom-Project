/**
 * Small text helpers shared by the browser and the server. Both sides must
 * agree byte for byte on what "the same note" means (see contentHash), so the
 * rules live in one place.
 */

/** Line endings and trailing blanks never count as an edit. */
export function normalizeText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

/**
 * A short fingerprint of a note (title + body). An evaluation stores the
 * fingerprint of what it read; when the note's fingerprint moves on, the
 * interface knows the evaluation is talking about an older draft.
 * FNV-1a, 32 bit: synchronous, identical in every runtime, and collisions
 * only cost a missed "you have edited this" hint.
 */
export function contentHash(title: string, content: string): string {
  const text = `${normalizeText(title)}\n␞\n${normalizeText(content)}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** First words of a note for lists, cut on a word boundary. */
export function excerpt(content: string, max = 140): string {
  const flat = content.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[.,;:!?…-]+$/, '')}…`;
}

/** A title for a note that has none yet, taken from its first line. */
export function titleFrom(content: string, max = 60): string {
  const first = normalizeText(content).split('\n')[0] ?? '';
  const sentence = first.split(/(?<=[.!?…])\s/)[0] ?? first;
  return excerpt(sentence.replace(/[.!…]+$/, ''), max);
}

/**
 * Find `needle` in `haystack` the way a person would: exact first, then
 * ignoring differences in whitespace and typographic quotes. Returns the
 * exact slice of `haystack` that matched, so it can be replaced in place.
 */
export function locatePassage(
  haystack: string,
  needle: string
): { start: number; end: number; text: string } | null {
  const wanted = needle.trim();
  if (!wanted) return null;
  const exact = haystack.indexOf(wanted);
  if (exact >= 0) return { start: exact, end: exact + wanted.length, text: wanted };

  const fold = (ch: string) =>
    ch === '“' || ch === '”' ? '"' : ch === '‘' || ch === '’' ? "'" : ch;
  const isSpace = (ch: string) => /\s/.test(ch);

  // Collapse both strings to single-spaced, quote-folded text while keeping a
  // map from each collapsed character back to its position in the original.
  const collapse = (text: string) => {
    let out = '';
    const map: number[] = [];
    let pendingSpace = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]!;
      if (isSpace(ch)) {
        pendingSpace = out.length > 0;
        continue;
      }
      if (pendingSpace) {
        out += ' ';
        map.push(i - 1);
        pendingSpace = false;
      }
      out += fold(ch);
      map.push(i);
    }
    return { out, map };
  };

  const hay = collapse(haystack);
  const want = collapse(wanted).out;
  if (!want) return null;
  const at = hay.out.indexOf(want);
  if (at < 0) return null;
  const start = hay.map[at]!;
  const end = hay.map[at + want.length - 1]! + 1;
  return { start, end, text: haystack.slice(start, end) };
}

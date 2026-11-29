/**
 * Reading JSON while it is still being written.
 *
 * A review arrives as one JSON object, a few characters at a time. To fill
 * the diagnostic cards as the text streams in, each prefix has to be read as
 * "the object so far": strings may stop mid-word, the last array may be
 * half-built. `parsePartialJson` returns everything that can already be
 * trusted and silently leaves out what cannot (a key with no value yet, a
 * number that might still gain a digit).
 *
 * It is also forgiving of what free models do around JSON: reasoning in
 * <think> tags, Markdown fences, a sentence before the opening brace.
 */

const NOTHING = Symbol('nothing');
type Parsed = unknown | typeof NOTHING;

/** Cut a model's raw reply down to where its JSON object begins. */
export function jsonCandidate(raw: string): string {
  let text = raw;
  // Reasoning models think out loud first. Drop finished thoughts; while a
  // thought is still open there is no answer yet.
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '');
  const open = text.search(/<think>/i);
  if (open >= 0) text = text.slice(0, open);
  const brace = text.indexOf('{');
  return brace >= 0 ? text.slice(brace) : '';
}

export function parsePartialJson(text: string): unknown {
  let i = 0;
  const end = text.length;

  const skipSpace = () => {
    while (i < end && /\s/.test(text[i]!)) i++;
  };

  /** Returns the characters read and whether the closing quote was seen. */
  const readString = (): { value: string; closed: boolean } => {
    i++; // opening quote
    let value = '';
    while (i < end) {
      const ch = text[i]!;
      if (ch === '"') {
        i++;
        return { value, closed: true };
      }
      if (ch === '\\') {
        if (i + 1 >= end) break; // escape cut in half
        const next = text[i + 1]!;
        if (next === 'u') {
          if (i + 6 > end) break;
          const code = Number.parseInt(text.slice(i + 2, i + 6), 16);
          if (!Number.isNaN(code)) value += String.fromCharCode(code);
          i += 6;
          continue;
        }
        const map: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' };
        value += map[next] ?? next;
        i += 2;
        continue;
      }
      value += ch;
      i++;
    }
    i = end;
    return { value, closed: false };
  };

  const readValue = (): Parsed => {
    skipSpace();
    if (i >= end) return NOTHING;
    const ch = text[i]!;

    if (ch === '{') {
      i++;
      const out: Record<string, unknown> = {};
      while (i < end) {
        skipSpace();
        if (i >= end) break;
        if (text[i] === '}') {
          i++;
          break;
        }
        if (text[i] === ',') {
          i++;
          continue;
        }
        if (text[i] !== '"') break; // not JSON any more: keep what we have
        const key = readString();
        if (!key.closed) break;
        skipSpace();
        if (i >= end || text[i] !== ':') break;
        i++;
        const value = readValue();
        if (value === NOTHING) break;
        out[key.value] = value;
      }
      return out;
    }

    if (ch === '[') {
      i++;
      const out: unknown[] = [];
      while (i < end) {
        skipSpace();
        if (i >= end) break;
        if (text[i] === ']') {
          i++;
          break;
        }
        if (text[i] === ',') {
          i++;
          continue;
        }
        const before = i;
        const value = readValue();
        if (value === NOTHING || i === before) break;
        out.push(value);
      }
      return out;
    }

    if (ch === '"') return readString().value;

    const rest = text.slice(i);
    const number = /^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(rest);
    if (number) {
      // "7" might be the start of "72": wait until something follows it.
      if (i + number[0].length >= end) {
        i = end;
        return NOTHING;
      }
      i += number[0].length;
      return Number(number[0]);
    }
    for (const [word, value] of [
      ['true', true],
      ['false', false],
      ['null', null]
    ] as const) {
      if (rest.startsWith(word)) {
        i += word.length;
        return value;
      }
      if (word.startsWith(rest)) {
        i = end;
        return NOTHING; // literal cut in half
      }
    }
    return NOTHING;
  };

  const value = readValue();
  return value === NOTHING ? undefined : value;
}

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jsonCandidate, parsePartialJson } from './partialJson.js';

test('a complete document parses like JSON.parse', () => {
  const doc = { a: [1, 2.5, -3e2], b: { c: 'x\n"y"é', d: true, e: null }, f: [] };
  assert.deepEqual(parsePartialJson(JSON.stringify(doc)), doc);
});

test('every prefix of a document yields a consistent, growing value', () => {
  const doc = {
    criteria: [
      { id: 'dich-den', score: 72, note: 'Rõ là bạn muốn về thăm nhà.' },
      { id: 'buoc-di', score: 41, note: 'Chưa đặt vé.' }
    ],
    summary: 'Kế hoạch có hướng, thiếu ngày giờ.',
    next_steps: ['Đặt vé tối nay', 'Gọi cho mẹ']
  };
  const text = JSON.stringify(doc);
  let previous = '';
  for (let i = 1; i <= text.length; i++) {
    const value = parsePartialJson(text.slice(0, i)) as Record<string, unknown>;
    assert.equal(typeof value, 'object');
    // Scores never appear half-written ("7" before "72").
    const criteria = (value.criteria ?? []) as { score?: number }[];
    for (const c of criteria) if (c.score !== undefined) assert.ok([72, 41].includes(c.score));
    const summary = typeof value.summary === 'string' ? value.summary : '';
    assert.ok(doc.summary.startsWith(summary));
    assert.ok(summary.length >= previous.length);
    previous = summary;
  }
  assert.deepEqual(parsePartialJson(text), doc);
});

test('strings cut mid-escape and keys without values are left out', () => {
  assert.deepEqual(parsePartialJson('{"a": "xin ch\\'), { a: 'xin ch' });
  assert.deepEqual(parsePartialJson('{"a": "x\\u00e'), { a: 'x' });
  assert.deepEqual(parsePartialJson('{"a": 1, "b'), { a: 1 });
  assert.deepEqual(parsePartialJson('{"a": 1, "b":'), { a: 1 });
  assert.deepEqual(parsePartialJson('{"a": tr'), {});
  assert.deepEqual(parsePartialJson('{"list": ["một", "ha'), { list: ['một', 'ha'] });
  assert.equal(parsePartialJson(''), undefined);
});

test('trailing commas and stray text after the object do not break parsing', () => {
  assert.deepEqual(parsePartialJson('{"a": [1, 2,], "b": "c",}'), { a: [1, 2], b: 'c' });
  assert.deepEqual(parsePartialJson('{"a": 1} Hy vọng hữu ích!'), { a: 1 });
});

test('jsonCandidate strips reasoning, fences and preamble', () => {
  assert.equal(
    jsonCandidate('<think>để xem {a}</think>\n```json\n{"a": 1}\n```'),
    '{"a": 1}\n```'
  );
  assert.equal(jsonCandidate('Đây là kết quả: {"a": 1}'), '{"a": 1}');
  assert.equal(jsonCandidate('<think>vẫn đang nghĩ {"a"'), '');
  assert.equal(jsonCandidate('chưa có gì'), '');
  assert.deepEqual(parsePartialJson(jsonCandidate('```json\n{"a": 1}\n```')), { a: 1 });
});

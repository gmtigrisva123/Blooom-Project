import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diffStats, diffWords } from './diff.js';
import { KINDS, criterionOf, isKindId, kindOf } from './kinds.js';
import { bandOf, clampScore, overallScore } from './score.js';
import { contentHash, excerpt, locatePassage, titleFrom } from './text.js';

const join = (parts: { op: string; text: string }[], keep: string[]) =>
  parts
    .filter((p) => keep.includes(p.op))
    .map((p) => p.text)
    .join('');

test('diffWords reconstructs both versions exactly', () => {
  const before = 'Kế hoạch là từ mai cố gắng đi ngủ sớm hơn.\n\nMình hay lướt điện thoại.';
  const after =
    'Kế hoạch là từ mai tắt điện thoại lúc 22:30 và lên giường.\n\nMình hay lướt điện thoại.';
  const parts = diffWords(before, after);
  assert.equal(join(parts, ['same', 'del']), before);
  assert.equal(join(parts, ['same', 'add']), after);
  assert.ok(parts.some((p) => p.op === 'del') && parts.some((p) => p.op === 'add'));
});

test('diffWords groups a rewritten phrase into one removal and one addition', () => {
  const parts = diffWords('Mình sẽ cố gắng ngủ sớm.', 'Mình sẽ lên giường lúc 22:30.');
  assert.deepEqual(
    parts.map((p) => p.op),
    ['same', 'del', 'add', 'same']
  );
  assert.deepEqual(diffStats(parts), { added: 5, removed: 4 });
});

test('diffWords handles identical, empty and oversized inputs', () => {
  assert.deepEqual(diffWords('', ''), []);
  assert.deepEqual(diffWords('như cũ', 'như cũ'), [{ op: 'same', text: 'như cũ' }]);
  assert.deepEqual(diffWords('', 'mới'), [{ op: 'add', text: 'mới' }]);
  const a = Array.from({ length: 3000 }, (_, i) => `a${i}`).join(' ');
  const b = Array.from({ length: 3000 }, (_, i) => `b${i}`).join(' ');
  const parts = diffWords(a, b);
  assert.equal(join(parts, ['same', 'del']), a);
  assert.equal(join(parts, ['same', 'add']), b);
});

test('every kind has four criteria with unique ids and a sample long enough to review', () => {
  assert.equal(KINDS.length, 4);
  for (const kind of KINDS) {
    assert.ok(isKindId(kind.id));
    assert.equal(kindOf(kind.id), kind);
    assert.equal(new Set(kind.criteria.map((c) => c.id)).size, 4);
    assert.ok(kind.sample.content.length > 120);
    assert.equal(criterionOf(kind.id, kind.criteria[2].id), kind.criteria[2]);
  }
  assert.equal(isKindId('khac'), false);
});

test('scores clamp, average and fall into the right band', () => {
  assert.equal(clampScore(140), 100);
  assert.equal(clampScore(-3), 0);
  assert.equal(clampScore('71.6'), 72);
  assert.equal(clampScore('cao'), null);
  assert.equal(clampScore(undefined), null);
  assert.equal(overallScore([80, 60, 70, 71]), 70);
  assert.equal(overallScore([]), 0);
  assert.equal(bandOf(0).id, 'mo');
  assert.equal(bandOf(39).id, 'mo');
  assert.equal(bandOf(40).id, 'hung-sang');
  assert.equal(bandOf(79).id, 'sang-dan');
  assert.equal(bandOf(80).id, 'sang-to');
});

test('contentHash ignores line-ending noise but not real edits', () => {
  const a = contentHash('Tiêu đề', 'Dòng một\nDòng hai');
  assert.equal(a, contentHash('Tiêu đề ', 'Dòng một  \r\nDòng hai\n'));
  assert.notEqual(a, contentHash('Tiêu đề', 'Dòng một\nDòng ba'));
  assert.notEqual(a, contentHash('Tiêu đề khác', 'Dòng một\nDòng hai'));
  assert.match(a, /^[0-9a-f]{8}$/);
});

test('locatePassage finds a quote despite whitespace and quote-mark differences', () => {
  const note = 'Mình nói: “để mai tính”.\nRồi   lại\nquên mất.';
  assert.deepEqual(locatePassage(note, 'Rồi lại quên mất.'), {
    start: 25,
    end: note.length,
    text: 'Rồi   lại\nquên mất.'
  });
  assert.equal(locatePassage(note, '"để mai tính"')?.text, '“để mai tính”');
  assert.equal(locatePassage(note, 'câu không có trong ghi chép'), null);
  assert.equal(locatePassage(note, '   '), null);
});

test('excerpt and titleFrom cut on word boundaries', () => {
  const long =
    'Một câu khá dài để kiểm tra việc cắt chữ không bị đứt giữa chừng một từ nào cả.';
  const cut = excerpt(long, 40);
  assert.ok(cut.length <= 41 && cut.endsWith('…'));
  assert.ok(long.startsWith(cut.slice(0, -1)));
  assert.equal(excerpt('ngắn', 40), 'ngắn');
  assert.equal(
    titleFrom('Có nên mua máy mới? Mình đang phân vân.\nDòng hai'),
    'Có nên mua máy mới?'
  );
});

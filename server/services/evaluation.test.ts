import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kindOf } from '../../shared/kinds.js';
import {
  finalizeRecheck,
  finalizeReview,
  InvalidModelOutput,
  readPartial
} from './evaluation.js';

const kind = kindOf('thoi-quen');
const content =
  'Dạo này toàn 1 giờ sáng mới ngủ. Mình muốn tập ngủ trước 11 giờ.\n\nKế hoạch là từ mai cố gắng đi ngủ sớm hơn.';
const input = { kind: kind.id, content, hash: 'abcd1234' };

const good = () => ({
  criteria: kind.criteria.map((c, i) => ({
    id: c.id,
    score: 40 + i * 10,
    note: `Nhận xét ${i}`
  })),
  summary: 'Có mục tiêu rõ, thiếu cách làm.',
  strengths: ['Biết rõ giờ muốn ngủ.', 'Biết rõ giờ muốn ngủ.', 'Tự thấy vấn đề.'],
  gaps: ['Chưa có việc cụ thể.'],
  next_steps: [
    '1. Đặt báo thức lúc 22:30',
    '- Để điện thoại ngoài phòng ngủ',
    '3 ngày tới thử ngủ lúc 23:30'
  ],
  rewrites: [
    {
      before: 'Kế hoạch là từ mai   cố gắng đi ngủ sớm hơn.',
      after: 'Từ mai, 22:30 mình để điện thoại ngoài phòng.',
      reason: 'Cụ thể hơn'
    },
    { before: 'Câu này không có trong ghi chép.', after: 'Bịa', reason: 'x' }
  ]
});

test('a well-formed review is accepted, cleaned and scored from its criteria', () => {
  const review = finalizeReview(good(), input);
  assert.equal(review.score, 55); // (40 + 50 + 60 + 70) / 4
  assert.deepEqual(
    review.criteria.map((c) => [c.id, c.score, c.hash]),
    kind.criteria.map((c, i) => [c.id, 40 + i * 10, 'abcd1234'])
  );
  assert.deepEqual(review.strengths, ['Biết rõ giờ muốn ngủ.', 'Tự thấy vấn đề.']); // de-duplicated
  // List markers go; a leading number that is part of the sentence stays.
  assert.deepEqual(
    review.nextSteps.map((s) => s.text),
    ['Đặt báo thức lúc 22:30', 'Để điện thoại ngoài phòng ngủ', '3 ngày tới thử ngủ lúc 23:30']
  );
  assert.ok(review.nextSteps.every((s) => s.id.startsWith('step_') && s.taskId === null));
});

test('a rewrite survives only if its quote is really in the note', () => {
  const review = finalizeReview(good(), input);
  assert.equal(review.rewrites.length, 1);
  // The stored quote is the note's own text, so it can be replaced in place.
  assert.equal(review.rewrites[0]?.before, 'Kế hoạch là từ mai cố gắng đi ngủ sớm hơn.');
  assert.ok(content.includes(review.rewrites[0]!.before));
});

test('scores are clamped and unknown or duplicate criteria are ignored', () => {
  const raw = good();
  raw.criteria[0]!.score = 250;
  raw.criteria.push({ id: 'bia-ra', score: 99, note: 'không có tiêu chí này' });
  raw.criteria.push({ id: kind.criteria[0].id, score: 1, note: 'trùng' });
  const review = finalizeReview(raw, input);
  assert.equal(review.criteria.length, 4);
  assert.equal(review.criteria[0]?.score, 100);
});

test('an unusable answer is rejected rather than half-shown', () => {
  const missing = good();
  missing.criteria.pop();
  assert.throws(() => finalizeReview(missing, input), InvalidModelOutput);
  assert.throws(() => finalizeReview({ ...good(), summary: '  ' }, input), InvalidModelOutput);
  assert.throws(() => finalizeReview({ ...good(), next_steps: [] }, input), InvalidModelOutput);
  assert.throws(() => finalizeReview('không phải JSON', input), InvalidModelOutput);
  assert.throws(() => finalizeReview(undefined, input), InvalidModelOutput);
});

test('readPartial never throws on a half-built or malformed object', () => {
  assert.deepEqual(readPartial(undefined, kind.id).criteria, []);
  const partial = readPartial(
    {
      criteria: [{ id: kind.criteria[0].id }, 'rác', null],
      strengths: 'không phải mảng',
      gaps: [{ text: 'Thiếu giờ' }]
    },
    kind.id
  );
  assert.deepEqual(partial.criteria, [{ id: kind.criteria[0].id, score: null, note: '' }]);
  assert.deepEqual(partial.strengths, []);
  assert.deepEqual(partial.gaps, ['Thiếu giờ']);
});

test('a criterion re-check needs a score and a note', () => {
  assert.deepEqual(
    finalizeRecheck({
      score: '63',
      note: 'Đã rõ hơn.',
      steps: ['Viết giờ cụ thể', 'Thêm', 'Thừa']
    }),
    {
      score: 63,
      note: 'Đã rõ hơn.',
      steps: ['Viết giờ cụ thể', 'Thêm']
    }
  );
  assert.throws(() => finalizeRecheck({ note: 'thiếu điểm' }), InvalidModelOutput);
  assert.throws(() => finalizeRecheck({ score: 50 }), InvalidModelOutput);
});

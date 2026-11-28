import { useEffect, useRef, useState } from 'preact/hooks';
import { useStored } from '../../lib/hooks.js';
import { releaseText } from '../../fx/release.js';
import { nextAt } from '../../logic/ics.js';
import { formatClock } from '../../logic/format.js';
import { navigate } from '../../app/router.js';
import { Panel, saveIcs, copyText, uid } from '../shared.jsx';
import { Segmented, Button } from '../../ui/controls.jsx';
import { Icon } from '../../ui/Icon.jsx';
import './go-roi.css';

const PROMPTS = [
  'Việc còn dang dở...',
  'Mình đang lo là...',
  'Đừng quên...',
  'Điều làm mình khó chịu hôm nay...'
];
const WHEN = [
  { value: 'morning', label: 'Sáng mai' },
  { value: 'afternoon', label: 'Chiều mai' },
  { value: 'weekend', label: 'Cuối tuần' }
];
const whenLabel = (v) => WHEN.find((w) => w.value === v)?.label ?? '';

function Dump({ thoughts, onAdd, onRemove, onNext }) {
  const [text, setText] = useState('');
  const input = useRef(null);
  useEffect(() => input.current?.focus({ preventScroll: true }), []);
  const add = () => {
    const t = text.trim();
    if (!t) return;
    onAdd(t);
    setText('');
  };
  return (
    <Panel
      kicker="1 · Trút ra"
      title="Viết hết những gì đang quay trong đầu"
      id="goroi-dump"
      class="dump"
    >
      <p class="muted">
        Mỗi suy nghĩ một dòng, bấm Enter. Không cần đúng chính tả, không cần đầy đủ. Không ai
        đọc được ngoài bạn — mọi chữ chỉ nằm trong trình duyệt này.
      </p>
      <div class="dump__input">
        <textarea
          ref={input}
          rows={2}
          value={text}
          maxLength={160}
          placeholder="VD: mai họp mà chưa làm xong slide"
          aria-label="Một suy nghĩ"
          onInput={(e) => setText(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" class="btn btn--primary" onClick={add} disabled={!text.trim()}>
          <Icon name="plus" size={18} />
          <span class="btn__label">Thêm</span>
        </button>
      </div>
      <div class="chips-row">
        {PROMPTS.map((p) => (
          <button
            type="button"
            class="chip"
            key={p}
            onClick={() => {
              setText(p.replace('...', ' '));
              input.current?.focus();
            }}
          >
            {p}
          </button>
        ))}
      </div>
      {thoughts.length > 0 && (
        <ul class="bubbles" role="list" aria-label="Những suy nghĩ đã trút">
          {thoughts.map((t, i) => (
            <li
              class="bubble"
              key={t.id}
              style={{ '--i': i, '--r': `${((i * 37) % 9) - 4}deg` }}
            >
              <span>{t.text}</span>
              <button
                type="button"
                class="bubble__x"
                onClick={() => onRemove(t.id)}
                aria-label={`Bỏ "${t.text}"`}
              >
                <Icon name="close" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div class="dump__foot">
        <span class="muted">
          {thoughts.length ? `${thoughts.length} suy nghĩ đã được đặt xuống.` : 'Chưa có gì.'}
        </span>
        <Button iconRight="arrowRight" onClick={onNext} disabled={!thoughts.length}>
          Gỡ từng cái
        </Button>
      </div>
    </Panel>
  );
}

function Sort({ thought, index, total, onDo, onLater, onRelease }) {
  const [mode, setMode] = useState('ask');
  const [step, setStep] = useState('');
  const [when, setWhen] = useState('morning');
  const textRef = useRef(null);
  useEffect(() => {
    setMode('ask');
    setStep('');
  }, [thought.id]);
  return (
    <Panel kicker={`2 · Gỡ — ${index + 1}/${total}`} id="goroi-sort" class="sort">
      <div class="sort__dots" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <i key={i} class={i < index ? 'is-done' : i === index ? 'is-now' : ''} />
        ))}
      </div>
      <blockquote class="sort__thought" ref={textRef}>
        {thought.text}
      </blockquote>
      {mode === 'ask' && (
        <>
          <p class="sort__q">Bạn có làm được gì cho chuyện này không?</p>
          <div class="sort__choices">
            <button type="button" class="choice" onClick={() => setMode('do')}>
              <Icon name="check" size={20} />
              <span class="choice__title">Có — một bước nhỏ</span>
              <span class="choice__hint">Biến nó thành việc cụ thể cho ngày mai</span>
            </button>
            <button type="button" class="choice" onClick={() => onLater(thought.id)}>
              <Icon name="clock" size={20} />
              <span class="choice__title">Để giờ lo, ngày mai</span>
              <span class="choice__hint">Hẹn 15 phút để nghĩ về nó lúc ban ngày</span>
            </button>
            <button
              type="button"
              class="choice choice--let"
              onClick={() =>
                releaseText(textRef.current, { onDone: () => onRelease(thought.id) })
              }
            >
              <Icon name="feather" size={20} />
              <span class="choice__title">Không nằm trong tay mình</span>
              <span class="choice__hint">Buông nó ra, để nó bay đi</span>
            </button>
          </div>
        </>
      )}
      {mode === 'do' && (
        <form
          class="sort__do"
          onSubmit={(e) => {
            e.preventDefault();
            if (step.trim()) onDo(thought.id, step.trim(), when);
          }}
        >
          <label class="field__label" htmlFor="step">
            Bước nhỏ nhất, làm được trong 15 phút, là gì?
          </label>
          <input
            id="step"
            class="text-input"
            value={step}
            maxLength={120}
            placeholder="VD: mở file slide, viết 3 ý chính"
            onInput={(e) => setStep(e.currentTarget.value)}
            ref={(el) => el?.focus({ preventScroll: true })}
          />
          <Segmented label="Khi nào" value={when} onChange={setWhen} options={WHEN} />
          <div class="sort__actions">
            <Button type="submit" icon="check" disabled={!step.trim()}>
              Lưu cho ngày mai
            </Button>
            <Button variant="ghost" onClick={() => setMode('ask')}>
              Quay lại
            </Button>
          </div>
        </form>
      )}
    </Panel>
  );
}

function Rest({ thoughts, worryHour, setWorryHour, onToggle, onMore, onClear }) {
  const todo = thoughts.filter((t) => t.status === 'do');
  const later = thoughts.filter((t) => t.status === 'later');
  const gone = thoughts.filter((t) => t.status === 'gone').length;

  const copy = () =>
    copyText(
      [
        'Việc cho ngày mai (Blooom):',
        ...todo.map((t) => `- [${whenLabel(t.when)}] ${t.step}`),
        later.length ? `\nĐể giờ lo (${formatClock(worryHour)}):` : '',
        ...later.map((t) => `- ${t.text}`)
      ]
        .filter(Boolean)
        .join('\n'),
      'Đã chép danh sách.'
    );

  const worryIcs = () =>
    saveIcs(
      'blooom-gio-lo.ics',
      {
        title: 'Giờ lo — 15 phút',
        description: `Những điều đã hẹn để nghĩ vào lúc này:\n${later.map((t) => `• ${t.text}`).join('\n')}\nHết 15 phút thì dừng, kể cả khi chưa nghĩ xong.`,
        start: nextAt(worryHour),
        minutes: 15,
        alarm: 0
      },
      'Đã tạo lịch giờ lo cho ngày mai.'
    );

  return (
    <>
      <Panel kicker="3 · Ngủ yên" title="Đầu óc đã được dọn dẹp" id="goroi-rest" class="rest">
        <ul class="rest__sum" role="list">
          <li>
            <strong>{todo.length}</strong> việc cho ngày mai
          </li>
          <li>
            <strong>{later.length}</strong> điều để dành giờ lo
          </li>
          <li>
            <strong>{gone}</strong> điều đã buông
          </li>
        </ul>
        <div class="rest__actions">
          <Button icon="moon" onClick={() => navigate('tho?p=478')}>
            Thở 4-7-8 rồi ngủ
          </Button>
          <Button variant="ghost" icon="plus" onClick={onMore}>
            Trút thêm
          </Button>
        </div>
      </Panel>

      {todo.length > 0 && (
        <Panel kicker="Ngày mai" title="Những bước nhỏ" id="goroi-todo" class="todo">
          <ul class="todo__list" role="list">
            {todo.map((t) => (
              <li key={t.id} class={t.done ? 'is-done' : ''}>
                <label class="todo__item">
                  <input
                    type="checkbox"
                    checked={Boolean(t.done)}
                    onChange={() => onToggle(t.id)}
                  />
                  <span class="todo__step">{t.step}</span>
                  <span class="todo__when">{whenLabel(t.when)}</span>
                </label>
                <span class="todo__from">từ: “{t.text}”</span>
              </li>
            ))}
          </ul>
          <button type="button" class="btn btn--soft btn--sm" onClick={copy}>
            <Icon name="copy" size={16} />
            <span class="btn__label">Chép danh sách</span>
          </button>
        </Panel>
      )}

      {later.length > 0 && (
        <Panel
          kicker="Giờ lo"
          title="Mười lăm phút, vào ban ngày"
          id="goroi-later"
          class="later"
        >
          <p class="muted">
            Lo âu thì không tắt được, nhưng hẹn giờ được. Khi điều này quay lại trong đầu tối
            nay, nhắc mình: “mai {formatClock(worryHour)} mình sẽ nghĩ về nó”.
          </p>
          <ul class="later__list" role="list">
            {later.map((t) => (
              <li key={t.id}>{t.text}</li>
            ))}
          </ul>
          <div class="later__row">
            <label class="field__label" htmlFor="worry-hour">
              Giờ lo ngày mai
            </label>
            <input
              id="worry-hour"
              type="time"
              class="time-input"
              value={formatClock(worryHour)}
              onInput={(e) => {
                const [h, m] = e.currentTarget.value.split(':').map(Number);
                if (Number.isFinite(h)) setWorryHour(h + (m || 0) / 60);
              }}
            />
            <button type="button" class="btn btn--soft btn--sm" onClick={worryIcs}>
              <Icon name="calendar" size={16} />
              <span class="btn__label">Đặt lịch</span>
            </button>
          </div>
        </Panel>
      )}

      <button type="button" class="link-btn rest__clear" onClick={onClear}>
        <Icon name="trash" size={15} /> Xoá những gì đã xong và đã buông
      </button>
    </>
  );
}

export default function GoRoiRoom() {
  const [thoughts, setThoughts] = useStored('goroi:thoughts', []);
  const [stage, setStage] = useStored('goroi:stage', 'dump');
  const [worryHour, setWorryHour] = useStored('goroi:worry', 17);

  const [sortTotal, setSortTotal] = useState(0);
  const pending = thoughts.filter((t) => t.status === 'new');
  const set = (id, patch) =>
    setThoughts((list) => list.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const current = stage === 'sort' ? pending[0] : null;
  const total = Math.max(sortTotal, pending.length);

  // When the last thought is sorted, rest.
  useEffect(() => {
    if (stage === 'sort' && pending.length === 0) setStage(thoughts.length ? 'rest' : 'dump');
  }, [stage, pending.length, thoughts.length, setStage]);

  return (
    <div class="goroi">
      <ol class="steps" aria-label="Các bước">
        {[
          ['dump', 'Trút ra'],
          ['sort', 'Gỡ'],
          ['rest', 'Ngủ yên']
        ].map(([k, label], i) => (
          <li
            key={k}
            class={stage === k ? 'is-now' : ''}
            aria-current={stage === k ? 'step' : undefined}
          >
            <span class="steps__n">{i + 1}</span> {label}
          </li>
        ))}
      </ol>

      {stage === 'dump' && (
        <Dump
          thoughts={pending}
          onAdd={(text) =>
            setThoughts((list) => [...list, { id: uid(), text, status: 'new', at: Date.now() }])
          }
          onRemove={(id) => setThoughts((list) => list.filter((t) => t.id !== id))}
          onNext={() => {
            setSortTotal(pending.length);
            setStage('sort');
          }}
        />
      )}

      {stage === 'sort' && current && (
        <Sort
          thought={current}
          index={total - pending.length}
          total={total}
          onDo={(id, step, when) => set(id, { status: 'do', step, when })}
          onLater={(id) => set(id, { status: 'later' })}
          onRelease={(id) => set(id, { status: 'gone' })}
        />
      )}

      {stage === 'rest' && (
        <Rest
          thoughts={thoughts}
          worryHour={worryHour}
          setWorryHour={setWorryHour}
          onToggle={(id) =>
            setThoughts((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
          }
          onMore={() => setStage('dump')}
          onClear={() =>
            setThoughts((list) => list.filter((t) => !(t.status === 'gone' || t.done)))
          }
        />
      )}
    </div>
  );
}

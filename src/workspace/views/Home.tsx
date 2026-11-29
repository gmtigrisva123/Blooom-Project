/**
 * "Hôm nay": where a session starts. One box to write into, what was being
 * worked on, what is waiting to be done, and how clarity has been moving.
 * Every number on this page is counted from the person's own notes.
 */
import { useRef, useState } from 'preact/hooks';
import { KINDS, type Kind, type KindId } from '@shared/kinds';
import { bandOf } from '@shared/score';
import { titleFrom } from '@shared/text';
import type { RecordSummary } from '@shared/types';
import { BASE } from '../lib/api';
import { ago, greeting, today } from '../lib/format';
import { useAutoGrow, useNow } from '../lib/hooks';
import { link, paths } from '../lib/router';
import { Sparkline } from '../insight/Sun';
import {
  createRecord,
  creating,
  loadError,
  loadWorkspace,
  openTasks,
  records,
  tasks,
  trend,
  user
} from '../state';
import { Icon } from '../ui/Icon';
import { KindDot, ScoreChip } from '../ui/primitives';
import { TaskRow } from './RecordView';

/** The six instruments of the public site, for a quick way back to them. */
const TOOLS = [
  { id: 'troi', label: 'Trời hôm nay', ask: 'Giờ nào không khí sạch?' },
  { id: 'gia-that', label: 'Giá thật', ask: 'Món này tốn mấy giờ làm?' },
  { id: 'tho', label: 'Thở', ask: 'Một phút để bình tĩnh lại' },
  { id: 'con-bao-nhieu', label: 'Còn bao nhiêu lần', ask: 'Còn mấy lần gặp bố mẹ?' },
  { id: 'go-roi', label: 'Gỡ rối', ask: 'Trút suy nghĩ trước khi ngủ' },
  { id: 'dem-nay', label: 'Đêm nay', ask: 'Ngủ lúc nào để dậy khoẻ?' }
];

export function Home() {
  const now = useNow();
  const list = records.value;
  const name = user.value?.name ?? '';

  if (loadError.value) {
    return (
      <div class="page">
        <div class="problem card" role="alert">
          <Icon name="alert" size={18} />
          <div class="problem__text">
            <p>{loadError.value}</p>
          </div>
          <button type="button" class="btn btn--sm" onClick={() => void loadWorkspace(true)}>
            <Icon name="refresh" size={14} />
            Tải lại
          </button>
        </div>
      </div>
    );
  }

  const fresh = list !== null && list.length === 0;
  return (
    <div class="page home">
      <header class="home__head">
        <p class="label">{today(now)}</p>
        <h1 class="home__hello">
          {greeting(now)}
          {name ? `, ${name}` : ''}.
        </h1>
        <p class="home__sub">
          {fresh
            ? 'Đây là không gian của riêng bạn. Viết ra một điều đang nghĩ, Blooom sẽ giúp bạn thấy nó rõ hơn.'
            : 'Hôm nay bạn muốn làm rõ điều gì?'}
        </p>
      </header>

      <div class="bento">
        <Capture />
        <Clarity />
        {list === null ? (
          <>
            <SkeletonCard class="bento__recent" rows={4} />
            <SkeletonCard class="bento__tasks" rows={4} />
          </>
        ) : fresh ? (
          <Samples class="bento__wide" />
        ) : (
          <>
            <Recent list={list} />
            <TodoCard />
          </>
        )}
        <section class="card bento__wide tools" aria-labelledby="tools-title">
          <header class="card__head">
            <h2 class="label" id="tools-title">
              Sáu công cụ của Blooom
            </h2>
            <span class="card__note">Mở trong trang chính, không cần đăng nhập</span>
          </header>
          <ul class="tools__list" role="list">
            {TOOLS.map((tool) => (
              <li key={tool.id}>
                <a class="tools__item" href={`${BASE}${tool.id}`}>
                  <span class="tools__name">{tool.label}</span>
                  <span class="tools__ask">{tool.ask}</span>
                  <Icon name="arrowUpRight" size={14} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** Start writing without choosing anything first; the kind can change later. */
function Capture() {
  const [text, setText] = useState('');
  const [kind, setKind] = useState<KindId>('dieu-dang-lo');
  const ref = useRef<HTMLTextAreaElement>(null);
  useAutoGrow(ref, text);
  const chosen = KINDS.find((k) => k.id === kind)!;
  const submit = () => {
    const content = text.trim();
    if (!content) return;
    void createRecord(kind, { title: titleFrom(content), content });
  };
  return (
    <section class="card capture bento__capture" aria-labelledby="capture-title">
      <h2 class="sr-only" id="capture-title">
        Viết ghi chép mới
      </h2>
      <textarea
        ref={ref}
        class="capture__input"
        rows={3}
        value={text}
        placeholder="Đang có gì trong đầu? Cứ viết ra, lộn xộn cũng được."
        aria-label="Nội dung ghi chép mới"
        onInput={(e) => setText(e.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            submit();
          }
        }}
      />
      <div class="capture__row">
        <div class="capture__kinds" role="radiogroup" aria-label="Loại ghi chép">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              class="chip"
              role="radio"
              aria-checked={k.id === kind}
              data-kind={k.tone}
              onClick={() => setKind(k.id)}
            >
              <span class="kind-dot" aria-hidden="true" />
              {k.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          class="btn btn--primary"
          disabled={!text.trim() || creating.value}
          onClick={submit}
        >
          {creating.value ? <span class="spinner" /> : <Icon name="arrowRight" />}
          Mở thành ghi chép
        </button>
      </div>
      <p class="capture__hint">{chosen.hint}. Bạn đổi loại sau cũng được.</p>
    </section>
  );
}

/** How "Độ sáng tỏ" has moved across recent reviews in this workspace. */
function Clarity() {
  const points = trend.value;
  const latest = points?.[points.length - 1];
  const average =
    points && points.length
      ? Math.round(points.reduce((sum, p) => sum + p.score, 0) / points.length)
      : null;
  return (
    <section class="card clarity bento__clarity" aria-labelledby="clarity-title">
      <header class="card__head">
        <h2 class="label" id="clarity-title">
          Độ sáng tỏ gần đây
        </h2>
      </header>
      {points === null ? (
        <span class="skel" style={{ width: '100%', height: '72px' }} />
      ) : points.length === 0 ? (
        <p class="clarity__empty">
          Mỗi lần Blooom nhận xét một ghi chép, điểm sẽ hiện ở đây để bạn thấy mình đang rõ dần
          lên thế nào.
        </p>
      ) : (
        <>
          <p class="clarity__now">
            <span class="clarity__score num">{latest!.score}</span>
            <span class="clarity__band">{bandOf(latest!.score).label}</span>
          </p>
          <p class="clarity__what truncate">
            Lần gần nhất: {latest!.recordTitle || 'Ghi chép chưa đặt tên'}
          </p>
          {points.length >= 2 ? (
            <Sparkline points={points} width={260} height={56} />
          ) : (
            <p class="clarity__empty">Nhận xét thêm một lần nữa là có đường xu hướng.</p>
          )}
          <p class="clarity__avg">
            Trung bình <span class="num">{average}</span> qua{' '}
            <span class="num">{points.length}</span> lần nhận xét
          </p>
        </>
      )}
    </section>
  );
}

function Recent({ list }: { list: RecordSummary[] }) {
  const recent = [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5);
  return (
    <section class="card bento__recent" aria-labelledby="recent-title">
      <header class="card__head">
        <h2 class="label" id="recent-title">
          Viết tiếp
        </h2>
        <a class="card__more" {...link(paths.records)}>
          Tất cả <span class="num">{list.length}</span> ghi chép
          <Icon name="chevronRight" size={14} />
        </a>
      </header>
      <ul class="rows" role="list">
        {recent.map((record) => (
          <li key={record.id}>
            <a class="row" {...link(paths.record(record.id))}>
              <KindDot kind={record.kind} />
              <span class="row__main">
                <span class="row__title truncate">{record.title || 'Chưa đặt tiêu đề'}</span>
                <span class="row__sub truncate">{record.excerpt || 'Chưa viết gì'}</span>
              </span>
              <ScoreChip score={record.score} stale={record.stale} />
              <span class="row__time">{ago(record.updatedAt)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TodoCard() {
  const open = openTasks.value;
  const all = tasks.value;
  return (
    <section class="card bento__tasks" aria-labelledby="todo-title">
      <header class="card__head">
        <h2 class="label" id="todo-title">
          Việc cần làm
        </h2>
        {open.length > 0 && (
          <a class="card__more" {...link(paths.tasks)}>
            Xem cả <span class="num">{open.length}</span> việc
            <Icon name="chevronRight" size={14} />
          </a>
        )}
      </header>
      {all === null ? (
        <span class="skel" style={{ width: '100%', height: '96px' }} />
      ) : open.length === 0 ? (
        <p class="card__empty">
          {all.length
            ? 'Bạn đã làm xong hết rồi. Nhẹ đầu thật.'
            : 'Chưa có việc nào. Khi Blooom gợi ý bước tiếp theo, bấm “Thêm” là việc sẽ nằm ở đây.'}
        </p>
      ) : (
        <ul class="todo__list" role="list">
          {open.slice(0, 5).map((task) => (
            <TaskRow key={task.id} task={task} showRecord />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Four ready-made notes. One click opens a real, editable copy and reviews it. */
export function Samples({ class: cls = '' }: { class?: string }) {
  return (
    <section class={`card samples ${cls}`} aria-labelledby="samples-title">
      <header class="card__head">
        <h2 class="label" id="samples-title">
          Chưa biết viết gì? Mở thử một ví dụ
        </h2>
        <span class="card__note">
          Blooom nhận xét ngay để bạn thấy nó làm được gì. Sửa hay xoá tuỳ bạn.
        </span>
      </header>
      <div class="samples__grid">
        {KINDS.map((kind) => (
          <SampleCard key={kind.id} kind={kind} />
        ))}
      </div>
    </section>
  );
}

function SampleCard({ kind }: { kind: Kind }) {
  return (
    <button
      type="button"
      class="sample"
      data-kind={kind.tone}
      disabled={creating.value}
      onClick={() => void createRecord(kind.id, kind.sample, { review: true })}
    >
      <span class="sample__kind">
        <span class="kind-dot" aria-hidden="true" />
        {kind.label}
      </span>
      <span class="sample__title">{kind.sample.title}</span>
      <span class="sample__text">{kind.sample.content.split('\n')[0]}</span>
      <span class="sample__go">
        Mở và nhờ nhận xét
        <Icon name="arrowRight" size={14} />
      </span>
    </button>
  );
}

function SkeletonCard({ class: cls, rows }: { class: string; rows: number }) {
  return (
    <div class={`card ${cls}`} aria-busy="true">
      <span class="skel" style={{ width: '96px', height: '11px' }} />
      {Array.from({ length: rows }, (_, i) => (
        <span
          class="skel"
          key={i}
          style={{ width: `${92 - i * 9}%`, height: '14px', marginTop: '18px' }}
        />
      ))}
    </div>
  );
}

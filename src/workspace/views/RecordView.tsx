/**
 * One note: the writing on the left, what Blooom makes of it on the right.
 * The two panes share the screen so a suggestion and the sentence it is
 * about are always visible together.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { diffStats, diffWords } from '@shared/diff';
import { KINDS, kindOf, LIMITS, type KindId } from '@shared/kinds';
import type { RecordDetail, RevisionDTO, TaskDTO } from '@shared/types';
import { api, BASE } from '../lib/api';
import { MOD, when } from '../lib/format';
import { useAutoGrow, useMedia } from '../lib/hooks';
import { link, navigate, paths } from '../lib/router';
import { Insight } from '../insight/Insight';
import {
  addTask,
  details,
  editRecord,
  explain,
  flushRecord,
  missing,
  openRecord,
  removeRecord,
  removeTask,
  restoreRevision,
  runs,
  saveStates,
  setSplitRatio,
  splitRatio,
  startReview,
  toast,
  togglePin,
  toggleTask
} from '../state';
import { Icon } from '../ui/Icon';
import { Empty, KindDot, Popover } from '../ui/primitives';

export function RecordView({ id }: { id: string }) {
  const detail = details.value[id];
  const wide = useMedia('(min-width: 1040px)');
  const [tab, setTab] = useState<'note' | 'review'>('note');
  const container = useRef<HTMLDivElement>(null);
  const running = Boolean(runs.value[id] && !runs.value[id]?.error);

  useEffect(() => {
    void openRecord(id);
    setTab('note');
  }, [id]);

  // On a narrow screen, starting a review brings its pane forward.
  useEffect(() => {
    if (running) setTab('review');
  }, [running]);

  if (missing.value[id]) {
    return (
      <Empty
        title="Ghi chép này không còn ở đây"
        action={
          <a class="btn" {...link(paths.records)}>
            Về danh sách ghi chép
          </a>
        }
      >
        Có thể nó đã bị xoá, hoặc đường dẫn chưa đúng.
      </Empty>
    );
  }
  if (!detail) return <RecordSkeleton />;

  return (
    <div
      ref={container}
      class={`record ${wide ? 'record--split' : `record--tabs is-${tab}`}`}
      style={wide ? { '--split': `${(splitRatio.value * 100).toFixed(2)}%` } : undefined}
    >
      {!wide && (
        <div class="record__tabs seg" role="tablist" aria-label="Phần đang xem">
          <button
            type="button"
            class="seg__item"
            role="tab"
            aria-selected={tab === 'note'}
            onClick={() => setTab('note')}
          >
            Ghi chép
          </button>
          <button
            type="button"
            class="seg__item"
            role="tab"
            aria-selected={tab === 'review'}
            onClick={() => setTab('review')}
          >
            <Icon name="sparkle" size={14} />
            Nhận xét
            {detail.evaluation && <span class="num">{detail.evaluation.score}</span>}
          </button>
        </div>
      )}
      <div class="record__note" hidden={!wide && tab !== 'note'}>
        <Editor detail={detail} />
      </div>
      {wide && <Divider container={container} />}
      <div class="record__review" hidden={!wide && tab !== 'review'}>
        <Insight detail={detail} />
      </div>
    </div>
  );
}

/** The bar between the panes: drag it, or focus it and use the arrow keys. */
function Divider({ container }: { container: { current: HTMLDivElement | null } }) {
  const [dragging, setDragging] = useState(false);
  const onPointerDown = (event: PointerEvent) => {
    const el = container.current;
    if (!el) return;
    event.preventDefault();
    const rect = el.getBoundingClientRect();
    setDragging(true);
    const move = (e: PointerEvent) => setSplitRatio((e.clientX - rect.left) / rect.width);
    const up = () => {
      setDragging(false);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  };
  return (
    // A focusable separator is the ARIA "window splitter" widget: it takes
    // the arrow keys and the pointer by design.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      class={`record__divider ${dragging ? 'is-dragging' : ''}`}
      role="separator"
      aria-orientation="vertical"
      aria-label="Kéo để đổi độ rộng hai khung"
      aria-valuemin={36}
      aria-valuemax={72}
      aria-valuenow={Math.round(splitRatio.value * 100)}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      onPointerDown={onPointerDown}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') setSplitRatio(splitRatio.value - 0.02);
        if (event.key === 'ArrowRight') setSplitRatio(splitRatio.value + 0.02);
      }}
      onDblClick={() => setSplitRatio(0.56)}
    />
  );
}

function Editor({ detail }: { detail: RecordDetail }) {
  const { record, revisions } = detail;
  const kind = kindOf(record.kind);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [comparing, setComparing] = useState(false);
  useAutoGrow(titleRef, record.title);
  useAutoGrow(bodyRef, record.content);

  // A brand-new note starts with the cursor where the writing goes.
  useEffect(() => {
    if (!record.title && !record.content) titleRef.current?.focus();
    setComparing(false);
  }, [record.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const reviewShortcut = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void startReview(record.id, { scope: 'full' });
    }
  };
  const near = record.content.length > LIMITS.content * 0.9;

  return (
    <article class="editor">
      <header class="editor__bar">
        <KindPicker
          value={record.kind}
          onChange={(next) => editRecord(record.id, { kind: next })}
        />
        <SaveStatus id={record.id} />
        <span class="editor__spacer" />
        {revisions.length > 0 && (
          <button
            type="button"
            class={`btn btn--sm ${comparing ? 'btn--dawn' : 'btn--ghost'}`}
            aria-pressed={comparing}
            onClick={() => setComparing((v) => !v)}
          >
            <Icon name="compare" size={14} />
            {comparing ? 'Quay lại viết' : 'So sánh với bản trước'}
          </button>
        )}
        <NoteMenu detail={detail} />
      </header>

      {comparing && revisions[0] ? (
        <Comparison
          recordId={record.id}
          revisionId={revisions[0].id}
          current={record.content}
          onClose={() => setComparing(false)}
        />
      ) : (
        <>
          <textarea
            ref={titleRef}
            class="editor__title"
            rows={1}
            value={record.title}
            maxLength={LIMITS.title}
            placeholder="Đặt tên cho ghi chép"
            aria-label="Tiêu đề ghi chép"
            onInput={(e) =>
              editRecord(record.id, { title: e.currentTarget.value.replace(/\n/g, ' ') })
            }
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.isComposing) {
                event.preventDefault();
                bodyRef.current?.focus();
              }
            }}
          />
          <textarea
            ref={bodyRef}
            class="editor__body"
            rows={8}
            value={record.content}
            maxLength={LIMITS.content}
            placeholder={kind.prompt}
            aria-label="Nội dung ghi chép"
            aria-describedby="editor-tip"
            onInput={(e) => editRecord(record.id, { content: e.currentTarget.value })}
            onKeyDown={reviewShortcut}
            onBlur={() => void flushRecord(record.id)}
          />
          <p class="editor__tip" id="editor-tip">
            {near ? (
              <span class="num">
                {record.content.length.toLocaleString('vi-VN')} /{' '}
                {LIMITS.content.toLocaleString('vi-VN')} ký tự
              </span>
            ) : (
              <>
                Viết tự nhiên như đang kể. Xong thì bấm <kbd class="kbd">{MOD}</kbd>{' '}
                <kbd class="kbd">↵</kbd> để Blooom nhận xét.
              </>
            )}
          </p>
        </>
      )}

      <TaskList recordId={record.id} tasks={detail.tasks} />

      <footer class="editor__foot">
        <span class="label">Công cụ hợp với ghi chép này</span>
        {kind.tools.map((tool) => (
          <a class="editor__tool" href={`${BASE}${tool.id}`} key={tool.id}>
            {tool.label}
            <Icon name="arrowUpRight" size={14} />
          </a>
        ))}
      </footer>
    </article>
  );
}

function SaveStatus({ id }: { id: string }) {
  const state = saveStates.value[id] ?? 'saved';
  const text =
    state === 'saved'
      ? 'Đã lưu'
      : state === 'error'
        ? 'Chưa lưu được'
        : state === 'saving'
          ? 'Đang lưu…'
          : 'Đang gõ…';
  return (
    <span class={`save save--${state}`} role="status" aria-live="polite">
      <i aria-hidden="true" />
      {text}
      {state === 'error' && (
        <button type="button" class="save__retry" onClick={() => void flushRecord(id)}>
          Lưu lại
        </button>
      )}
    </span>
  );
}

function KindPicker({ value, onChange }: { value: KindId; onChange: (kind: KindId) => void }) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const kind = kindOf(value);
  return (
    <>
      <button
        ref={anchor}
        type="button"
        class="kind-pick"
        data-kind={kind.tone}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span class="kind-dot" aria-hidden="true" />
        {kind.label}
        <Icon name="chevronDown" size={14} />
      </button>
      {open && (
        <Popover anchor={anchor} onClose={() => setOpen(false)} label="Chọn loại ghi chép">
          <p class="label menu__label">Đây là loại ghi chép gì?</p>
          {KINDS.map((k) => (
            <button
              type="button"
              class="menu__item menu__item--tall"
              key={k.id}
              data-active={k.id === value}
              onClick={() => {
                setOpen(false);
                if (k.id !== value) onChange(k.id);
              }}
            >
              <KindDot kind={k.id} />
              <span>
                <strong>{k.label}</strong>
                <span class="menu__sub">{k.hint}</span>
              </span>
              {k.id === value && <Icon name="check" class="menu__meta" />}
            </button>
          ))}
        </Popover>
      )}
    </>
  );
}

function NoteMenu({ detail }: { detail: RecordDetail }) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const { record } = detail;
  return (
    <>
      <button
        ref={anchor}
        type="button"
        class="icon-btn"
        aria-label="Thêm lựa chọn cho ghi chép này"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="more" />
      </button>
      {open && (
        <Popover
          anchor={anchor}
          align="end"
          onClose={() => setOpen(false)}
          label="Lựa chọn cho ghi chép"
        >
          <button
            type="button"
            class="menu__item"
            onClick={() => {
              setOpen(false);
              void togglePin(record.id);
            }}
          >
            <Icon name="pin" />
            {record.pinned ? 'Bỏ ghim' : 'Ghim lên đầu danh sách'}
          </button>
          <div class="menu__sep" />
          <button
            type="button"
            class="menu__item menu__item--danger"
            onClick={() => {
              setOpen(false);
              removeRecord(record.id);
              navigate(paths.records);
            }}
          >
            <Icon name="trash" />
            Xoá ghi chép
          </button>
        </Popover>
      )}
    </>
  );
}

/** Before / after: the saved copy against what the note says now. */
function Comparison({
  recordId,
  revisionId,
  current,
  onClose
}: {
  recordId: string;
  revisionId: string;
  current: string;
  onClose: () => void;
}) {
  const [revision, setRevision] = useState<RevisionDTO | null>(null);
  useEffect(() => {
    let alive = true;
    setRevision(null);
    api
      .revision(recordId, revisionId)
      .then((r) => alive && setRevision(r))
      .catch((error) => {
        if (!alive) return;
        toast(explain(error), { tone: 'bad' });
        onClose();
      });
    return () => {
      alive = false;
    };
  }, [recordId, revisionId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!revision) {
    return (
      <div class="compare">
        <span class="skel" style={{ width: '60%', height: '14px' }} />
        <span class="skel" style={{ width: '92%', height: '14px' }} />
        <span class="skel" style={{ width: '78%', height: '14px' }} />
      </div>
    );
  }
  const parts = diffWords(revision.content, current);
  const stats = diffStats(parts);
  return (
    <div class="compare">
      <div class="compare__head">
        <p>
          So với bản lưu {when(revision.createdAt)}:{' '}
          <span class="compare__add num">+{stats.added} từ</span>{' '}
          <span class="compare__del num">−{stats.removed} từ</span>
        </p>
        <button
          type="button"
          class="btn btn--sm"
          onClick={async () => {
            await restoreRevision(recordId, revision.id);
            onClose();
          }}
        >
          <Icon name="undo" size={14} />
          Dùng lại bản trước
        </button>
      </div>
      <p class="compare__text">
        {parts.length === 0 || (stats.added === 0 && stats.removed === 0) ? (
          <span>{current}</span>
        ) : (
          parts.map((part, i) =>
            part.op === 'same' ? (
              <span key={i}>{part.text}</span>
            ) : part.op === 'del' ? (
              <del key={i}>{part.text}</del>
            ) : (
              <ins key={i}>{part.text}</ins>
            )
          )
        )}
      </p>
    </div>
  );
}

export function TaskList({ recordId, tasks }: { recordId: string; tasks: TaskDTO[] }) {
  const [draft, setDraft] = useState('');
  const submit = (event: Event) => {
    event.preventDefault();
    if (!draft.trim()) return;
    void addTask(recordId, draft);
    setDraft('');
  };
  const open = tasks.filter((t) => !t.done).length;
  return (
    <section class="todo" aria-label="Việc cần làm của ghi chép này">
      <header class="todo__head">
        <h2 class="label">Việc cần làm</h2>
        {tasks.length > 0 && (
          <span class="todo__count num">
            {tasks.length - open}/{tasks.length} xong
          </span>
        )}
      </header>
      {tasks.length > 0 && (
        <ul class="todo__list" role="list">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </ul>
      )}
      <form class="todo__add" onSubmit={submit}>
        <Icon name="plus" />
        <input
          class="todo__input"
          value={draft}
          maxLength={LIMITS.task}
          placeholder={
            tasks.length
              ? 'Thêm một việc nữa'
              : 'Viết một việc cần làm, hoặc thêm từ nhận xét của Blooom'
          }
          aria-label="Thêm việc cần làm"
          onInput={(e) => setDraft(e.currentTarget.value)}
        />
        {draft.trim() && (
          <button type="submit" class="btn btn--sm">
            Thêm <kbd class="kbd">↵</kbd>
          </button>
        )}
      </form>
    </section>
  );
}

export function TaskRow({ task, showRecord = false }: { task: TaskDTO; showRecord?: boolean }) {
  const pending = task.id.startsWith('tmp_');
  return (
    <li class={`task ${task.done ? 'is-done' : ''} ${pending ? 'is-pending' : ''}`}>
      <button
        type="button"
        class="task__check"
        role="checkbox"
        aria-checked={task.done}
        aria-label={
          task.done ? `Bỏ đánh dấu xong: ${task.text}` : `Đánh dấu đã xong: ${task.text}`
        }
        disabled={pending}
        onClick={() => void toggleTask(task)}
      >
        <Icon name="check" size={12} />
      </button>
      <span class="task__text">
        {task.text}
        {showRecord && task.recordTitle !== undefined && (
          <a class="task__from" {...link(paths.record(task.recordId))}>
            {task.recordTitle || 'Ghi chép chưa đặt tên'}
          </a>
        )}
      </span>
      {task.source === 'ai' && (
        <span class="task__ai" data-tip="Thêm từ nhận xét của Blooom" data-tip-side="left">
          <Icon name="sparkle" size={12} />
        </span>
      )}
      <button
        type="button"
        class="icon-btn task__remove"
        aria-label={`Xoá việc: ${task.text}`}
        disabled={pending}
        onClick={() => void removeTask(task)}
      >
        <Icon name="close" size={14} />
      </button>
    </li>
  );
}

function RecordSkeleton() {
  return (
    <div class="record record--split" aria-busy="true" aria-label="Đang mở ghi chép">
      <div class="record__note">
        <div class="editor">
          <span class="skel" style={{ width: '120px', height: '26px' }} />
          <span class="skel" style={{ width: '70%', height: '34px', marginTop: '28px' }} />
          <span class="skel" style={{ width: '96%', height: '14px', marginTop: '28px' }} />
          <span class="skel" style={{ width: '88%', height: '14px', marginTop: '12px' }} />
          <span class="skel" style={{ width: '64%', height: '14px', marginTop: '12px' }} />
        </div>
      </div>
      <div class="record__divider" />
      <div class="record__review">
        <div class="insight">
          <span class="skel" style={{ width: '100%', height: '148px', borderRadius: '12px' }} />
          <span class="skel" style={{ width: '100%', height: '120px', borderRadius: '12px' }} />
        </div>
      </div>
    </div>
  );
}

/**
 * Every note in the workspace as one dense, scannable list. Filter by kind,
 * search as you type, and move with the arrow keys.
 */
import { useMemo, useRef, useState } from 'preact/hooks';
import { KINDS, type KindId } from '@shared/kinds';
import type { RecordSummary } from '@shared/types';
import { ago } from '../lib/format';
import { link, navigate, paths } from '../lib/router';
import { createRecord, creating, records, removeRecord, togglePin } from '../state';
import { Icon } from '../ui/Icon';
import { Empty, KindDot, ScoreChip } from '../ui/primitives';
import { Samples } from './Home';

/** Vietnamese-friendly matching: "ngu" finds "ngủ". */
export const fold = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

export function Records() {
  const list = records.value;
  const [kind, setKind] = useState<KindId | 'all'>('all');
  const [query, setQuery] = useState('');
  const listRef = useRef<HTMLUListElement>(null);

  const shown = useMemo(() => {
    if (!list) return [];
    const q = fold(query.trim());
    return list.filter(
      (r) =>
        (kind === 'all' || r.kind === kind) &&
        (!q || fold(r.title).includes(q) || fold(r.excerpt).includes(q))
    );
  }, [list, kind, query]);

  const moveFocus = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const rows = [...(listRef.current?.querySelectorAll<HTMLElement>('.row') ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const next =
      rows[event.key === 'ArrowDown' ? at + 1 : at - 1] ?? (at < 0 ? rows[0] : undefined);
    if (next) {
      event.preventDefault();
      next.focus();
    }
  };

  return (
    <div class="page">
      <header class="page__head">
        <div>
          <h1 class="page__title">Ghi chép</h1>
          <p class="page__sub">
            {list === null
              ? 'Đang tải…'
              : list.length === 0
                ? 'Mỗi ghi chép là một điều bạn muốn làm rõ.'
                : `${list.length} ghi chép trong không gian này`}
          </p>
        </div>
        {list && list.length > 0 && (
          <div class="page__tools">
            <label class="searchbox">
              <Icon name="search" />
              <input
                class="searchbox__input"
                type="search"
                value={query}
                placeholder="Tìm theo tên hoặc nội dung"
                aria-label="Tìm ghi chép"
                onInput={(e) => setQuery(e.currentTarget.value)}
                onKeyDown={moveFocus}
              />
            </label>
          </div>
        )}
      </header>

      {list === null ? (
        <div class="card list" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => (
            <div class="row row--skel" key={i}>
              <span class="skel" style={{ width: '8px', height: '8px', borderRadius: '50%' }} />
              <span class="skel" style={{ width: `${46 - i * 4}%`, height: '13px' }} />
              <span
                class="skel"
                style={{ width: '42px', height: '13px', marginLeft: 'auto' }}
              />
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <>
          <Empty
            title="Chưa có ghi chép nào"
            action={
              <button
                type="button"
                class="btn btn--primary"
                disabled={creating.value}
                onClick={() => void createRecord('ke-hoach')}
              >
                <Icon name="plus" />
                Viết ghi chép đầu tiên
              </button>
            }
          >
            Viết ra một kế hoạch, một quyết định, một nỗi lo hay một thói quen. Blooom đọc và
            chỉ cho bạn chỗ đã rõ, chỗ còn vướng.
          </Empty>
          <Samples />
        </>
      ) : (
        <>
          <div class="seg filter" role="group" aria-label="Lọc theo loại ghi chép">
            <button
              type="button"
              class="seg__item"
              aria-pressed={kind === 'all'}
              onClick={() => setKind('all')}
            >
              Tất cả <span class="num filter__n">{list.length}</span>
            </button>
            {KINDS.map((k) => {
              const n = list.filter((r) => r.kind === k.id).length;
              return (
                <button
                  key={k.id}
                  type="button"
                  class="seg__item"
                  aria-pressed={kind === k.id}
                  data-kind={k.tone}
                  onClick={() => setKind(k.id)}
                >
                  <span class="kind-dot" aria-hidden="true" />
                  {k.label} <span class="num filter__n">{n}</span>
                </button>
              );
            })}
          </div>

          {shown.length === 0 ? (
            <Empty
              title="Không thấy ghi chép nào khớp"
              action={
                <button
                  type="button"
                  class="btn"
                  onClick={() => {
                    setQuery('');
                    setKind('all');
                  }}
                >
                  Bỏ lọc
                </button>
              }
            >
              Thử gõ ít chữ hơn, hoặc bỏ bộ lọc đang chọn.
            </Empty>
          ) : (
            <ul ref={listRef} class="card list" role="list">
              {shown.map((record) => (
                <RecordRow key={record.id} record={record} onKeyDown={moveFocus} />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function RecordRow({
  record,
  onKeyDown
}: {
  record: RecordSummary;
  onKeyDown: (event: KeyboardEvent) => void;
}) {
  const to = link(paths.record(record.id));
  return (
    <li class="list__item">
      <a class="row row--wide" href={to.href} onClick={to.onClick} onKeyDown={onKeyDown}>
        <KindDot kind={record.kind} />
        <span class="row__main">
          <span class="row__title truncate">
            {record.pinned && <Icon name="pin" size={13} class="row__pin" title="Đã ghim" />}
            {record.title || 'Chưa đặt tiêu đề'}
          </span>
          <span class="row__sub truncate">{record.excerpt || 'Chưa viết gì'}</span>
        </span>
        {record.openTasks > 0 && (
          <span
            class="row__tasks"
            data-tip={`${record.openTasks} việc chưa xong`}
            data-tip-side="left"
          >
            <Icon name="tasks" size={14} />
            <span class="num">{record.openTasks}</span>
          </span>
        )}
        <ScoreChip score={record.score} stale={record.stale} />
        <span class="row__time">{ago(record.updatedAt)}</span>
      </a>
      <span class="list__actions">
        <button
          type="button"
          class="icon-btn"
          aria-label={record.pinned ? `Bỏ ghim: ${record.title}` : `Ghim: ${record.title}`}
          aria-pressed={record.pinned}
          data-tip={record.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
          data-tip-side="top"
          onClick={() => void togglePin(record.id)}
        >
          <Icon name="pin" />
        </button>
        <button
          type="button"
          class="icon-btn"
          aria-label={`Xoá: ${record.title || 'ghi chép chưa đặt tên'}`}
          data-tip="Xoá"
          data-tip-side="top"
          onClick={() => {
            removeRecord(record.id);
            navigate(paths.records, { replace: true });
          }}
        >
          <Icon name="trash" />
        </button>
      </span>
    </li>
  );
}

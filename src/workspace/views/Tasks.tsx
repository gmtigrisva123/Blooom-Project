/**
 * Every task in the workspace, grouped under the note it came from, so a
 * small step is never separated from the reason it exists.
 */
import { useMemo, useState } from 'preact/hooks';
import type { TaskDTO } from '@shared/types';
import { link, paths } from '../lib/router';
import { records, tasks } from '../state';
import { Icon } from '../ui/Icon';
import { Empty, KindDot } from '../ui/primitives';
import { TaskRow } from './RecordView';

export function Tasks() {
  const all = tasks.value;
  const [showDone, setShowDone] = useState(false);
  const open = all?.filter((t) => !t.done).length ?? 0;
  const done = (all?.length ?? 0) - open;

  const groups = useMemo(() => {
    const byRecord = new Map<string, TaskDTO[]>();
    for (const task of all ?? []) {
      if (task.done && !showDone) continue;
      const list = byRecord.get(task.recordId) ?? [];
      list.push(task);
      byRecord.set(task.recordId, list);
    }
    return [...byRecord.entries()].map(([recordId, list]) => ({
      recordId,
      title: list[0]?.recordTitle ?? '',
      kind: list[0]?.recordKind,
      // Open first, then oldest first: the order the steps were meant in.
      tasks: [...list].sort(
        (a, b) => Number(a.done) - Number(b.done) || a.createdAt.localeCompare(b.createdAt)
      )
    }));
  }, [all, showDone]);

  const newest = records.value?.[0];

  return (
    <div class="page">
      <header class="page__head">
        <div>
          <h1 class="page__title">Việc cần làm</h1>
          <p class="page__sub">
            {all === null
              ? 'Đang tải…'
              : all.length === 0
                ? 'Những bước nhỏ rút ra từ các ghi chép của bạn.'
                : `${open} việc đang chờ · ${done} việc đã xong`}
          </p>
        </div>
        {done > 0 && (
          <div class="page__tools">
            <button
              type="button"
              class="btn btn--sm btn--ghost"
              aria-pressed={showDone}
              onClick={() => setShowDone((v) => !v)}
            >
              <Icon name={showDone ? 'eyeOff' : 'eye'} size={14} />
              {showDone ? 'Ẩn việc đã xong' : 'Hiện việc đã xong'}
            </button>
          </div>
        )}
      </header>

      {all === null ? (
        <div class="card list" aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => (
            <div class="row row--skel" key={i}>
              <span class="skel" style={{ width: '16px', height: '16px' }} />
              <span class="skel" style={{ width: `${58 - i * 6}%`, height: '13px' }} />
            </div>
          ))}
        </div>
      ) : all.length === 0 ? (
        <Empty
          title="Chưa có việc nào"
          action={
            newest ? (
              <a class="btn btn--primary" {...link(paths.record(newest.id))}>
                Mở ghi chép gần nhất
                <Icon name="arrowRight" />
              </a>
            ) : (
              <a class="btn btn--primary" {...link(paths.home)}>
                Viết ghi chép đầu tiên
                <Icon name="arrowRight" />
              </a>
            )
          }
        >
          Việc cần làm xuất hiện ở đây khi bạn bấm “Thêm” ở một gợi ý của Blooom, hoặc tự viết
          trong một ghi chép.
        </Empty>
      ) : groups.length === 0 ? (
        <Empty
          title="Xong hết rồi"
          action={
            <button type="button" class="btn" onClick={() => setShowDone(true)}>
              Xem lại {done} việc đã xong
            </button>
          }
        >
          Không còn việc nào đang chờ. Nhẹ đầu thật.
        </Empty>
      ) : (
        <div class="groups">
          {groups.map((group) => (
            <section class="card group" key={group.recordId}>
              <a class="group__head" {...link(paths.record(group.recordId))}>
                {group.kind && <KindDot kind={group.kind} />}
                <span class="truncate">{group.title || 'Ghi chép chưa đặt tên'}</span>
                <Icon name="chevronRight" size={14} />
              </a>
              <ul class="todo__list" role="list">
                {group.tasks.map((task) => (
                  <TaskRow key={task.id} task={task} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

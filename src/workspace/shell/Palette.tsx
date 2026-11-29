/**
 * The command palette (Ctrl/⌘ K): one box that finds a note or does a thing.
 * Matching ignores Vietnamese tone marks, so "ngu som" finds "Ngủ sớm".
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { KINDS } from '@shared/kinds';
import { BASE } from '../lib/api';
import { useLayer } from '../lib/hooks';
import { navigate, paths } from '../lib/router';
import {
  accountOpen,
  createRecord,
  paletteOpen,
  records,
  resolvedTheme,
  setTheme,
  signOut,
  switchWorkspace,
  toggleSidebar,
  workspaceId,
  workspaces
} from '../state';
import { Icon, type IconName } from '../ui/Icon';
import { KindDot, Scrim, ScoreChip } from '../ui/primitives';
import { fold } from '../views/Records';
import type { KindId } from '@shared/kinds';

interface Command {
  id: string;
  group: 'Tạo mới' | 'Ghi chép' | 'Đi tới' | 'Không gian' | 'Cài đặt';
  label: string;
  hint?: string;
  icon?: IconName;
  kind?: KindId;
  score?: number | null;
  stale?: boolean;
  /** Extra words to match on besides the label. */
  words?: string;
  run: () => void;
}

export function Palette() {
  const mode = paletteOpen.value;
  if (!mode) return null;
  return <PaletteDialog key={mode} createOnly={mode === 'create'} />;
}

function PaletteDialog({ createOnly }: { createOnly: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const close = () => (paletteOpen.value = false);
  useLayer(ref, close, { initialFocus: 'input' });

  const commands = useMemo<Command[]>(() => {
    const create: Command[] = KINDS.map((kind) => ({
      id: `new-${kind.id}`,
      group: 'Tạo mới',
      label: `Ghi chép mới: ${kind.label}`,
      hint: kind.hint,
      kind: kind.id,
      words: 'tao moi viet them new',
      run: () => void createRecord(kind.id)
    }));
    if (createOnly) return create;

    const notes: Command[] = (records.value ?? []).map((record) => ({
      id: `rec-${record.id}`,
      group: 'Ghi chép',
      label: record.title || 'Chưa đặt tiêu đề',
      hint: record.excerpt,
      kind: record.kind,
      score: record.score,
      stale: record.stale,
      words: record.excerpt,
      run: () => navigate(paths.record(record.id))
    }));
    const go: Command[] = [
      {
        id: 'go-home',
        group: 'Đi tới',
        label: 'Hôm nay',
        icon: 'horizon',
        run: () => navigate(paths.home)
      },
      {
        id: 'go-records',
        group: 'Đi tới',
        label: 'Tất cả ghi chép',
        icon: 'notes',
        run: () => navigate(paths.records)
      },
      {
        id: 'go-tasks',
        group: 'Đi tới',
        label: 'Việc cần làm',
        icon: 'tasks',
        run: () => navigate(paths.tasks)
      },
      {
        id: 'go-tools',
        group: 'Đi tới',
        label: 'Sáu công cụ của Blooom',
        icon: 'grid',
        hint: 'Trời, tiền, thở, gia đình, gỡ rối, giấc ngủ',
        run: () => location.assign(BASE)
      }
    ];
    const spaces: Command[] = workspaces.value
      .filter((w) => w.id !== workspaceId.value)
      .map((w) => ({
        id: `ws-${w.id}`,
        group: 'Không gian',
        label: `Chuyển sang “${w.name}”`,
        icon: 'layers',
        words: 'khong gian doi chuyen',
        run: () => void switchWorkspace(w.id)
      }));
    const settings: Command[] = [
      {
        id: 'theme',
        group: 'Cài đặt',
        label:
          resolvedTheme.value === 'dark' ? 'Đổi sang giao diện sáng' : 'Đổi sang giao diện tối',
        icon: resolvedTheme.value === 'dark' ? 'sun' : 'moon',
        words: 'theme mau nen sang toi dark light',
        run: () => setTheme(resolvedTheme.value === 'dark' ? 'light' : 'dark')
      },
      {
        id: 'sidebar',
        group: 'Cài đặt',
        label: 'Thu gọn hoặc mở rộng thanh bên',
        icon: 'sidebar',
        hint: 'Phím [',
        run: toggleSidebar
      },
      {
        id: 'account',
        group: 'Cài đặt',
        label: 'Tài khoản và dữ liệu',
        icon: 'user',
        words: 'mat khau xoa tai du lieu export ten',
        run: () => (accountOpen.value = true)
      },
      {
        id: 'logout',
        group: 'Cài đặt',
        label: 'Đăng xuất',
        icon: 'logout',
        run: () => void signOut()
      }
    ];
    return [...create, ...notes, ...go, ...spaces, ...settings];
  }, [createOnly]);

  const shown = useMemo(() => {
    const q = fold(query.trim());
    if (!q) {
      // With nothing typed, show what is most likely wanted: creating, the
      // few latest notes, and where to go.
      const notes = commands.filter((c) => c.group === 'Ghi chép').slice(0, 5);
      return commands.filter((c) => c.group !== 'Ghi chép' || notes.includes(c));
    }
    const terms = q.split(/\s+/);
    return commands.filter((c) => {
      const haystack = fold(`${c.label} ${c.words ?? ''} ${c.group}`);
      return terms.every((term) => haystack.includes(term));
    });
  }, [commands, query]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const choose = (command: Command | undefined) => {
    if (!command) return;
    close();
    command.run();
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((i) => (shown.length ? (i + 1) % shown.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => (shown.length ? (i - 1 + shown.length) % shown.length : 0));
    } else if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      choose(shown[active]);
    }
  };

  let lastGroup = '';
  return (
    <>
      <Scrim onClose={close} />
      <div
        ref={ref}
        class="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Tìm hoặc gõ lệnh"
      >
        <div class="palette__head">
          <Icon name="search" />
          <input
            class="palette__input"
            value={query}
            placeholder={
              createOnly
                ? 'Bạn sắp viết về điều gì?'
                : 'Tìm ghi chép, hoặc gõ việc bạn muốn làm'
            }
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={shown[active] ? `cmd-${shown[active].id}` : undefined}
            aria-autocomplete="list"
            onInput={(e) => setQuery(e.currentTarget.value)}
            onKeyDown={onKey}
          />
          <kbd class="kbd">Esc</kbd>
        </div>
        <div
          ref={listRef}
          class="palette__list"
          id="palette-list"
          role="listbox"
          aria-label="Kết quả"
        >
          {shown.length === 0 ? (
            <p class="palette__none">
              Không thấy gì khớp với “{query}”. Thử gõ ít chữ hơn nhé.
            </p>
          ) : (
            shown.map((command, i) => {
              const header = command.group !== lastGroup ? command.group : null;
              lastGroup = command.group;
              return (
                <div key={command.id} role="presentation">
                  {header && <p class="label palette__group">{header}</p>}
                  <button
                    type="button"
                    id={`cmd-${command.id}`}
                    class="palette__item"
                    role="option"
                    aria-selected={i === active}
                    data-active={i === active}
                    tabIndex={-1}
                    onPointerMove={() => i !== active && setActive(i)}
                    onClick={() => choose(command)}
                  >
                    {command.kind ? (
                      <KindDot kind={command.kind} />
                    ) : (
                      command.icon && <Icon name={command.icon} />
                    )}
                    <span class="palette__label truncate">{command.label}</span>
                    {command.hint && <span class="palette__hint truncate">{command.hint}</span>}
                    {command.score !== undefined && command.group === 'Ghi chép' && (
                      <ScoreChip score={command.score} stale={command.stale ?? false} />
                    )}
                    {i === active && <Icon name="enter" size={14} class="palette__enter" />}
                  </button>
                </div>
              );
            })
          )}
        </div>
        <div class="palette__foot" aria-hidden="true">
          <span>
            <kbd class="kbd">↑</kbd> <kbd class="kbd">↓</kbd> để chọn
          </span>
          <span>
            <kbd class="kbd">↵</kbd> để mở
          </span>
        </div>
      </div>
    </>
  );
}

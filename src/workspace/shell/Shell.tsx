/**
 * The frame around every screen: a sidebar that collapses to a rail, a top
 * bar that always says where you are and offers the one next action, and the
 * main panel the screens are drawn in.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { KINDS, LIMITS } from '@shared/kinds';
import type { AiState } from '@shared/types';
import { BASE } from '../lib/api';
import { initial, minutesUntil, MOD } from '../lib/format';
import { isTyping, useKey, useMedia } from '../lib/hooks';
import { link, paths, route } from '../lib/router';
import {
  accountOpen,
  aiStatus,
  confirm,
  createRecord,
  createWorkspace,
  creating,
  deleteWorkspace,
  details,
  mobileNavOpen,
  openTasks,
  paletteOpen,
  records,
  refreshAiStatus,
  renameWorkspace,
  runs,
  setTheme,
  sidebarCollapsed,
  signOut,
  startReview,
  switchWorkspace,
  theme,
  toast,
  toggleSidebar,
  user,
  workspace,
  workspaces,
  type ThemeChoice
} from '../state';
import { Icon, Logo, type IconName } from '../ui/Icon';
import { Kbd, KindDot, Popover, Scrim } from '../ui/primitives';

export function Shell({ children }: { children: ComponentChildren }) {
  const narrow = useMedia('(max-width: 860px)');
  const collapsed = !narrow && sidebarCollapsed.value;
  const navOpen = narrow && mobileNavOpen.value;

  // The AI badge stays honest: checked on arrival, once a minute, and
  // whenever the tab comes back to the front.
  useEffect(() => {
    void refreshAiStatus();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void refreshAiStatus();
    }, 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshAiStatus();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // One quiet line when the AI goes away and one when it is back.
  const lastState = useRef<AiState | null>(null);
  const state = aiStatus.value?.state ?? null;
  useEffect(() => {
    const before = lastState.current;
    lastState.current = state;
    if (!before || !state || before === state) return;
    if (state === 'paused') {
      // If a review just failed on screen, its own card already says this.
      if (Object.values(runs.value).some((run) => run?.error)) return;
      const at = aiStatus.value?.retryAt;
      toast(
        `AI đang tạm nghỉ${at ? `, khoảng ${minutesUntil(at)} phút nữa sẽ trở lại` : ''}. Ghi chép của bạn vẫn lưu bình thường.`,
        { tone: 'info', ms: 6000 }
      );
    } else if (before === 'paused' && state === 'ready') {
      toast('AI đã sẵn sàng trở lại.');
    }
  }, [state]);

  useKey((event) => {
    const mod = event.metaKey || event.ctrlKey;
    if (mod && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      paletteOpen.value = paletteOpen.value ? false : 'all';
      return;
    }
    if (mod || event.altKey || isTyping(event.target) || paletteOpen.value) return;
    if (event.key === '[') {
      event.preventDefault();
      toggleSidebar();
    } else if (event.key.toLowerCase() === 'c') {
      event.preventDefault();
      paletteOpen.value = 'create';
    }
  });

  // Moving to another screen closes the mobile drawer.
  const current = route.value;
  useEffect(() => {
    mobileNavOpen.value = false;
  }, [current]);

  return (
    <div class={`shell ${collapsed ? 'is-collapsed' : ''} ${navOpen ? 'is-nav-open' : ''}`}>
      <a class="skip-link" href="#main">
        Bỏ qua tới nội dung
      </a>
      {navOpen && <Scrim class="shell__scrim" onClose={() => (mobileNavOpen.value = false)} />}
      <Sidebar collapsed={collapsed} />
      <div class="shell__main">
        <Topbar narrow={narrow} />
        <main class="shell__content" id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- sidebar

function Sidebar({ collapsed }: { collapsed: boolean }) {
  const list = records.value ?? [];
  const pinned = list.filter((r) => r.pinned).slice(0, 5);
  const recent = [...list]
    .filter((r) => !r.pinned)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);
  const current = route.value;
  const at = (name: string) =>
    current.name === name || (name === 'records' && current.name === 'record');

  return (
    <aside class="side" aria-label="Điều hướng">
      <div class="side__top">
        <WorkspaceSwitch collapsed={collapsed} />
      </div>

      <NewNote collapsed={collapsed} />

      <nav class="side__nav" aria-label="Các phần chính">
        <NavItem
          path={paths.home}
          icon="horizon"
          label="Hôm nay"
          active={at('home')}
          collapsed={collapsed}
        />
        <NavItem
          path={paths.records}
          icon="notes"
          label="Ghi chép"
          active={at('records')}
          collapsed={collapsed}
          count={list.length || undefined}
        />
        <NavItem
          path={paths.tasks}
          icon="tasks"
          label="Việc cần làm"
          active={at('tasks')}
          collapsed={collapsed}
          count={openTasks.value.length || undefined}
        />
      </nav>

      {!collapsed && (
        <div class="side__lists">
          {pinned.length > 0 && (
            <NoteLinks
              title="Đã ghim"
              items={pinned}
              currentId={current.name === 'record' ? current.id : null}
            />
          )}
          {recent.length > 0 && (
            <NoteLinks
              title="Gần đây"
              items={recent}
              currentId={current.name === 'record' ? current.id : null}
            />
          )}
        </div>
      )}

      <div class="side__bottom">
        <AiBadge collapsed={collapsed} />
        <AccountButton collapsed={collapsed} />
      </div>
    </aside>
  );
}

function NavItem({
  path,
  icon,
  label,
  active,
  collapsed,
  count
}: {
  path: string;
  icon: IconName;
  label: string;
  active: boolean;
  collapsed: boolean;
  count?: number | undefined;
}) {
  return (
    <a
      class="nav"
      {...link(path)}
      aria-current={active ? 'page' : undefined}
      data-tip={collapsed ? label : undefined}
      data-tip-side="right"
    >
      <Icon name={icon} />
      <span class="nav__label">{label}</span>
      {count !== undefined && <span class="nav__count num">{count}</span>}
    </a>
  );
}

function NoteLinks({
  title,
  items,
  currentId
}: {
  title: string;
  items: { id: string; title: string; kind: (typeof KINDS)[number]['id'] }[];
  currentId: string | null;
}) {
  return (
    <div class="side__group">
      <p class="label side__group-title">{title}</p>
      <ul role="list">
        {items.map((item) => (
          <li key={item.id}>
            <a
              class="nav nav--note"
              {...link(paths.record(item.id))}
              aria-current={item.id === currentId ? 'page' : undefined}
            >
              <KindDot kind={item.kind} />
              <span class="nav__label truncate">{item.title || 'Chưa đặt tiêu đề'}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** "Ghi chép mới": pick what you are about to write, in one click. */
function NewNote({ collapsed }: { collapsed: boolean }) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={anchor}
        type="button"
        class="side__new"
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={creating.value}
        data-tip={collapsed ? 'Ghi chép mới' : undefined}
        data-tip-side="right"
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="plus" />
        <span class="side__new-label">Ghi chép mới</span>
        {!collapsed && <Kbd keys="C" />}
      </button>
      {open && (
        <KindMenu
          anchor={anchor}
          side={collapsed ? 'right' : 'bottom'}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export function KindMenu({
  anchor,
  onClose,
  align = 'start',
  side = 'bottom'
}: {
  anchor: { current: HTMLElement | null };
  onClose: () => void;
  align?: 'start' | 'end';
  side?: 'bottom' | 'right';
}) {
  return (
    <Popover
      anchor={anchor}
      align={align}
      side={side}
      onClose={onClose}
      label="Chọn loại ghi chép mới"
    >
      <p class="label menu__label">Bạn sắp viết về điều gì?</p>
      {KINDS.map((kind) => (
        <button
          type="button"
          class="menu__item menu__item--tall"
          key={kind.id}
          onClick={() => {
            onClose();
            void createRecord(kind.id);
          }}
        >
          <KindDot kind={kind.id} />
          <span>
            <strong>{kind.label}</strong>
            <span class="menu__sub">{kind.hint}</span>
          </span>
        </button>
      ))}
    </Popover>
  );
}

function WorkspaceSwitch({ collapsed }: { collapsed: boolean }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'list' | 'create' | 'rename'>('list');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const current = workspace.value;
  const all = workspaces.value;

  const close = () => {
    setOpen(false);
    setMode('list');
    setName('');
  };

  const submit = async (event: Event) => {
    event.preventDefault();
    const clean = name.trim();
    if (!clean || busy) return;
    setBusy(true);
    const ok =
      mode === 'create'
        ? await createWorkspace(clean)
        : current
          ? await renameWorkspace(current.id, clean)
          : false;
    setBusy(false);
    if (ok) close();
  };

  const remove = async () => {
    if (!current) return;
    close();
    const ok = await confirm({
      title: `Xoá “${current.name}”?`,
      body: 'Mọi ghi chép, nhận xét và việc cần làm trong không gian này sẽ bị xoá hẳn và không lấy lại được.',
      confirmLabel: 'Xoá không gian',
      danger: true
    });
    if (ok) await deleteWorkspace(current.id);
  };

  return (
    <>
      <button
        ref={anchor}
        type="button"
        class="ws-switch"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Không gian đang mở: ${current?.name ?? ''}. Bấm để đổi.`}
        data-tip={collapsed ? current?.name : undefined}
        data-tip-side="right"
        onClick={() => (open ? close() : setOpen(true))}
      >
        <span class="ws-switch__mark" aria-hidden="true">
          <Logo compact />
        </span>
        <span class="ws-switch__name truncate">{current?.name ?? 'Không gian'}</span>
        <Icon name="chevronUpDown" size={14} class="ws-switch__chev" />
      </button>
      {open && (
        <Popover
          anchor={anchor}
          onClose={close}
          side={collapsed ? 'right' : 'bottom'}
          label="Không gian làm việc"
          class="pop--ws"
        >
          {mode === 'list' ? (
            <>
              <p class="label menu__label">Không gian của bạn</p>
              {all.map((w) => (
                <button
                  type="button"
                  class="menu__item"
                  key={w.id}
                  data-active={w.id === current?.id}
                  onClick={() => {
                    close();
                    void switchWorkspace(w.id);
                  }}
                >
                  <span class="ws-avatar" aria-hidden="true">
                    {initial(w.name.replace(/^Không gian của\s+/i, ''))}
                  </span>
                  <span class="truncate">{w.name}</span>
                  {w.id === current?.id && <Icon name="check" class="menu__meta" />}
                </button>
              ))}
              <div class="menu__sep" />
              <button type="button" class="menu__item" onClick={() => setMode('create')}>
                <Icon name="plus" />
                Tạo không gian mới
              </button>
              <button
                type="button"
                class="menu__item"
                onClick={() => {
                  setName(current?.name ?? '');
                  setMode('rename');
                }}
              >
                <Icon name="edit" />
                Đổi tên không gian này
              </button>
              <button
                type="button"
                class="menu__item menu__item--danger"
                disabled={all.length <= 1}
                data-tip={all.length <= 1 ? 'Cần còn ít nhất một không gian' : undefined}
                data-tip-side="right"
                onClick={() => void remove()}
              >
                <Icon name="trash" />
                Xoá không gian này
              </button>
            </>
          ) : (
            <form class="pop__form" onSubmit={submit}>
              <label class="field">
                <span class="field__label">
                  {mode === 'create' ? 'Tên không gian mới' : 'Tên mới cho không gian này'}
                </span>
                <input
                  class="input"
                  value={name}
                  maxLength={LIMITS.workspaceName}
                  placeholder="Ví dụ: Việc nhà, Chuyện công ty"
                  onInput={(e) => setName(e.currentTarget.value)}
                />
              </label>
              <div class="pop__form-actions">
                <button
                  type="button"
                  class="btn btn--sm btn--ghost"
                  onClick={() => setMode('list')}
                >
                  Quay lại
                </button>
                <button
                  type="submit"
                  class="btn btn--sm btn--primary"
                  disabled={!name.trim() || busy}
                >
                  {busy && <span class="spinner" />}
                  {mode === 'create' ? 'Tạo' : 'Lưu tên'}
                </button>
              </div>
            </form>
          )}
        </Popover>
      )}
    </>
  );
}

const AI_COPY: Record<AiState, { label: string; detail: string }> = {
  ready: { label: 'AI sẵn sàng', detail: 'Blooom nhận xét được ngay.' },
  busy: { label: 'AI đang đông', detail: 'Vẫn nhận xét được, có thể chậm hơn một chút.' },
  paused: {
    label: 'AI tạm nghỉ',
    detail: 'Lượt dùng lúc này đã hết. Ghi chép vẫn lưu bình thường.'
  },
  off: { label: 'AI chưa bật', detail: 'Phần nhận xét chưa được kết nối ở đây.' }
};

/** One calm word about the AI. Models and providers are never mentioned. */
function AiBadge({ collapsed }: { collapsed: boolean }) {
  const status = aiStatus.value;
  if (!status) {
    return (
      <div class="ai-badge" aria-busy="true">
        <span class="skel" style={{ width: collapsed ? '8px' : '92px', height: '8px' }} />
      </div>
    );
  }
  const copy = AI_COPY[status.state];
  const detail =
    status.state === 'paused' && status.retryAt
      ? `Khoảng ${minutesUntil(status.retryAt)} phút nữa sẽ trở lại. Ghi chép vẫn lưu bình thường.`
      : copy.detail;
  return (
    <div
      class="ai-badge"
      data-state={status.state}
      role="status"
      data-tip={detail}
      data-tip-side={collapsed ? 'right' : 'top'}
    >
      <span class="ai-badge__dot" aria-hidden="true" />
      <span class="ai-badge__label">{copy.label}</span>
      <span class="sr-only">. {detail}</span>
    </div>
  );
}

const THEMES: { id: ThemeChoice; label: string; icon: IconName }[] = [
  { id: 'system', label: 'Theo máy', icon: 'monitor' },
  { id: 'dark', label: 'Tối', icon: 'moon' },
  { id: 'light', label: 'Sáng', icon: 'sun' }
];

function AccountButton({ collapsed }: { collapsed: boolean }) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const me = user.value;
  if (!me) return null;
  return (
    <>
      <button
        ref={anchor}
        type="button"
        class="account"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Tài khoản của ${me.name}`}
        data-tip={collapsed ? me.name : undefined}
        data-tip-side="right"
        onClick={() => setOpen((v) => !v)}
      >
        <span class="avatar" aria-hidden="true">
          {initial(me.name)}
        </span>
        <span class="account__name truncate">{me.name}</span>
        <Icon name="more" class="account__more" />
      </button>
      {open && (
        <Popover
          anchor={anchor}
          side={collapsed ? 'right' : 'top'}
          onClose={() => setOpen(false)}
          label="Tài khoản"
        >
          <div class="account__card">
            <span class="avatar avatar--lg" aria-hidden="true">
              {initial(me.name)}
            </span>
            <span class="account__who">
              <strong class="truncate">{me.name}</strong>
              <span class="truncate">{me.email}</span>
            </span>
          </div>
          <div class="menu__sep" />
          <div class="account__theme">
            <span class="label">Giao diện</span>
            <div class="seg" role="radiogroup" aria-label="Giao diện">
              {THEMES.map((t) => (
                <button
                  type="button"
                  class="seg__item"
                  key={t.id}
                  role="radio"
                  aria-checked={theme.value === t.id}
                  onClick={() => setTheme(t.id)}
                >
                  <Icon name={t.icon} size={14} />
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div class="menu__sep" />
          <button
            type="button"
            class="menu__item"
            onClick={() => {
              setOpen(false);
              accountOpen.value = true;
            }}
          >
            <Icon name="user" />
            Tài khoản và dữ liệu
          </button>
          <a class="menu__item" href={BASE}>
            <Icon name="grid" />
            Sáu công cụ của Blooom
            <Icon name="arrowUpRight" size={14} class="menu__meta" />
          </a>
          <div class="menu__sep" />
          <button type="button" class="menu__item" onClick={() => void signOut()}>
            <Icon name="logout" />
            Đăng xuất
          </button>
        </Popover>
      )}
    </>
  );
}

// ---------------------------------------------------------------- top bar

function Topbar({ narrow }: { narrow: boolean }) {
  const current = route.value;
  const detail = current.name === 'record' ? details.value[current.id] : undefined;
  const section =
    current.name === 'home'
      ? 'Hôm nay'
      : current.name === 'tasks'
        ? 'Việc cần làm'
        : current.name === 'records' || current.name === 'record'
          ? 'Ghi chép'
          : '';

  return (
    <header class="topbar">
      <button
        type="button"
        class="icon-btn"
        aria-label={
          narrow
            ? 'Mở thanh điều hướng'
            : sidebarCollapsed.value
              ? 'Mở rộng thanh bên'
              : 'Thu gọn thanh bên'
        }
        data-tip={
          narrow
            ? undefined
            : sidebarCollapsed.value
              ? 'Mở rộng thanh bên  ['
              : 'Thu gọn thanh bên  ['
        }
        onClick={() => (narrow ? (mobileNavOpen.value = true) : toggleSidebar())}
      >
        <Icon name={narrow ? 'menu' : 'sidebar'} />
      </button>

      <nav class="crumbs" aria-label="Bạn đang ở đâu">
        <ol role="list">
          {!narrow && (
            <li>
              <a {...link(paths.home)} class="crumbs__link truncate">
                {workspace.value?.name ?? 'Không gian'}
              </a>
            </li>
          )}
          {section && (
            <li>
              {current.name === 'record' ? (
                <a {...link(paths.records)} class="crumbs__link">
                  {section}
                </a>
              ) : (
                <span class="crumbs__here" aria-current="page">
                  {section}
                </span>
              )}
            </li>
          )}
          {current.name === 'record' && (
            <li class="crumbs__last">
              <span class="crumbs__here truncate" aria-current="page">
                {detail ? detail.record.title || 'Chưa đặt tiêu đề' : '…'}
              </span>
            </li>
          )}
        </ol>
      </nav>

      <button type="button" class="topbar__search" onClick={() => (paletteOpen.value = 'all')}>
        <Icon name="search" />
        <span class="topbar__search-text">Tìm hoặc gõ lệnh</span>
        <Kbd keys={`${MOD} K`} />
      </button>

      <TopAction />
    </header>
  );
}

/** The one primary action for the screen you are on. */
function TopAction() {
  const current = route.value;
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);

  if (current.name === 'record') {
    const detail = details.value[current.id];
    const run = runs.value[current.id];
    const running = Boolean(run && !run.error);
    const short = !detail || detail.record.content.trim().length < LIMITS.minContentForReview;
    return (
      <button
        type="button"
        class="btn btn--primary topbar__cta"
        disabled={running || short || aiStatus.value?.state === 'off'}
        data-tip={short && detail ? 'Viết thêm vài câu để Blooom có ý mà đọc' : undefined}
        data-tip-side="left"
        onClick={() => void startReview(current.id, { scope: 'full' })}
      >
        {running ? <span class="spinner" /> : <Icon name="sparkle" />}
        <span class="topbar__cta-text">
          {running ? 'Đang nhận xét' : detail?.evaluation ? 'Nhận xét lại' : 'Nhờ nhận xét'}
        </span>
      </button>
    );
  }
  return (
    <>
      <button
        ref={anchor}
        type="button"
        class="btn btn--primary topbar__cta"
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={creating.value}
        onClick={() => setOpen((v) => !v)}
      >
        {creating.value ? <span class="spinner" /> : <Icon name="plus" />}
        <span class="topbar__cta-text">Ghi chép mới</span>
      </button>
      {open && <KindMenu anchor={anchor} align="end" onClose={() => setOpen(false)} />}
    </>
  );
}

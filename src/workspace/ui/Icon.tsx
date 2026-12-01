/**
 * Workspace icons. Same hand as the landing's set (24-unit grid, round caps
 * and joins) but drawn a touch lighter, because here they sit at 16px next
 * to 13px text instead of at display sizes.
 */
const PATHS = {
  // Navigation
  horizon:
    'M3 16.5h18M6.5 16.5a5.5 5.5 0 0 1 11 0M12 6V4M5.6 9.1 4.2 7.7M18.4 9.1l1.4-1.4M7 20h10',
  notes:
    'M7 3.5h7.5L19 8v11A1.5 1.5 0 0 1 17.5 20.5h-10A1.5 1.5 0 0 1 6 19V5A1.5 1.5 0 0 1 7.5 3.5zM14 3.5V8.5h5M9 12.5h6M9 16h4',
  tasks:
    'M4.5 6.5l1.6 1.6 3-3.2M4.5 13l1.6 1.6 3-3.2M4.5 19.2h4.2M12.5 7h7M12.5 13.5h7M12.5 19.2h7',
  sidebar:
    'M5.5 4.5h13A1.5 1.5 0 0 1 20 6v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18V6a1.5 1.5 0 0 1 1.5-1.5zM9.5 4.5v15',
  menu: 'M4.5 7h15M4.5 12h15M4.5 17h15',
  // Actions
  plus: 'M12 5v14M5 12h14',
  search: 'M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6zM20 20l-4.3-4.3',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  close: 'M6 6l12 12M18 6 6 18',
  more: 'M6 12h.01M12 12h.01M18 12h.01',
  pin: 'M9.5 4.5h5l-.6 5.2 3.1 3.3v1.5H7V13l3.1-3.3zM12 14.5V20',
  trash: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10.2 11v5M13.8 11v5',
  undo: 'M9 14 4.5 9.5 9 5M4.5 9.5h9a6 6 0 0 1 0 12H10',
  refresh: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4',
  compare:
    'M4.5 5h6v14h-6zM13.5 5h6v14h-6zM6.8 9h1.4M6.8 12h1.4M15.8 9h1.4M15.8 12h1.4M15.8 15h1.4',
  download: 'M12 4v11M7 10.5l5 5 5-5M5 20h14',
  stop: 'M7.5 7.5h9v9h-9z',
  edit: 'M4.5 19.5h4l10-10a2.8 2.8 0 0 0-4-4l-10 10zM13 7l4 4',
  // Arrows
  chevronDown: 'M6.5 9.5 12 15l5.5-5.5',
  chevronRight: 'M9.5 6.5 15 12l-5.5 5.5',
  chevronUpDown: 'M8 9.5 12 5.5l4 4M8 14.5l4 4 4-4',
  arrowRight: 'M4.5 12h15M13.5 6l6 6-6 6',
  arrowUp: 'M12 19V5M6 11l6-6 6 6',
  arrowUpRight: 'M7 17 17 7M8.5 7H17v8.5',
  enter: 'M19 5v7a3 3 0 0 1-3 3H5.5M9.5 11l-4 4 4 4',
  // Meaning
  sparkle:
    'M12 3c.7 4.6 3.7 7.6 8.3 8.3-4.6.7-7.6 3.7-8.3 8.3-.7-4.6-3.7-7.6-8.3-8.3C8.3 10.6 11.3 7.6 12 3z',
  sun: 'M12 16.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  moon: 'M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z',
  monitor:
    'M5 4.5h14A1.5 1.5 0 0 1 20.5 6v9A1.5 1.5 0 0 1 19 16.5H5A1.5 1.5 0 0 1 3.5 15V6A1.5 1.5 0 0 1 5 4.5zM9 20h6M12 16.5V20',
  clock: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 7.5V12l3 2',
  alert: 'M12 4 2.8 19.5h18.4zM12 10v4.5M12 17.2h.01',
  info: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 11v5.5M12 7.8h.01',
  mail: 'M5 5.5h14A1.5 1.5 0 0 1 20.5 7v10a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17V7A1.5 1.5 0 0 1 5 5.5zM4 7l8 6 8-6',
  lock: 'M7 10.5V8a5 5 0 0 1 10 0v2.5M6.5 10.5h11A1.5 1.5 0 0 1 19 12v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7a1.5 1.5 0 0 1 1.5-1.5z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0',
  logout: 'M14 4.5h3.5A1.5 1.5 0 0 1 19 6v12a1.5 1.5 0 0 1-1.5 1.5H14M10 8l-4 4 4 4M6 12h9',
  eye: 'M2.5 12c1-1.5 4.5-6 9.5-6s8.5 4.5 9.5 6c-1 1.5-4.5 6-9.5 6s-8.5-4.5-9.5-6zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeOff:
    'M3.5 3.5l17 17M10.6 6.1A9.6 9.6 0 0 1 12 6c5 0 8.5 4.5 9.5 6-.5.8-1.6 2.3-3.2 3.6M6.3 7.6C4.4 8.9 3.1 10.8 2.5 12c1 1.5 4.5 6 9.5 6a9.3 9.3 0 0 0 4.1-.9M9.9 9.9a3 3 0 0 0 4.2 4.2',
  grid: 'M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z',
  layers: 'M12 4 3.5 8.5 12 13l8.5-4.5zM3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5'
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  size = 16,
  class: cls = '',
  title
}: {
  name: IconName;
  size?: number;
  class?: string;
  title?: string;
}) {
  return (
    <svg
      class={`icon ${cls}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={size <= 16 ? 1.7 : 1.6}
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      <path d={PATHS[name]} />
    </svg>
  );
}

/** The wordmark, as on the landing: the last "o" is the sun. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span class={`logo ${compact ? 'logo--compact' : ''}`}>
      <span class="logo__art" aria-hidden="true">
        {!compact && <span class="logo__txt">bl</span>}
        {!compact && <span class="logo__o logo__o--1" />}
        {!compact && <span class="logo__o logo__o--2" />}
        <span class="logo__o logo__o--3" />
        {!compact && <span class="logo__txt">m</span>}
      </span>
      <span class="sr-only">Blooom</span>
    </span>
  );
}

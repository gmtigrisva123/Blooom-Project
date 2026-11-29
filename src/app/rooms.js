/**
 * Room code is split per instrument so the journey loads fast; each chunk is
 * fetched the first time it is needed (or a moment earlier, on hover/focus
 * of a link to it).
 */
export const LOADERS = {
  troi: () => import('../rooms/troi/TroiRoom.jsx'),
  'gia-that': () => import('../rooms/gia-that/GiaThatRoom.jsx'),
  tho: () => import('../rooms/tho/ThoRoom.jsx'),
  'con-bao-nhieu': () => import('../rooms/con-bao-nhieu/ConBaoNhieuRoom.jsx'),
  'go-roi': () => import('../rooms/go-roi/GoRoiRoom.jsx'),
  'dem-nay': () => import('../rooms/dem-nay/DemNayRoom.jsx')
};

const warm = new Set();

export function prefetchRoom(id) {
  if (warm.has(id) || !LOADERS[id]) return;
  warm.add(id);
  LOADERS[id]().catch(() => warm.delete(id));
}

/** How each room frames the sky. */
export const ROOM_SKY = {
  troi: { horizon: 0.1 },
  'gia-that': { horizon: -0.42 },
  tho: { horizon: 0.2 },
  'con-bao-nhieu': { horizon: 0.24 },
  'go-roi': { horizon: 0.1 },
  'dem-nay': { horizon: 0.18 }
};

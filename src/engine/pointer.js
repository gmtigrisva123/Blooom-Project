import { addTick } from './ticker.js';
import { damp } from './math.js';

/**
 * Normalised pointer position (0..1, y down) with a smoothed copy that the
 * sky and the parallax layers follow. `presence` fades to 0 when the pointer
 * leaves the window or has not moved for a while, so the light in the sky
 * does not hang in one spot forever.
 */
export const pointer = { x: 0.5, y: 0.4, sx: 0.5, sy: 0.4, presence: 0, idle: 0 };

let target = 0;

export function initPointer() {
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      pointer.x = e.clientX / innerWidth;
      pointer.y = e.clientY / innerHeight;
      pointer.idle = 0;
      target = 1;
    },
    { passive: true }
  );
  document.documentElement.addEventListener('pointerleave', () => (target = 0));

  addTick((dt) => {
    pointer.idle += dt;
    if (pointer.idle > 6) target = 0;
    pointer.sx = damp(pointer.sx, pointer.x, 5, dt);
    pointer.sy = damp(pointer.sy, pointer.y, 5, dt);
    pointer.presence = damp(pointer.presence, target, 2.5, dt);
  }, -90);
}

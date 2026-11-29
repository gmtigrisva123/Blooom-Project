import { addTick, clock } from '../engine/ticker.js';
import { scroll } from '../engine/scroll.js';
import { pointer } from '../engine/pointer.js';
import { quality, capQuality } from '../engine/quality.js';
import { motion } from '../engine/motion.js';
import { clamp } from '../engine/math.js';
import { sky } from './stage.js';
import { skyAt, createSkyColors } from './palette.js';
import { createSkyRenderer } from './renderer.js';

/**
 * Boot the sky on a canvas: the app loop around the renderer. Returns false
 * when WebGL2 is unavailable, in which case the CSS gradient fallback (driven
 * by the same stage) is used.
 * @param {HTMLCanvasElement} canvas
 * @param {{ onFirstFrame?: () => void }} [opts]
 */
export function startSky(canvas, opts = {}) {
  const renderer = createSkyRenderer(canvas);
  if (!renderer) return false;

  // Without a real GPU a full-rate full-screen shader would eat the main
  // thread. Draw it small and at a third of the frame rate there; the sky
  // moves slowly anyway.
  if (renderer.software) capQuality(0);
  const every = renderer.software ? 3 : 1;
  let frameNo = 0;

  const resize = () => {
    const s = quality.scale;
    renderer.setSize(canvas.clientWidth * s, canvas.clientHeight * s);
  };
  new ResizeObserver(resize).observe(canvas);
  quality.onChange(resize);
  resize();

  let first = true;
  let idle = 0;
  let bgTimer = 0;
  const rootStyle = document.documentElement.style;
  let skip = false;
  let frozenTime = clock.time;
  const extras = { pointer: [0.5, 0.5, 0], vel: 0, orbA: sky.orbA, orbB: sky.orbB };

  addTick((dt) => {
    const settling = sky.step(dt);
    if (renderer.lost) return;
    if (!first && ++frameNo % every !== 0) return;

    // Idle throttling: when nothing moves, half the frames are enough for
    // drifting clouds. Anything moving restores the full rate at once.
    const active =
      sky.busy || settling > 0.0005 || Math.abs(scroll.velocity) > 2 || pointer.idle < 0.6;
    idle = active ? 0 : idle + 1;
    if (idle > 90) {
      skip = !skip;
      if (skip) return;
    }

    const t = motion.reduced ? frozenTime : (frozenTime = clock.time);
    extras.pointer[0] = pointer.sx;
    extras.pointer[1] = 1 - pointer.sy;
    extras.pointer[2] = pointer.presence;
    extras.vel = motion.reduced ? 0 : clamp(scroll.velocity / 2600, -1, 1);
    extras.orbA = sky.orbA;
    extras.orbB = sky.orbB;
    const out = renderer.draw(sky.cur, t, extras);

    // Keep the page background (seen behind classic scrollbars and during
    // overscroll) the colour of the sky, a few times a second.
    bgTimer -= dt;
    if (bgTimer <= 0) {
      bgTimer = 0.25;
      const m = out.mid;
      const enc = (v) => Math.round(Math.pow(clamp(v * 0.85), 1 / 2.2) * 255);
      rootStyle.backgroundColor = `rgb(${enc(m[0])} ${enc(m[1])} ${enc(m[2])})`;
    }

    if (first) {
      first = false;
      // Wait for the frame to reach the screen before revealing it.
      requestAnimationFrame(() => opts.onFirstFrame?.());
    }
  }, 100);

  return true;
}

/**
 * No WebGL2: paint the same palette as a CSS gradient on <html>, a few times
 * a second at most. Less alive, still the right sky.
 */
export function startFallbackSky() {
  document.documentElement.classList.add('no-webgl');
  const colors = createSkyColors();
  const css = (c) =>
    `rgb(${c.map((v) => Math.round(Math.pow(clamp(v), 1 / 2.2) * 255)).join(' ')})`;
  let acc = 1;
  addTick((dt) => {
    sky.step(dt);
    acc += dt;
    if (acc < 0.12) return;
    acc = 0;
    skyAt(sky.cur.hour, colors);
    const s = document.documentElement.style;
    s.setProperty('--sky-top', css(colors.zenith));
    s.setProperty('--sky-mid', css(colors.mid));
    s.setProperty('--sky-low', css(colors.horizon));
  }, 100);
}

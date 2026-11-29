import { createSkyRenderer } from './renderer.js';
import { placeBodies } from './bodies.js';

/**
 * Sky lab (development only, see /sky-lab.html). Renders the sky for any
 * fixed stage state with no page around it, so the scene can be art-directed,
 * compared between versions and benchmarked on equal terms.
 *
 *   await lab.render({ hour: 6.05, horizon: 0.3 }, { width: 1280, height: 720 })
 *   await lab.bench({ hour: 12.5, horizon: -0.42 }, { frames: 20 })  → ms / frame
 */
const canvas = document.getElementById('lab');
const renderer = createSkyRenderer(canvas);
const info = document.getElementById('info');

const DEFAULTS = {
  hour: 6.05,
  horizon: 0.3,
  bodyShift: 0,
  haze: 0,
  cloud: 1,
  orb: 0,
  orbX: 0.5,
  orbY: 0.5,
  orbR: 0.15,
  rings: 0,
  pointer: 0
};

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

function size(width, height) {
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  renderer.setSize(width, height);
}

const lab = {
  ok: Boolean(renderer),
  software: renderer?.software ?? false,
  defaults: DEFAULTS,

  /** Draw one state and resolve once the frame is on screen. */
  async render(state = {}, { width = 1280, height = 720, time = 12, moonPhase = 0.36 } = {}) {
    const s = { ...DEFAULTS, ...state };
    size(width, height);
    renderer.draw(s, time, { moonPhase, pointer: [0.5, 0.5, 0], vel: 0 });
    await frame();
    await frame();
    if (info) info.textContent = JSON.stringify(s);
    return placeBodies(s, width / height);
  },

  /** Average milliseconds per frame, with the pipeline flushed every frame. */
  async bench(state = {}, { width = 960, height = 540, frames = 20, time = 12 } = {}) {
    const s = { ...DEFAULTS, ...state };
    size(width, height);
    const gl = renderer.gl;
    const px = new Uint8Array(4);
    const once = (i) => {
      renderer.draw(s, time + i * 0.016, { moonPhase: 0.36 });
      // readPixels forces the frame to finish, on software and hardware alike.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    };
    for (let i = 0; i < 3; i++) once(i);
    const t0 = performance.now();
    for (let i = 0; i < frames; i++) once(i);
    const ms = (performance.now() - t0) / frames;
    await frame();
    return Math.round(ms * 100) / 100;
  }
};

window.lab = lab;

// Convenience for a human: /sky-lab.html#{"hour":18.1,"horizon":0.25}
const fromHash = () => {
  try {
    return JSON.parse(decodeURIComponent(location.hash.slice(1)) || '{}');
  } catch {
    return {};
  }
};
if (renderer) {
  lab.render(fromHash(), { width: innerWidth, height: innerHeight });
  addEventListener('hashchange', () =>
    lab.render(fromHash(), { width: innerWidth, height: innerHeight })
  );
} else if (info) {
  info.textContent = 'WebGL2 is not available here.';
}

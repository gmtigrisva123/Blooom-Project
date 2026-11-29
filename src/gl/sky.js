import vertSrc from './sky.vert.glsl?raw';
import fragSrc from './sky.frag.glsl?raw';
import { addTick, clock } from '../engine/ticker.js';
import { scroll } from '../engine/scroll.js';
import { pointer } from '../engine/pointer.js';
import { quality, capQuality } from '../engine/quality.js';
import { motion } from '../engine/motion.js';
import { clamp, smoothstep } from '../engine/math.js';
import { sky } from './stage.js';
import { skyAt, celestial, sunColor, moonPhase, createSkyColors } from './palette.js';

const UNIFORMS = [
  'uRes',
  'uTime',
  'uZenith',
  'uMid',
  'uHorizon',
  'uGlow',
  'uStars',
  'uCloud',
  'uHorizonY',
  'uSun',
  'uSunColor',
  'uSunGlow',
  'uMoon',
  'uMoonPhase',
  'uOrb',
  'uOrbA',
  'uOrbB',
  'uOrbRings',
  'uPointer',
  'uHaze',
  'uVel'
];

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`Shader: ${log}`);
  }
  return sh;
}

function createProgram(gl) {
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, vertSrc));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, fragSrc));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(`Program: ${gl.getProgramInfoLog(prog)}`);
  }
  const u = {};
  UNIFORMS.forEach((name) => (u[name] = gl.getUniformLocation(prog, name)));
  return { prog, u };
}

/**
 * Boot the sky on a canvas. Returns false when WebGL2 is unavailable, in
 * which case the CSS gradient fallback (driven by the same stage) is used.
 * @param {HTMLCanvasElement} canvas
 * @param {{ onFirstFrame?: () => void }} [opts]
 */
export function startSky(canvas, opts = {}) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance'
  });
  if (!gl) return false;

  // Without a real GPU (SwiftShader, llvmpipe: VMs, CI, some old laptops) a
  // full-rate full-screen shader would eat the main thread. Draw it small and
  // at a third of the frame rate there; the sky moves slowly anyway.
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  const software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);
  if (software) capQuality(0);
  const every = software ? 3 : 1;
  let frameNo = 0;

  let program;
  let vao;
  let lost = false;
  const init = () => {
    program = createProgram(gl);
    vao = gl.createVertexArray();
  };
  try {
    init();
  } catch (err) {
    console.error(err);
    return false;
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    init();
    lost = false;
  });

  let width = 0;
  let height = 0;
  const resize = () => {
    const s = quality.scale;
    const w = Math.max(2, Math.round(canvas.clientWidth * s));
    const h = Math.max(2, Math.round(canvas.clientHeight * s));
    if (w !== width || h !== height) {
      width = canvas.width = w;
      height = canvas.height = h;
    }
  };
  new ResizeObserver(resize).observe(canvas);
  quality.onChange(resize);
  resize();

  const colors = createSkyColors();
  const sunCol = [1, 1, 1];
  const phase = moonPhase();
  let first = true;
  let idle = 0;
  let bgTimer = 0;
  const rootStyle = document.documentElement.style;
  let skip = false;
  let frozenTime = clock.time;

  addTick((dt) => {
    const settling = sky.step(dt);
    if (lost) return;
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

    const c = sky.cur;
    skyAt(c.hour, colors);
    const cel = celestial(c.hour);
    const horizon = c.horizon;
    const lift = (1 - horizon) * 0.92;
    const orbHide = 1 - clamp(c.orb * 1.4);
    const t = motion.reduced ? frozenTime : (frozenTime = clock.time);

    gl.viewport(0, 0, width, height);
    gl.useProgram(program.prog);
    gl.bindVertexArray(vao);
    const u = program.u;
    gl.uniform2f(u.uRes, width, height);
    gl.uniform1f(u.uTime, t);
    gl.uniform3fv(u.uZenith, colors.zenith);
    gl.uniform3fv(u.uMid, colors.mid);
    gl.uniform3fv(u.uHorizon, colors.horizon);
    gl.uniform3fv(u.uGlow, colors.glow);
    gl.uniform1f(u.uStars, colors.stars * (1 - c.haze * 0.7));
    gl.uniform1f(u.uCloud, colors.cloud * c.cloud);
    gl.uniform1f(u.uHorizonY, horizon);
    const shift = c.bodyShift;
    gl.uniform4f(
      u.uSun,
      cel.sunX + (0.86 - cel.sunX) * shift,
      horizon + cel.sunElev * lift,
      cel.sunR,
      cel.sunVis * orbHide
    );
    gl.uniform3fv(u.uSunColor, sunColor(cel.sunWarm, sunCol));
    gl.uniform1f(
      u.uSunGlow,
      smoothstep(-0.24, 0.06, cel.sunElev) * (0.42 + 0.58 * cel.sunWarm) * (1 - c.orb * 0.5)
    );
    // On a tall phone screen the copy spans the full width, so the moon sits
    // in the top-right corner, just under the menu button, and never behind
    // the text. Its rise and set still show as it fades in and out.
    const portrait = width / height < 0.85;
    gl.uniform4f(
      u.uMoon,
      portrait ? 0.84 : cel.moonX + (0.84 - cel.moonX) * shift,
      portrait ? 0.895 : horizon + cel.moonElev * lift,
      cel.moonR * (portrait ? 0.75 : 1),
      cel.moonVis * orbHide
    );
    gl.uniform1f(u.uMoonPhase, phase);
    gl.uniform4f(u.uOrb, c.orbX, c.orbY, c.orbR, c.orb);
    gl.uniform3fv(u.uOrbA, sky.orbA);
    gl.uniform3fv(u.uOrbB, sky.orbB);
    gl.uniform1f(u.uOrbRings, c.rings);
    gl.uniform3f(u.uPointer, pointer.sx, 1 - pointer.sy, pointer.presence * c.pointer);
    gl.uniform1f(u.uHaze, c.haze);
    gl.uniform1f(u.uVel, motion.reduced ? 0 : clamp(scroll.velocity / 2600, -1, 1));
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Keep the page background (seen behind classic scrollbars and during
    // overscroll) the colour of the sky, a few times a second.
    bgTimer -= dt;
    if (bgTimer <= 0) {
      bgTimer = 0.25;
      const m = colors.mid;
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

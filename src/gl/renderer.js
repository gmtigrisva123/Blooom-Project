import vertSrc from './sky.vert.glsl?raw';
import fragSrc from './sky.frag.glsl?raw';
import { skyAt, sunColor, moonPhase, createSkyColors } from './palette.js';
import { placeBodies } from './bodies.js';

/**
 * The sky renderer: a pure "state in, frame out" drawing surface with no
 * knowledge of the page. The app loop (sky.js) feeds it the eased stage each
 * frame; the sky lab (sky-lab.html) feeds it fixed states for look-dev,
 * comparison renders and benchmarks.
 */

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

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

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

const ORB_A = [0.0037, 0.0782, 0.107];
const ORB_B = [0.2086, 0.8714, 0.6584];

/**
 * @typedef {object} SkyState   the fields of `sky.cur` (see stage.js)
 * @property {number} hour      0..24, wraps
 * @property {number} horizon   screen y of the horizon, 0 bottom .. 1 top (may be negative)
 * @property {number} [bodyShift] 0..1, sun and moon moved toward the right edge
 * @property {number} [haze]    0..1 fine-dust veil
 * @property {number} [cloud]   cloud amount multiplier
 * @property {number} [orb]     0..1 presence of the breathing orb
 * @property {number} [orbX] @property {number} [orbY] @property {number} [orbR]
 * @property {number} [rings]   0..1
 * @property {number} [pointer] 0..1 how much the pointer light shows
 */

/**
 * @param {HTMLCanvasElement} canvas
 * @returns {null | {
 *   gl: WebGL2RenderingContext, software: boolean, lost: boolean,
 *   setSize(w: number, h: number): void,
 *   draw(state: SkyState, time: number, extras?: object): { mid: number[] }
 * }}
 */
export function createSkyRenderer(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance'
  });
  if (!gl) return null;

  // Without a real GPU (SwiftShader, llvmpipe: VMs, CI, some old laptops) the
  // caller draws smaller and less often.
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const name = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  const software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);

  let program;
  let vao;
  const init = () => {
    program = createProgram(gl);
    vao = gl.createVertexArray();
  };
  try {
    init();
  } catch (err) {
    console.error(err);
    return null;
  }

  const api = {
    gl,
    software,
    lost: false,
    setSize(w, h) {
      const cw = Math.max(2, Math.round(w));
      const ch = Math.max(2, Math.round(h));
      if (canvas.width !== cw) canvas.width = cw;
      if (canvas.height !== ch) canvas.height = ch;
    },
    draw
  };

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    api.lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    init();
    api.lost = false;
  });

  const colors = createSkyColors();
  const sunCol = [1, 1, 1];
  const phaseToday = moonPhase();

  /**
   * @param {SkyState} c
   * @param {number} time  seconds, drives clouds, waves and twinkle
   * @param {{ pointer?: number[], vel?: number, orbA?: number[], orbB?: number[],
   *           moonPhase?: number }} [extras]
   */
  function draw(c, time, extras = {}) {
    const width = canvas.width;
    const height = canvas.height;
    const haze = c.haze ?? 0;
    const orb = c.orb ?? 0;
    skyAt(c.hour, colors);
    const { sun, moon } = placeBodies(c, width / height);
    const orbHide = 1 - clamp(orb * 1.4);
    const ptr = extras.pointer ?? [0.5, 0.5, 0];

    gl.viewport(0, 0, width, height);
    gl.useProgram(program.prog);
    gl.bindVertexArray(vao);
    const u = program.u;
    gl.uniform2f(u.uRes, width, height);
    gl.uniform1f(u.uTime, time);
    gl.uniform3fv(u.uZenith, colors.zenith);
    gl.uniform3fv(u.uMid, colors.mid);
    gl.uniform3fv(u.uHorizon, colors.horizon);
    gl.uniform3fv(u.uGlow, colors.glow);
    gl.uniform1f(u.uStars, colors.stars * (1 - haze * 0.7));
    gl.uniform1f(u.uCloud, colors.cloud * (c.cloud ?? 1));
    gl.uniform1f(u.uHorizonY, c.horizon);
    gl.uniform4f(u.uSun, sun.x, sun.y, sun.r, sun.vis * orbHide);
    gl.uniform3fv(u.uSunColor, sunColor(sun.warm, sunCol));
    gl.uniform1f(
      u.uSunGlow,
      smoothstep(-0.24, 0.06, sun.elev) * (0.42 + 0.58 * sun.warm) * (1 - orb * 0.5)
    );
    gl.uniform4f(u.uMoon, moon.x, moon.y, moon.r, moon.vis * orbHide);
    gl.uniform1f(u.uMoonPhase, extras.moonPhase ?? phaseToday);
    gl.uniform4f(u.uOrb, c.orbX ?? 0.5, c.orbY ?? 0.5, c.orbR ?? 0.15, orb);
    gl.uniform3fv(u.uOrbA, extras.orbA ?? ORB_A);
    gl.uniform3fv(u.uOrbB, extras.orbB ?? ORB_B);
    gl.uniform1f(u.uOrbRings, c.rings ?? 0);
    gl.uniform3f(u.uPointer, ptr[0], ptr[1], ptr[2] * (c.pointer ?? 1));
    gl.uniform1f(u.uHaze, haze);
    gl.uniform1f(u.uVel, extras.vel ?? 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return { mid: colors.mid };
  }

  return api;
}

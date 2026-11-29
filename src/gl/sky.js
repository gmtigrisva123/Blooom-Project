import vertSrc from './sky.vert.glsl?raw';
import fragSrc from './sky.frag.glsl?raw';
import noiseSrc from './noise.frag.glsl?raw';
import { addTick, clock } from '../engine/ticker.js';
import { scroll } from '../engine/scroll.js';
import { pointer } from '../engine/pointer.js';
import { quality, capQuality, pinQuality } from '../engine/quality.js';
import { motion } from '../engine/motion.js';
import { clamp } from '../engine/math.js';
import { sky } from './stage.js';
import { createLook, frameLook, skyCss } from './look.js';

const UNIFORMS = [
  'uRes',
  'uTime',
  'uCam',
  'uSunDir',
  'uMoonDir',
  'uSunE',
  'uMoonE',
  'uSunGround',
  'uMoonGround',
  'uAmbient',
  'uHazeL',
  'uHazeC',
  'uHazeR',
  'uMie',
  'uExposure',
  'uCloud',
  'uNight',
  'uSunScreen',
  'uOrb',
  'uOrbA',
  'uOrbB',
  'uOrbRings',
  'uCloudTex',
  'uWaterTex'
];

/**
 * Scattering steps and shaft samples per pixel, by quality tier. `soft` is
 * for machines with no GPU at all, where every pixel is paid for on the CPU.
 */
const TIERS = {
  full: { steps: 8, rays: 10 },
  lite: { steps: 6, rays: 5 },
  soft: { steps: 5, rays: 0 }
};

const NOISE_SIZE = 512;

/**
 * What the sky currently looks like, for anything in the DOM that wants to
 * agree with it (ink tone, the light on glass panels). Updated every frame.
 */
export const skyLook = createLook();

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

function link(gl, frag, names) {
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, vertSrc));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(`Program: ${gl.getProgramInfoLog(prog)}`);
  }
  const u = {};
  names.forEach((name) => (u[name] = gl.getUniformLocation(prog, name)));
  return { prog, u };
}

/** Render the two noise tiles the sky reads its clouds and waves from. */
function bakeNoise(gl, vao) {
  const { prog, u } = link(gl, noiseSrc, ['uMode', 'uSize']);
  const fbo = gl.createFramebuffer();
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const textures = [0, 1].map((mode) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(NOISE_SIZE) + 1, gl.RGBA8, NOISE_SIZE, NOISE_SIZE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, NOISE_SIZE, NOISE_SIZE);
    gl.useProgram(prog);
    gl.bindVertexArray(vao);
    gl.uniform1i(u.uMode, mode);
    gl.uniform1f(u.uSize, NOISE_SIZE);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return tex;
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fbo);
  gl.deleteProgram(prog);
  return textures;
}

/**
 * Boot the sky on a canvas. Returns false when WebGL2 is unavailable, in
 * which case the CSS gradient fallback (driven by the same model) is used.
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
  // Development only: ?hq=3 holds a quality level so a look can be judged on
  // a machine that would otherwise be throttled.
  const hq = import.meta.env.DEV ? new URLSearchParams(location.search).get('hq') : null;
  const forced = hq !== null;
  if (forced) pinQuality(hq === '' ? 2 : Number(hq));
  else if (software) capQuality(0);
  const every = software && !forced ? 4 : 1;
  const softScale = software && !forced ? 0.72 : 1;
  const tier = () => (software && !forced ? 'soft' : quality.level <= 1 ? 'lite' : 'full');
  let frameNo = 0;

  let vao;
  let textures;
  let programs = {};
  let lost = false;
  const program = (tier) =>
    (programs[tier] ??= link(
      gl,
      `#version 300 es\n#define STEPS ${TIERS[tier].steps}\n#define RAYS ${TIERS[tier].rays}\n${fragSrc}`,
      UNIFORMS
    ));
  const init = () => {
    programs = {};
    vao = gl.createVertexArray();
    textures = bakeNoise(gl, vao);
    program(tier());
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
    try {
      init();
      lost = false;
    } catch (err) {
      console.error(err);
    }
  });

  let width = 0;
  let height = 0;
  const resize = () => {
    const s = quality.scale * softScale;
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

  const look = skyLook;
  let exposure = 0;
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
    const aspect = width / height;
    // A degree or so of pan and tilt with the pointer: the frame is held in
    // a hand, not bolted down.
    const hand = motion.reduced ? 0 : pointer.presence * c.pointer;
    frameLook(look, {
      hour: c.hour,
      horizon: c.horizon,
      aspect,
      haze: c.haze,
      cloud: clamp(c.cloud),
      shift: c.bodyShift,
      bodyX: c.bodyX,
      yaw: (pointer.sx - 0.5) * 0.03 * hand,
      tilt: (0.5 - pointer.sy) * 0.016 * hand,
      portrait: aspect < 0.85
    });
    // Auto-exposure lags the light a little, as a camera's does.
    const jump = !exposure || first || Math.abs(Math.log(look.exposure / exposure)) > 1.6;
    exposure = jump
      ? look.exposure
      : exposure * Math.pow(look.exposure / exposure, 1 - Math.exp(-3.5 * dt * every));
    const t = motion.reduced ? frozenTime : (frozenTime = clock.time);
    const orbHide = 1 - clamp(c.orb * 1.4);

    const { prog, u } = program(tier());
    gl.viewport(0, 0, width, height);
    gl.useProgram(prog);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, textures[0]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, textures[1]);
    gl.uniform1i(u.uCloudTex, 0);
    gl.uniform1i(u.uWaterTex, 1);
    gl.uniform2f(u.uRes, width, height);
    gl.uniform1f(u.uTime, t);
    gl.uniform4f(u.uCam, look.cam.tanV, look.cam.sp, look.cam.cp, look.cam.yaw);
    gl.uniform3fv(u.uSunDir, look.sunDir);
    gl.uniform3fv(u.uMoonDir, look.moonDir);
    gl.uniform3f(
      u.uSunE,
      look.sunE[0] * orbHide,
      look.sunE[1] * orbHide,
      look.sunE[2] * orbHide
    );
    gl.uniform3fv(u.uMoonE, look.moonE);
    gl.uniform3f(
      u.uSunGround,
      look.sunGround[0] * orbHide,
      look.sunGround[1] * orbHide,
      look.sunGround[2] * orbHide
    );
    gl.uniform3fv(u.uMoonGround, look.moonGround);
    gl.uniform3fv(u.uAmbient, look.ambient);
    gl.uniform3fv(u.uHazeL, look.hazeL);
    gl.uniform3fv(u.uHazeC, look.hazeC);
    gl.uniform3fv(u.uHazeR, look.hazeR);
    gl.uniform4f(u.uMie, look.mie.ext[0], look.mie.ext[1], look.mie.ext[2], look.mie.sca);
    gl.uniform1f(u.uExposure, exposure);
    gl.uniform1f(u.uCloud, clamp(c.cloud) * 0.62);
    gl.uniform1f(u.uNight, look.night);
    gl.uniform3f(
      u.uSunScreen,
      look.sunScreen.u * aspect,
      look.sunScreen.v,
      look.sunScreen.seen
    );
    gl.uniform4f(u.uOrb, c.orbX, c.orbY, c.orbR, c.orb);
    gl.uniform3fv(u.uOrbA, sky.orbA);
    gl.uniform3fv(u.uOrbB, sky.orbB);
    gl.uniform1f(u.uOrbRings, c.rings);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Keep the page background (seen behind classic scrollbars and during
    // overscroll) the colour of the sky, a few times a second.
    bgTimer -= dt;
    if (bgTimer <= 0) {
      bgTimer = 0.25;
      rootStyle.backgroundColor = skyCss(c.hour, c.haze).mid;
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
 * No WebGL2: the same atmosphere model, sampled at three heights and laid
 * down as a CSS gradient a few times a second. Less alive, still the right sky.
 */
export function startFallbackSky() {
  document.documentElement.classList.add('no-webgl');
  let acc = 1;
  addTick((dt) => {
    sky.step(dt);
    acc += dt;
    if (acc < 0.12) return;
    acc = 0;
    const css = skyCss(sky.cur.hour, sky.cur.haze);
    const s = document.documentElement.style;
    s.setProperty('--sky-top', css.top);
    s.setProperty('--sky-mid', css.mid);
    s.setProperty('--sky-low', css.low);
    frameLook(skyLook, {
      hour: sky.cur.hour,
      horizon: sky.cur.horizon,
      aspect: scroll.vw / scroll.vh,
      haze: sky.cur.haze
    });
  }, 100);
}

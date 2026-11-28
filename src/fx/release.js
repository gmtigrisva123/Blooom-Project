import { addTick } from '../engine/ticker.js';
import { motion } from '../engine/motion.js';

/**
 * Let a thought go: the text of an element is redrawn on a canvas, sampled
 * into a few thousand points of light, and those drift upward, wander and
 * fade like sparks becoming stars. The element itself is hidden at once, so
 * the words seem to come apart where they stood.
 *
 * Runs on a temporary full-screen canvas that removes itself when the last
 * particle is gone.
 */
export function releaseText(el, { color = '#e9e2ff', onDone } = {}) {
  if (!el) return;
  if (motion.reduced) {
    el.style.transition = 'opacity 400ms';
    el.style.opacity = '0';
    setTimeout(() => onDone?.(), 400);
    return;
  }
  const rect = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const dpr = Math.min(devicePixelRatio || 1, 2);

  // 1. Draw the element's text, wrapped the same way, into an offscreen canvas.
  const off = document.createElement('canvas');
  off.width = Math.ceil(rect.width * dpr);
  off.height = Math.ceil(rect.height * dpr);
  const octx = off.getContext('2d', { willReadFrequently: true });
  octx.scale(dpr, dpr);
  octx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  octx.fillStyle = '#fff';
  octx.textBaseline = 'top';
  const padL = parseFloat(cs.paddingLeft) || 0;
  const padT = parseFloat(cs.paddingTop) || 0;
  const lineH = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3;
  const maxW = rect.width - padL - (parseFloat(cs.paddingRight) || 0);
  const words = (el.innerText || el.textContent || '').trim().split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (octx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  const align = cs.textAlign;
  lines.forEach((l, i) => {
    const w = octx.measureText(l).width;
    const x = align === 'center' ? padL + (maxW - w) / 2 : padL;
    octx.fillText(l, x, padT + i * lineH + (lineH - parseFloat(cs.fontSize)) / 2);
  });

  // 2. Sample lit pixels into particles.
  const img = octx.getImageData(0, 0, off.width, off.height).data;
  const step = Math.max(2, Math.round(2.4 * dpr));
  const parts = [];
  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      if (img[(y * off.width + x) * 4 + 3] > 110) {
        parts.push({
          x: rect.left + x / dpr,
          y: rect.top + y / dpr,
          vx: (Math.random() - 0.5) * 30,
          vy: -(20 + Math.random() * 60),
          life: 1.6 + Math.random() * 1.4,
          age: -Math.random() * 0.35 - (x / off.width) * 0.45,
          size: 0.8 + Math.random() * 1.3,
          tw: Math.random() * 6.28
        });
      }
    }
  }
  el.style.visibility = 'hidden';

  // 3. Animate on a temporary overlay.
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-layer';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const W = innerWidth;
  const H = innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const stop = addTick((dt, t) => {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = color;
    let alive = 0;
    for (const p of parts) {
      p.age += dt;
      if (p.age < 0) {
        ctx.globalAlpha = 0.9;
        ctx.fillRect(p.x, p.y, p.size, p.size);
        alive++;
        continue;
      }
      const k = p.age / p.life;
      if (k >= 1) continue;
      alive++;
      // Gentle curl: sideways wander that grows as the spark rises.
      p.vx += Math.sin(p.y * 0.02 + t * 1.3 + p.tw) * 40 * dt;
      p.vy -= 18 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const twinkle = 0.65 + 0.35 * Math.sin(t * 9 + p.tw);
      ctx.globalAlpha = (1 - k) * (1 - k) * twinkle;
      const s = p.size * (1 + k * 0.6);
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    if (!alive) {
      stop();
      canvas.remove();
      onDone?.();
    }
  }, 80);
}

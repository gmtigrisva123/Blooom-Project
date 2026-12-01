/**
 * Share cards and logo files, drawn with the real sky. A development tool:
 * scripts/press-assets.mjs opens this page in a headless browser, one
 * query per picture, and screenshots it.
 *
 *   og.html?card=tho        1200×630 share card for a route ("" = home)
 *   og.html?logo=dark|light the wordmark alone on a transparent ground
 */
import '../../src/styles/fonts.css';
import '../../src/styles/tokens.css';
import '../../src/styles/base.css';
import '../../src/styles/chrome.css';
import './og.css';

import { render } from 'preact';
import { initQuality } from '../../src/engine/quality.js';
import { startSky } from '../../src/gl/sky.js';
import { sky } from '../../src/gl/stage.js';
import { toneAt } from '../../src/gl/look.js';
import { byId } from '../../src/app/instruments.js';
import { pageById } from '../../src/app/pages.js';
import { Logo } from '../../src/ui/Logo.jsx';

const q = new URLSearchParams(location.search);
const HOST = 'blooom-project.vercel.app';

function cardFor(id) {
  const it = byId(id);
  if (it) {
    return {
      hour: typeof it.sky === 'number' ? it.sky : it.hour,
      eyebrow: `${it.time} · ${it.title}`,
      title: it.ask,
      line: it.tagline,
      accent: it.accent,
      path: it.id
    };
  }
  const page = pageById(id);
  return {
    hour: page.sky,
    eyebrow: page.kicker,
    title: page.title,
    line: page.lead,
    accent: page.accent,
    path: page.id
  };
}

function Card({ card }) {
  const tone = toneAt(card.hour);
  return (
    <div class={`og tone-${tone}`} style={{ '--accent': card.accent }}>
      <div class="og__scrim" />
      <Logo class="og__logo" />
      <div class="og__text">
        <p class="og__eyebrow">{card.eyebrow}</p>
        <h1 class="og__title">{card.title}</h1>
        <p class="og__line">{card.line}</p>
      </div>
      <p class="og__url">
        {HOST}/<strong>{card.path}</strong>
      </p>
    </div>
  );
}

async function main() {
  const root = document.documentElement;
  if (q.has('logo')) {
    root.classList.add('is-logo', `ink-${q.get('logo')}`);
    render(<Logo class="og-logo" />, document.getElementById('app'));
  } else {
    const card = cardFor(q.get('card'));
    initQuality();
    const canvas = document.createElement('canvas');
    canvas.className = 'sky';
    document.body.prepend(canvas);
    sky.snap({
      hour: card.hour,
      horizon: 0.22,
      orb: 0,
      rings: 0,
      haze: 0,
      cloud: 0.85,
      pointer: 0,
      bodyShift: 1,
      bodyX: 0.8
    });
    await new Promise((resolve) => startSky(canvas, { onFirstFrame: resolve }));
    render(<Card card={card} />, document.getElementById('app'));
  }
  await document.fonts.ready;
  // Let the sky settle a few frames before the picture is taken.
  setTimeout(() => root.classList.add('is-shot-ready'), 1500);
}

main();

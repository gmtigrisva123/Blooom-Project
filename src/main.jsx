import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/chrome.css';
import './styles/landing.css';
import './styles/room.css';

import { render } from 'preact';
import { initQuality } from './engine/quality.js';
import { initPointer } from './engine/pointer.js';
import { initScroll } from './engine/scroll.js';
import { initScenes } from './engine/scenes.js';
import { startSky, startFallbackSky } from './gl/sky.js';
import { sky } from './gl/stage.js';
import { App } from './app/App.jsx';

const root = document.documentElement;
const canvas = document.createElement('canvas');
canvas.className = 'sky';
canvas.setAttribute('aria-hidden', 'true');
document.body.prepend(canvas);

initQuality();
initPointer();

let skyShown;
const skyReady = new Promise((resolve) => (skyShown = resolve));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

if (!startSky(canvas, { onFirstFrame: skyShown })) {
  canvas.remove();
  startFallbackSky();
  skyShown();
}

// The production stylesheet loads after the splash (see vite.config.js); the
// @font-face rules live in it, so fonts can only be awaited once it is in.
const sheet = document.querySelector('link[data-app-css]');
const styles =
  !sheet || sheet.sheet
    ? Promise.resolve()
    : new Promise((resolve) => {
        sheet.addEventListener('load', resolve, { once: true });
        sheet.addEventListener('error', resolve, { once: true });
      });

// Each family is split into a latin and a vietnamese file by unicode-range,
// and a browser only fetches the ranges it is asked to draw. Asking with a
// sample that needs both brings in every file the page will use.
const SAMPLE = 'Aa Ăă Ễễ Ộộ Ưư Đđ 0123';
const fonts = styles.then(() =>
  document.fonts
    ? Promise.all(
        ['400 1em Fraunces', 'italic 400 1em Fraunces', '400 1em Bricolage'].map((font) =>
          document.fonts.load(font, SAMPLE).catch(() => null)
        )
      )
    : null
);

// Mount only once the type is in, so the very first layout is the final one:
// no fallback-font frame, no reflow when the real faces arrive (CLS stays 0).
// The splash covers the wait, and a slow connection is never held hostage.
const mounted = Promise.race([fonts, wait(2500)]).then(() => {
  render(<App />, document.getElementById('app'));
  initScroll();
  initScenes();
});

// Reveal once the page is laid out and the sky has drawn, so the splash
// dissolves straight into the finished first frame. Never wait forever.
Promise.race([Promise.all([skyReady, mounted]), wait(4000)])
  .then(() => mounted)
  .then(() => root.classList.add('is-ready'));

if (import.meta.env.DEV) window.__sky = sky;

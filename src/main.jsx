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

render(<App />, document.getElementById('app'));
initScroll();
initScenes();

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

// Reveal once the styles, the sky and the type are all in, so the splash
// dissolves straight into the finished first frame. Never wait forever.
const fonts = styles.then(() =>
  document.fonts
    ? Promise.all([
        document.fonts.load('400 1em Fraunces'),
        document.fonts.load('italic 400 1em Fraunces'),
        document.fonts.load('400 1em Bricolage')
      ])
    : null
);
Promise.race([Promise.all([skyReady, styles, fonts]), wait(4000)]).then(() =>
  root.classList.add('is-ready')
);

if (import.meta.env.DEV) window.__sky = sky;

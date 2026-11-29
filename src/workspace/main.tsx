import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/views.css';
import './styles/insight.css';
import './styles/auth.css';

import { render } from 'preact';
import { App } from './App';
import { boot } from './state';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Ask for the faces the first screen draws with, so text does not reflow
// when they arrive. A slow connection is never held up for long.
const SAMPLE = 'Aa Ăă Ễễ Ộộ Ưư Đđ 0123';
const fonts = document.fonts
  ? Promise.all(
      ['400 1em Geist', '600 1em Geist', '400 1em Fraunces', '500 1em "Geist Mono"'].map(
        (font) => document.fonts.load(font, SAMPLE).catch(() => null)
      )
    )
  : Promise.resolve();

const root = document.getElementById('app');
if (!root) throw new Error('Missing #app');

render(<App />, root);

void Promise.all([boot(), Promise.race([fonts, wait(1200)])]).then(() => {
  document.getElementById('boot')?.remove();
});

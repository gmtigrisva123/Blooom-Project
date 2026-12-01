/**
 * `npm run press:assets` — redraw every picture the site hands out:
 *
 *   public/og/<route>.jpg            1200×630 share cards, on the real sky
 *   public/press/*.jpg               2× screenshots of the journey and tools
 *   public/press/thumbs/*.webp       small copies for the press page
 *   public/press/blooom-logo-*.png   the wordmark, transparent, ~2800 px
 *   public/press/blooom-bieu-tuong*  the app icon, SVG and 1024 px PNG
 *
 * Needs the dev site running (`npm run dev`, or `npm run dev:web` with an API
 * behind it) and, for the workspace picture, `npm run dev:ai-stub`. The
 * weather is answered from a fixed, plausible Hà Nội morning so the
 * screenshots never depend on the network or on today's air.
 *
 *   node scripts/press-assets.mjs [--base http://localhost:3000] [--only og,shots,logos]
 */
// Callbacks passed to page.evaluate run in the browser, not in Node.
/* global document, Image */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

// Playwright is a tool, not a dependency of the site: use the copy installed
// on this machine (npx playwright install chromium) rather than npm's tree.
let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error(
    'Cần Playwright để vẽ ảnh: npm i -g playwright && npx playwright install chromium'
  );
  process.exit(1);
}

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const BASE = opt('base', 'http://localhost:3000').replace(/\/$/, '');
const ONLY = new Set(opt('only', 'og,shots,logos').split(','));
/** --rooms troi,tho: retake just those rooms' screenshots. */
const SOME_ROOMS = opt('rooms', '').split(',').filter(Boolean);

const OG_DIR = join(ROOT, 'public/og');
const PRESS = join(ROOT, 'public/press');
const THUMBS = join(PRESS, 'thumbs');
for (const dir of [OG_DIR, PRESS, THUMBS]) mkdirSync(dir, { recursive: true });

const ROOMS = ['troi', 'gia-that', 'tho', 'con-bao-nhieu', 'go-roi', 'dem-nay'];
const PAGES = ['gioi-thieu', 'bao-chi', 'quyen-rieng-tu', 'dieu-khoan'];

const browser = await chromium.launch({
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist'
  ]
});

/** A fixed Hà Nội day for Trời hôm nay: a hazy night that clears after a cold front. */
function weather(url) {
  const offset = 7 * 3600;
  const local = new Date(MORNING.getTime() + offset * 1000);
  const day = local.toISOString().slice(0, 10);
  const next = new Date(local.getTime() + 86400000).toISOString().slice(0, 10);
  const time = [];
  for (const d of [day, next])
    for (let h = 0; h < 24; h++) time.push(`${d}T${String(h).padStart(2, '0')}:00`);
  const curve = (h, values) => values[h % 24];
  const hours = time.map((t) => Number(t.slice(11, 13)));
  const temp = hours.map((h) => 17 + 6 * Math.max(0, Math.sin(((h - 7) / 12) * Math.PI)));
  const pm = hours.map((h) =>
    curve(
      h,
      [
        34, 35, 36, 36, 35, 33, 30, 26, 21, 17, 13, 11, 9, 8, 8, 8, 9, 11, 15, 20, 24, 27, 30,
        32
      ]
    )
  );
  if (url.includes('air-quality')) {
    return {
      utc_offset_seconds: offset,
      timezone: 'Asia/Bangkok',
      hourly: {
        time,
        pm2_5: pm,
        pm10: pm.map((v) => v * 1.4),
        // No model AQI: the app derives it from PM2.5 by the EPA breakpoints.
        us_aqi: pm.map(() => null)
      }
    };
  }
  return {
    utc_offset_seconds: offset,
    timezone: 'Asia/Bangkok',
    hourly: {
      time,
      temperature_2m: temp,
      apparent_temperature: temp.map((v) => v - 0.8),
      relative_humidity_2m: hours.map((h) => (h > 9 && h < 17 ? 58 : 78)),
      precipitation_probability: hours.map((h) => (h >= 19 && h <= 21 ? 35 : 5)),
      precipitation: hours.map(() => 0),
      uv_index: hours.map((h) => Math.max(0, 5 * Math.sin(((h - 6) / 12) * Math.PI))),
      wind_speed_10m: hours.map((h) => (h > 11 && h < 18 ? 12 : 6)),
      cloud_cover: hours.map((h) => (h < 10 ? 70 : 35)),
      is_day: hours.map((h) => (h >= 6 && h < 18 ? 1 : 0))
    },
    daily: { sunrise: [`${day}T06:21`], sunset: [`${day}T17:16`] }
  };
}

/**
 * Every picture is taken at 06:40 on a Hà Nội morning, whatever the time
 * here: the hero suggests the morning tool, Trời hôm nay has a day ahead of
 * it, and the workspace says good morning.
 */
const MORNING = new Date('2026-12-01T06:40:00+07:00');

async function newPage(viewport, scale = 2, extra = {}) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: scale,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    ...extra
  });
  await ctx.route(/open-meteo\.com/, (route) =>
    route.fulfill({ json: weather(route.request().url()) })
  );
  const page = await ctx.newPage();
  await page.clock.setFixedTime(MORNING);
  return page;
}

async function waitReady(page, ms = 2500) {
  await page
    .waitForFunction(() => document.documentElement.classList.contains('is-ready'), null, {
      timeout: 30000
    })
    .catch(() => {});
  await page.waitForTimeout(ms);
}

async function shareCards() {
  const page = await newPage({ width: 1200, height: 630 }, 1);
  for (const id of [...ROOMS, ...PAGES]) {
    await page.goto(`${BASE}/scripts/og/og.html?card=${id}&hq=3`);
    await page.waitForSelector('.is-shot-ready', { timeout: 60000 });
    // JPEG keeps a card around 150 KB: link previews in chat apps give up on
    // heavy images.
    await page.screenshot({ path: join(OG_DIR, `${id}.jpg`), type: 'jpeg', quality: 88 });
    console.log(`og/${id}.jpg`);
  }
  await page.context().close();
}

async function logos() {
  const page = await newPage({ width: 1600, height: 700 }, 2);
  for (const [ink, file] of [
    ['dark', 'blooom-logo-toi.png'],
    ['light', 'blooom-logo-sang.png']
  ]) {
    await page.goto(`${BASE}/scripts/og/og.html?logo=${ink}`);
    await page.waitForSelector('.is-shot-ready');
    await page.locator('#app').screenshot({ path: join(PRESS, file), omitBackground: true });
    console.log(`press/${file}`);
  }
  copyFileSync(join(ROOT, 'public/favicon.svg'), join(PRESS, 'blooom-bieu-tuong.svg'));
  const svg = readFileSync(join(ROOT, 'public/favicon.svg'), 'utf8');
  await page.setViewportSize({ width: 512, height: 512 });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${svg.replace('<svg ', '<svg width="512" height="512" ')}</body></html>`
  );
  await page.locator('svg').screenshot({
    path: join(PRESS, 'blooom-bieu-tuong-1024.png'),
    omitBackground: true
  });
  console.log('press/blooom-bieu-tuong-1024.png');
  await page.context().close();
}

/** Scroll the journey to the chapter for an hour and let the sky arrive. */
async function shots() {
  const desktop = { width: 1440, height: 900 };
  const out = (name) => join(PRESS, `${name}.jpg`);
  // Software rendering draws the full-quality sky at about one frame a second.
  const jpg = { type: 'jpeg', quality: 86, timeout: 240000 };

  async function room(id) {
    const page = await newPage(desktop);
    await page.goto(`${BASE}/${id}?hq=3`);
    await waitReady(page, 4500);
    await page.screenshot({ path: out(`blooom-${id}`), ...jpg });
    console.log(`press/blooom-${id}.jpg`);
    await page.context().close();
  }

  let page;
  if (SOME_ROOMS.length) {
    for (const id of SOME_ROOMS) await room(id);
    return;
  }

  page = await newPage(desktop);
  await page.goto(`${BASE}/?hq=3`);
  await waitReady(page, 3500);
  await page.screenshot({ path: out('blooom-trang-chu'), ...jpg });
  console.log('press/blooom-trang-chu.jpg');
  await page.context().close();

  for (const id of ROOMS) await room(id);

  // The workspace, with one example note reviewed (by the AI stub).
  page = await newPage(desktop);
  await page.goto(`${BASE}/dang-ky`);
  await page.fill('input[autocomplete="name"], input[name="name"]', 'Minh An');
  await page.fill('input[type="email"]', `bao-chi-${Date.now()}@example.com`);
  await page.fill('input[type="password"]', 'mot-mat-khau-dai');
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/app/);
  await page.waitForTimeout(1200);
  await page.getByText('Mở và nhờ nhận xét').first().click();
  await page.waitForTimeout(9000);
  await page.screenshot({ path: out('blooom-khong-gian'), ...jpg });
  console.log('press/blooom-khong-gian.jpg');
  await page.context().close();

  // A phone, at its real pixel density.
  page = await newPage({ width: 390, height: 844 }, 3, { isMobile: true, hasTouch: true });
  await page.goto(`${BASE}/?hq=2`);
  await waitReady(page, 3500);
  await page.screenshot({ path: out('blooom-dien-thoai'), ...jpg });
  console.log('press/blooom-dien-thoai.jpg');
  await page.context().close();
}

/** Small WebP copies for the press page's gallery, encoded by the browser. */
async function thumbs() {
  const page = await newPage({ width: 800, height: 800 }, 1);
  const names = [
    ...['trang-chu', ...ROOMS, 'khong-gian', 'dien-thoai'].map((n) => `blooom-${n}`)
  ];
  for (const name of names) {
    const src = readFileSync(join(PRESS, `${name}.jpg`)).toString('base64');
    const width = name.endsWith('dien-thoai') ? 360 : 720;
    const data = await page.evaluate(
      async ({ src, width }) => {
        const img = new Image();
        img.src = `data:image/jpeg;base64,${src}`;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = Math.round((img.naturalHeight / img.naturalWidth) * width);
        const g = canvas.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/webp', 0.8).split(',')[1];
      },
      { src, width }
    );
    writeFileSync(join(THUMBS, `${name}.webp`), Buffer.from(data, 'base64'));
    console.log(`press/thumbs/${name}.webp`);
  }
  await page.context().close();
}

try {
  if (ONLY.has('og')) await shareCards();
  if (ONLY.has('logos')) await logos();
  if (ONLY.has('shots')) await shots();
  if (ONLY.has('shots') || ONLY.has('thumbs')) await thumbs();
} finally {
  await browser.close();
}

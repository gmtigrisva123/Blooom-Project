import test from 'node:test';
import assert from 'node:assert/strict';
import { pm25ToAqi, aqiBand, scoreHour, bestWindow, verdictNow } from './air.js';
import { normalize, localHourKey, buildUrls } from './weather.js';

/** Two days of plausible Hanoi winter conditions in Open-Meteo's shape. */
function fixture() {
  const time = [];
  const H = {
    temperature_2m: [],
    apparent_temperature: [],
    relative_humidity_2m: [],
    precipitation_probability: [],
    precipitation: [],
    uv_index: [],
    wind_speed_10m: [],
    cloud_cover: [],
    is_day: []
  };
  const A = { time: [], pm2_5: [], pm10: [], us_aqi: [] };
  for (let d = 0; d < 2; d++) {
    for (let h = 0; h < 24; h++) {
      const t = `2026-11-${28 + d}T${String(h).padStart(2, '0')}:00`;
      time.push(t);
      const warm = Math.sin(((h - 8) / 24) * Math.PI * 2);
      H.temperature_2m.push(22 + 4 * warm);
      H.apparent_temperature.push(22 + 4 * warm);
      H.relative_humidity_2m.push(75 - 15 * warm);
      H.precipitation_probability.push(10);
      H.precipitation.push(0);
      H.uv_index.push(h >= 9 && h <= 15 ? 4 - Math.abs(12 - h) : 0);
      H.wind_speed_10m.push(8);
      H.cloud_cover.push(40);
      H.is_day.push(h >= 6 && h < 17 ? 1 : 0);
      A.time.push(t);
      const pm = h >= 13 && h <= 18 ? 18 : 70; // clean afternoon, dirty night
      A.pm2_5.push(pm);
      A.pm10.push(pm * 1.4);
      A.us_aqi.push(pm25ToAqi(pm));
    }
  }
  return [
    {
      utc_offset_seconds: 25200,
      timezone: 'Asia/Bangkok',
      hourly: { time, ...H },
      daily: { sunrise: ['2026-11-28T06:17'], sunset: ['2026-11-28T17:15'] }
    },
    { hourly: A }
  ];
}

test('PM2.5 converts with the 2024 EPA breakpoints', () => {
  assert.equal(pm25ToAqi(0), 0);
  assert.equal(pm25ToAqi(9), 50);
  assert.equal(pm25ToAqi(35.4), 100);
  assert.equal(pm25ToAqi(55.4), 150);
  assert.equal(aqiBand(42).label, 'Tốt');
  assert.equal(aqiBand(160).label, 'Xấu');
});

test('normalize starts at the current hour at the place, not on this machine', () => {
  // 2026-11-28 03:30 UTC is 10:30 in Hanoi (UTC+7).
  const now = Date.UTC(2026, 10, 28, 3, 30);
  assert.equal(localHourKey(25200, now), '2026-11-28T10:00');
  const [fc, aq] = fixture();
  const data = normalize(fc, aq, now);
  assert.equal(data.hours.length, 24);
  assert.equal(data.hours[0].hour, 10);
  assert.equal(data.hours[14].tomorrow, true);
  assert.ok(data.hasAir);
});

test('normalize survives a missing air-quality response', () => {
  const [fc] = fixture();
  const data = normalize(fc, null, Date.UTC(2026, 10, 28, 3, 30));
  assert.equal(data.hasAir, false);
  assert.ok(Number.isNaN(data.hours[0].pm25));
});

test('the clean afternoon wins for running and for opening windows', () => {
  const [fc, aq] = fixture();
  const data = normalize(fc, aq, Date.UTC(2026, 10, 28, 0, 0)); // 07:00 local
  const run = bestWindow(data.hours, 'run');
  assert.ok(run, 'a running window exists');
  assert.ok(
    run.hours[0].hour >= 13 && run.hours.at(-1).hour <= 18,
    JSON.stringify(run.hours.map((h) => h.hour))
  );
  const air = bestWindow(data.hours, 'air');
  assert.ok(air.hours.every((h) => h.pm25 < 20));
});

test('laundry needs daylight and a dry stretch of three hours', () => {
  const night = {
    isDay: false,
    humidity: 40,
    uv: 0,
    wind: 10,
    cloud: 0,
    rainProb: 0,
    rain: 0,
    pm25: 5
  };
  assert.equal(scoreHour(night, 'laundry'), 0);
  const wet = { ...night, isDay: true, rain: 1 };
  assert.equal(scoreHour(wet, 'laundry'), 0);
  const [fc, aq] = fixture();
  const w = bestWindow(normalize(fc, aq, Date.UTC(2026, 10, 28, 0, 0)).hours, 'laundry');
  if (w) assert.ok(w.hours.length >= 3);
});

test('dirty air produces a mask warning', () => {
  const v = verdictNow({ aqi: 175, pm25: 90, feels: 25, uv: 0, rainProb: 0 });
  assert.equal(v.band.label, 'Xấu');
  assert.match(v.notes[0], /N95/);
});

test('urls only carry coordinates', () => {
  const u = buildUrls(21.0285, 105.8542);
  assert.match(u.forecast, /latitude=21\.029&longitude=105\.854/);
  assert.doesNotMatch(u.forecast + u.air, /name|email|user/);
});

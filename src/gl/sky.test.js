import { test } from 'node:test';
import assert from 'node:assert/strict';
import { skyRadiance, lightAt, aerosol, luminance, SUN_E, CAM_R } from './atmosphere.js';
import { sunAt, moonAt, degrees, SUNRISE, SUNSET } from './ephemeris.js';
import { camera, ray, directionAt, project } from './camera.js';
import { createLook, frameLook, toneAt, inkFor, skyCss } from './look.js';

const RAD = Math.PI / 180;
const at = (az, el) => [
  Math.sin(az * RAD) * Math.cos(el * RAD),
  Math.sin(el * RAD),
  Math.cos(az * RAD) * Math.cos(el * RAD)
];
const sunLight = (deg) => [{ dir: at(0, deg), e: SUN_E }];
const clear = aerosol(0);

test('a clear noon sky is blue overhead and paler toward the horizon', () => {
  const zenith = skyRadiance(at(0, 89), sunLight(50), clear, [0, 0, 0]);
  const low = skyRadiance(at(90, 4), sunLight(50), clear, [0, 0, 0]);
  assert.ok(zenith[2] > zenith[1] && zenith[1] > zenith[0], 'zenith is blue');
  assert.ok(zenith[2] / zenith[0] > 4, 'and saturated');
  assert.ok(luminance(low) > luminance(zenith) * 2, 'the horizon is brighter');
  assert.ok(low[0] / low[2] > zenith[0] / zenith[2], 'and whiter');
});

test('toward a setting sun the horizon turns orange', () => {
  const glow = skyRadiance(at(0, 1.5), sunLight(1), clear, [0, 0, 0]);
  assert.ok(glow[0] > glow[1] && glow[1] > glow[2]);
  assert.ok(glow[0] / glow[2] > 4);
});

test('the sky keeps dimming, and stays blue overhead, through twilight', () => {
  let last = Infinity;
  for (const deg of [10, 0, -3, -6]) {
    const c = skyRadiance(at(0, 89), sunLight(deg), clear, [0, 0, 0]);
    const lum = luminance(c);
    assert.ok(lum < last, `darker at ${deg}°`);
    assert.ok(c[2] > c[0], `still blue at ${deg}°`);
    last = lum;
  }
});

test('sunlight reddens and fades as its path through the air lengthens', () => {
  const high = lightAt(CAM_R, Math.sin(60 * RAD), clear, [0, 0, 0]);
  const low = lightAt(CAM_R, Math.sin(2 * RAD), clear, [0, 0, 0]);
  const below = lightAt(CAM_R, Math.sin(-6 * RAD), clear, [0, 0, 0]);
  assert.ok(high[0] > 0.85 && high[2] > 0.6);
  assert.ok(low[0] > low[1] && low[1] > low[2]);
  assert.ok(low[2] < high[2] * 0.2);
  assert.ok(below[0] < 1e-6, 'the Earth is in the way');
});

test('haze whitens the sky and takes more of the sun', () => {
  const smog = aerosol(0.7);
  const a = skyRadiance(at(60, 30), sunLight(30), clear, [0, 0, 0]);
  const b = skyRadiance(at(60, 30), sunLight(30), smog, [0, 0, 0]);
  assert.ok(b[0] / b[2] > a[0] / a[2]);
  const sunClear = lightAt(CAM_R, Math.sin(30 * RAD), clear, [0, 0, 0]);
  const sunSmog = lightAt(CAM_R, Math.sin(30 * RAD), smog, [0, 0, 0]);
  assert.ok(sunSmog[1] < sunClear[1]);
});

test('the sun rises and sets on the horizon and the moon keeps the night', () => {
  assert.ok(Math.abs(sunAt(SUNRISE).elev) < 1e-9);
  assert.ok(Math.abs(sunAt(SUNSET).elev) < 1e-6);
  assert.ok(degrees(sunAt(12.1).elev) > 45);
  assert.ok(degrees(sunAt(0).elev) < -30);
  assert.ok(sunAt(8).x < sunAt(16).x, 'it crosses the frame left to right');
  assert.ok(moonAt(0).elev > 0 && moonAt(12).elev < 0);
  // No jump at the moment of rising or setting.
  assert.ok(Math.abs(sunAt(SUNRISE - 0.01).elev - sunAt(SUNRISE + 0.01).elev) < 0.02);
  assert.ok(Math.abs(sunAt(SUNRISE - 0.01).x - sunAt(SUNRISE + 0.01).x) < 0.01);
});

test('the camera puts the horizon where it is asked to and round-trips directions', () => {
  for (const [aspect, horizon] of [
    [1.6, 0.3],
    [0.46, 0.2],
    [3.5, -0.42]
  ]) {
    const cam = camera(aspect, horizon);
    const level = ray(cam, 0.5, horizon);
    assert.ok(Math.abs(level[1]) < 1e-9, 'the horizon row looks level');
    const d = directionAt(cam, 0.72, 12 * RAD);
    assert.ok(Math.abs(Math.asin(d[1]) - 12 * RAD) < 1e-9, 'elevation is kept');
    assert.ok(Math.abs(project(cam, d).u - 0.72) < 1e-6, 'and it lands on its column');
    const through = ray(cam, 0.3, 0.8);
    const back = project(cam, through);
    assert.ok(Math.abs(back.u - 0.3) < 1e-9 && Math.abs(back.v - 0.8) < 1e-9);
  }
});

test('exposure opens up as the light goes, and ink follows the sky', () => {
  const look = createLook();
  const exposureAt = (hour) => frameLook(look, { hour, horizon: 0.3, aspect: 1.6 }).exposure;
  const noon = exposureAt(12);
  const dusk = exposureAt(18.6);
  const night = exposureAt(23);
  assert.ok(Number.isFinite(noon) && noon > 0);
  assert.ok(dusk > noon * 3);
  assert.ok(night > dusk);
  assert.equal(toneAt(12), 'dark');
  assert.equal(toneAt(9), 'dark');
  assert.equal(toneAt(23), 'light');
  assert.equal(toneAt(4), 'light');
  // Near the boundary the ink in use is kept.
  assert.equal(inkFor(0.2, 'light'), 'light');
  assert.equal(inkFor(0.2, 'dark'), 'dark');
  assert.equal(inkFor(0.3, 'light'), 'dark');
  assert.equal(inkFor(0.1, 'dark'), 'light');
});

test('every hour of the day yields a finite frame and CSS colours', () => {
  const look = createLook();
  for (let hour = 0; hour < 24; hour += 0.25) {
    frameLook(look, { hour, horizon: 0.2, aspect: 0.5, haze: 0.4, portrait: true });
    for (const v of [
      look.exposure,
      look.backdropL,
      look.backdropTop,
      ...look.ambient,
      ...look.hazeC,
      ...look.sunDir
    ]) {
      assert.ok(Number.isFinite(v), `finite at ${hour}`);
    }
    assert.match(skyCss(hour).mid, /^rgb\(\d+ \d+ \d+\)$/);
  }
});

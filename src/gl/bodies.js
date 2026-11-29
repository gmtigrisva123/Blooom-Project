import { celestial } from './palette.js';

/**
 * Where the sun and the moon sit on screen for a stage state.
 *
 * Positions are in uv (0..1, y up) and radii in screen heights. The renderer
 * draws from these, and the interface reads the same numbers to pin labels to
 * the sun or the moon, so both always agree.
 *
 * @param {{ hour: number, horizon: number, bodyShift?: number }} c  stage state
 * @param {number} aspect  canvas width / height
 */
export function placeBodies(c, aspect = 16 / 9) {
  const cel = celestial(c.hour);
  const lift = (1 - c.horizon) * 0.92;
  const shift = c.bodyShift ?? 0;
  // On a tall phone screen the copy spans the full width, so the moon keeps
  // to the top-right corner instead of crossing behind the text.
  const portrait = aspect < 0.85;
  return {
    sun: {
      x: cel.sunX + (0.86 - cel.sunX) * shift,
      y: c.horizon + cel.sunElev * lift,
      r: cel.sunR,
      vis: cel.sunVis,
      elev: cel.sunElev,
      warm: cel.sunWarm
    },
    moon: {
      x: portrait ? 0.84 : cel.moonX + (0.84 - cel.moonX) * shift,
      y: portrait ? 0.895 : c.horizon + cel.moonElev * lift,
      r: cel.moonR * (portrait ? 0.75 : 1),
      vis: cel.moonVis,
      elev: cel.moonElev
    }
  };
}

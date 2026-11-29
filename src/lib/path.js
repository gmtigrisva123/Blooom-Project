/**
 * Smooth SVG paths through points (centripetal-free uniform Catmull–Rom,
 * converted to cubic Béziers). Used for the untangling thread, charts and
 * the sleep hypnogram.
 */
export function smoothPath(pts, tension = 1) {
  if (pts.length < 2) return '';
  const f = (n) => Math.round(n * 10) / 10;
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + ((p2.x - p0.x) / 6) * tension;
    const c1y = p1.y + ((p2.y - p0.y) / 6) * tension;
    const c2x = p2.x - ((p3.x - p1.x) / 6) * tension;
    const c2y = p2.y - ((p3.y - p1.y) / 6) * tension;
    d += `C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return d;
}

/** Close a line path down to a baseline to make an area. */
export function areaPath(pts, baseline) {
  if (!pts.length) return '';
  const line = smoothPath(pts);
  return `${line}L${pts.at(-1).x} ${baseline}L${pts[0].x} ${baseline}Z`;
}

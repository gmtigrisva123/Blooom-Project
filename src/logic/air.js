/**
 * "When is it worth going outside?" — hour-by-hour scores for everyday
 * activities from forecast air quality, heat, UV and rain.
 *
 * Scores run 0–100. They are deliberately simple, monotonic penalties so the
 * reason behind every recommendation can be said in one line.
 */

/** US EPA PM2.5 breakpoints, 2024 revision (µg/m³ → AQI). */
const PM25_BREAKS = [
  [0, 9.0, 0, 50],
  [9.1, 35.4, 51, 100],
  [35.5, 55.4, 101, 150],
  [55.5, 125.4, 151, 200],
  [125.5, 225.4, 201, 300],
  [225.5, 325.4, 301, 500]
];

export function pm25ToAqi(pm) {
  if (!Number.isFinite(pm) || pm < 0) return NaN;
  const c = Math.floor(pm * 10) / 10;
  for (const [cl, ch, il, ih] of PM25_BREAKS) {
    if (c <= ch) return Math.round(((ih - il) / (ch - cl)) * (Math.max(c, cl) - cl) + il);
  }
  return 500;
}

/** Category names follow Vietnam's VN_AQI bands, which share these cut-offs. */
export const AQI_BANDS = [
  { max: 50, key: 'good', label: 'Tốt', color: 'var(--good)' },
  { max: 100, key: 'fair', label: 'Trung bình', color: 'var(--fair)' },
  { max: 150, key: 'poor', label: 'Kém', color: 'var(--poor)' },
  { max: 200, key: 'bad', label: 'Xấu', color: 'var(--bad)' },
  { max: 300, key: 'worse', label: 'Rất xấu', color: 'var(--worse)' },
  { max: Infinity, key: 'worst', label: 'Nguy hại', color: 'var(--worst)' }
];

export const aqiBand = (aqi) => AQI_BANDS.find((b) => aqi <= b.max) ?? AQI_BANDS.at(-1);

export const ACTIVITIES = [
  {
    id: 'run',
    name: 'Chạy bộ, đi bộ',
    verb: 'vận động ngoài trời',
    from: 5,
    to: 21,
    minHours: 1
  },
  { id: 'air', name: 'Mở cửa thông gió', verb: 'mở cửa sổ', from: 0, to: 24, minHours: 1 },
  { id: 'laundry', name: 'Phơi đồ', verb: 'phơi đồ', from: 7, to: 17, minHours: 3 },
  {
    id: 'kids',
    name: 'Cho bé và ông bà ra ngoài',
    verb: 'đưa bé ra ngoài',
    from: 6,
    to: 19,
    minHours: 1
  }
];

const pos = (v) => (v > 0 ? v : 0);
const clamp100 = (v) => Math.max(0, Math.min(100, Math.round(v)));

/**
 * @param {object} h  one hour of normalised conditions (see weather.js)
 * @param {string} activity
 */
export function scoreHour(h, activity) {
  const aqi = Number.isFinite(h.aqi) ? h.aqi : pm25ToAqi(h.pm25);
  const rainy = h.rain > 0.3;
  switch (activity) {
    case 'run': {
      let s = 100;
      s -= pos(aqi - 50) * 0.9;
      s -= pos(h.feels - 31) * 7;
      s -= pos(14 - h.feels) * 3;
      s -= pos(h.uv - 3) * 7;
      s -= pos(h.rainProb - 25) * 0.7;
      if (rainy) s -= 45;
      return clamp100(s);
    }
    case 'air': {
      let s = 100;
      s -= pos(h.pm25 - 12) * 2.1;
      if (rainy) s -= 45;
      s -= pos(h.humidity - 90) * 1.5;
      s -= pos(h.feels - 34) * 4;
      return clamp100(s);
    }
    case 'laundry': {
      if (!h.isDay) return 0;
      if (h.rain > 0.1) return 0;
      let s = 45;
      s += (72 - h.humidity) * 1.1;
      s += Math.min(h.uv, 8) * 4;
      s += Math.min(h.wind, 20) * 0.8;
      s -= h.cloud * 0.18;
      s -= h.rainProb * 0.9;
      s -= pos(h.pm25 - 75) * 0.4;
      return clamp100(s);
    }
    case 'kids': {
      let s = 100;
      s -= pos(aqi - 35) * 1.3;
      s -= pos(h.feels - 31) * 8;
      s -= pos(18 - h.feels) * 4;
      s -= pos(h.uv - 2) * 9;
      s -= pos(h.rainProb - 20) * 0.8;
      if (rainy) s -= 50;
      return clamp100(s);
    }
    default:
      return 0;
  }
}

export const GOOD = 65;

/**
 * The best stretch of consecutive good hours inside the activity's day
 * window. Prefers longer stretches when their average is close.
 * @param {object[]} hours  consecutive hours (with .hour = local clock hour)
 */
export function bestWindow(hours, activityId, threshold = GOOD) {
  const act = ACTIVITIES.find((a) => a.id === activityId);
  const scored = hours.map((h) => ({
    h,
    s: h.hour >= act.from && h.hour < act.to ? scoreHour(h, activityId) : 0
  }));
  let best = null;
  let i = 0;
  while (i < scored.length) {
    if (scored[i].s < threshold) {
      i++;
      continue;
    }
    let j = i;
    let sum = 0;
    while (j < scored.length && scored[j].s >= threshold) sum += scored[j++].s;
    const len = j - i;
    const avg = sum / len;
    const value = avg + Math.min(len, 4) * 3;
    if (len >= act.minHours && (!best || value > best.value)) {
      best = {
        start: i,
        end: j,
        avg: Math.round(avg),
        value,
        hours: scored.slice(i, j).map((x) => x.h)
      };
    }
    i = j;
  }
  return best;
}

/** One line of evidence for an hour. */
export function reasonLine(h) {
  const aqi = Number.isFinite(h.aqi) ? h.aqi : pm25ToAqi(h.pm25);
  const parts = [`AQI ${aqi}`, `cảm nhận ${Math.round(h.feels)}°`];
  if (h.uv >= 3) parts.push(`UV ${Math.round(h.uv)}`);
  if (h.rainProb >= 30) parts.push(`mưa ${Math.round(h.rainProb)}%`);
  return parts.join(' · ');
}

/** A plain-language verdict for the current hour. */
export function verdictNow(h) {
  const aqi = Number.isFinite(h.aqi) ? h.aqi : pm25ToAqi(h.pm25);
  const band = aqiBand(aqi);
  const notes = [];
  if (aqi > 150)
    notes.push(
      'Đóng cửa sổ, bật máy lọc không khí nếu có. Ra ngoài thì đeo khẩu trang N95/KN95.'
    );
  else if (aqi > 100)
    notes.push('Người nhạy cảm, trẻ nhỏ và người già nên hạn chế ở ngoài lâu.');
  else if (aqi > 50) notes.push('Không khí tạm được; người nhạy cảm nên giảm vận động mạnh.');
  else notes.push('Không khí sạch — thời điểm tốt để mở cửa cho nhà thoáng.');
  if (h.feels >= 38) notes.push('Nóng nguy hiểm: tránh ra nắng, uống nước thường xuyên.');
  else if (h.feels >= 34) notes.push('Trời oi nóng, nhớ mang nước.');
  if (h.uv >= 8) notes.push('UV rất cao: che chắn kỹ, dùng kem chống nắng.');
  if (h.rainProb >= 60) notes.push('Khả năng mưa cao, mang áo mưa.');
  return { aqi, band, notes };
}

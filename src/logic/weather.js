/**
 * Open-Meteo client: forecast + air quality for a coordinate, normalised into
 * 24 local hours starting at the current hour *at that place*.
 *
 * Open-Meteo is free for non-commercial use, needs no key and allows CORS.
 * Only coordinates are sent — never anything about the person.
 * Attribution: weather data by Open-Meteo.com (CC BY 4.0), air quality from
 * the Copernicus Atmosphere Monitoring Service (CAMS) model.
 */

const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const AIR = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const GEO = 'https://geocoding-api.open-meteo.com/v1/search';

const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;

export function buildUrls(lat, lon) {
  const ll = `latitude=${round(lat)}&longitude=${round(lon)}`;
  return {
    forecast:
      `${FORECAST}?${ll}&timezone=auto&forecast_days=2` +
      '&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,' +
      'precipitation,uv_index,wind_speed_10m,cloud_cover,is_day&daily=sunrise,sunset',
    air: `${AIR}?${ll}&timezone=auto&forecast_days=2&hourly=pm2_5,pm10,us_aqi`
  };
}

const num = (v, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

/** "YYYY-MM-DDTHH:00" for the place's local wall clock right now. */
export function localHourKey(offsetSeconds, now = Date.now()) {
  const d = new Date(now + offsetSeconds * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:00`;
}

/**
 * @param {object} fc  forecast JSON
 * @param {object} aq  air-quality JSON
 * @param {number} [now] epoch ms, injectable for tests
 */
export function normalize(fc, aq, now = Date.now()) {
  if (!fc?.hourly?.time?.length) throw new Error('Dữ liệu dự báo không hợp lệ');
  const offset = num(fc.utc_offset_seconds);
  const key = localHourKey(offset, now);
  const times = fc.hourly.time;
  let start = times.indexOf(key);
  if (start === -1) {
    // Clock skew or a stale response: fall back to the first hour not in the past.
    start = Math.max(
      0,
      times.findIndex((t) => t >= key)
    );
  }
  const aqIndex = new Map((aq?.hourly?.time ?? []).map((t, i) => [t, i]));
  const H = fc.hourly;
  const A = aq?.hourly ?? {};
  const hours = [];
  for (let i = start; i < Math.min(times.length, start + 24); i++) {
    const t = times[i];
    const j = aqIndex.get(t);
    const pm25 = j === undefined ? NaN : num(A.pm2_5?.[j], NaN);
    hours.push({
      time: t,
      hour: Number(t.slice(11, 13)),
      tomorrow: t.slice(0, 10) !== key.slice(0, 10),
      temp: num(H.temperature_2m?.[i]),
      feels: num(H.apparent_temperature?.[i], num(H.temperature_2m?.[i])),
      humidity: num(H.relative_humidity_2m?.[i], 70),
      rainProb: num(H.precipitation_probability?.[i]),
      rain: num(H.precipitation?.[i]),
      uv: num(H.uv_index?.[i]),
      wind: num(H.wind_speed_10m?.[i]),
      cloud: num(H.cloud_cover?.[i], 50),
      isDay: num(H.is_day?.[i], 1) === 1,
      pm25,
      pm10: j === undefined ? NaN : num(A.pm10?.[j], NaN),
      aqi: j === undefined ? NaN : num(A.us_aqi?.[j], NaN)
    });
  }
  return {
    timezone: fc.timezone,
    offset,
    sunrise: fc.daily?.sunrise?.[0] ?? null,
    sunset: fc.daily?.sunset?.[0] ?? null,
    hasAir: hours.some((h) => Number.isFinite(h.pm25)),
    hours
  };
}

/** Both raw responses; kept raw so a cached copy can be re-read for a later hour. */
export async function fetchRaw(lat, lon, { signal } = {}) {
  const urls = buildUrls(lat, lon);
  const [fc, aq] = await Promise.all([
    fetch(urls.forecast, { signal }).then((r) => {
      if (!r.ok) throw new Error(`Dự báo thời tiết lỗi ${r.status}`);
      return r.json();
    }),
    fetch(urls.air, { signal })
      .then((r) => (r.ok ? r.json() : null))
      .catch((e) => {
        if (e.name === 'AbortError') throw e;
        return null;
      })
  ]);
  return { fc, aq };
}

export async function fetchConditions(lat, lon, opts) {
  const { fc, aq } = await fetchRaw(lat, lon, opts);
  return normalize(fc, aq);
}

export async function searchPlaces(query, { signal } = {}) {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `${GEO}?name=${encodeURIComponent(q)}&count=8&language=vi&format=json`;
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error(`Tìm địa điểm lỗi ${r.status}`);
  const data = await r.json();
  return (data.results ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    region: [p.admin1, p.country].filter(Boolean).join(', '),
    lat: p.latitude,
    lon: p.longitude
  }));
}

export const CITIES = [
  { id: 'hn', name: 'Hà Nội', lat: 21.0285, lon: 105.8542 },
  { id: 'hcm', name: 'TP. Hồ Chí Minh', lat: 10.7769, lon: 106.7009 },
  { id: 'dn', name: 'Đà Nẵng', lat: 16.0544, lon: 108.2022 },
  { id: 'hp', name: 'Hải Phòng', lat: 20.8449, lon: 106.6881 },
  { id: 'ct', name: 'Cần Thơ', lat: 10.0452, lon: 105.7469 },
  { id: 'hue', name: 'Huế', lat: 16.4637, lon: 107.5909 },
  { id: 'nt', name: 'Nha Trang', lat: 12.2388, lon: 109.1967 },
  { id: 'dl', name: 'Đà Lạt', lat: 11.9404, lon: 108.4583 },
  { id: 'hl', name: 'Hạ Long', lat: 20.9517, lon: 107.0809 },
  { id: 'vinh', name: 'Vinh', lat: 18.6796, lon: 105.6813 },
  { id: 'qn', name: 'Quy Nhơn', lat: 13.7829, lon: 109.2196 },
  { id: 'bmt', name: 'Buôn Ma Thuột', lat: 12.6667, lon: 108.05 }
];

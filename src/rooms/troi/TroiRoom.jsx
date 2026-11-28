import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStored } from '../../lib/hooks.js';
import { load, save } from '../../lib/storage.js';
import { fetchRaw, normalize, searchPlaces, CITIES } from '../../logic/weather.js';
import {
  ACTIVITIES,
  bestWindow,
  scoreHour,
  verdictNow,
  reasonLine,
  aqiBand,
  pm25ToAqi
} from '../../logic/air.js';
import { formatClock, formatNumber } from '../../logic/format.js';
import { sky } from '../../gl/stage.js';
import { clamp } from '../../engine/math.js';
import { Panel } from '../shared.jsx';
import { Icon } from '../../ui/Icon.jsx';
import { Chip } from '../../ui/controls.jsx';
import './troi.css';

const FRESH_MS = 30 * 60 * 1000;
const STALE_MS = 6 * 60 * 60 * 1000;
const ICONS = { run: 'run', air: 'window', laundry: 'shirt', kids: 'family' };
const cacheKey = (p) => `troi:cache:${p.lat.toFixed(2)},${p.lon.toFixed(2)}`;

/**
 * Forecast for a place, cached raw for a few hours so reopening the room is
 * instant (and works offline); the cached copy is re-read for the current
 * hour each time.
 */
function usePlaceData(place) {
  const read = () => {
    const cached = load(cacheKey(place), null);
    return cached && Date.now() - cached.at < STALE_MS ? cached : null;
  };
  const [state, setState] = useState(() => {
    const c = read();
    return c ? { status: 'ready', raw: c.raw, at: c.at } : { status: 'loading' };
  });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const c = read();
    setState(c ? { status: 'ready', raw: c.raw, at: c.at } : { status: 'loading' });
    if (c && Date.now() - c.at < FRESH_MS && nonce === 0) return undefined;
    if (c) setState((s) => ({ ...s, refreshing: true }));
    const ctrl = new AbortController();
    fetchRaw(place.lat, place.lon, { signal: ctrl.signal })
      .then((raw) => {
        normalize(raw.fc, raw.aq); // throws on a malformed answer before it is cached
        const at = Date.now();
        save(cacheKey(place), { at, raw });
        setState({ status: 'ready', raw, at });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setState((s) =>
          s.status === 'ready'
            ? {
                ...s,
                refreshing: false,
                warn: 'Không cập nhật được, đang xem bản lưu gần nhất.'
              }
            : { status: 'error', error: err.message }
        );
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.lat, place.lon, nonce]);

  const data = useMemo(() => {
    if (!state.raw) return null;
    try {
      const d = normalize(state.raw.fc, state.raw.aq);
      return d.hours.length >= 6 ? d : null;
    } catch {
      return null;
    }
    // Re-read each time the room renders in a new hour.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.raw, new Date().getHours()]);

  return [{ ...state, data }, () => setNonce((n) => n + 1)];
}

function PlacePicker({ current, onPick, onClose }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [geoMsg, setGeoMsg] = useState('');
  const input = useRef(null);
  const box = useRef(null);

  useEffect(() => input.current?.focus(), []);
  // Escape closes the picker without closing the whole room.
  useEffect(() => {
    const el = box.current;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      onClose();
    };
    el?.addEventListener('keydown', onKey);
    return () => el?.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    if (q.trim().length < 2) {
      setResults([]);
      return undefined;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setBusy(true);
      searchPlaces(q, { signal: ctrl.signal })
        .then(setResults)
        .catch(() => setResults([]))
        .finally(() => setBusy(false));
    }, 350);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const locate = () => {
    if (!navigator.geolocation) {
      setGeoMsg('Trình duyệt này không hỗ trợ định vị.');
      return;
    }
    setGeoMsg('Đang hỏi vị trí...');
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        onPick({
          id: 'geo',
          name: 'Vị trí của bạn',
          lat: pos.coords.latitude,
          lon: pos.coords.longitude
        }),
      () => setGeoMsg('Không lấy được vị trí — bạn chọn thành phố bên dưới nhé.'),
      { timeout: 10000, maximumAge: 600000 }
    );
  };

  return (
    <div class="picker glass" role="dialog" aria-label="Chọn địa điểm" ref={box}>
      <div class="picker__search">
        <Icon name="search" size={18} />
        <input
          ref={input}
          class="picker__input"
          placeholder="Tìm tỉnh, thành phố, quận..."
          value={q}
          onInput={(e) => setQ(e.currentTarget.value)}
          aria-label="Tìm địa điểm"
        />
        <button type="button" class="icon-btn" onClick={onClose} aria-label="Đóng">
          <Icon name="close" size={18} />
        </button>
      </div>
      {q.trim().length >= 2 ? (
        <ul class="picker__results" role="list">
          {busy && <li class="picker__muted">Đang tìm...</li>}
          {!busy && !results.length && <li class="picker__muted">Không thấy nơi nào khớp.</li>}
          {results.map((r) => (
            <li key={r.id}>
              <button type="button" class="picker__row" onClick={() => onPick(r)}>
                <strong>{r.name}</strong>
                <span>{r.region}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <button type="button" class="btn btn--soft btn--sm picker__geo" onClick={locate}>
            <Icon name="locate" size={16} />
            <span class="btn__label">Dùng vị trí hiện tại</span>
          </button>
          {geoMsg && <p class="picker__muted">{geoMsg}</p>}
          <div class="picker__cities">
            {CITIES.map((c) => (
              <Chip key={c.id} active={current.id === c.id} onClick={() => onPick(c)}>
                {c.name}
              </Chip>
            ))}
          </div>
        </>
      )}
      <p class="picker__note">Chỉ toạ độ được gửi tới Open-Meteo để lấy dự báo.</p>
    </div>
  );
}

function Now({ h }) {
  const v = verdictNow(h);
  return (
    <Panel
      class="now"
      kicker={`Giờ này · ${formatClock(h.hour)}–${formatClock(h.hour + 1)}`}
      title="Ngoài trời đang thế nào"
      id="troi-now"
    >
      <div class="now__grid">
        <div class="now__aqi" style={{ '--band': v.band.color }}>
          <span class="now__num">{Number.isFinite(v.aqi) ? v.aqi : '—'}</span>
          <span class="now__band">
            <i /> {Number.isFinite(v.aqi) ? v.band.label : 'Chưa có dữ liệu bụi'}
          </span>
          <span class="now__sub">
            AQI chuẩn Mỹ
            {Number.isFinite(h.pm25) && ` · PM2.5 ${formatNumber(h.pm25, 0)} µg/m³`}
          </span>
        </div>
        <dl class="now__facts">
          <div>
            <dt>
              <Icon name="thermo" size={16} /> Cảm nhận
            </dt>
            <dd>{Math.round(h.feels)}°C</dd>
          </div>
          <div>
            <dt>
              <Icon name="sun" size={16} /> UV
            </dt>
            <dd>{formatNumber(h.uv, 0)}</dd>
          </div>
          <div>
            <dt>
              <Icon name="rain" size={16} /> Khả năng mưa
            </dt>
            <dd>{Math.round(h.rainProb)}%</dd>
          </div>
          <div>
            <dt>
              <Icon name="drop" size={16} /> Độ ẩm
            </dt>
            <dd>{Math.round(h.humidity)}%</dd>
          </div>
        </dl>
      </div>
      <ul class="now__notes" role="list">
        {v.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </Panel>
  );
}

function Ribbon({ hours, activity }) {
  const [sel, setSel] = useState(0);
  const h = hours[sel] ?? hours[0];
  const temps = hours.map((x) => x.feels);
  const tMin = Math.min(...temps) - 1;
  const tMax = Math.max(...temps) + 1;
  const pts = hours
    .map(
      (x, i) => `${(i + 0.5) * (100 / 24)},${100 - ((x.feels - tMin) / (tMax - tMin)) * 100}`
    )
    .join(' ');
  return (
    <Panel title="24 giờ tới, từng giờ một" kicker="Dải giờ" id="troi-ribbon" class="ribbon">
      <p class="ribbon__detail" aria-live="polite">
        <strong>
          {formatClock(h.hour)}
          {h.tomorrow ? ' (mai)' : ''}
        </strong>{' '}
        · {reasonLine(h)} · nhiệt độ {Math.round(h.temp)}°C ·{' '}
        <span
          class={`score score--${scoreHour(h, activity) >= 65 ? 'good' : scoreHour(h, activity) >= 40 ? 'ok' : 'bad'}`}
        >
          {ACTIVITIES.find((a) => a.id === activity).name}: {scoreHour(h, activity)}/100
        </span>
      </p>
      <div class="ribbon__plot">
        <div class="ribbon__inner">
          <svg
            class="ribbon__temp"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polyline points={pts} vector-effect="non-scaling-stroke" />
          </svg>
          <div class="ribbon__cols">
            {hours.map((x, i) => {
              const aqi = Number.isFinite(x.aqi) ? x.aqi : pm25ToAqi(x.pm25);
              const s = scoreHour(x, activity);
              return (
                <button
                  key={x.time}
                  type="button"
                  class={`rcol ${i === sel ? 'is-sel' : ''} ${s >= 65 ? 'is-good' : s >= 40 ? 'is-ok' : ''}`}
                  style={{
                    '--aqi': Number.isFinite(aqi) ? Math.min(1, aqi / 200) : 0,
                    '--band': aqiBand(aqi).color,
                    '--rain': x.rainProb / 100
                  }}
                  onClick={() => setSel(i)}
                  onPointerEnter={() => setSel(i)}
                  aria-label={`${formatClock(x.hour)}: ${reasonLine(x)}, điểm ${s}`}
                  aria-pressed={i === sel}
                >
                  <span class="rcol__score" />
                  <span class="rcol__aqi" />
                  <span class="rcol__rain" />
                  <span class="rcol__h">
                    {i % 3 === 0 ? String(x.hour).padStart(2, '0') : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <p class="ribbon__legend">
        <span>
          <i class="lg lg--good" /> giờ đẹp cho hoạt động đang chọn
        </span>
        <span>
          <i class="lg lg--aqi" /> cột: mức bụi (AQI)
        </span>
        <span>
          <i class="lg lg--temp" /> đường: nhiệt độ cảm nhận
        </span>
        <span>
          <i class="lg lg--rain" /> chân cột: khả năng mưa
        </span>
      </p>
    </Panel>
  );
}

export default function TroiRoom() {
  const [place, setPlace] = useStored('troi:place', CITIES[0]);
  const [activity, setActivity] = useStored('troi:activity', 'run');
  const [picking, setPicking] = useState(false);
  const [state, refresh] = usePlaceData(place);
  const data = state.data;

  const windows = useMemo(
    () =>
      data
        ? Object.fromEntries(ACTIVITIES.map((a) => [a.id, bestWindow(data.hours, a.id)]))
        : {},
    [data]
  );

  // The room's sky shows the dust that is actually out there right now.
  useEffect(() => {
    const pm = data?.hours?.[0]?.pm25;
    sky.set({ haze: Number.isFinite(pm) ? clamp((pm - 15) / 80, 0, 0.7) : 0 });
    return () => sky.set({ haze: 0 });
  }, [data]);

  const updated = state.at ? new Date(state.at) : null;

  return (
    <div class="troi">
      <div class="troi__place">
        <span class="troi__where">
          <Icon name="pin" size={18} />
          <strong>{place.name}</strong>
        </span>
        <button
          type="button"
          class="btn btn--soft btn--sm"
          onClick={() => setPicking((v) => !v)}
          aria-expanded={picking}
        >
          <span class="btn__label">Đổi địa điểm</span>
        </button>
        {updated && (
          <span class="troi__updated">
            Cập nhật {formatClock(updated.getHours() + updated.getMinutes() / 60)}
            {state.refreshing && ' · đang làm mới...'}
          </span>
        )}
        <button type="button" class="icon-btn" onClick={refresh} aria-label="Làm mới dự báo">
          <Icon name="refresh" size={18} />
        </button>
      </div>
      {picking && (
        <PlacePicker
          current={place}
          onClose={() => setPicking(false)}
          onPick={(p) => {
            setPlace({ id: p.id, name: p.name, lat: p.lat, lon: p.lon });
            setPicking(false);
          }}
        />
      )}
      {state.warn && <p class="troi__warn">{state.warn}</p>}

      {state.status === 'loading' && (
        <div class="troi__skeleton" aria-live="polite">
          <span class="sk sk--big" />
          <span class="sk" />
          <span class="sk" />
          <span class="sr-only">Đang lấy dự báo cho {place.name}</span>
        </div>
      )}

      {state.status === 'error' && (
        <Panel title="Chưa lấy được dự báo" id="troi-err">
          <p class="muted">
            Có thể bạn đang ngoại tuyến hoặc dịch vụ dự báo đang bận ({state.error}). Thử lại
            sau ít phút nhé.
          </p>
          <button type="button" class="btn btn--primary" onClick={refresh}>
            <Icon name="refresh" size={18} />
            <span class="btn__label">Thử lại</span>
          </button>
        </Panel>
      )}

      {data && (
        <>
          {!data.hasAir && (
            <p class="troi__warn">
              Nơi này chưa có dự báo bụi mịn; các gợi ý chỉ dựa trên nắng, nóng và mưa.
            </p>
          )}
          <div class="troi__top">
            <Now h={data.hours[0]} />
            <Panel
              title="Khung giờ đẹp nhất trong 24 giờ tới"
              kicker="Nên làm lúc nào"
              id="troi-acts"
              class="acts"
            >
              <ul class="acts__list" role="list">
                {ACTIVITIES.map((a) => {
                  const w = windows[a.id];
                  return (
                    <li key={a.id}>
                      <button
                        type="button"
                        class={`act ${activity === a.id ? 'is-active' : ''}`}
                        onClick={() => setActivity(a.id)}
                        aria-pressed={activity === a.id}
                      >
                        <span class="act__icon">
                          <Icon name={ICONS[a.id]} size={20} />
                        </span>
                        <span class="act__name">{a.name}</span>
                        {w ? (
                          <>
                            <span class="act__time">
                              {formatClock(w.hours[0].hour)}–
                              {formatClock(w.hours.at(-1).hour + 1)}
                              {w.hours[0].tomorrow ? ' mai' : ''}
                            </span>
                            <span class="act__why">
                              {reasonLine(w.hours[Math.floor(w.hours.length / 2)])}
                            </span>
                          </>
                        ) : (
                          <>
                            <span class="act__time act__time--none">Chưa có giờ đẹp</span>
                            <span class="act__why">
                              Hôm nay nên {a.verb} trong nhà hoặc thật ngắn.
                            </span>
                          </>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          </div>
          <Ribbon hours={data.hours} activity={activity} />
          <p class="troi__credit">
            Dự báo từ{' '}
            <a href="https://open-meteo.com/" rel="noopener noreferrer" target="_blank">
              Open-Meteo.com
            </a>{' '}
            (CC BY 4.0); bụi mịn theo mô hình CAMS của Copernicus — là dự báo mô hình, có thể
            lệch so với trạm đo gần bạn. Nhãn mức AQI theo cách gọi của Việt Nam (Tốt, Trung
            bình, Kém, Xấu, Rất xấu, Nguy hại).
          </p>
        </>
      )}
    </div>
  );
}

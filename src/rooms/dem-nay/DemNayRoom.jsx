import { useEffect, useMemo } from 'preact/hooks';
import { useStored, usePatch, useNow } from '../../lib/hooks.js';
import {
  caffeineAt,
  caffeineCurve,
  lastCallFor,
  DRINKS,
  METABOLISM,
  SLEEP_THRESHOLD
} from '../../logic/caffeine.js';
import { wakeTimes, bedTimes, hypnogram, LATENCY } from '../../logic/sleep.js';
import { formatClock, formatNumber, hourOf, parseClock } from '../../logic/format.js';
import { nextAt } from '../../logic/ics.js';
import { smoothPath, areaPath } from '../../lib/path.js';
import { navigate } from '../../app/router.js';
import { Panel, saveIcs, uid } from '../shared.jsx';
import { Segmented, TimeField, Toggle, Button } from '../../ui/controls.jsx';
import { Icon } from '../../ui/Icon.jsx';
import './dem-nay.css';

const W = 640;
const H = 220;
const dayKey = (d = new Date()) => {
  // A "day" for caffeine runs from 04:00 to 04:00, so a late coffee counts toward tonight.
  const x = new Date(d.getTime() - 4 * 3600 * 1000);
  return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`;
};
/** Hours on a 04:00-based axis: 02:00 becomes 26. */
const axisHour = (h) => (h < 4 ? h + 24 : h);

function CaffeineChart({ doses, halfLife, bedtime, nowH }) {
  const chart = useMemo(() => {
    const from = 6;
    const to = 30;
    const curve = caffeineCurve(doses, halfLife, from, to, 0.2);
    const peak = Math.max(160, ...curve.map((p) => p.mg)) * 1.1;
    const x = (t) => ((t - from) / (to - from)) * W;
    const y = (mg) => H - 18 - (mg / peak) * (H - 36);
    const pts = curve.map((p) => ({ x: x(p.t), y: y(p.mg) }));
    const bed = axisHour(bedtime);
    return {
      line: smoothPath(pts),
      area: areaPath(pts, H - 18),
      th: y(SLEEP_THRESHOLD),
      bedX: x(bed),
      bedY: y(caffeineAt(bed, doses, halfLife)),
      nowX: nowH >= from && nowH <= to ? x(nowH) : null,
      ticks: [6, 9, 12, 15, 18, 21, 24, 27, 30].map((t) => ({
        x: x(t),
        label: formatClock(t).slice(0, 2)
      })),
      doseXs: doses.map((d) => ({ id: d.id, x: x(d.t) }))
    };
  }, [doses, halfLife, bedtime, nowH]);
  return (
    <svg
      class="cchart"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Lượng caffeine trong người theo giờ trong ngày"
    >
      {chart.ticks.map((t) => (
        <g key={t.x}>
          <line x1={t.x} x2={t.x} y1="6" y2={H - 18} class="cchart__grid" />
          <text x={t.x} y={H - 3} class="cchart__tick" text-anchor="middle">
            {t.label}
          </text>
        </g>
      ))}
      <line x1="0" x2={W} y1={chart.th} y2={chart.th} class="cchart__th" />
      <text x="6" y={chart.th - 6} class="cchart__label">
        ~{SLEEP_THRESHOLD} mg: ngưỡng dễ ngủ
      </text>
      <path d={chart.area} class="cchart__area" />
      <path d={chart.line} class="cchart__line" />
      {chart.doseXs.map((d) => (
        <circle key={d.id} cx={d.x} cy={H - 18} r="4" class="cchart__dose" />
      ))}
      {chart.nowX !== null && (
        <g class="cchart__now">
          <line x1={chart.nowX} x2={chart.nowX} y1="6" y2={H - 18} />
          <text x={chart.nowX + 5} y="16">
            bây giờ
          </text>
        </g>
      )}
      <g class="cchart__bed">
        <line x1={chart.bedX} x2={chart.bedX} y1="6" y2={H - 18} />
        <circle cx={chart.bedX} cy={chart.bedY} r="5.5" />
        <text x={chart.bedX - 6} y="16" text-anchor="end">
          đi ngủ
        </text>
      </g>
    </svg>
  );
}

function Hypnogram({ cycles }) {
  const d = useMemo(() => {
    const pts = hypnogram(cycles, 32).map((p) => ({ x: 8 + p.x * 624, y: 12 + p.d * 100 }));
    return smoothPath(pts, 0.85);
  }, [cycles]);
  return (
    <svg
      class="hypno"
      viewBox="0 0 640 130"
      role="img"
      aria-label={`Giấc ngủ ${cycles} chu kỳ`}
    >
      <text x="8" y="10" class="hypno__label">
        thức
      </text>
      <text x="8" y="124" class="hypno__label">
        ngủ sâu
      </text>
      <path d={d} class="hypno__line" key={cycles} pathLength="1" />
      {Array.from({ length: cycles - 1 }, (_, i) => (
        <line
          key={i}
          x1={8 + ((i + 1) / cycles) * 624}
          x2={8 + ((i + 1) / cycles) * 624}
          y1="16"
          y2="112"
          class="hypno__cut"
        />
      ))}
    </svg>
  );
}

export default function DemNayRoom() {
  const now = useNow(60000);
  const nowH = axisHour(hourOf(now));
  const [log, setLog] = useStored('dem:log', { day: dayKey(), doses: [] });
  const [s, setS] = useStored('dem', {
    metabolism: 'normal',
    mode: 'wake',
    wake: 6.5,
    bed: 23,
    latency: 15,
    cycles: 5,
    daily: false
  });
  const set = usePatch(setS);

  // A new day starts with an empty cup.
  useEffect(() => {
    if (log.day !== dayKey()) setLog({ day: dayKey(), doses: [] });
  }, [log.day, setLog]);

  const halfLife = METABOLISM.find((m) => m.id === s.metabolism)?.halfLife ?? 5;
  const options =
    s.mode === 'wake'
      ? bedTimes(s.wake, s.latency, [6, 5, 4])
      : wakeTimes(s.bed, s.latency, [6, 5, 4]);
  const chosen = options.find((o) => o.cycles === s.cycles) ?? options[1];
  const bedtime = chosen.bed;
  // Already past the planned bedtime (it is 01:00 and the plan said 23:00):
  // the bedtime that matters now is "as soon as possible".
  const late = axisHour(bedtime) < nowH;
  const bedAxis = late ? nowH : axisHour(bedtime);
  const doses = log.doses;
  const mgAtBed = caffeineAt(bedAxis, doses, halfLife);
  const typical = DRINKS.find((d) => d.id === (doses.at(-1)?.drink ?? 'phin')) ?? DRINKS[0];
  const lastCall = lastCallFor({
    doses,
    halfLife,
    bedtime: bedAxis,
    mg: typical.mg,
    threshold: SLEEP_THRESHOLD
  });
  const mgNow = caffeineAt(nowH, doses, halfLife);

  const addDrink = (d) => {
    const t = Math.round(nowH * 12) / 12;
    setLog((l) => ({ ...l, doses: [...l.doses, { id: uid(), drink: d.id, mg: d.mg, t }] }));
  };
  const moveDose = (id, h) =>
    setLog((l) => ({
      ...l,
      doses: l.doses.map((x) => (x.id === id ? { ...x, t: axisHour(h) } : x))
    }));
  const removeDose = (id) =>
    setLog((l) => ({ ...l, doses: l.doses.filter((x) => x.id !== id) }));

  const bedIcs = () =>
    saveIcs(
      'blooom-gio-di-ngu.ics',
      {
        title: 'Chuẩn bị đi ngủ',
        description: `Đi ngủ lúc ${formatClock(bedtime)} để dậy lúc ${formatClock(chosen.wake)} sau ${chosen.cycles} chu kỳ ngủ. Tắt màn hình, giảm đèn, thở chậm.`,
        start: nextAt(bedtime),
        minutes: 15,
        alarm: 15,
        rrule: s.daily ? 'FREQ=DAILY' : undefined
      },
      s.daily ? 'Đã tạo nhắc đi ngủ hằng ngày.' : 'Đã tạo nhắc đi ngủ cho đêm nay.'
    );

  return (
    <div class="dem">
      <Panel kicker="Phần 1" title="Caffeine còn trong người bạn" id="dem-caf" class="dem__caf">
        <p class="field__label">
          Hôm nay bạn đã uống gì? Bấm để thêm vào lúc này, rồi chỉnh giờ nếu cần.
        </p>
        <div class="drinks">
          {DRINKS.map((d) => (
            <button type="button" key={d.id} class="drink" onClick={() => addDrink(d)}>
              <Icon name="coffee" size={18} />
              <span class="drink__name">{d.name}</span>
              <span class="drink__mg">
                ~{d.mg} mg · {d.note}
              </span>
            </button>
          ))}
        </div>
        {doses.length > 0 && (
          <ul class="doses" role="list">
            {doses.map((x) => {
              const d = DRINKS.find((k) => k.id === x.drink);
              return (
                <li key={x.id} class="dose">
                  <span class="dose__name">{d?.name ?? 'Đồ uống'}</span>
                  <input
                    type="time"
                    class="time-input time-input--sm"
                    aria-label={`Giờ uống ${d?.name ?? ''}`}
                    value={formatClock(x.t)}
                    onInput={(e) => {
                      const h = parseClock(e.currentTarget.value);
                      if (Number.isFinite(h)) moveDose(x.id, h);
                    }}
                  />
                  <span class="dose__mg">{x.mg} mg</span>
                  <button
                    type="button"
                    class="icon-btn"
                    onClick={() => removeDose(x.id)}
                    aria-label="Xoá"
                  >
                    <Icon name="close" size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <Segmented
          label="Cơ thể bạn đào thải caffeine"
          wrap
          value={s.metabolism}
          onChange={(v) => set({ metabolism: v })}
          options={METABOLISM.map((m) => ({
            value: m.id,
            label: `${m.label} (${m.halfLife} giờ)`,
            hint: m.hint
          }))}
        />
        <CaffeineChart doses={doses} halfLife={halfLife} bedtime={bedtime} nowH={nowH} />
        <div
          class={`verdict ${mgAtBed > SLEEP_THRESHOLD ? 'is-warn' : 'is-ok'}`}
          aria-live="polite"
        >
          {doses.length === 0 ? (
            <p>Chưa có ly nào hôm nay. Thêm đồ uống để xem đường caffeine của bạn.</p>
          ) : (
            <>
              <p class="verdict__main">
                {late
                  ? `Đã quá giờ ngủ dự định (${formatClock(bedtime)}). Nếu ngủ ngay bây giờ, trong người còn khoảng `
                  : `Lúc đi ngủ (${formatClock(bedtime)}) còn khoảng `}
                <strong>{formatNumber(mgAtBed)} mg</strong>
                {mgAtBed > SLEEP_THRESHOLD
                  ? ` — gần bằng ${formatNumber(mgAtBed / 100, 1)} ly cà phê hoà tan. Có thể bạn sẽ khó vào giấc hoặc ngủ không sâu.`
                  : ' — đủ thấp để không cản giấc ngủ nhiều.'}
              </p>
              <p class="verdict__sub">
                Bây giờ trong người còn ~{formatNumber(mgNow)} mg.{' '}
                {lastCall === null
                  ? 'Hôm nay nên dừng caffeine rồi.'
                  : lastCall > nowH
                    ? `Nếu uống thêm một ly ${typical.name.toLowerCase()}, hãy uống trước ${formatClock(lastCall)}.`
                    : `Đã quá giờ hợp lý cho thêm một ly ${typical.name.toLowerCase()} nữa.`}
              </p>
            </>
          )}
        </div>
      </Panel>

      <Panel kicker="Phần 2" title="Giờ ngủ khớp chu kỳ" id="dem-sleep" class="dem__sleep">
        <Segmented
          value={s.mode}
          onChange={(v) => set({ mode: v })}
          options={[
            { value: 'wake', label: 'Tôi phải dậy lúc' },
            { value: 'bed', label: 'Tôi định ngủ lúc' }
          ]}
        />
        <div class="form-grid form-grid--2">
          {s.mode === 'wake' ? (
            <TimeField label="Giờ dậy" value={s.wake} onChange={(v) => set({ wake: v })} />
          ) : (
            <TimeField label="Giờ lên giường" value={s.bed} onChange={(v) => set({ bed: v })} />
          )}
          <Segmented
            label="Bạn thường mất bao lâu để ngủ"
            wrap
            value={s.latency}
            onChange={(v) => set({ latency: v })}
            options={LATENCY.map((l) => ({ value: l.minutes, label: l.label }))}
          />
        </div>
        {s.mode === 'bed' && (
          <button
            type="button"
            class="link-btn"
            onClick={() => set({ bed: Math.round(hourOf(new Date()) * 12) / 12 })}
          >
            <Icon name="clock" size={15} /> Ngủ ngay bây giờ
          </button>
        )}
        <div class="options" role="radiogroup" aria-label="Các lựa chọn giờ ngủ">
          {options.map((o) => (
            <button
              type="button"
              role="radio"
              aria-checked={o.cycles === chosen.cycles}
              key={o.cycles}
              class={`option option--${o.tone} ${o.cycles === chosen.cycles ? 'is-active' : ''}`}
              onClick={() => set({ cycles: o.cycles })}
            >
              <span class="option__times">
                <span>
                  <small>Ngủ</small> {formatClock(o.bed)}
                </span>
                <Icon name="arrowRight" size={16} />
                <span>
                  <small>Dậy</small> {formatClock(o.wake)}
                </span>
              </span>
              <span class="option__meta">
                {o.cycles} chu kỳ · {formatNumber(o.sleepHours, 1)} giờ ngủ · <em>{o.label}</em>
              </span>
            </button>
          ))}
        </div>
        <Hypnogram cycles={chosen.cycles} />
        <p class="muted">
          Một chu kỳ dài trung bình khoảng 90 phút nhưng mỗi người dao động 70–120 phút. Nếu báo
          thức vẫn reo lúc bạn đang ngủ sâu, dời 15 phút sớm hoặc muộn hơn. Người lớn cần 7–9
          tiếng mỗi đêm.
        </p>
        <div class="dem__actions">
          <Toggle label="Nhắc mỗi ngày" checked={s.daily} onChange={(v) => set({ daily: v })} />
          <Button icon="calendar" onClick={bedIcs}>
            Nhắc đi ngủ lúc {formatClock(bedtime)}
          </Button>
          <Button variant="ghost" icon="moon" onClick={() => navigate('tho?p=478')}>
            Thở 4-7-8 cho dễ ngủ
          </Button>
        </div>
      </Panel>
    </div>
  );
}

import { useMemo, useState } from 'preact/hooks';
import { scoreHour, bestWindow, aqiBand, GOOD } from '../../logic/air.js';
import { formatClock } from '../../logic/format.js';
import { clamp } from '../../engine/math.js';
import { sky } from '../../gl/stage.js';
import { Segmented } from '../../ui/controls.jsx';
import { Pane, Range } from '../Pane.jsx';
import { sampleDay } from '../samples.js';

const ACTIVITIES = [
  { value: 'run', label: 'Chạy bộ' },
  { value: 'air', label: 'Mở cửa sổ' },
  { value: 'laundry', label: 'Phơi đồ' }
];

/** Fine dust (µg/m³) → how thick the haze in the real sky gets. */
const hazeFor = (pm25) => clamp((pm25 - 15) / 80, 0, 0.72);

/**
 * What the chapter's sky should show. The chapter reads it while it scrolls;
 * dragging the hour writes it, so the air over the sea thickens and clears
 * with the number in the pane.
 */
export const airScene = { haze: hazeFor(sampleDay()[6].pm25) };

export function AirDemo() {
  const day = useMemo(sampleDay, []);
  const [activity, setActivity] = useState('run');
  const [hour, setHour] = useState(6);
  const scores = useMemo(() => day.map((h) => scoreHour(h, activity)), [day, activity]);
  const best = useMemo(() => bestWindow(day, activity), [day, activity]);
  const at = day[hour];
  const band = aqiBand(at.aqi);

  const pick = (h) => {
    setHour(h);
    airScene.haze = hazeFor(day[h].pm25);
    sky.set({ haze: airScene.haze });
  };

  return (
    <Pane label="Một ngày đông ở Hà Nội" class="air">
      <Segmented
        ariaLabel="Việc định làm ngoài trời"
        options={ACTIVITIES}
        value={activity}
        onChange={setActivity}
        size="sm"
      />
      <p class="figure">
        <span class="figure__label">Khung giờ đẹp nhất</span>
        <span class="figure__value">
          {best
            ? `${formatClock(best.hours[0].hour)} – ${formatClock(best.hours.at(-1).hour + 1)}`
            : 'Hôm nay nên ở trong nhà'}
        </span>
      </p>
      <div class="bars" aria-hidden="true">
        {scores.map((s, h) => (
          <i
            key={h}
            class={`bars__bar ${s >= GOOD ? 'is-good' : s >= 40 ? 'is-fair' : ''} ${h === hour ? 'is-now' : ''}`}
            style={{ '--v': Math.max(0.08, s / 100).toFixed(3) }}
          />
        ))}
      </div>
      <Range
        label="Kéo xem từng giờ"
        text={formatClock(hour)}
        value={hour}
        min={0}
        max={23}
        onInput={pick}
      />
      <p class="readout" style={{ '--band': band.color }}>
        <i class="readout__dot" aria-hidden="true" />
        AQI <strong>{at.aqi}</strong> · {band.label} · {Math.round(at.feels)}°
      </p>
    </Pane>
  );
}

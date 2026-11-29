import { useState } from 'preact/hooks';
import { bedTimes } from '../../logic/sleep.js';
import { caffeineAt, SLEEP_THRESHOLD } from '../../logic/caffeine.js';
import { formatClock, formatNumber } from '../../logic/format.js';
import { Pane, Range } from '../Pane.jsx';
import { SAMPLE_CAFFEINE } from '../samples.js';

export function SleepDemo() {
  const [wake, setWake] = useState(6.5);
  const options = bedTimes(wake, 15, [6, 5, 4]);
  const ideal = options[1];
  // Bedtimes before noon belong to the day after the coffee.
  const bedAxis = ideal.bed < 12 ? ideal.bed + 24 : ideal.bed;
  const caffeine = Math.round(caffeineAt(bedAxis, SAMPLE_CAFFEINE));
  const calm = caffeine <= SLEEP_THRESHOLD;

  return (
    <Pane label="Cà phê phin 7:30 · trà sữa 15:00" class="sleep">
      <p class="figure">
        <span class="figure__label">Dậy lúc {formatClock(wake)} thì nên ngủ lúc</span>
        <span class="figure__value">{formatClock(ideal.bed)}</span>
      </p>
      <ol class="cycles" role="list">
        {options.map((o) => (
          <li key={o.cycles} class={`cycles__row ${o === ideal ? 'is-ideal' : ''}`}>
            <span class="cycles__bed">{formatClock(o.bed)}</span>
            <span class="cycles__bar" aria-hidden="true">
              {Array.from({ length: o.cycles }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            <span class="cycles__note">
              {formatNumber(o.sleepHours, 1)} giờ · {o.label}
            </span>
          </li>
        ))}
      </ol>
      <Range
        label="Giờ phải dậy"
        text={formatClock(wake)}
        value={wake}
        min={4.5}
        max={9}
        step={0.25}
        onInput={setWake}
      />
      <p class="readout" style={{ '--band': calm ? 'var(--good)' : 'var(--poor)' }}>
        <i class="readout__dot" aria-hidden="true" />
        Lúc đó còn <strong>{caffeine} mg</strong> caffeine ·{' '}
        {calm ? 'đủ thấp để dễ ngủ' : 'vẫn cao, dễ trằn trọc'}
      </p>
    </Pane>
  );
}

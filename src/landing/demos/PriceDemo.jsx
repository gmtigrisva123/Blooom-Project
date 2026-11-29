import { useState } from 'preact/hooks';
import { hourlyRate, priceInHours, workSpan } from '../../logic/money.js';
import { formatVnd, formatVndShort, formatNumber } from '../../logic/format.js';
import { Segmented } from '../../ui/controls.jsx';
import { Pane, Range } from '../Pane.jsx';
import { SAMPLE_JOB, SAMPLE_PRICES } from '../samples.js';

const ITEMS = SAMPLE_PRICES.map((p) => ({ value: p.id, label: p.name }));
/** Three working months of 22 days: enough to hold a new phone. */
const DAYS = 66;

export function PriceDemo() {
  const [item, setItem] = useState('shoes');
  const [income, setIncome] = useState(12);
  const { price } = SAMPLE_PRICES.find((p) => p.id === item);
  const { rate } = hourlyRate({ income: income * 1e6, ...SAMPLE_JOB });
  const hours = priceInHours(price, rate);
  const span = workSpan(hours);
  const days = hours / 8;

  return (
    <Pane label={`Lương ${income} triệu · 44 giờ mỗi tuần`} class="price">
      <Segmented options={ITEMS} value={item} onChange={setItem} size="sm" />
      <p class="figure">
        <span class="figure__label">{formatVnd(price)} là</span>
        <span class="figure__value">
          {formatNumber(span.value, 1)} <small>{span.unit}</small>
        </span>
      </p>
      <div class="days" aria-hidden="true">
        {Array.from({ length: DAYS }, (_, i) => (
          <i
            key={i}
            class="days__cell"
            style={{ '--v': Math.max(0, Math.min(1, days - i)).toFixed(3) }}
          />
        ))}
      </div>
      <p class="caption">Mỗi ô là một ngày làm việc tám tiếng.</p>
      <Range
        label="Lương mỗi tháng"
        text={`${income} triệu`}
        value={income}
        min={6}
        max={40}
        onInput={setIncome}
      />
      <p class="readout">
        Một giờ của bạn đáng khoảng{' '}
        <strong>{formatVndShort(Math.round(rate / 1000) * 1000)}</strong>
      </p>
    </Pane>
  );
}

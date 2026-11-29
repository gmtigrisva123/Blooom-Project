import { useState } from 'preact/hooks';
import { timeTogether } from '../../logic/life.js';
import { formatNumber } from '../../logic/format.js';
import { Pane, Range } from '../Pane.jsx';

const DAYS_PER_VISIT = 5;
/** The grid holds a visit a month for the longest span the sliders allow. */
const COLS = 34;

export function VisitsDemo() {
  const [visits, setVisits] = useState(2);
  const [age, setAge] = useState(55);
  const t = timeTogether({ age, visitsPerYear: visits, daysPerVisit: DAYS_PER_VISIT });
  const total = Math.round(t.visits);
  const rows = Math.floor(total / COLS);
  const rest = total % COLS;

  return (
    <Pane label={`Bố mẹ ${age} tuổi · mỗi lần về ${DAYS_PER_VISIT} ngày`} class="visits">
      <p class="figure">
        <span class="figure__label">Bạn còn khoảng</span>
        <span class="figure__value">
          {formatNumber(total)} <small>lần về nhà</small>
        </span>
      </p>
      <div class="dots" style={{ '--cols': COLS }} aria-hidden="true">
        {rows > 0 && <i class="dots__rows" style={{ '--rows': rows }} />}
        {rest > 0 && <i class="dots__rows" style={{ '--rows': 1, '--cols-on': rest }} />}
      </div>
      <p class="caption">
        Mỗi chấm là một lần gặp. Cộng lại chừng {formatNumber(Math.round(t.days))} ngày.
      </p>
      <Range
        label="Mỗi năm về"
        text={`${visits} lần`}
        value={visits}
        min={1}
        max={12}
        onInput={setVisits}
      />
      <Range
        label="Tuổi bố mẹ"
        text={`${age} tuổi`}
        value={age}
        min={45}
        max={80}
        onInput={setAge}
      />
    </Pane>
  );
}

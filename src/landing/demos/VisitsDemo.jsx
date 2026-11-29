import { useState } from 'preact/hooks';
import { timeTogether } from '../../logic/life.js';
import { formatNumber } from '../../logic/format.js';
import { Pane, Range, figure } from '../Pane.jsx';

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
    <Pane label={`Mỗi lần về ${DAYS_PER_VISIT} ngày`} class="visits">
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
      <p class="caption">Chừng {formatNumber(Math.round(t.days))} ngày bên nhau.</p>
      <Range
        label="Mỗi năm về"
        text={`${figure(visits)} lần`}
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

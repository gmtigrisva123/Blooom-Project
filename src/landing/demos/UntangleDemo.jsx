import { useState } from 'preact/hooks';
import { Pane } from '../Pane.jsx';
import { SAMPLE_WORRIES } from '../samples.js';

/** Each thought is put somewhere: on tomorrow's list, or down. */
export function UntangleDemo() {
  const [fate, setFate] = useState(() => ({ 0: 'do', 2: 'drop' }));
  const put = (i, where) => setFate((f) => ({ ...f, [i]: f[i] === where ? undefined : where }));
  const count = (where) => Object.values(fate).filter((v) => v === where).length;
  const left = SAMPLE_WORRIES.length - count('do') - count('drop');

  return (
    <Pane label="Bốn điều đang quay trong đầu" note="Thử ngay" class="untangle">
      <ul class="thoughts" role="list">
        {SAMPLE_WORRIES.map((text, i) => (
          <li key={text} class={`thought ${fate[i] ? `is-${fate[i]}` : ''}`}>
            <span class="thought__text">{text}</span>
            <span class="thought__acts">
              <button
                type="button"
                class="tag-btn"
                aria-pressed={fate[i] === 'do'}
                onClick={() => put(i, 'do')}
              >
                Mai làm
              </button>
              <button
                type="button"
                class="tag-btn"
                aria-pressed={fate[i] === 'drop'}
                onClick={() => put(i, 'drop')}
              >
                Buông
              </button>
            </span>
          </li>
        ))}
      </ul>
      <p class="readout" aria-live="polite">
        {left > 0 ? (
          <>
            Còn <strong>{left}</strong> điều chưa có chỗ đặt
          </>
        ) : (
          <>
            <strong>{count('do')}</strong> việc cho ngày mai, <strong>{count('drop')}</strong>{' '}
            điều đã buông. Đầu trống rồi.
          </>
        )}
      </p>
    </Pane>
  );
}

import { useEffect, useRef, useState } from 'preact/hooks';
import { patternById, breathAt, cycleLength } from '../../logic/breath.js';
import { useFrame } from '../../lib/hooks.js';
import { motion } from '../../engine/motion.js';
import { Icon } from '../../ui/Icon.jsx';
import { Pane } from '../Pane.jsx';

const SIGH = patternById('sigh');
const LENGTH = cycleLength(SIGH);
const LABELS = ['Hít vào', 'Hít thêm', 'Thở ra chậm', 'Nghỉ'];

/**
 * The physiological sigh, running on the same timeline the Thở room uses.
 * A lens of glass swells with the lungs; it only moves while on screen.
 */
export function BreathDemo() {
  const root = useRef(null);
  const lens = useRef(null);
  const halo = useRef(null);
  const bar = useRef(null);
  const clock = useRef(0);
  const onScreen = useRef(false);
  const [playing, setPlaying] = useState(!motion.reduced);
  const [phase, setPhase] = useState(0);
  const shown = useRef(0);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => (onScreen.current = e.isIntersecting), {
      threshold: 0.2
    });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  useFrame((dt) => {
    if (!playing || !onScreen.current || !lens.current) return;
    clock.current += dt;
    const b = breathAt(SIGH, clock.current);
    lens.current.style.transform = `scale(${(0.56 + 0.44 * b.level).toFixed(4)})`;
    halo.current.style.opacity = (0.25 + 0.75 * b.level).toFixed(3);
    bar.current.style.transform = `scaleX(${((clock.current % LENGTH) / LENGTH).toFixed(4)})`;
    if (b.index !== shown.current) {
      shown.current = b.index;
      setPhase(b.index);
    }
  });

  return (
    <Pane label="Một nhịp 10 giây" note="Thử ngay" class="breath">
      <div class="lens" ref={root}>
        <span class="lens__halo" ref={halo} aria-hidden="true" />
        <span class="lens__ring" aria-hidden="true" />
        <span class="lens__glass" ref={lens} aria-hidden="true" />
        <p class="lens__labels">
          {LABELS.map((label, i) => (
            <span key={label} class={i === phase ? 'is-on' : ''} aria-hidden={i !== phase}>
              {label}
            </span>
          ))}
        </p>
      </div>
      <div class="breath__foot">
        <span class="breath__track" aria-hidden="true">
          <i ref={bar} />
        </span>
        <button
          type="button"
          class="icon-btn breath__toggle"
          aria-pressed={!playing}
          aria-label={playing ? 'Tạm dừng nhịp thở' : 'Chạy tiếp nhịp thở'}
          onClick={() => setPlaying((v) => !v)}
        >
          <Icon name={playing ? 'pause' : 'play'} size={18} />
        </button>
      </div>
    </Pane>
  );
}

import { useRef } from 'preact/hooks';
import { useScene } from '../lib/hooks.js';
import { steerSky, pinned } from './director.js';
import { smoothstep, lerp, seg } from '../engine/math.js';
import { motion } from '../engine/motion.js';
import { scroll } from '../engine/scroll.js';
import { INSTRUMENTS } from '../app/instruments.js';

const TEXT = [
  'Điện thoại của bạn có hàng trăm ứng dụng, phần lớn được làm ra để giữ bạn ở lại thật lâu.',
  'Blooom được làm ra để bạn dùng một phút —',
  'rồi rời đi, nhẹ hơn một chút.'
];

/** Lit word by word as the reader scrolls: the page reads at your pace. */
export function Manifesto() {
  const ref = useRef(null);
  let n = 0;
  const words = TEXT.map((sentence, si) =>
    sentence.split(' ').map((w) => ({ w, i: n++, em: si > 0 }))
  );
  const total = n;

  useScene(ref, (p, s) => {
    steerSky(s, [6.55, 7.4], (c) => ({ horizon: lerp(0.3, 0.16, smoothstep(0.2, 1, c)) }));
    const el = ref.current;
    if (!el) return;
    const l = motion.reduced ? 1 : pinned(p, s);
    el.style.setProperty('--lit', (seg(l, 0.04, 0.8, (t) => t) * (total + 2)).toFixed(3));
    const vh = scroll.vh / 100;
    el.querySelectorAll('.drift').forEach((d, i) => {
      const speed = 10 + (i % 3) * 9;
      d.style.transform = `translate3d(0, ${(0.5 - l) * speed * vh}px, 0)`;
    });
  });

  return (
    <section ref={ref} class="manifesto tone-dark" id="manifesto" aria-label="Vì sao có Blooom">
      <div class="manifesto__stage">
        {INSTRUMENTS.map((it, i) => (
          <span
            key={it.id}
            class="drift"
            aria-hidden="true"
            style={{
              '--accent': it.accent,
              left: `${8 + i * 16}%`,
              top: `${18 + ((i * 37) % 64)}%`
            }}
          />
        ))}
        <p class="manifesto__eyebrow">Vì sao có Blooom</p>
        <p class="manifesto__text">
          {words.map((sentence, si) => (
            <span key={si} class={si > 0 ? 'manifesto__em' : ''}>
              {sentence.map(({ w, i }) => (
                <span key={i} class="mw" style={{ '--w': i }}>
                  {w}{' '}
                </span>
              ))}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

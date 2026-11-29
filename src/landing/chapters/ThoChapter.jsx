import { useEffect, useRef } from 'preact/hooks';
import { Chapter } from '../Chapter.jsx';
import { byId } from '../../app/instruments.js';
import { seg, ease, lerp, clamp } from '../../engine/math.js';
import { scroll, onViewportChange } from '../../engine/scroll.js';
import { sky } from '../../gl/stage.js';
import { journey, stageTop } from '../director.js';

const inst = byId('tho');

/**
 * "Scroll to breathe": through the pinned stretch, the sun becomes a glass
 * orb that fills on the way down the page and empties more slowly after —
 * a physiological sigh paced by the reader's own thumb.
 */
const PHASES = [
  { from: 0.06, to: 0.38, level: [0.0, 0.78], label: 0 },
  { from: 0.38, to: 0.48, level: [0.78, 1], label: 1 },
  { from: 0.48, to: 0.86, level: [1, 0], label: 2 }
];

function breathLevel(l) {
  if (l < PHASES[0].from) return { level: 0, label: 0 };
  for (const ph of PHASES) {
    if (l < ph.to) {
      const k = ease.inOutSine((l - ph.from) / (ph.to - ph.from));
      return { level: lerp(ph.level[0], ph.level[1], k), label: ph.label };
    }
  }
  return { level: 0, label: 2 };
}

export function ThoChapter() {
  const geo = useRef({ cx: 0.68, cy: 0.5, size: 0.4 });

  // Cache the orb's home inside the stage; positions are then pure maths.
  useEffect(() => {
    const measure = () => {
      const el = document.querySelector('.ch--tho .breath-o');
      const stage = document.querySelector('.ch--tho .ch__stage');
      if (!el || !stage) return;
      const r = el.getBoundingClientRect();
      const st = stage.getBoundingClientRect();
      geo.current = {
        cx: (r.left + r.width / 2) / scroll.vw,
        cy: r.top - st.top + r.height / 2,
        size: Math.min(r.width, r.height) / scroll.vh
      };
    };
    measure();
    const off = onViewportChange(measure);
    document.fonts?.ready.then(measure);
    return off;
  }, []);

  const lastLabel = useRef(-1);

  const choreo = (l, { el, s }) => {
    if (!el) return;
    const { level, label } = breathLevel(l);
    const show = seg(l, -0.06, 0.06) * (1 - seg(l, 0.9, 1.05));
    const g = geo.current;
    const rMax = g.size * 0.44;
    const rMin = rMax * 0.36;
    if (journey.owns && l > -0.5 && l < 1.5) {
      const top = stageTop(s);
      sky.set({
        orb: show,
        orbX: g.cx,
        orbY: 1 - (top + g.cy) / scroll.vh,
        orbR: lerp(rMin, rMax, level),
        rings: 0.6 + level * 0.4
      });
      // Position follows the page exactly; only size and presence ease.
      sky.cur.orbX = g.cx;
      sky.cur.orbY = sky.target.orbY;
    }

    el.style.setProperty('--level', level.toFixed(3));
    el.style.setProperty('--show', show.toFixed(3));
    const active = l > 0.02 && l < 0.9 ? label : -1;
    if (active !== lastLabel.current) {
      lastLabel.current = active;
      el.querySelectorAll('.breath-o__label').forEach((n, i) =>
        n.classList.toggle('is-on', i === active)
      );
    }
    const hint = el.querySelector('.breath-o__hint');
    if (hint) hint.style.opacity = String(seg(l, 0.0, 0.1) * (1 - seg(l, 0.3, 0.45)));
    const done = el.querySelector('.breath-o__done');
    if (done) done.style.opacity = String(seg(l, 0.86, 0.94) * (1 - seg(l, 1.02, 1.2)));
  };

  return (
    <Chapter
      inst={inst}
      index={3}
      side="right"
      hours={inst.range}
      program={(c) => ({ cloud: 1 - clamp(c * 1.5) * 0.4 })}
      kicker="Tim đập nhanh trước cuộc họp"
      title={
        <>
          Một phút. <em>Ba hơi thở dài.</em> Bình tĩnh lại.
        </>
      }
      body="Khi căng thẳng, hơi thở ngắn và nông giữ cơ thể ở trạng thái báo động. Kéo dài hơi thở ra là cách nhanh nhất để nói với cơ thể: ổn rồi."
      fact="Năm 2023, một thử nghiệm của Đại học Stanford cho thấy năm phút “thở dài theo chu kỳ” mỗi ngày cải thiện tâm trạng rõ hơn năm phút thiền chánh niệm."
      cta="Bắt đầu thở"
      choreo={choreo}
    >
      <div class="breath-o">
        <span class="ring ring--1" />
        <span class="ring ring--2" />
        <span class="ring ring--3" />
        <span class="breath-o__label">Hít vào bằng mũi</span>
        <span class="breath-o__label">Hít thêm một hơi</span>
        <span class="breath-o__label">Thở ra thật chậm</span>
        <span class="breath-o__hint">Cuộn thật chậm và thở cùng quả cầu</span>
        <span class="breath-o__done">Đó là một hơi thở dài sinh lý.</span>
      </div>
    </Chapter>
  );
}

import { useRef } from 'preact/hooks';
import { useScene } from '../lib/hooks.js';
import { steerSky, pinned } from './director.js';
import { smoothstep, lerp, seg, ease } from '../engine/math.js';
import { motion } from '../engine/motion.js';
import { INSTRUMENTS } from '../app/instruments.js';
import { href, linkHandler } from '../app/router.js';
import { Icon } from '../ui/Icon.jsx';
import { Logo } from '../ui/Logo.jsx';

export function Finale() {
  const ref = useRef(null);
  useScene(ref, (p, s) => {
    steerSky(s, [24.0, 24.55], (c) => ({
      horizon: lerp(0.2, 0.34, smoothstep(0.02, 0.5, c)),
      cloud: 0.6
    }));
    const el = ref.current;
    if (!el) return;
    const l = motion.reduced ? 0.5 : pinned(p, s);
    el.style.setProperty('--rise', seg(l, -0.3, 0.25, ease.outCubic).toFixed(3));
  });

  return (
    <section ref={ref} class="finale tone-light" id="ket" aria-labelledby="finale-title">
      <div class="finale__stage">
        <p class="finale__clock" aria-hidden="true">
          00:00
        </p>
        <h2 class="finale__title" id="finale-title">
          Hết một ngày. <em>Mai mặt trời vẫn mọc.</em>
        </h2>
        <p class="finale__lead">
          Sáu khí cụ vẫn ở đây khi bạn cần. Không thông báo, không chuỗi ngày phải giữ — chỉ mở
          ra khi có việc, rồi đóng lại.
        </p>
        <ol class="index" role="list">
          {INSTRUMENTS.map((it, i) => (
            <li key={it.id} style={{ '--accent': it.accent, '--i': i }}>
              <a class="index__card glass" href={href(it.id)} onClick={linkHandler(it.id)}>
                <span class="index__time">{it.time}</span>
                <span class="index__title">{it.title}</span>
                <span class="index__line">{it.tagline}</span>
                <span class="index__go" aria-hidden="true">
                  <Icon name="arrowUpRight" size={20} />
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
      <footer class="foot">
        <Logo class="foot__logo" />
        <p>
          Một dự án mã nguồn mở (MIT) làm tại Việt Nam.{' '}
          <a href="https://github.com/gmtigrisva123/Blooom-Project" rel="noopener">
            Mã nguồn trên GitHub
          </a>
          .
        </p>
        <p class="foot__small">
          Dữ liệu thời tiết từ{' '}
          <a href="https://open-meteo.com/" rel="noopener">
            Open-Meteo.com
          </a>{' '}
          (CC BY 4.0), chất lượng không khí từ mô hình CAMS của Copernicus. Các con số sức khoẻ
          là ước tính phổ thông, không thay cho lời khuyên của bác sĩ. © 2026 Viet Anh Ho.
        </p>
      </footer>
    </section>
  );
}

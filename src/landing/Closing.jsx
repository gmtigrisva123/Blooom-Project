import { useRef, useState } from 'preact/hooks';
import { useScene } from '../lib/hooks.js';
import { steerSky } from './director.js';
import { lerp } from '../engine/math.js';
import { scroll } from '../engine/scroll.js';
import { INSTRUMENTS } from '../app/instruments.js';
import { href, linkHandler } from '../app/router.js';
import { prefetchRoom } from '../app/rooms.js';
import { BASE } from '../app/router.js';
import { exportAll, clearAll, downloadFile } from '../lib/storage.js';
import { toast } from '../ui/toast.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Logo } from '../ui/Logo.jsx';
import { SiteLinks } from '../ui/SiteLinks.jsx';

const WORKSPACE = import.meta.env.VITE_WORKSPACE !== 'off';

/** Your data, in your hands: take it away or wipe it. */
function DataControls() {
  const [confirming, setConfirming] = useState(false);

  const doExport = () => {
    const data = exportAll();
    const n = Object.keys(data).length;
    if (!n) {
      toast('Chưa có dữ liệu nào để tải — bạn chưa nhập gì cả.', 'lock');
      return;
    }
    downloadFile(
      `blooom-du-lieu-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify({ app: 'Blooom', exportedAt: new Date().toISOString(), data }, null, 2),
      'application/json'
    );
    toast(`Đã tải ${n} mục dữ liệu về máy.`, 'download');
  };

  const doClear = () => {
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 5000);
      return;
    }
    const n = clearAll();
    setConfirming(false);
    toast(
      n ? `Đã xoá sạch ${n} mục. Blooom không còn nhớ gì về bạn.` : 'Không có gì để xoá.',
      'trash'
    );
  };

  return (
    <p class="colophon__actions">
      <button type="button" class="btn btn--soft btn--sm" onClick={doExport}>
        <Icon name="download" size={16} />
        <span class="btn__label">Tải dữ liệu</span>
      </button>
      <button
        type="button"
        class={`btn btn--sm ${confirming ? 'btn--danger' : 'btn--soft'}`}
        onClick={doClear}
      >
        <Icon name="trash" size={16} />
        <span class="btn__label">{confirming ? 'Bấm lần nữa để xoá' : 'Xoá tất cả'}</span>
      </button>
    </p>
  );
}

/** Midnight over a moonlit sea: the six instruments once more, and the small print. */
export function Closing() {
  const ref = useRef(null);
  const seen = useRef(false);
  useScene(ref, (p, s) => {
    steerSky(s, (c) => ({
      hour: lerp(23.9, 24.5, c),
      horizon: 0.34,
      bodyX: scroll.vw < 900 ? 0.84 : 0.78,
      cloud: 0.6
    }));
    if (!seen.current && p > 0.1) {
      seen.current = true;
      ref.current.classList.add('is-in');
    }
  });

  return (
    <section ref={ref} class="closing tone-light" id="ket" aria-labelledby="closing-title">
      <div class="closing__inner">
        <p class="closing__time">00:00</p>
        <h2 class="closing__title" id="closing-title">
          Hết một ngày. <em>Mai mặt trời vẫn mọc.</em>
        </h2>
        <ol class="index" role="list">
          {INSTRUMENTS.map((it) => (
            <li key={it.id} style={{ '--accent': it.accent }}>
              <a
                class="index__row"
                href={href(it.id)}
                onClick={linkHandler(it.id)}
                onPointerEnter={() => prefetchRoom(it.id)}
              >
                <span class="index__time">{it.time}</span>
                <span class="index__title">{it.title}</span>
                <Icon name="arrowUpRight" size={20} class="index__go" />
              </a>
            </li>
          ))}
        </ol>

        <footer class="colophon">
          <div class="colophon__privacy">
            <h3 class="colophon__head">Sáu công cụ: không gì rời khỏi máy bạn</h3>
            <p>
              Không tài khoản, không quảng cáo. Mọi thứ bạn nhập vào sáu công cụ nằm lại trong
              trình duyệt này.
            </p>
            <DataControls />
            {WORKSPACE && (
              <p class="colophon__workspace">
                Muốn viết ra điều đang nghĩ và nhờ Blooom góp ý?{' '}
                <a href={`${BASE}app`}>Mở không gian riêng của bạn</a>. Phần này cần tài khoản,
                và ghi chép được lưu trên máy chủ.
              </p>
            )}
          </div>
          <div class="colophon__credits">
            <Logo class="colophon__logo" />
            <p>
              Mã nguồn mở (MIT) trên{' '}
              <a href="https://github.com/gmtigrisva123/Blooom-Project" rel="noopener">
                GitHub
              </a>
            </p>
            <SiteLinks class="colophon__links" />
            <p class="colophon__small">
              Thời tiết:{' '}
              <a href="https://open-meteo.com/" rel="noopener">
                Open-Meteo
              </a>{' '}
              (CC BY 4.0), CAMS. Số liệu sức khoẻ chỉ là ước tính. © 2026 Viet Anh Ho.
            </p>
          </div>
        </footer>
      </div>
    </section>
  );
}

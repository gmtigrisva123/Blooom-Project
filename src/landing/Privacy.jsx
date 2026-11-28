import { useRef, useState } from 'preact/hooks';
import { useScene } from '../lib/hooks.js';
import { steerSky } from './director.js';
import { lerp, smoothstep } from '../engine/math.js';
import { exportAll, clearAll, downloadFile } from '../lib/storage.js';
import { toast } from '../ui/toast.jsx';
import { Icon } from '../ui/Icon.jsx';

export function Privacy() {
  const ref = useRef(null);
  const [confirming, setConfirming] = useState(false);
  useScene(ref, (p, s) =>
    steerSky(s, [23.96, 24.0], (c) => ({ horizon: lerp(-0.42, 0.2, smoothstep(0.05, 0.6, c)) }))
  );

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
    <section ref={ref} class="privacy tone-light" id="rieng-tu" aria-labelledby="privacy-title">
      <div class="privacy__inner">
        <p class="eyebrow">
          <span class="eyebrow__time">23:58</span> Trước khi ngày khép lại
        </p>
        <h2 class="privacy__title" id="privacy-title">
          Không tài khoản. Không quảng cáo. <em>Không gì rời khỏi máy bạn.</em>
        </h2>
        <div class="privacy__grid">
          <article class="pcard glass">
            <Icon name="lock" size={22} />
            <h3>Lưu ngay trong trình duyệt</h3>
            <p>
              Mọi thứ bạn nhập nằm trong bộ nhớ của chính trình duyệt này. Không ai đọc được, vì
              Blooom không có máy chủ nào để gửi tới.
            </p>
          </article>
          <article class="pcard glass">
            <Icon name="pin" size={22} />
            <h3>Hỏi thời tiết chỉ bằng toạ độ</h3>
            <p>
              Trời hôm nay gửi đúng vĩ độ và kinh độ tới Open-Meteo để lấy dự báo. Không tên,
              không email, không mã theo dõi.
            </p>
          </article>
          <article class="pcard glass">
            <Icon name="download" size={22} />
            <h3>Mang đi, hoặc xoá sạch</h3>
            <p>
              Dữ liệu là của bạn: tải về một tệp JSON, hoặc xoá toàn bộ chỉ với hai lần bấm.
            </p>
            <div class="pcard__actions">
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
                <span class="btn__label">
                  {confirming ? 'Bấm lần nữa để xoá' : 'Xoá tất cả'}
                </span>
              </button>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

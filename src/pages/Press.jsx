import { Out, To } from './doc.jsx';
import { copyText } from '../rooms/shared.jsx';
import { INSTRUMENTS } from '../app/instruments.js';
import { ISSUES_URL, LAUNCHED, OPERATOR, PRESS_EMAIL, REPO } from '../app/site.js';
import { Icon } from '../ui/Icon.jsx';
import { Logo } from '../ui/Logo.jsx';

const BASE = import.meta.env.BASE_URL;
const asset = (file) => `${BASE}press/${file}`;

/** The address the site is reached at, without protocol, for print. */
const SITE_HOST = new URL(
  document.querySelector('link[rel="canonical"]')?.dataset.root ?? location.origin
).host;

const FACTS = [
  ['Tên', 'Blooom — viết với ba chữ o, đọc là “blum”'],
  [
    'Là gì',
    'Ứng dụng web gồm sáu công cụ nhỏ cho sáu chuyện thường ngày, và một không gian ghi chép có AI nhận xét'
  ],
  ['Ra mắt', LAUNCHED],
  ['Giá', 'Miễn phí. Không quảng cáo, không gói trả phí'],
  [
    'Dùng trên',
    'Trình duyệt điện thoại và máy tính; thêm được vào màn hình chính như một ứng dụng'
  ],
  ['Tài khoản', 'Không cần cho sáu công cụ; chỉ cần cho không gian ghi chép'],
  ['Dữ liệu', 'Sáu công cụ không gửi dữ liệu người dùng về máy chủ; không mã theo dõi'],
  ['Ngôn ngữ', 'Tiếng Việt'],
  ['Người làm', OPERATOR],
  ['Mã nguồn', 'Mở, giấy phép MIT'],
  ['Địa chỉ', SITE_HOST]
];

const BLURBS = [
  {
    id: 'mot-cau',
    label: 'Một câu',
    text: 'Blooom là sáu công cụ web miễn phí, không cần tài khoản, giúp một ngày bình thường dễ thở hơn: giờ nào không khí sạch, món đồ tốn mấy giờ làm, một phút thở, còn bao nhiêu lần gặp bố mẹ, gỡ rối suy nghĩ trước khi ngủ và nên ngủ lúc nào.'
  },
  {
    id: 'ngan',
    label: 'Ngắn · khoảng 70 chữ',
    text: 'Blooom là ứng dụng web tiếng Việt gồm sáu công cụ nhỏ cho sáu chuyện rất thật của đời sống hôm nay: bụi mịn, tiền bạc, căng thẳng, thời gian bên bố mẹ, những suy nghĩ không chịu tắt và giấc ngủ. Mỗi công cụ trả lời một câu hỏi trong khoảng một phút. Blooom miễn phí, không quảng cáo, không theo dõi; những gì người dùng nhập vào sáu công cụ ở lại trong chính trình duyệt của họ.'
  },
  {
    id: 'dai',
    label: 'Đầy đủ · khoảng 160 chữ',
    text: `Blooom là ứng dụng web tiếng Việt gồm sáu công cụ nhỏ, đặt dọc một ngày: Trời hôm nay chỉ ra giờ nào bụi mịn thấp, nắng dịu và trời không mưa; Giá thật quy giá tiền ra giờ làm việc của chính người dùng; Thở hướng dẫn bốn bài thở có cơ sở khoa học; Còn bao nhiêu lần ước tính số ngày còn được ở bên bố mẹ; Gỡ rối giúp trút suy nghĩ trước khi ngủ; Đêm nay tính lượng caffeine còn lại và giờ ngủ hợp chu kỳ. Trang chủ là “một ngày trong một lần cuộn”, với bầu trời được tính bằng mô hình vật lý khí quyển ngay trong trình duyệt. Sáu công cụ miễn phí, không cần tài khoản, không quảng cáo và không theo dõi. Blooom còn có một không gian ghi chép riêng, nơi AI nhận xét một kế hoạch hay quyết định và đề xuất việc làm được ngay. Blooom do ${OPERATOR} phát triển, mã nguồn mở theo giấy phép MIT.`
  }
];

const ANGLES = [
  {
    title: 'Một ngày trong một lần cuộn',
    body: 'Bầu trời sau trang không phải ảnh nền: nó được tính bằng mô hình tán xạ khí quyển, mây và sóng biển ngay trong trình duyệt, đổi giờ theo từng nhịp cuộn — mà trang chủ vẫn nhẹ hơn một tấm ảnh chụp.'
  },
  {
    title: 'Riêng tư như một tính năng',
    body: 'Không tài khoản, không quảng cáo, không mã theo dõi: dữ liệu của sáu công cụ không bao giờ rời trình duyệt. Một lựa chọn hiếm khi phần lớn ứng dụng miễn phí sống nhờ quảng cáo và dữ liệu.'
  },
  {
    title: 'Còn bao nhiêu lần gặp bố mẹ?',
    body: 'Từ tuổi của bố mẹ và nhịp về thăm, công cụ ước tính số ngày còn được ở bên nhau theo số liệu tuổi thọ người Việt — rồi cho thử “về thêm một chuyến mỗi năm” thay đổi con số ấy thế nào.'
  },
  {
    title: 'AI biết khiêm tốn',
    body: 'Trong không gian ghi chép, điểm tổng do máy chủ tính chứ không lấy từ model, và một gợi ý viết lại chỉ được giữ nếu câu nó trích có thật trong ghi chép. AI giúp nghĩ rõ, không nghĩ thay.'
  },
  {
    title: 'Làm cho thói quen người Việt',
    body: 'Ly phin robusta trong mô hình caffeine, giờ kẹt xe trong giá trị một giờ làm, nhãn chất lượng không khí theo cách gọi VN_AQI, tuổi thọ theo số liệu Việt Nam.'
  },
  {
    title: 'Con số nào cũng có nguồn',
    body: 'Thở dài sinh lý theo Balban và cộng sự (2023), viết việc trước khi ngủ theo Scullin và cộng sự (2018), mốc bụi mịn theo US EPA 2024 — mỗi công thức có kiểm thử tự động.'
  }
];

const SHOTS = [
  { file: 'blooom-trang-chu', title: 'Trang chủ lúc bình minh', size: '2880 × 1800' },
  ...INSTRUMENTS.map((it) => ({
    file: `blooom-${it.id}`,
    title: `${it.title} · ${it.time}`,
    size: '2880 × 1800'
  })),
  {
    file: 'blooom-khong-gian',
    title: 'Không gian ghi chép có AI nhận xét',
    size: '2880 × 1800'
  },
  { file: 'blooom-dien-thoai', title: 'Trên điện thoại', size: '1170 × 2532' }
];

const LOGOS = [
  {
    file: 'blooom-logo-toi.png',
    label: 'Logo, chữ tối',
    on: 'light',
    note: 'PNG nền trong, 2800 px'
  },
  {
    file: 'blooom-logo-sang.png',
    label: 'Logo, chữ sáng',
    on: 'dark',
    note: 'PNG nền trong, 2800 px'
  },
  {
    file: 'blooom-bieu-tuong.svg',
    label: 'Biểu tượng',
    on: 'icon',
    note: 'SVG, mọi kích thước'
  },
  { file: 'blooom-bieu-tuong-1024.png', label: 'Biểu tượng', on: 'icon', note: 'PNG 1024 px' }
];

const COLORS = [
  ['Mặt trời', '#FFC27A'],
  ['Hoàng hôn', '#FF7A59'],
  ['Đêm', '#0B1026'],
  ['Rạng đông', '#2B3661'],
  ['Giấy', '#F6F1E7'],
  ['Mực', '#0E1222']
];

function Blurb({ label, text }) {
  return (
    <figure class="blurb glass">
      <figcaption class="blurb__head">
        <span>{label}</span>
        <button
          type="button"
          class="btn btn--soft btn--sm"
          onClick={() => copyText(text, 'Đã chép đoạn giới thiệu.')}
        >
          <Icon name="copy" size={16} />
          <span class="btn__label">Chép</span>
        </button>
      </figcaption>
      <blockquote>
        <p>{text}</p>
      </blockquote>
    </figure>
  );
}

export default function Press() {
  return (
    <div class="press">
      <p class="press__actions">
        <a class="btn btn--primary" href={asset('blooom-bo-tu-lieu.zip')} download>
          <Icon name="download" size={18} />
          <span class="btn__label">Tải trọn bộ tư liệu (.zip)</span>
        </a>
        <a class="btn btn--soft" href={asset('thong-cao-bao-chi.md')} download>
          <Icon name="feather" size={18} />
          <span class="btn__label">Thông cáo báo chí</span>
        </a>
      </p>

      <section class="press__sec" aria-labelledby="pr-facts">
        <h2 class="about__h" id="pr-facts">
          Thông tin nhanh
        </h2>
        <dl class="facts glass">
          {FACTS.map(([k, v]) => (
            <div key={k} class="facts__row">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section class="press__sec" aria-labelledby="pr-blurbs">
        <h2 class="about__h" id="pr-blurbs">
          Giới thiệu sẵn để dùng
        </h2>
        <p class="press__intro">Dùng nguyên văn hoặc cắt gọn tuỳ bài — không cần xin phép.</p>
        <div class="blurbs">
          {BLURBS.map((b) => (
            <Blurb key={b.id} {...b} />
          ))}
        </div>
      </section>

      <section class="press__sec" aria-labelledby="pr-angles">
        <h2 class="about__h" id="pr-angles">
          Những góc để viết
        </h2>
        <ul class="angles" role="list">
          {ANGLES.map((a, i) => (
            <li key={a.title} class="angle glass">
              <span class="angle__n">{String(i + 1).padStart(2, '0')}</span>
              <h3>{a.title}</h3>
              <p>{a.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section class="press__sec" aria-labelledby="pr-shots">
        <h2 class="about__h" id="pr-shots">
          Ảnh chụp màn hình
        </h2>
        <p class="press__intro">
          Độ phân giải cao, dùng tự do khi viết về Blooom. Bấm để tải bản gốc.
        </p>
        <ul class="shots" role="list">
          {SHOTS.map((s) => (
            <li
              key={s.file}
              class={`shot ${s.file.endsWith('dien-thoai') ? 'shot--tall' : ''}`}
            >
              <a href={asset(`${s.file}.jpg`)} download class="shot__link glass">
                <img
                  src={asset(`thumbs/${s.file}.webp`)}
                  alt={s.title}
                  loading="lazy"
                  decoding="async"
                  width={s.file.endsWith('dien-thoai') ? 360 : 720}
                  height={s.file.endsWith('dien-thoai') ? 779 : 450}
                />
                <span class="shot__cap">
                  <span>{s.title}</span>
                  <span class="shot__size">
                    <Icon name="download" size={14} /> JPG · {s.size}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section class="press__sec" aria-labelledby="pr-brand">
        <h2 class="about__h" id="pr-brand">
          Logo, màu và chữ
        </h2>
        <ul class="logos" role="list">
          {LOGOS.map((l) => (
            <li key={l.file} class={`logo-card logo-card--${l.on} glass`}>
              <div class="logo-card__art" aria-hidden="true">
                {l.on === 'icon' ? (
                  <img src={`${BASE}favicon.svg`} alt="" width="72" height="72" />
                ) : (
                  <Logo />
                )}
              </div>
              <a class="logo-card__dl" href={asset(l.file)} download>
                <span>
                  <strong>{l.label}</strong>
                  <span class="logo-card__note">{l.note}</span>
                </span>
                <Icon name="download" size={18} />
              </a>
            </li>
          ))}
        </ul>

        <div class="brand-grid">
          <div class="brand-card glass">
            <h3>Màu</h3>
            <ul class="swatches" role="list">
              {COLORS.map(([name, hex]) => (
                <li key={hex}>
                  <button
                    type="button"
                    class="swatch"
                    style={{ '--c': hex }}
                    onClick={() => copyText(hex, `Đã chép mã màu ${hex}.`)}
                    aria-label={`${name}, ${hex}. Bấm để chép mã màu`}
                  >
                    <span class="swatch__chip" aria-hidden="true" />
                    <span class="swatch__name">{name}</span>
                    <span class="swatch__hex">{hex}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p class="brand-card__note">
              Mỗi công cụ có một màu riêng:{' '}
              {INSTRUMENTS.map((it, i) => (
                <span key={it.id} class="tool-dot" style={{ '--accent': it.accent }}>
                  {it.title}
                  {i < INSTRUMENTS.length - 1 ? ', ' : '.'}
                </span>
              ))}
            </p>
          </div>
          <div class="brand-card glass">
            <h3>Chữ</h3>
            <p class="type-sample type-sample--display">Cho một ngày dễ thở hơn.</p>
            <p class="brand-card__note">
              <strong>Fraunces</strong> cho tiêu đề — một kiểu serif mềm.
            </p>
            <p class="type-sample type-sample--ui">
              Sáu công cụ nhỏ cho sáu chuyện thường ngày.
            </p>
            <p class="brand-card__note">
              <strong>Bricolage Grotesque</strong> cho giao diện. Cả hai đều là phông mã nguồn
              mở (SIL OFL).
            </p>
          </div>
        </div>

        <div class="brand-card glass name-rules">
          <h3>Viết tên cho đúng</h3>
          <ul role="list">
            <li class="is-yes">
              <Icon name="check" size={18} /> <strong>Blooom</strong> — chữ B hoa, ba chữ o.
            </li>
            <li class="is-no">
              <Icon name="close" size={18} /> Bloom, BLOOOM, Bloooom, Blooom App.
            </li>
            <li class="is-yes">
              <Icon name="check" size={18} /> Tên công cụ viết như trong ứng dụng:{' '}
              {INSTRUMENTS.map((it) => `“${it.title}”`).join(', ')}.
            </li>
            <li class="is-no">
              <Icon name="close" size={18} /> Kéo giãn, đổi màu mặt trời hay thêm hiệu ứng vào
              logo. Trên ảnh tối, dùng bản chữ sáng.
            </li>
          </ul>
        </div>
      </section>

      <section class="press__sec" aria-labelledby="pr-contact">
        <h2 class="about__h" id="pr-contact">
          Liên hệ báo chí
        </h2>
        <div class="contact-card glass">
          <p class="contact-card__who">
            <strong>{OPERATOR}</strong>
            <span>Người làm và vận hành Blooom</span>
          </p>
          <p>
            {PRESS_EMAIL ? (
              <a
                class="btn btn--primary"
                href={`mailto:${PRESS_EMAIL}?subject=${encodeURIComponent('Báo chí: Blooom')}`}
              >
                <Icon name="feather" size={18} />
                <span class="btn__label">{PRESS_EMAIL}</span>
              </a>
            ) : (
              <a
                class="btn btn--primary"
                href={ISSUES_URL}
                rel="noopener noreferrer"
                target="_blank"
              >
                <Icon name="feather" size={18} />
                <span class="btn__label">Gửi câu hỏi qua GitHub</span>
              </a>
            )}
          </p>
          <p class="contact-card__note">
            Cần phỏng vấn, số liệu thêm, hay một bản demo riêng? Cứ hỏi. Mã nguồn và lịch sử
            phát triển công khai trên <Out href={REPO}>GitHub</Out>; câu chuyện đầy đủ ở trang{' '}
            <To path="gioi-thieu">Giới thiệu</To>.
          </p>
        </div>
      </section>
    </div>
  );
}

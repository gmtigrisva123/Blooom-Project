import { Contact, Out, To } from './doc.jsx';
import { INSTRUMENTS } from '../app/instruments.js';
import { OPERATOR, REPO, WORKSPACE } from '../app/site.js';
import { Icon } from '../ui/Icon.jsx';

const PRINCIPLES = [
  {
    icon: 'lock',
    title: 'Riêng tư là mặc định',
    body: 'Sáu công cụ không cần tài khoản, không quảng cáo, không mã theo dõi. Những gì bạn nhập ở lại trong trình duyệt của bạn.'
  },
  {
    icon: 'list',
    title: 'Con số nào cũng có nguồn',
    body: 'Mỗi công thức dựa trên một nghiên cứu hay bộ số liệu được ghi rõ, và có kiểm thử tự động. Chỗ nào là ước tính, giao diện nói đó là ước tính.'
  },
  {
    icon: 'clock',
    title: 'Một phút là đủ',
    body: 'Không chuỗi ngày, không huy hiệu, không thông báo đòi bạn quay lại. Mở ra, có câu trả lời, rồi sống tiếp.'
  }
];

const SOURCES = [
  {
    what: 'Chất lượng không khí',
    how: 'Mốc AQI cho bụi mịn PM2.5 theo bản sửa đổi năm 2024 của Cơ quan Bảo vệ Môi trường Mỹ (US EPA), gọi tên theo cách của VN_AQI. Dự báo từ mô hình CAMS của chương trình Copernicus, qua Open-Meteo.'
  },
  {
    what: 'Thở dài sinh lý',
    how: 'Balban và cộng sự, Cell Reports Medicine (2023): năm phút thở dài theo nhịp mỗi ngày cải thiện tâm trạng rõ hơn thiền chánh niệm cùng thời lượng.'
  },
  {
    what: 'Viết ra trước khi ngủ',
    how: 'Scullin và cộng sự, Journal of Experimental Psychology: General (2018): viết danh sách việc ngày mai giúp ngủ nhanh hơn viết về việc đã xong.'
  },
  {
    what: 'Caffeine',
    how: 'Mô hình dược động học một ngăn: hấp thu khoảng 15 phút, thời gian bán thải 3 đến 7 giờ tuỳ người — kể cả một ly phin robusta.'
  },
  {
    what: 'Tuổi thọ',
    how: 'Đường sống sót Gompertz–Makeham khớp với tuổi thọ trung bình của người Việt (khoảng 74,5 năm; nam 72, nữ 77).'
  },
  {
    what: 'Giấc ngủ',
    how: 'Chu kỳ ngủ khoảng 90 phút, cộng thời gian để chìm vào giấc ngủ, để giờ báo thức rơi vào lúc ngủ nông.'
  }
];

const CRAFT = [
  ['~45 KB', 'JavaScript của trang chủ (đã nén), kể cả bầu trời WebGL'],
  ['0', 'thư viện hoạt hoạ, mã quảng cáo hay trình theo dõi'],
  ['100+', 'kiểm thử tự động cho các công thức và máy chủ'],
  ['MIT', 'mã nguồn mở, ai cũng đọc và chạy được']
];

export default function About() {
  return (
    <div class="about">
      <section class="about__sec" aria-labelledby="ab-why">
        <h2 class="about__h" id="ab-why">
          Sáu chuyện rất thật, đặt dọc một ngày
        </h2>
        <div class="prose about__lede">
          <p>
            Sáng ra không biết giờ nào bụi mịn đỡ hơn để cho con ra ngoài. Trưa lướt điện thoại
            mua một món theo phản xạ. Chiều căng như dây đàn trước cuộc họp. Tối chợt nhớ đã lâu
            chưa về thăm bố mẹ. Khuya đầu óc không chịu tắt. Và sáng hôm sau, ngủ đủ giờ mà vẫn
            mệt.
          </p>
          <p>
            Không chuyện nào trong số đó cần một ứng dụng lớn. Mỗi chuyện chỉ cần một câu trả
            lời rõ ràng, đúng lúc. Blooom đặt sáu câu trả lời ấy vào đúng giờ của chúng trong
            ngày — trang chủ là <em>một ngày trong một lần cuộn</em>, bầu trời đổi theo giờ khi
            bạn kéo xuống.
          </p>
        </div>
        <ol class="about__tools" role="list">
          {INSTRUMENTS.map((it) => (
            <li key={it.id} style={{ '--accent': it.accent }}>
              <To path={it.id} class="about__tool glass">
                <span class="about__tool-time">{it.time}</span>
                <span class="about__tool-title">{it.title}</span>
                <span class="about__tool-problem">{it.problem}</span>
                <span class="about__tool-line">{it.tagline}</span>
                <Icon name="arrowUpRight" size={20} class="about__tool-go" />
              </To>
            </li>
          ))}
        </ol>
      </section>

      <section class="about__sec" aria-labelledby="ab-rules">
        <h2 class="about__h" id="ab-rules">
          Ba điều Blooom giữ
        </h2>
        <ul class="promises promises--3" role="list">
          {PRINCIPLES.map((p) => (
            <li key={p.title} class="promise glass">
              <Icon name={p.icon} size={22} class="promise__icon" />
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section class="about__sec" aria-labelledby="ab-science">
        <h2 class="about__h" id="ab-science">
          Các con số đứng trên đâu
        </h2>
        <dl class="sources glass">
          {SOURCES.map((s) => (
            <div key={s.what} class="sources__row">
              <dt>{s.what}</dt>
              <dd>{s.how}</dd>
            </div>
          ))}
        </dl>
        <p class="about__small">
          Mọi công thức nằm trong thư mục <code>src/logic/</code> của{' '}
          <Out href={REPO}>mã nguồn</Out>, mỗi hàm có kiểm thử riêng.
        </p>
      </section>

      <section class="about__sec" aria-labelledby="ab-craft">
        <h2 class="about__h" id="ab-craft">
          Bầu trời được tính, không được vẽ
        </h2>
        <div class="prose about__lede">
          <p>
            Bầu trời phía sau mọi trang là một shader WebGL2 viết tay, dựng cảnh như một máy ảnh
            thật nhìn thấy: tán xạ Rayleigh và Mie trong khí quyển hình cầu, mây hai tầng có
            bóng đổ, biển phản xạ theo thống kê sóng, đĩa mặt trời tối dần ở rìa. Không có màu
            trời nào được chọn tay — bình minh, giữa trưa, hoàng hôn hay một sáng mù bụi đều rơi
            ra từ cùng một mô hình.
          </p>
          <p>
            Và nó vẫn nhẹ: trang chủ tải ít hơn một tấm ảnh chụp điện thoại, tự hạ chất lượng
            trên máy yếu, và tôn trọng thiết lập giảm chuyển động của bạn.
          </p>
        </div>
        <dl class="stats">
          {CRAFT.map(([n, label]) => (
            <div key={label} class="stats__item">
              <dt>{label}</dt>
              <dd>{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      {WORKSPACE && (
        <section class="about__sec" aria-labelledby="ab-space">
          <h2 class="about__h" id="ab-space">
            Một không gian riêng để nghĩ cho rõ
          </h2>
          <div class="prose about__lede">
            <p>
              Ngoài sáu công cụ, Blooom có một không gian làm việc: bạn viết ra một kế hoạch,
              một quyết định, một điều đang lo hay một thói quen muốn tập, rồi nhờ AI đọc. Nó
              trả về độ sáng tỏ từ 0 đến 100, bốn tiêu chí có lý do, điểm sáng, điểm nghẽn, vài
              việc nhỏ làm được ngay, và gợi ý viết lại một câu cho rõ hơn.
            </p>
            <p>
              AI ở đây được giữ khiêm tốn: điểm tổng do máy chủ tính từ bốn tiêu chí chứ không
              lấy từ model, và một gợi ý viết lại chỉ được giữ nếu câu nó trích <em>có thật</em>{' '}
              trong ghi chép của bạn. Phần này cần tài khoản — xem{' '}
              <To path="quyen-rieng-tu">dữ liệu đi đâu</To>.
            </p>
          </div>
          <p>
            <a class="btn btn--primary" href={`${import.meta.env.BASE_URL}dang-ky`}>
              <span class="btn__label">Tạo không gian của bạn</span>
              <Icon name="arrowRight" size={18} class="btn__trail" />
            </a>
          </p>
        </section>
      )}

      <section class="about__sec" aria-labelledby="ab-who">
        <h2 class="about__h" id="ab-who">
          Ai làm Blooom
        </h2>
        <div class="prose about__lede">
          <p>
            Blooom do <strong>{OPERATOR}</strong> làm ra và vận hành, như một dự án độc lập,
            bằng tiếng Việt, cho người Việt.
          </p>
          <p>
            Mã nguồn mở hoàn toàn trên <Out href={REPO}>GitHub</Out>. Góp ý, báo lỗi hay muốn
            viết về Blooom? <Contact subject="Về Blooom" />, hoặc xem{' '}
            <To path="bao-chi">bộ tư liệu báo chí</To>.
          </p>
        </div>
        <p class="about__cta">
          <To path="tho" class="btn btn--soft">
            <Icon name="wind" size={18} />
            <span class="btn__label">Thử ngay: một phút thở</span>
          </To>
        </p>
      </section>
    </div>
  );
}

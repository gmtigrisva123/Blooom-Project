import { Contact, DocLayout, Out, Section, To } from './doc.jsx';
import { Icon } from '../ui/Icon.jsx';
import { OPERATOR, SECURITY_URL, WORKSPACE } from '../app/site.js';
import { exportAll, clearAll, downloadFile } from '../lib/storage.js';
import { toast } from '../ui/toast.jsx';

const SECTIONS = [
  { id: 'tom-tat', title: 'Tóm tắt' },
  { id: 'ai-chiu-trach-nhiem', title: 'Ai giữ dữ liệu' },
  { id: 'sau-cong-cu', title: 'Sáu công cụ' },
  { id: 'khong-gian', title: 'Không gian làm việc' },
  { id: 'ai', title: 'Khi nhờ AI nhận xét' },
  { id: 'ben-thu-ba', title: 'Những bên được nhận' },
  { id: 'bao-lau', title: 'Giữ bao lâu' },
  { id: 'cookie', title: 'Cookie và bộ nhớ trình duyệt' },
  { id: 'quyen', title: 'Quyền của bạn' },
  { id: 'bao-ve', title: 'Cách bảo vệ' },
  { id: 'tre-em', title: 'Trẻ em' },
  { id: 'thay-doi', title: 'Khi chính sách đổi' },
  { id: 'lien-he', title: 'Liên hệ' }
];

const PROMISES = [
  {
    icon: 'lock',
    title: 'Sáu công cụ ở lại trong máy bạn',
    body: 'Không tài khoản. Những gì bạn nhập nằm trong trình duyệt này, không gửi về máy chủ nào.'
  },
  {
    icon: 'eyeOff',
    title: 'Không quảng cáo, không theo dõi',
    body: 'Không có mã phân tích, điểm ảnh theo dõi hay cookie quảng cáo. Blooom không biết bạn đã xem gì.'
  },
  {
    icon: 'heart',
    title: 'Không bán, không cho thuê',
    body: 'Dữ liệu của bạn không được bán, trao đổi hay dùng để quảng cáo, kể cả khi đã ẩn danh.'
  },
  {
    icon: 'download',
    title: 'Mang đi hoặc xoá, lúc nào cũng được',
    body: 'Tải toàn bộ dữ liệu về một tệp, hoặc xoá sạch bằng một nút. Không cần xin phép ai.'
  }
];

function LocalData() {
  const doExport = () => {
    const data = exportAll();
    const n = Object.keys(data).length;
    if (!n) {
      toast('Trình duyệt này chưa lưu gì của Blooom cả.', 'lock');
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
    const n = clearAll();
    toast(n ? `Đã xoá ${n} mục khỏi trình duyệt này.` : 'Không có gì để xoá.', 'trash');
  };
  return (
    <p class="doc__actions">
      <button type="button" class="btn btn--soft btn--sm" onClick={doExport}>
        <Icon name="download" size={16} />
        <span class="btn__label">Tải dữ liệu trong trình duyệt này</span>
      </button>
      <button type="button" class="btn btn--soft btn--sm" onClick={doClear}>
        <Icon name="trash" size={16} />
        <span class="btn__label">Xoá ngay</span>
      </button>
    </p>
  );
}

export default function Privacy() {
  return (
    <DocLayout sections={SECTIONS}>
      <Section id="tom-tat" n={1} title="Tóm tắt trong ba mươi giây">
        <ul class="promises" role="list">
          {PROMISES.map((p) => (
            <li key={p.title} class="promise glass">
              <Icon name={p.icon} size={22} class="promise__icon" />
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </li>
          ))}
        </ul>
        <p>
          Blooom có hai phần, giữ dữ liệu theo hai cách khác nhau. <strong>Sáu công cụ</strong>{' '}
          ở trang chủ chạy hoàn toàn trong trình duyệt. <strong>Không gian làm việc</strong>{' '}
          (đường dẫn <code>/app</code>) cần tài khoản và lưu ghi chép trên máy chủ để bạn mở lại
          được ở thiết bị khác. Phần dưới đây nói rõ từng phần.
        </p>
      </Section>

      <Section id="ai-chiu-trach-nhiem" n={2} title="Ai giữ dữ liệu">
        <p>
          Bản Blooom bạn đang dùng do <strong>{OPERATOR}</strong> vận hành và chịu trách nhiệm
          về việc xử lý dữ liệu cá nhân theo pháp luật Việt Nam về bảo vệ dữ liệu cá nhân. Trong
          chính sách này, “chúng tôi” là người vận hành đó.
        </p>
        <p>
          Blooom là phần mềm mã nguồn mở: bất kỳ ai cũng có thể tự chạy một bản riêng. Chính
          sách này chỉ áp dụng cho bản đang chạy ở địa chỉ bạn đang mở; một bản do người khác
          vận hành sẽ có chính sách của họ.
        </p>
      </Section>

      <Section id="sau-cong-cu" n={3} title="Sáu công cụ: không gì rời khỏi máy bạn">
        <p>
          Những gì bạn nhập vào sáu công cụ — người thân và nhịp về thăm, các gói đăng ký, mức
          lương, đồ uống trong ngày, suy nghĩ đã trút ra, giờ ngủ — chỉ nằm trong bộ nhớ{' '}
          <code>localStorage</code> của trình duyệt này, dưới tiền tố <code>blooom:</code>.
          Chúng không được gửi đi đâu, và chúng tôi không nhìn thấy chúng.
        </p>
        <p>
          Kết nối mạng duy nhất là của <To path="troi">Trời hôm nay</To>: để lấy dự báo, trình
          duyệt gửi <strong>toạ độ đã làm tròn</strong> (tới khoảng một trăm mét) tới{' '}
          <Out href="https://open-meteo.com/">Open-Meteo</Out>, và khi bạn tìm một địa điểm thì
          gửi từ khoá tìm kiếm. Không kèm tên, email hay mã định danh nào. Vị trí chính xác chỉ
          được hỏi khi bạn bấm nút định vị, và trình duyệt sẽ hỏi bạn trước.
        </p>
        <p>Bạn có thể tải về hoặc xoá dữ liệu của sáu công cụ ngay tại đây:</p>
        <LocalData />
      </Section>

      <Section id="khong-gian" n={4} title="Không gian làm việc">
        {WORKSPACE ? null : (
          <p class="doc__note">
            Bản Blooom ở địa chỉ này chỉ có sáu công cụ, không có không gian làm việc. Phần này
            áp dụng cho những bản có bật nó.
          </p>
        )}
        <p>Khi bạn tạo tài khoản và dùng không gian làm việc, máy chủ lưu:</p>
        <div class="table-wrap">
          <table class="doc__table">
            <thead>
              <tr>
                <th scope="col">Dữ liệu</th>
                <th scope="col">Để làm gì</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Tên gọi, email</td>
                <td>Đăng nhập, chào bạn đúng tên, gửi liên kết khi bạn quên mật khẩu.</td>
              </tr>
              <tr>
                <td>Mật khẩu</td>
                <td>
                  Chỉ lưu dạng băm (scrypt, có muối riêng) — không ai đọc lại được mật khẩu gốc,
                  kể cả chúng tôi.
                </td>
              </tr>
              <tr>
                <td>Mã tài khoản Google hoặc GitHub</td>
                <td>Chỉ khi bạn chọn đăng nhập bằng chúng, để nhận ra bạn lần sau.</td>
              </tr>
              <tr>
                <td>Ghi chép, bản lưu trước khi sửa, việc cần làm, các lần nhận xét</td>
                <td>Đây là nội dung của bạn; lưu để bạn mở lại ở bất kỳ thiết bị nào.</td>
              </tr>
              <tr>
                <td>Phiên đăng nhập: thời điểm, loại trình duyệt</td>
                <td>Giữ bạn đăng nhập và cho bạn đăng xuất khỏi các thiết bị khác.</td>
              </tr>
              <tr>
                <td>Địa chỉ IP, email trong bộ đếm số lần thử</td>
                <td>
                  Chặn đoán mật khẩu và tạo tài khoản hàng loạt. Tự xoá sau chừng một ngày.
                </td>
              </tr>
              <tr>
                <td>Nhật ký mỗi lần gọi AI: model, số token, thời gian, mã lỗi</td>
                <td>
                  Vận hành và giới hạn lượt dùng công bằng. Nhật ký này <em>không</em> chứa nội
                  dung ghi chép.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Cơ sở để xử lý là <strong>sự đồng ý của bạn</strong> khi tạo tài khoản và để thực hiện
          dịch vụ bạn yêu cầu. Chúng tôi không dùng dữ liệu này cho bất kỳ mục đích nào khác:
          không quảng cáo, không lập hồ sơ, không bán.
        </p>
      </Section>

      <Section id="ai" n={5} title="Khi bạn nhờ AI nhận xét">
        <p>
          Chỉ khi bạn bấm <strong>Nhờ Blooom nhận xét</strong>, tiêu đề và nội dung của{' '}
          <strong>đúng ghi chép đó</strong> được gửi tới một cổng AI (
          <Out href="https://github.com/tashfeenahmed/freellmapi">freellmapi</Out>) rồi tới một
          nhà cung cấp mô hình ngôn ngữ để tạo nhận xét. Không gửi kèm tên, email hay mã tài
          khoản của bạn. Ghi chép nào bạn không bấm nhận xét thì không bao giờ rời máy chủ.
        </p>
        <p class="doc__note">
          Nhà cung cấp nào thực sự nhận nội dung do cấu hình của cổng quyết định, và điều khoản
          ở tầng miễn phí của một số nhà cung cấp cho phép họ dùng nội dung để cải thiện mô
          hình. Vì vậy,{' '}
          <strong>đừng nhờ nhận xét những ghi chép chứa thông tin nhạy cảm</strong>: số tài
          khoản, mật khẩu, thông tin sức khoẻ chi tiết, hay dữ liệu cá nhân của người khác.
        </p>
        <p>
          Máy chủ có thể nằm ngoài Việt Nam. Khi dùng tính năng nhận xét, bạn đồng ý cho việc
          chuyển nội dung ghi chép đó ra nước ngoài với mục đích duy nhất là tạo nhận xét.
        </p>
      </Section>

      <Section id="ben-thu-ba" n={6} title="Những bên được nhận dữ liệu">
        <p>
          Chúng tôi chỉ chia sẻ đúng phần cần thiết, với những bên giúp Blooom chạy được, và
          không cho phép họ dùng vào việc khác:
        </p>
        <ul>
          <li>
            <strong>Hạ tầng lưu trữ và cơ sở dữ liệu</strong> (ví dụ Vercel, Supabase): chạy
            trang và lưu dữ liệu của không gian làm việc.
          </li>
          <li>
            <strong>Nhà cung cấp mô hình AI</strong>, qua cổng freellmapi: chỉ nội dung ghi chép
            bạn chủ động nhờ nhận xét.
          </li>
          <li>
            <strong>Dịch vụ gửi email</strong>: email của bạn và liên kết đặt lại mật khẩu, chỉ
            khi bạn yêu cầu.
          </li>
          <li>
            <strong>Google, GitHub</strong>: chỉ khi bạn chọn đăng nhập bằng tài khoản của họ.
          </li>
          <li>
            <strong>Open-Meteo</strong>: toạ độ đã làm tròn, khi bạn dùng Trời hôm nay.
          </li>
          <li>
            <strong>Cơ quan nhà nước có thẩm quyền</strong>: chỉ khi pháp luật buộc phải cung
            cấp, và trong phạm vi tối thiểu.
          </li>
        </ul>
      </Section>

      <Section id="bao-lau" n={7} title="Giữ bao lâu">
        <ul>
          <li>
            Dữ liệu của sáu công cụ: tới khi bạn xoá, hoặc xoá dữ liệu trang web của trình
            duyệt.
          </li>
          <li>
            Tài khoản và ghi chép: tới khi bạn xoá. Xoá tài khoản sẽ xoá theo dây chuyền mọi
            không gian, ghi chép, nhận xét, việc cần làm, phiên đăng nhập và nhật ký.
          </li>
          <li>Phiên đăng nhập: hết hạn sau 30 ngày không dùng.</li>
          <li>Liên kết đặt lại mật khẩu: hết hạn sau 30 phút và chỉ dùng được một lần.</li>
          <li>
            Bản sao lưu định kỳ của nhà cung cấp cơ sở dữ liệu có thể giữ dữ liệu đã xoá thêm
            một thời gian ngắn trước khi bị ghi đè.
          </li>
        </ul>
      </Section>

      <Section id="cookie" n={8} title="Cookie và bộ nhớ trình duyệt">
        <p>
          Blooom chỉ dùng những gì cần để chạy, nên không có bảng hỏi đồng ý cookie nào làm
          phiền bạn:
        </p>
        <ul>
          <li>
            <code>blooom_session</code> — một cookie <code>HttpOnly</code> giữ bạn đăng nhập vào
            không gian làm việc. Chỉ có khi bạn đăng nhập.
          </li>
          <li>
            <code>blooom_oauth</code> — sống vài phút trong lúc đăng nhập bằng Google hoặc
            GitHub, để chống giả mạo.
          </li>
          <li>
            <code>localStorage</code> với tiền tố <code>blooom:</code> và{' '}
            <code>blooom-ws:</code> — dữ liệu của sáu công cụ và lựa chọn giao diện sáng/tối.
          </li>
        </ul>
      </Section>

      <Section id="quyen" n={9} title="Quyền của bạn">
        <p>Với dữ liệu cá nhân của mình, bạn có quyền:</p>
        <ul>
          <li>
            <strong>Được biết và xem</strong> — chính sách này, và mọi ghi chép luôn hiện trong
            không gian của bạn.
          </li>
          <li>
            <strong>Tải về</strong> — trong không gian làm việc, mục <em>Tài khoản</em> có nút
            tải toàn bộ dữ liệu về một tệp JSON.
          </li>
          <li>
            <strong>Sửa</strong> — tên, mật khẩu và mọi ghi chép đều sửa được trực tiếp.
          </li>
          <li>
            <strong>Xoá và rút lại đồng ý</strong> — xoá từng ghi chép, hoặc xoá hẳn tài khoản ở
            mục <em>Tài khoản</em>. Việc xoá có hiệu lực ngay.
          </li>
          <li>
            <strong>Phản đối, hạn chế xử lý, khiếu nại</strong> — gửi cho chúng tôi qua đầu mối
            ở mục Liên hệ; bạn cũng có quyền khiếu nại tới cơ quan nhà nước có thẩm quyền.
          </li>
        </ul>
        <p>
          Chúng tôi trả lời mọi yêu cầu sớm nhất có thể, và không chậm hơn thời hạn pháp luật
          quy định.
        </p>
      </Section>

      <Section id="bao-ve" n={10} title="Cách chúng tôi bảo vệ dữ liệu">
        <ul>
          <li>
            Mọi kết nối đều mã hoá (HTTPS); cookie phiên khoá theo tên miền và không đọc được từ
            mã trang.
          </li>
          <li>Cơ sở dữ liệu chỉ lưu dấu băm SHA-256 của mã phiên và mã đặt lại mật khẩu.</li>
          <li>
            Mỗi truy vấn đều ràng theo chủ sở hữu: không ai đọc được ghi chép của người khác, kể
            cả khi đoán được đường dẫn.
          </li>
          <li>
            Chống giả mạo yêu cầu, giới hạn số lần thử, và chính sách nội dung chặn mã lạ chạy
            trên trang.
          </li>
          <li>Mã nguồn công khai, nên ai cũng có thể kiểm tra những điều trên.</li>
        </ul>
        <p>
          Nếu phát hiện lỗ hổng, xin báo riêng qua{' '}
          <Out href={SECURITY_URL}>GitHub Security Advisories</Out>. Nếu xảy ra sự cố lộ dữ
          liệu, chúng tôi sẽ thông báo cho người bị ảnh hưởng và cơ quan có thẩm quyền theo quy
          định.
        </p>
      </Section>

      <Section id="tre-em" n={11} title="Trẻ em">
        <p>
          Sáu công cụ dùng được cho mọi người. Không gian làm việc dành cho người từ{' '}
          <strong>16 tuổi</strong> trở lên; nếu bạn nhỏ hơn, hãy dùng cùng bố mẹ hoặc người giám
          hộ. Nếu biết một tài khoản thuộc về trẻ em mà không có sự đồng ý đó, chúng tôi sẽ xoá
          nó.
        </p>
      </Section>

      <Section id="thay-doi" n={12} title="Khi chính sách đổi">
        <p>
          Nếu cách Blooom xử lý dữ liệu thay đổi, chúng tôi sẽ cập nhật trang này và ngày ở đầu
          trang. Với thay đổi quan trọng, như gửi dữ liệu tới một bên mới, chúng tôi sẽ báo cho
          người có tài khoản trước khi áp dụng. Lịch sử mọi phiên bản nằm công khai trong{' '}
          <Out href="https://github.com/gmtigrisva123/Blooom-Project/commits/main">
            kho mã nguồn
          </Out>
          .
        </p>
      </Section>

      <Section id="lien-he" n={13} title="Liên hệ">
        <p>
          Câu hỏi hay yêu cầu về dữ liệu cá nhân: <Contact subject="Quyền riêng tư" />. Xem thêm{' '}
          <To path="dieu-khoan">Điều khoản sử dụng</To>.
        </p>
      </Section>
    </DocLayout>
  );
}

import { Contact, DocLayout, Out, Section, To } from './doc.jsx';
import { OPERATOR, REPO } from '../app/site.js';

const SECTIONS = [
  { id: 'dong-y', title: 'Khi bạn dùng Blooom' },
  { id: 'dich-vu', title: 'Blooom là gì' },
  { id: 'khong-phai-loi-khuyen', title: 'Không phải lời khuyên chuyên môn' },
  { id: 'tai-khoan', title: 'Tài khoản' },
  { id: 'noi-dung', title: 'Nội dung của bạn' },
  { id: 'ai', title: 'Nhận xét của AI' },
  { id: 'su-dung', title: 'Dùng cho đúng' },
  { id: 'ma-nguon', title: 'Mã nguồn và tên gọi' },
  { id: 'trach-nhiem', title: 'Giới hạn trách nhiệm' },
  { id: 'cham-dut', title: 'Dừng sử dụng' },
  { id: 'thay-doi', title: 'Thay đổi và luật áp dụng' },
  { id: 'lien-he', title: 'Liên hệ' }
];

export default function Terms() {
  return (
    <DocLayout sections={SECTIONS}>
      <Section id="dong-y" n={1} title="Khi bạn dùng Blooom">
        <p>
          Khi mở và dùng Blooom, bạn đồng ý với các điều khoản dưới đây và với{' '}
          <To path="quyen-rieng-tu">Chính sách quyền riêng tư</To>. Bản Blooom ở địa chỉ này do{' '}
          <strong>{OPERATOR}</strong> vận hành (“chúng tôi”). Nếu không đồng ý, bạn cứ ngừng
          dùng — và có thể xoá mọi dữ liệu trước khi đi.
        </p>
      </Section>

      <Section id="dich-vu" n={2} title="Blooom là gì">
        <p>
          Blooom gồm sáu công cụ chạy trong trình duyệt và một không gian làm việc có tài khoản,
          nơi bạn viết ghi chép và nhờ AI nhận xét. Tất cả <strong>miễn phí</strong>.
        </p>
        <p>
          Blooom được cung cấp <strong>“như hiện có”</strong>. Chúng tôi cố gắng để nó chạy ổn
          định và chính xác, nhưng không hứa nó luôn sẵn sàng, không lỗi, hay phù hợp cho mọi
          mục đích. Tính năng có thể thay đổi, tạm dừng để bảo trì, hoặc được giới hạn lượt dùng
          để công bằng cho mọi người — ví dụ số lần nhờ AI nhận xét mỗi giờ.
        </p>
      </Section>

      <Section
        id="khong-phai-loi-khuyen"
        n={3}
        title="Không phải lời khuyên y tế, tài chính hay pháp lý"
      >
        <p>
          Các con số trong Blooom — chất lượng không khí, lượng caffeine, giờ ngủ, bài thở, giá
          trị của tiền, số lần còn gặp người thân — là <strong>ước tính</strong> từ mô hình và
          số liệu trung bình của cả dân số, có ghi nguồn. Chúng giúp bạn suy nghĩ, không thay
          cho ý kiến của bác sĩ, chuyên gia tài chính hay luật sư.
        </p>
        <ul>
          <li>Dự báo không khí và thời tiết là dự báo mô hình, không phải số đo tại chỗ.</li>
          <li>
            Bài thở có thể gây chóng mặt ở một số người. Dừng lại nếu thấy khó chịu; nếu bạn
            đang mang thai hoặc có bệnh tim, phổi, hãy hỏi bác sĩ trước.
          </li>
          <li>
            Tuổi thọ trong “Còn bao nhiêu lần” là số liệu chung, không nói gì về sức khoẻ của
            riêng ai.
          </li>
        </ul>
        <p class="doc__note">
          Nếu bạn hoặc người bên cạnh đang gặp nguy hiểm, hãy gọi cấp cứu <strong>115</strong>{' '}
          ngay. Blooom không phải dịch vụ hỗ trợ khủng hoảng.
        </p>
      </Section>

      <Section id="tai-khoan" n={4} title="Tài khoản">
        <ul>
          <li>Không gian làm việc dành cho người từ 16 tuổi trở lên.</li>
          <li>Mỗi tài khoản cho một người. Thông tin bạn khai cần đúng là của bạn.</li>
          <li>
            Bạn giữ bí mật mật khẩu và chịu trách nhiệm cho những gì diễn ra dưới tài khoản của
            mình. Nếu nghi có người dùng trộm, hãy đổi mật khẩu — việc đó đăng xuất mọi thiết bị
            khác — và báo cho chúng tôi.
          </li>
        </ul>
      </Section>

      <Section id="noi-dung" n={5} title="Nội dung của bạn là của bạn">
        <p>
          Ghi chép, việc cần làm và mọi thứ bạn viết thuộc về bạn. Bạn chỉ cho phép chúng tôi
          lưu trữ và xử lý chúng trong phạm vi cần để Blooom chạy cho bạn — hiển thị, đồng bộ
          giữa các thiết bị, và gửi tới nhà cung cấp AI khi chính bạn bấm nhận xét. Chúng tôi
          không dùng nội dung của bạn vào mục đích nào khác.
        </p>
        <p>
          Bạn chịu trách nhiệm về những gì mình viết, và chỉ nên đưa vào thông tin bạn có quyền
          dùng. Đừng lưu dữ liệu cá nhân nhạy cảm của người khác.
        </p>
      </Section>

      <Section id="ai" n={6} title="Nhận xét của AI">
        <p>
          Nhận xét do một mô hình ngôn ngữ tạo ra. Nó có thể sai, thiếu, hoặc hiểu nhầm ý bạn.
          Blooom kiểm lại đầu ra (điểm luôn do máy chủ tính, câu trích phải có thật trong ghi
          chép), nhưng <strong>quyết định cuối cùng luôn là của bạn</strong>. Đừng dựa vào nhận
          xét cho những quyết định quan trọng về sức khoẻ, tiền bạc hay pháp lý.
        </p>
      </Section>

      <Section id="su-dung" n={7} title="Dùng cho đúng">
        <p>Khi dùng Blooom, bạn đồng ý không:</p>
        <ul>
          <li>
            tấn công, dò quét, làm quá tải hay tìm cách vượt qua giới hạn lượt dùng của dịch vụ;
          </li>
          <li>truy cập tài khoản hoặc dữ liệu không phải của mình;</li>
          <li>dùng Blooom để lưu hoặc phát tán nội dung vi phạm pháp luật Việt Nam;</li>
          <li>
            tự động hoá việc tạo tài khoản, hoặc dùng không gian làm việc như một API miễn phí
            cho dịch vụ khác.
          </li>
        </ul>
        <p>
          Lỗ hổng bảo mật xin báo riêng theo hướng dẫn trong{' '}
          <Out href={`${REPO}/blob/main/SECURITY.md`}>SECURITY.md</Out> — chúng tôi rất cảm ơn.
        </p>
      </Section>

      <Section id="ma-nguon" n={8} title="Mã nguồn và tên gọi">
        <p>
          Mã nguồn của Blooom được phát hành theo giấy phép{' '}
          <Out href={`${REPO}/blob/main/LICENSE`}>MIT</Out>: bạn được dùng, sửa và chạy bản
          riêng. Giấy phép đó áp dụng cho mã, không trao quyền dùng tên “Blooom” và biểu trưng
          để làm người khác tưởng bản của bạn là bản chính thức. Khi tự vận hành một bản công
          khai, xin hãy đặt tên khác và có chính sách quyền riêng tư của riêng bạn.
        </p>
        <p>
          Dữ liệu thời tiết từ <Out href="https://open-meteo.com/">Open-Meteo</Out> (CC BY 4.0);
          chất lượng không khí từ mô hình CAMS của chương trình Copernicus.
        </p>
      </Section>

      <Section id="trach-nhiem" n={9} title="Giới hạn trách nhiệm">
        <p>
          Trong phạm vi pháp luật cho phép, chúng tôi không chịu trách nhiệm cho thiệt hại gián
          tiếp hay hệ quả phát sinh từ việc dùng hoặc không dùng được Blooom, kể cả việc mất dữ
          liệu lưu trong trình duyệt khi bạn xoá dữ liệu trang web. Hãy tải bản sao về khi cần
          giữ lâu. Điều này không loại trừ những trách nhiệm mà pháp luật không cho phép loại
          trừ, và không làm mất các quyền của bạn với tư cách người tiêu dùng.
        </p>
      </Section>

      <Section id="cham-dut" n={10} title="Dừng sử dụng">
        <p>
          Bạn có thể ngừng dùng và xoá tài khoản bất cứ lúc nào, ở mục <em>Tài khoản</em> trong
          không gian làm việc. Chúng tôi có thể tạm khoá hoặc xoá tài khoản vi phạm mục 7, và sẽ
          cố gắng báo trước trừ khi việc đó làm hại người khác hoặc trái luật. Nếu Blooom ngừng
          hoạt động, chúng tôi sẽ báo trước ít nhất 30 ngày để bạn tải dữ liệu về.
        </p>
      </Section>

      <Section id="thay-doi" n={11} title="Thay đổi và luật áp dụng">
        <p>
          Khi điều khoản thay đổi, ngày ở đầu trang sẽ được cập nhật; thay đổi quan trọng sẽ
          được báo trước khi có hiệu lực. Tiếp tục dùng Blooom sau đó nghĩa là bạn đồng ý với
          bản mới. Điều khoản này được điều chỉnh bởi pháp luật Việt Nam. Hai bên ưu tiên giải
          quyết mọi bất đồng bằng thương lượng.
        </p>
      </Section>

      <Section id="lien-he" n={12} title="Liên hệ">
        <p>
          Câu hỏi về điều khoản: <Contact subject="Điều khoản sử dụng" />.
        </p>
      </Section>
    </DocLayout>
  );
}

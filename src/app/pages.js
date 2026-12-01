/**
 * The site's document pages: everything that is read rather than used. They
 * open in the same full-screen layer as the instruments, over the living
 * sky, so the journey stays one place.
 *
 * Plain data, no browser APIs: the build (vite.config.js) reads this file to
 * write each page's own HTML head, so a shared link shows the right title,
 * description and picture even to crawlers that never run JavaScript.
 *
 * `sky` is the hour the sky shows behind the page; `accent` tints its glow.
 */
export const PAGES = [
  {
    id: 'gioi-thieu',
    nav: 'Giới thiệu',
    kicker: 'Câu chuyện',
    title: 'Về Blooom',
    lead: 'Một ngày bình thường có sáu chỗ hay vấp. Blooom là sáu công cụ nhỏ, mỗi cái giúp một chỗ nhẹ đi — thường chỉ trong một phút.',
    sky: 6.45,
    accent: '#ffc27a',
    core: '#6b3a12',
    meta: {
      title: 'Về Blooom — Cho một ngày dễ thở hơn',
      description:
        'Câu chuyện, nguyên tắc và khoa học đằng sau sáu công cụ nhỏ của Blooom: riêng tư mặc định, con số có nguồn, và một phút là đủ.'
    }
  },
  {
    id: 'bao-chi',
    nav: 'Báo chí',
    kicker: 'Dành cho báo chí',
    title: 'Bộ tư liệu báo chí',
    lead: 'Mọi thứ cần để viết về Blooom: thông tin nhanh, đoạn giới thiệu dùng ngay, hình ảnh độ phân giải cao, logo, màu thương hiệu và người để hỏi.',
    sky: 10.6,
    accent: '#ffd166',
    core: '#6b4a00',
    meta: {
      title: 'Báo chí — Bộ tư liệu về Blooom',
      description:
        'Thông tin nhanh, đoạn giới thiệu sẵn để dùng, ảnh chụp độ phân giải cao, logo, màu thương hiệu và đầu mối liên hệ cho báo chí.'
    }
  },
  {
    id: 'quyen-rieng-tu',
    nav: 'Quyền riêng tư',
    kicker: 'Chính sách',
    title: 'Quyền riêng tư',
    lead: 'Blooom thu thập gì, để làm gì, gửi đi đâu, và bạn giữ quyền gì với dữ liệu của mình. Viết bằng lời thường, không có chữ nhỏ.',
    sky: 21.2,
    accent: '#7ef0d4',
    core: '#0b4f5c',
    updated: '2026-12-01',
    meta: {
      title: 'Chính sách quyền riêng tư — Blooom',
      description:
        'Blooom thu thập gì, để làm gì, gửi đi đâu và bạn kiểm soát dữ liệu của mình thế nào: sáu công cụ không cần tài khoản, không quảng cáo, không theo dõi.'
    }
  },
  {
    id: 'dieu-khoan',
    nav: 'Điều khoản',
    kicker: 'Thoả thuận',
    title: 'Điều khoản sử dụng',
    lead: 'Những điều hai bên cùng giữ khi bạn dùng Blooom. Ngắn hết mức có thể, và không có điều nào bạn phải đọc hai lần mới hiểu.',
    sky: 20.4,
    accent: '#a9c1ff',
    core: '#1a2a66',
    updated: '2026-12-01',
    meta: {
      title: 'Điều khoản sử dụng — Blooom',
      description:
        'Điều khoản sử dụng Blooom: dịch vụ miễn phí, nội dung là của bạn, các con số là ước tính chứ không phải lời khuyên y tế hay tài chính.'
    }
  }
];

/** What an unknown address opens: deep night, and the way back. */
export const NOT_FOUND = {
  id: '404',
  kicker: 'Lạc đường',
  title: 'Trang này không có ở đây.',
  lead: 'Có thể đường dẫn bị gõ nhầm, hoặc trang đã dời đi. Sáu công cụ thì vẫn ở nguyên chỗ cũ.',
  sky: 2.6,
  accent: '#c7b6ff',
  core: '#2e2366',
  meta: {
    title: 'Không tìm thấy trang — Blooom',
    description: 'Đường dẫn này không dẫn tới đâu cả. Sáu công cụ của Blooom vẫn ở trang chủ.'
  }
};

export const pageById = (id) =>
  PAGES.find((p) => p.id === id) ?? (id === '404' ? NOT_FOUND : null);

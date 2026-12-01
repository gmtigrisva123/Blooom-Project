/**
 * The words and the look of the mail Blooom sends. Mail clients ignore
 * stylesheets and half of CSS, so the HTML is tables and inline styles in
 * the workspace's light theme (tokens.css, "Alabaster"); every message also
 * carries a plain-text twin with the same content.
 */
import type { MailMessage } from './mail.js';

// Alabaster, from src/workspace/styles/tokens.css.
const C = {
  page: '#efece5', //    --bg-app
  card: '#fdfcfa', //    --bg-card
  line: '#e2ded4', //    --line-2 over --bg-card
  ink: '#17171c', //     --ink-1
  ink2: '#53545c', //    --ink-2
  ink3: '#62636c', //    --ink-3
  dawn: '#a8440f', //    --dawn
  dawnInk: '#fffaf4' //  --dawn-ink
};

const SANS = "-apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const SERIF = "'Iowan Old Style', 'Palatino Linotype', Georgia, 'Times New Roman', serif";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface PasswordResetEmailInput {
  to: string;
  name: string;
  link: string;
  minutes: number;
  /** False for accounts that so far only signed in through Google or GitHub. */
  hasPassword: boolean;
}

export function passwordResetEmail(input: PasswordResetEmailInput): MailMessage {
  const { name, link, minutes } = input;
  const subject = input.hasPassword
    ? 'Đặt lại mật khẩu Blooom của bạn'
    : 'Đặt mật khẩu cho tài khoản Blooom của bạn';
  const why = input.hasPassword
    ? 'Blooom vừa nhận được yêu cầu đặt lại mật khẩu cho tài khoản gắn với email này.'
    : 'Blooom vừa nhận được yêu cầu đặt mật khẩu cho tài khoản gắn với email này. Tài khoản đang đăng nhập bằng Google hoặc GitHub; có mật khẩu rồi, bạn đăng nhập được bằng cả email.';
  // The HTML has a button; its plain-text twin only has the link.
  const intro = `${why} Bấm nút bên dưới để chọn mật khẩu mới.`;
  const introText = `${why} Mở liên kết bên dưới để chọn mật khẩu mới.`;
  const expiry = `Liên kết có hiệu lực trong ${minutes} phút và chỉ dùng được một lần. Đặt xong, Blooom sẽ đăng xuất mọi thiết bị khác đang mở tài khoản này.`;
  const ignore =
    'Nếu không phải bạn yêu cầu, cứ bỏ qua email này — mật khẩu cũ vẫn giữ nguyên.';
  const button = 'Đặt mật khẩu mới';

  const text = [
    `Chào ${name},`,
    '',
    introText,
    '',
    `${button}:`,
    link,
    '',
    expiry,
    '',
    ignore,
    '',
    '— Blooom'
  ].join('\n');

  const safeName = escapeHtml(name);
  const safeLink = escapeHtml(link);
  const p = (size: number, color: string, extra = '') =>
    `margin:0;font-family:${SANS};font-size:${size}px;line-height:1.6;color:${color};${extra}`;

  const html = `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background:${C.page};">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.page};">
      Liên kết đặt mật khẩu mới, có hiệu lực ${minutes} phút.
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page};">
      <tr>
        <td align="center" style="padding:40px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
            <tr>
              <td style="padding:0 4px 20px;font-family:${SERIF};font-size:26px;font-weight:600;letter-spacing:-0.03em;line-height:1;color:${C.ink};">
                bloo<span style="color:${C.dawn};">o</span>m
              </td>
            </tr>
            <tr>
              <td style="background:${C.card};border:1px solid ${C.line};border-radius:16px;padding:36px 32px 32px;">
                <h1 style="margin:0 0 14px;font-family:${SERIF};font-size:26px;font-weight:400;line-height:1.25;letter-spacing:-0.02em;color:${C.ink};">Chào ${safeName},</h1>
                <p style="${p(16, C.ink)}">${intro}</p>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0;">
                  <tr>
                    <td align="center" bgcolor="${C.dawn}" style="border-radius:10px;background:${C.dawn};">
                      <a href="${safeLink}" target="_blank" rel="noopener" style="display:inline-block;padding:14px 26px;font-family:${SANS};font-size:16px;font-weight:600;line-height:1.2;color:${C.dawnInk};text-decoration:none;border-radius:10px;">${button}&nbsp;&rarr;</a>
                    </td>
                  </tr>
                </table>
                <p style="${p(14, C.ink2)}">${expiry}</p>
                <p style="${p(13, C.ink3, 'margin-top:16px;')}">Nút không bấm được? Chép liên kết này vào trình duyệt:<br /><a href="${safeLink}" target="_blank" rel="noopener" style="color:${C.dawn};word-break:break-all;">${safeLink}</a></p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;">
                  <tr>
                    <td style="border-top:1px solid ${C.line};padding-top:20px;">
                      <p style="${p(14, C.ink2)}">${ignore}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 4px 0;">
                <p style="${p(12, C.ink3)}">Blooom · Viết ra điều đang nghĩ, để thấy nó rõ hơn.<br />Thư này được gửi tới ${escapeHtml(input.to)} vì có yêu cầu đặt mật khẩu cho tài khoản này.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

  return { to: input.to, subject, html, text };
}

/**
 * Outgoing mail. One transport, Resend's HTTP API, called with plain fetch
 * so there is no SDK to keep up to date. Without a key nothing leaves the
 * server: while developing, the message is printed to the console instead
 * (the reset link included) so the whole flow can still be walked through;
 * on a real deployment the request is refused with a message that says why.
 */
import type { Env } from '../env.js';
import { AppError } from '../lib/errors.js';

export const RESEND_ENDPOINT = 'https://api.resend.com/emails';

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface Mailer {
  /** False when nothing can be sent: ask before doing work that ends in a message. */
  readonly enabled: boolean;
  send(message: MailMessage): Promise<void>;
}

export const mailDisabled = () =>
  new AppError(
    503,
    'mail_disabled',
    'Blooom chưa gửi được email lúc này nên chưa đặt lại mật khẩu qua email được. Bạn liên hệ người vận hành trang để được giúp nhé.'
  );

/** Resend answered, but not with a yes. The detail is for the server log only. */
export class MailError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MailError';
  }
}

/**
 * Pick the transport for this environment. `fetchImpl` is the app's outbound
 * HTTP (Deps.fetch), so tests can watch exactly what would be sent.
 */
export function createMailer(env: Env, fetchImpl: typeof fetch): Mailer {
  const { resendApiKey, from } = env.mail;
  if (resendApiKey && from) return resendMailer(resendApiKey, from, fetchImpl);
  // A site on https is a real deployment even if NODE_ENV was never set:
  // printing links to a log there would leave people waiting for a message
  // that never comes, so it is refused instead.
  if (env.isProduction || env.appUrl.startsWith('https://')) {
    return {
      enabled: false,
      send: () => Promise.reject(mailDisabled())
    };
  }
  return consoleMailer();
}

function resendMailer(apiKey: string, from: string, fetchImpl: typeof fetch): Mailer {
  return {
    enabled: true,
    async send(message) {
      const response = await fetchImpl(RESEND_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'User-Agent': 'blooom-server'
        },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          text: message.text
        }),
        signal: AbortSignal.timeout(10_000)
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new MailError(`Resend answered ${response.status}: ${detail.slice(0, 300)}`);
      }
    }
  };
}

/** Development only: the message goes to the console, links and all. */
export function consoleMailer(): Mailer {
  return {
    enabled: true,
    async send(message) {
      console.info(
        [
          '[mail] Chưa cấu hình RESEND_API_KEY nên thư không được gửi đi. Nội dung thư:',
          `  Tới:     ${message.to}`,
          `  Chủ đề:  ${message.subject}`,
          ...message.text.split('\n').map((line) => `  │ ${line}`)
        ].join('\n')
      );
    }
  };
}

import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { EnvError, loadEnv } from '../env.js';
import { AppError } from '../lib/errors.js';
import { passwordResetEmail } from './emails.js';
import { createMailer, MailError, RESEND_ENDPOINT, type MailMessage } from './mail.js';

const message: MailMessage = {
  to: 'lan@example.com',
  subject: 'Đặt lại mật khẩu Blooom của bạn',
  html: '<p>Chào Lan</p>',
  text: 'Chào Lan\nhttps://blooom.example/dat-lai-mat-khau?token=abc'
};

const withKey = {
  NODE_ENV: 'production',
  APP_URL: 'https://blooom.example',
  RESEND_API_KEY: 're_test_123',
  MAIL_FROM: 'Blooom <xin-chao@blooom.example>'
};

test('Resend receives one well-formed request', async () => {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const mailer = createMailer(loadEnv(withKey), async (input, init) => {
    calls.push({ url: String(input), init });
    return Response.json({ id: 'email_1' });
  });
  assert.equal(mailer.enabled, true);
  await mailer.send(message);

  assert.equal(calls.length, 1);
  const [call] = calls;
  assert.equal(call!.url, RESEND_ENDPOINT);
  assert.equal(call!.init?.method, 'POST');
  const headers = new Headers(call!.init?.headers);
  assert.equal(headers.get('authorization'), 'Bearer re_test_123');
  assert.equal(headers.get('content-type'), 'application/json');
  assert.deepEqual(JSON.parse(String(call!.init?.body)), {
    from: 'Blooom <xin-chao@blooom.example>',
    to: ['lan@example.com'],
    subject: message.subject,
    html: message.html,
    text: message.text
  });
});

test('a refusal from Resend becomes an error for the server log', async () => {
  const mailer = createMailer(loadEnv(withKey), async () =>
    Response.json({ message: 'The from address is not verified.' }, { status: 403 })
  );
  await assert.rejects(mailer.send(message), (error: unknown) => {
    assert.ok(error instanceof MailError);
    assert.match(error.message, /403.*not verified/);
    return true;
  });
});

test('without a key: printed while developing, refused on a real deployment', async () => {
  const noNetwork = () => Promise.reject(new Error('no network'));

  const dev = createMailer(loadEnv({ APP_URL: 'http://localhost:3000' }), noNetwork);
  assert.equal(dev.enabled, true);
  const printed = mock.method(console, 'info', () => undefined);
  try {
    await dev.send(message);
    assert.equal(printed.mock.callCount(), 1);
    const output = String(printed.mock.calls[0]!.arguments[0]);
    assert.ok(output.includes('https://blooom.example/dat-lai-mat-khau?token=abc'));
    assert.ok(output.includes('lan@example.com'));
  } finally {
    printed.mock.restore();
  }

  for (const source of [
    { NODE_ENV: 'production', APP_URL: 'http://localhost:3000' },
    // https without NODE_ENV=production is a real site all the same.
    { APP_URL: 'https://blooom.example' }
  ]) {
    const off = createMailer(loadEnv(source), noNetwork);
    assert.equal(off.enabled, false);
    await assert.rejects(off.send(message), (error: unknown) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.status, 503);
      assert.equal(error.code, 'mail_disabled');
      return true;
    });
  }
});

test('a key needs a sender address, and the sender must look like one', () => {
  assert.throws(
    () => loadEnv({ RESEND_API_KEY: 're_x' }),
    (error: unknown) => {
      assert.ok(error instanceof EnvError);
      assert.match(error.message, /MAIL_FROM/);
      return true;
    }
  );
  assert.throws(() => loadEnv({ RESEND_API_KEY: 're_x', MAIL_FROM: 'Blooom' }), /MAIL_FROM/);
  assert.equal(
    loadEnv({ RESEND_API_KEY: 're_x', MAIL_FROM: 'xin-chao@blooom.example' }).mail.from,
    'xin-chao@blooom.example'
  );
  assert.deepEqual(loadEnv({}).mail, { resendApiKey: undefined, from: undefined });
});

test('the reset e-mail: escaped name, one button, the raw link, expiry and reassurance', () => {
  const link = 'https://blooom.example/dat-lai-mat-khau?token=abc_123-XYZ';
  const mail = passwordResetEmail({
    to: 'lan@example.com',
    name: '<Lan & "Mai">',
    link,
    minutes: 30,
    hasPassword: true
  });
  assert.equal(mail.to, 'lan@example.com');
  assert.equal(mail.subject, 'Đặt lại mật khẩu Blooom của bạn');

  assert.ok(mail.html.includes('Chào &lt;Lan &amp; &quot;Mai&quot;&gt;,'));
  assert.ok(!mail.html.includes('<Lan'), 'no raw name in the HTML');
  assert.equal(mail.html.split(`href="${link}"`).length - 1, 2, 'the button and the raw link');
  assert.equal(mail.html.match(/Đặt mật khẩu mới/g)?.length, 1, 'one button');
  assert.ok(mail.html.includes('#efece5') && mail.html.includes('#a8440f'), 'brand colours');

  assert.ok(mail.text.startsWith('Chào <Lan & "Mai">,'));
  assert.ok(mail.text.includes(`\n${link}\n`), 'the link on a line of its own');
  for (const body of [mail.html, mail.text]) {
    assert.ok(body.includes('30 phút'));
    assert.ok(
      body.includes(
        'Nếu không phải bạn yêu cầu, cứ bỏ qua email này — mật khẩu cũ vẫn giữ nguyên.'
      )
    );
  }

  const first = passwordResetEmail({
    to: 'oanh@example.com',
    name: 'Oanh',
    link,
    minutes: 30,
    hasPassword: false
  });
  assert.equal(first.subject, 'Đặt mật khẩu cho tài khoản Blooom của bạn');
  assert.match(first.text, /Google hoặc GitHub/);
});

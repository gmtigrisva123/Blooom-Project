/**
 * A forgotten password, in two screens.
 *
 * /quen-mat-khau asks for an e-mail address and always answers the same way,
 * whether or not an account uses it. /dat-lai-mat-khau?token=… is where the
 * link in that e-mail lands: it checks the link first, so a dead one says so
 * before anyone types, then takes a new password and goes straight into the
 * workspace. Both sit in the sign-in frame, so they read as part of it.
 */
import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ApiFailure, api } from '../lib/api';
import { link, navigate, paths, search } from '../lib/router';
import { acceptSession, explain, session, toast } from '../state';
import { Icon, type IconName } from '../ui/Icon';
import { Field } from '../ui/primitives';
import { AuthBanner, AuthLayout, PasswordInput, typedEmail } from './AuthPage';

/** Seconds before "send again" wakes up (the server allows five an hour per address). */
const RESEND_AFTER = 60;

/** Field problems go under their field; anything else becomes the banner. */
function report(
  failure: unknown,
  setFields: (fields: Record<string, string>) => void,
  setBanner: (message: string) => void
): void {
  if (failure instanceof ApiFailure && Object.keys(failure.fields).length) {
    setFields(failure.fields);
  } else {
    setBanner(explain(failure));
  }
}

function Seal({ icon, muted = false }: { icon: IconName; muted?: boolean }) {
  return (
    <span class={`auth__seal${muted ? ' auth__seal--muted' : ''}`} aria-hidden="true">
      <Icon name={icon} size={22} />
    </span>
  );
}

/** An address that may wrap only at its joints (before "@" and dots), not mid-name. */
function Address({ email }: { email: string }) {
  return (
    <>
      {email.split(/(?=[@.])/).map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <wbr />}
          {part}
        </Fragment>
      ))}
    </>
  );
}

// ---------------------------------------------------------------- /quen-mat-khau

export function ForgotPage() {
  const email = typedEmail.value;
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string>();
  /** The address the last link went to; null while the form is showing. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [status, setStatus] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = 'Quên mật khẩu — Blooom';
  }, []);

  // Focus follows the screen: the address field, then the "check your inbox" heading.
  useEffect(() => {
    (sentTo === null ? input.current : heading.current)?.focus();
  }, [sentTo]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const request = async (address: string): Promise<boolean> => {
    setBusy(true);
    setFields({});
    setBanner(undefined);
    setStatus('');
    try {
      await api.forgotPassword(address);
      setCooldown(RESEND_AFTER);
      return true;
    } catch (failure) {
      report(failure, setFields, setBanner);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submit = async (event: Event) => {
    event.preventDefault();
    if (busy) return;
    if (await request(email)) setSentTo(email.trim());
  };

  const again = async () => {
    if (busy || cooldown > 0 || sentTo === null) return;
    if (await request(sentTo)) {
      setStatus(
        'Đã gửi lại. Bạn mở liên kết trong thư mới nhất nhé — liên kết cũ không dùng được nữa.'
      );
    }
  };

  const change = () => {
    setSentTo(null);
    setBanner(undefined);
    setStatus('');
    setCooldown(0);
  };

  return (
    <AuthLayout>
      {sentTo === null ? (
        <>
          <h1 class="auth__title">Quên mật khẩu?</h1>
          <p class="auth__lead">
            Không sao đâu. Nhập email bạn dùng với Blooom, Blooom sẽ gửi tới đó một liên kết để
            đặt mật khẩu mới.
          </p>

          {banner && <AuthBanner>{banner}</AuthBanner>}

          <form class="auth__fields" onSubmit={submit} noValidate>
            <Field label="Email" error={fields.email}>
              <input
                ref={input}
                class="input input--lg"
                type="email"
                name="email"
                value={email}
                autocomplete="email"
                inputMode="email"
                placeholder="ten@example.com"
                aria-invalid={Boolean(fields.email)}
                required
                onInput={(event) => {
                  typedEmail.value = event.currentTarget.value;
                  if (fields.email) setFields({});
                }}
              />
            </Field>
            <button type="submit" class="btn btn--primary btn--lg btn--block" disabled={busy}>
              {busy ? <span class="spinner" /> : null}
              Gửi liên kết đặt lại
              {!busy && <Icon name="arrowRight" />}
            </button>
          </form>

          <p class="auth__switch">
            Nhớ ra rồi? <a {...link(paths.login)}>Quay lại đăng nhập</a>
          </p>
        </>
      ) : (
        <>
          <Seal icon="mail" />
          <h1 class="auth__title" tabIndex={-1} ref={heading}>
            Xem hộp thư của bạn
          </h1>
          <p class="auth__lead">
            Nếu email này có tài khoản, Blooom vừa gửi một liên kết đặt lại mật khẩu. Liên kết
            có hiệu lực 30 phút.
          </p>

          <div class="auth__sent">
            <Icon name="mail" />
            <span class="auth__sent-to">
              <Address email={sentTo} />
            </span>
            <button type="button" class="auth__change" onClick={change}>
              Đổi email
            </button>
          </div>

          {banner && <AuthBanner>{banner}</AuthBanner>}

          <p class="auth__hint">
            Chưa thấy thư sau vài phút? Bạn xem thử mục Spam hoặc Quảng cáo, rồi hãy gửi lại.
          </p>
          <button
            type="button"
            class="btn btn--lg btn--block"
            disabled={busy || cooldown > 0}
            onClick={() => void again()}
          >
            {busy ? <span class="spinner" /> : <Icon name="refresh" />}
            {cooldown > 0 ? `Gửi lại sau ${cooldown} giây` : 'Gửi lại liên kết'}
          </button>

          <p class="auth__switch">
            <a {...link(paths.login)}>Quay lại đăng nhập</a>
          </p>
        </>
      )}
      <p class="auth__status" role="status">
        {status}
      </p>
    </AuthLayout>
  );
}

// ---------------------------------------------------------------- /dat-lai-mat-khau

type LinkState =
  | { state: 'checking' }
  | { state: 'missing' }
  | { state: 'gone' }
  /** `email` is null when the link could not be checked (offline): the reset checks again. */
  | { state: 'ready'; email: string | null };

export function ResetPage() {
  const token = search.value.get('token')?.trim() ?? '';
  const [linkState, setLinkState] = useState<LinkState>(
    token ? { state: 'checking' } : { state: 'missing' }
  );
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const signedIn = Boolean(session.value?.user);

  useEffect(() => {
    document.title = 'Đặt mật khẩu mới — Blooom';
  }, []);

  useEffect(() => {
    if (!token) {
      setLinkState({ state: 'missing' });
      return undefined;
    }
    let current = true;
    setLinkState({ state: 'checking' });
    api.checkResetLink(token).then(
      (found) => {
        if (current) setLinkState({ state: 'ready', email: found.email });
      },
      (failure: unknown) => {
        if (!current) return;
        if (failure instanceof ApiFailure && failure.code === 'reset_link_invalid') {
          setLinkState({ state: 'gone' });
        } else {
          setBanner(explain(failure));
          setLinkState({ state: 'ready', email: null });
        }
      }
    );
    return () => {
      current = false;
    };
  }, [token]);

  useEffect(() => {
    if (linkState.state === 'ready') input.current?.focus();
    else if (linkState.state !== 'checking') heading.current?.focus();
  }, [linkState.state]);

  const submit = async (event: Event) => {
    event.preventDefault();
    if (busy || linkState.state !== 'ready') return;
    setBusy(true);
    setFields({});
    setBanner(undefined);
    try {
      const result = await api.resetPassword({ token, password });
      typedEmail.value = '';
      acceptSession(result);
      navigate(paths.home, { replace: true });
      toast('Đã lưu mật khẩu mới. Các thiết bị khác đã được đăng xuất.');
    } catch (failure) {
      if (failure instanceof ApiFailure && failure.code === 'reset_link_invalid') {
        setLinkState({ state: 'gone' });
      } else {
        report(failure, setFields, setBanner);
      }
      setBusy(false);
    }
  };

  if (linkState.state === 'missing' || linkState.state === 'gone') {
    const missing = linkState.state === 'missing';
    return (
      <AuthLayout>
        <Seal icon={missing ? 'info' : 'clock'} muted />
        <h1 class="auth__title" tabIndex={-1} ref={heading}>
          {missing ? 'Liên kết chưa đầy đủ' : 'Liên kết này không dùng được nữa'}
        </h1>
        <p class="auth__lead">
          {missing
            ? 'Đường dẫn này thiếu mã đặt lại mật khẩu, có thể đã bị cắt mất một đoạn khi chép. Bạn mở lại liên kết trong email, hoặc xin một liên kết mới nhé.'
            : 'Liên kết này đã hết hạn hoặc đã được dùng. Bạn xin một liên kết mới nhé.'}
        </p>
        {signedIn ? (
          <>
            <a class="btn btn--primary btn--lg btn--block" {...link(paths.home)}>
              Về không gian của bạn
              <Icon name="arrowRight" />
            </a>
            <p class="auth__hint auth__hint--center">
              Bạn đang đăng nhập, nên có thể đổi mật khẩu ngay trong phần Tài khoản.
            </p>
          </>
        ) : (
          <>
            <a class="btn btn--primary btn--lg btn--block" {...link(paths.forgot)}>
              Xin liên kết mới
              <Icon name="arrowRight" />
            </a>
            <p class="auth__switch">
              <a {...link(paths.login)}>Quay lại đăng nhập</a>
            </p>
          </>
        )}
      </AuthLayout>
    );
  }

  const checking = linkState.state === 'checking';
  const email = linkState.state === 'ready' ? linkState.email : null;
  const waiting = busy || checking;
  return (
    <AuthLayout>
      <h1 class="auth__title">Đặt mật khẩu mới</h1>
      <p class="auth__lead" aria-live="polite">
        {checking
          ? 'Đang mở liên kết…'
          : 'Chọn một mật khẩu mới cho tài khoản này. Lưu xong là bạn vào thẳng không gian của mình.'}
      </p>
      {email && (
        <p class="auth__sent">
          <Icon name="user" />
          <span class="auth__sent-to">
            <span class="sr-only">Tài khoản: </span>
            <Address email={email} />
          </span>
        </p>
      )}

      {banner && <AuthBanner>{banner}</AuthBanner>}

      <form class="auth__fields" onSubmit={submit} noValidate aria-busy={checking}>
        {/* Tells a password manager which account the new password belongs to. */}
        {email && (
          <input
            type="email"
            name="username"
            autocomplete="username"
            value={email}
            readOnly
            hidden
          />
        )}
        <Field label="Mật khẩu mới" error={fields.password} hint="Ít nhất 8 ký tự.">
          <PasswordInput
            inputRef={input}
            value={password}
            autocomplete="new-password"
            invalid={Boolean(fields.password)}
            onInput={(event) => {
              setPassword((event.currentTarget as HTMLInputElement).value);
              if (fields.password) setFields({});
            }}
          />
        </Field>
        <button type="submit" class="btn btn--primary btn--lg btn--block" disabled={waiting}>
          {waiting ? <span class="spinner" /> : null}
          Lưu và vào không gian
          {!waiting && <Icon name="arrowRight" />}
        </button>
        <p class="auth__fine">
          Mọi thiết bị khác đang đăng nhập tài khoản này sẽ được đăng xuất.
        </p>
      </form>

      {!signedIn && (
        <p class="auth__switch">
          Nhớ ra mật khẩu cũ? <a {...link(paths.login)}>Đăng nhập</a>
        </p>
      )}
    </AuthLayout>
  );
}

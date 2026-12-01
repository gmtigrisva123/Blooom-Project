/**
 * Sign in and sign up. Three fields at most, one button, and straight into
 * the workspace: the first workspace already exists by the time the page
 * changes. Beside the form, the idea of the product in one moving picture —
 * the same thought written four ways, the sun a little higher each time.
 *
 * The frame, the banner and the password box are shared with the
 * forgotten-password screens (./Recovery.tsx), so all of them look alike.
 */
import type { ComponentChildren, Ref } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { bandOf } from '@shared/score';
import { ApiFailure, api, BASE } from '../lib/api';
import { prefersReducedMotion } from '../lib/hooks';
import { link, navigate, nextAfterAuth, paths, search } from '../lib/router';
import { Sun } from '../insight/Sun';
import { acceptSession, explain, session } from '../state';
import { Icon, Logo } from '../ui/Icon';
import { Field } from '../ui/primitives';

const OAUTH_ERRORS: Record<string, string> = {
  oauth_cancelled:
    'Bạn đã huỷ đăng nhập bằng tài khoản liên kết. Thử lại khi nào bạn muốn nhé.',
  oauth_unverified_email:
    'Tài khoản đó chưa có email đã xác minh nên chưa dùng để đăng nhập được.',
  oauth_disabled: 'Cách đăng nhập này chưa được bật.',
  oauth_failed:
    'Chưa đăng nhập được bằng tài khoản đó. Bạn thử lại, hoặc dùng email và mật khẩu.'
};

const PROVIDERS = { google: 'Google', github: 'GitHub' } as const;

/**
 * The address typed on one sign-in screen is still there on the next (from
 * sign-in to "forgot password" and back). It lives only in memory, never in
 * the URL, and is cleared once someone is signed in.
 */
export const typedEmail = signal('');

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const signup = mode === 'signup';
  const [name, setName] = useState('');
  const email = typedEmail.value;
  const setEmail = (value: string) => (typedEmail.value = value);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const oauthError = search.value.get('loi');
  const [banner, setBanner] = useState<string | undefined>(
    oauthError ? (OAUTH_ERRORS[oauthError] ?? OAUTH_ERRORS.oauth_failed) : undefined
  );
  const providers = session.value?.providers ?? [];

  useEffect(() => {
    setFields({});
    if (!oauthError) setBanner(undefined);
    document.title = signup ? 'Tạo không gian — Blooom' : 'Đăng nhập — Blooom';
  }, [signup]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Editing a field withdraws the complaint about it. */
  const edit = (key: string, set: (value: string) => void) => (event: InputEvent) => {
    set((event.currentTarget as HTMLInputElement).value);
    if (fields[key]) setFields(({ [key]: _fixed, ...rest }) => rest);
  };

  const submit = async (event: Event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFields({});
    setBanner(undefined);
    try {
      const next = nextAfterAuth();
      const result = signup
        ? await api.signup({ name, email, password })
        : await api.login({ email, password });
      typedEmail.value = '';
      acceptSession(result);
      navigate(next, { replace: true });
    } catch (failure) {
      if (failure instanceof ApiFailure && Object.keys(failure.fields).length) {
        setFields(failure.fields);
      } else {
        setBanner(explain(failure));
      }
      setBusy(false);
    }
  };

  const nextQuery = search.value.get('next');
  const other =
    (signup ? paths.login : paths.signup) +
    (nextQuery ? `?next=${encodeURIComponent(nextQuery)}` : '');

  return (
    <AuthLayout>
      <h1 class="auth__title">{signup ? 'Tạo không gian của bạn' : 'Mừng bạn quay lại'}</h1>
      <p class="auth__lead">
        {signup
          ? 'Một nơi riêng để viết ra điều đang nghĩ. Blooom đọc và giúp bạn thấy nó rõ hơn.'
          : 'Đăng nhập để mở lại các ghi chép và việc đang làm dở.'}
      </p>

      {banner && <AuthBanner>{banner}</AuthBanner>}

      {providers.length > 0 && (
        <>
          <div class="auth__oauth">
            {providers.map((provider) => (
              <a
                class="btn btn--lg btn--block"
                key={provider}
                href={api.oauthUrl(provider, `${BASE}${nextAfterAuth()}`)}
              >
                Tiếp tục với {PROVIDERS[provider]}
              </a>
            ))}
          </div>
          <p class="auth__or">
            <span>hoặc dùng email</span>
          </p>
        </>
      )}

      <form class="auth__fields" onSubmit={submit} noValidate>
        {signup && (
          <Field label="Bạn muốn được gọi là gì?" error={fields.name}>
            <input
              class="input input--lg"
              name="name"
              value={name}
              autocomplete="name"
              placeholder="Ví dụ: Minh Anh"
              aria-invalid={Boolean(fields.name)}
              required
              onInput={edit('name', setName)}
            />
          </Field>
        )}
        <Field label="Email" error={fields.email}>
          <input
            class="input input--lg"
            type="email"
            name="email"
            value={email}
            autocomplete="email"
            inputMode="email"
            placeholder="ten@example.com"
            aria-invalid={Boolean(fields.email)}
            required
            onInput={edit('email', setEmail)}
          />
        </Field>
        <div class="auth__secret">
          <Field
            label="Mật khẩu"
            error={fields.password}
            {...(signup ? { hint: 'Ít nhất 8 ký tự.' } : {})}
          >
            <PasswordInput
              value={password}
              autocomplete={signup ? 'new-password' : 'current-password'}
              invalid={Boolean(fields.password)}
              onInput={edit('password', setPassword)}
            />
          </Field>
          {/* After the input in tab order, but drawn beside its label. */}
          {!signup && (
            <a class="auth__forgot" {...link(paths.forgot)}>
              Quên mật khẩu?
            </a>
          )}
        </div>
        <button type="submit" class="btn btn--primary btn--lg btn--block" disabled={busy}>
          {busy ? <span class="spinner" /> : null}
          {signup ? 'Tạo không gian của tôi' : 'Đăng nhập'}
          {!busy && <Icon name="arrowRight" />}
        </button>
        {signup && (
          <p class="auth__legal">
            Khi tạo tài khoản, bạn đồng ý với{' '}
            <a href={`${BASE}dieu-khoan`} target="_blank" rel="noopener noreferrer">
              Điều khoản sử dụng<span class="sr-only"> (mở trong thẻ mới)</span>
            </a>{' '}
            và{' '}
            <a href={`${BASE}quyen-rieng-tu`} target="_blank" rel="noopener noreferrer">
              Chính sách quyền riêng tư<span class="sr-only"> (mở trong thẻ mới)</span>
            </a>
            .
          </p>
        )}
      </form>

      <p class="auth__switch">
        {signup ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
        <a {...link(other)}>{signup ? 'Đăng nhập' : 'Tạo trong một phút'}</a>
      </p>
    </AuthLayout>
  );
}

/**
 * The frame every sign-in screen shares: the wordmark, one centred column,
 * the way back to the landing, and the exhibit beside it on wide screens.
 */
export function AuthLayout({ children }: { children: ComponentChildren }) {
  return (
    <div class="auth">
      <main class="auth__form" id="main">
        <a class="auth__brand" href={BASE} aria-label="Blooom — về trang chính">
          <Logo />
        </a>

        <div class="auth__box">{children}</div>

        <p class="auth__foot">
          Sáu công cụ của Blooom vẫn dùng được mà không cần tài khoản.{' '}
          <a href={BASE}>Về trang chính</a>
        </p>
      </main>

      <Exhibit />
    </div>
  );
}

/** A problem with the whole form rather than one field. */
export function AuthBanner({ children }: { children: ComponentChildren }) {
  return (
    <p class="auth__banner" role="alert">
      <Icon name="alert" />
      {children}
    </p>
  );
}

/** A password box with a show/hide toggle. */
export function PasswordInput({
  value,
  autocomplete,
  invalid,
  onInput,
  inputRef
}: {
  value: string;
  autocomplete: 'current-password' | 'new-password';
  invalid: boolean;
  onInput: (event: InputEvent) => void;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const [reveal, setReveal] = useState(false);
  return (
    <span class="auth__password">
      <input
        ref={inputRef}
        class="input input--lg"
        {...({ type: reveal ? 'text' : 'password' } as { type: 'text' })}
        name="password"
        value={value}
        autocomplete={autocomplete}
        aria-invalid={invalid}
        required
        onInput={onInput}
      />
      <button
        type="button"
        class="icon-btn auth__reveal"
        aria-label={reveal ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        aria-pressed={reveal}
        onClick={() => setReveal((v) => !v)}
      >
        <Icon name={reveal ? 'eyeOff' : 'eye'} />
      </button>
    </span>
  );
}

/** The same thought, four drafts. Clarity is what the score measures. */
const DRAFTS = [
  { score: 18, text: 'Mình muốn ngủ sớm hơn.' },
  { score: 46, text: 'Từ mai mình sẽ cố ngủ trước 11 giờ.' },
  { score: 68, text: 'Từ mai, 22:30 mình tắt điện thoại rồi lên giường.' },
  {
    score: 88,
    text: 'Từ mai, 22:30 mình để điện thoại ở phòng khách. Hôm nào về muộn thì vẫn tắt đèn trước 23:30.'
  }
];

function Exhibit() {
  const [at, setAt] = useState(prefersReducedMotion() ? 2 : 0);
  const [auto, setAuto] = useState(!prefersReducedMotion());
  useEffect(() => {
    if (!auto) return undefined;
    const timer = setInterval(() => setAt((i) => (i + 1) % DRAFTS.length), 3200);
    return () => clearInterval(timer);
  }, [auto]);
  const draft = DRAFTS[at]!;
  return (
    <aside class="auth__show" aria-label="Ví dụ về độ sáng tỏ">
      <div class="exhibit">
        <p class="label">Ví dụ · cùng một ý, viết rõ dần</p>
        <div class="exhibit__stage">
          <Sun score={draft.score} size="lg" />
          <p class="exhibit__score">
            <span class="num">{draft.score}</span>
            <span class="exhibit__band">{bandOf(draft.score).label}</span>
          </p>
        </div>
        <p class="exhibit__text" key={at}>
          “{draft.text}”
        </p>
        <div class="exhibit__steps" role="group" aria-label="Chọn bản nháp để xem">
          {DRAFTS.map((d, i) => (
            <button
              key={d.score}
              type="button"
              class="exhibit__step"
              aria-pressed={i === at}
              onClick={() => {
                setAuto(false);
                setAt(i);
              }}
            >
              <span class="sr-only">Bản nháp {i + 1}: </span>
              {bandOf(d.score).label}
            </button>
          ))}
        </div>
        <ul class="exhibit__points" role="list">
          <li>
            <Icon name="sparkle" />
            Blooom chấm ghi chép của bạn theo bốn điều rõ ràng, không chấm con người bạn.
          </li>
          <li>
            <Icon name="check" />
            Mỗi nhận xét kèm việc làm được ngay, thêm vào danh sách bằng một cú bấm.
          </li>
          <li>
            <Icon name="lock" />
            Ghi chép là của bạn: tải về hoặc xoá sạch bất cứ lúc nào.
          </li>
        </ul>
      </div>
    </aside>
  );
}

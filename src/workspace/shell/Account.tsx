/**
 * "Tài khoản và dữ liệu": the few settings there are, kept out of the way in
 * a drawer. Your name, your password, how much you have used the AI, and the
 * two promises that matter: take everything with you, or delete it all.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { LIMITS } from '@shared/kinds';
import type { UsageDTO } from '@shared/types';
import { ApiFailure, api } from '../lib/api';
import { useLayer } from '../lib/hooks';
import { navigate, paths } from '../lib/router';
import { accountOpen, explain, flushAll, session, toast, user } from '../state';
import { Icon } from '../ui/Icon';
import { Field, Scrim } from '../ui/primitives';

export function AccountDrawer() {
  if (!accountOpen.value || !user.value) return null;
  return <Drawer />;
}

function Drawer() {
  const ref = useRef<HTMLDivElement>(null);
  const close = () => (accountOpen.value = false);
  useLayer(ref, close, { initialFocus: '.drawer__close' });
  return (
    <>
      <Scrim onClose={close} />
      <div
        ref={ref}
        class="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-title"
      >
        <header class="drawer__head">
          <h2 class="drawer__title" id="account-title">
            Tài khoản và dữ liệu
          </h2>
          <button
            type="button"
            class="icon-btn drawer__close"
            onClick={close}
            aria-label="Đóng"
          >
            <Icon name="close" />
          </button>
        </header>
        <div class="drawer__body">
          <Profile />
          <Password />
          <Usage />
          <Data />
          <Danger />
        </div>
      </div>
    </>
  );
}

function Profile() {
  const me = user.value!;
  const [name, setName] = useState(me.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const changed = name.trim() !== me.name && name.trim().length > 0;
  const save = async (event: Event) => {
    event.preventDefault();
    if (!changed || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const updated = await api.updateProfile(name.trim());
      session.value = { ...session.value!, user: updated };
      toast('Đã đổi tên hiển thị.');
    } catch (failure) {
      setError(
        failure instanceof ApiFailure
          ? (failure.fields.name ?? failure.message)
          : explain(failure)
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <form class="settings" onSubmit={save}>
      <h3 class="label">Hồ sơ</h3>
      <Field label="Tên bạn muốn được gọi" error={error}>
        <input
          class="input"
          value={name}
          maxLength={LIMITS.name}
          autocomplete="name"
          onInput={(e) => setName(e.currentTarget.value)}
        />
      </Field>
      <Field label="Email đăng nhập" hint="Email là tên đăng nhập nên chưa đổi được ở đây.">
        <input class="input" value={me.email} readOnly aria-readonly="true" />
      </Field>
      <div class="settings__actions">
        <button type="submit" class="btn" disabled={!changed || busy}>
          {busy && <span class="spinner" />}
          Lưu tên
        </button>
      </div>
    </form>
  );
}

function Password() {
  const me = user.value!;
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = async (event: Event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrors({});
    try {
      const updated = await api.changePassword({
        ...(me.hasPassword ? { current } : {}),
        next
      });
      session.value = { ...session.value!, user: updated };
      setCurrent('');
      setNext('');
      toast('Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất.');
    } catch (failure) {
      setErrors(
        failure instanceof ApiFailure && Object.keys(failure.fields).length
          ? failure.fields
          : { next: explain(failure) }
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <form class="settings" onSubmit={save}>
      <h3 class="label">Mật khẩu</h3>
      {me.hasPassword ? (
        <Field label="Mật khẩu hiện tại" error={errors.current}>
          <input
            class="input"
            type="password"
            value={current}
            autocomplete="current-password"
            aria-invalid={Boolean(errors.current)}
            onInput={(e) => setCurrent(e.currentTarget.value)}
          />
        </Field>
      ) : (
        <p class="settings__note">
          Bạn đang đăng nhập bằng tài khoản liên kết. Đặt thêm mật khẩu nếu muốn đăng nhập bằng
          email.
        </p>
      )}
      <Field label="Mật khẩu mới" error={errors.next} hint="Ít nhất 8 ký tự.">
        <input
          class="input"
          type="password"
          value={next}
          autocomplete="new-password"
          aria-invalid={Boolean(errors.next)}
          onInput={(e) => setNext(e.currentTarget.value)}
        />
      </Field>
      <div class="settings__actions">
        <button
          type="submit"
          class="btn"
          disabled={busy || next.length < 8 || (me.hasPassword && !current)}
        >
          {busy && <span class="spinner" />}
          Đổi mật khẩu
        </button>
      </div>
    </form>
  );
}

function Usage() {
  const [usage, setUsage] = useState<UsageDTO | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    api
      .usage()
      .then((u) => alive && setUsage(u))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);
  const peak = Math.max(1, ...(usage?.daily.map((d) => d.count) ?? [1]));
  return (
    <section class="settings">
      <h3 class="label">Lượt nhận xét</h3>
      {failed ? (
        <p class="settings__note">Chưa tải được số liệu. Bạn mở lại ngăn này sau nhé.</p>
      ) : !usage ? (
        <span class="skel" style={{ width: '100%', height: '88px' }} />
      ) : (
        <>
          <div class="usage">
            <p class="usage__stat">
              <span class="usage__n num">{usage.monthReviews}</span>
              <span>lần trong tháng này</span>
            </p>
            <p class="usage__stat">
              <span class="usage__n num">{usage.totalReviews}</span>
              <span>lần từ trước tới nay</span>
            </p>
          </div>
          <div
            class="usage__bars"
            role="img"
            aria-label={`Số lần nhận xét mỗi ngày trong 14 ngày qua, nhiều nhất ${peak} lần`}
          >
            {usage.daily.map((day) => (
              <span
                key={day.date}
                class={`usage__bar ${day.count ? '' : 'is-empty'}`}
                style={{ height: `${Math.max(6, (day.count / peak) * 100)}%` }}
                title={`${day.date.slice(8)}/${day.date.slice(5, 7)}: ${day.count} lần`}
              />
            ))}
          </div>
          <p class="settings__note">
            14 ngày gần đây. Giờ này bạn đã dùng{' '}
            <span class="num">
              {usage.hourly.used}/{usage.hourly.limit}
            </span>{' '}
            lượt; mỗi giờ lại có lượt mới.
          </p>
        </>
      )}
    </section>
  );
}

function Data() {
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      await flushAll();
      const data = await api.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `blooom-du-lieu-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast('Đã tải toàn bộ dữ liệu của bạn về máy.');
    } catch (failure) {
      toast(explain(failure), { tone: 'bad' });
    } finally {
      setBusy(false);
    }
  };
  const revoke = async () => {
    try {
      const { removed } = await api.revokeOtherSessions();
      toast(
        removed
          ? `Đã đăng xuất ${removed} thiết bị khác.`
          : 'Không có thiết bị nào khác đang đăng nhập.'
      );
    } catch (failure) {
      toast(explain(failure), { tone: 'bad' });
    }
  };
  return (
    <section class="settings">
      <h3 class="label">Dữ liệu của bạn</h3>
      <p class="settings__note">
        Ghi chép, nhận xét và việc cần làm được lưu trên máy chủ của Blooom và chỉ tài khoản này
        mở được. Khi bạn nhờ nhận xét, nội dung ghi chép đó được gửi tới dịch vụ AI để đọc. Bạn
        tải toàn bộ về một tệp bất cứ lúc nào.
      </p>
      <div class="settings__actions settings__actions--start">
        <button type="button" class="btn" onClick={() => void download()} disabled={busy}>
          {busy ? <span class="spinner" /> : <Icon name="download" />}
          Tải toàn bộ dữ liệu
        </button>
        <button type="button" class="btn btn--ghost" onClick={() => void revoke()}>
          <Icon name="lock" />
          Đăng xuất các thiết bị khác
        </button>
      </div>
    </section>
  );
}

function Danger() {
  const me = user.value!;
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const remove = async (event: Event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await api.deleteAccount(me.hasPassword ? { password: value } : { confirm: value });
      accountOpen.value = false;
      session.value = {
        ...session.value!,
        user: null,
        workspaces: [],
        currentWorkspaceId: null
      };
      navigate(paths.signup, { replace: true });
      toast('Tài khoản và toàn bộ dữ liệu của bạn đã được xoá.');
    } catch (failure) {
      setError(
        failure instanceof ApiFailure
          ? (failure.fields.password ?? failure.fields.confirm ?? failure.message)
          : explain(failure)
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <section class="settings settings--danger">
      <h3 class="label">Xoá tài khoản</h3>
      <p class="settings__note">
        Xoá hẳn tài khoản cùng mọi không gian, ghi chép và nhận xét. Việc này không hoàn tác
        được.
      </p>
      {!open ? (
        <div class="settings__actions settings__actions--start">
          <button type="button" class="btn btn--danger" onClick={() => setOpen(true)}>
            <Icon name="trash" />
            Tôi muốn xoá tài khoản
          </button>
        </div>
      ) : (
        <form onSubmit={remove} class="settings__confirm">
          <Field
            label={
              me.hasPassword
                ? 'Nhập mật khẩu để xác nhận'
                : `Gõ lại email ${me.email} để xác nhận`
            }
            error={error}
          >
            <input
              class="input"
              {...({ type: me.hasPassword ? 'password' : 'email' } as unknown as {
                type: 'text';
              })}
              value={value}
              autocomplete={me.hasPassword ? 'current-password' : 'off'}
              aria-invalid={Boolean(error)}
              onInput={(e) => setValue(e.currentTarget.value)}
            />
          </Field>
          <div class="settings__actions">
            <button type="button" class="btn btn--ghost" onClick={() => setOpen(false)}>
              Thôi, giữ lại
            </button>
            <button type="submit" class="btn btn--danger" disabled={!value || busy}>
              {busy && <span class="spinner" />}
              Xoá hẳn tài khoản
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

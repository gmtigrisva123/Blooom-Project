/**
 * The workspace app: decides between the sign-in pages and the shell, keeps
 * private screens behind a session, and loads the current workspace.
 */
import { useEffect } from 'preact/hooks';
import { AuthPage } from './auth/AuthPage';
import { ForgotPage, ResetPage } from './auth/Recovery';
import { link, navigate, nextAfterAuth, paths, route } from './lib/router';
import { AccountDrawer } from './shell/Account';
import { Palette } from './shell/Palette';
import { Shell } from './shell/Shell';
import {
  boot,
  bootError,
  details,
  hasUnsavedWork,
  loadWorkspace,
  session,
  workspace,
  workspaceId
} from './state';
import { ConfirmHost, Empty, Toaster } from './ui/primitives';
import { Home } from './views/Home';
import { RecordView } from './views/RecordView';
import { Records } from './views/Records';
import { Tasks } from './views/Tasks';

export function App() {
  const current = route.value;
  const state = session.value;
  const signedIn = Boolean(state?.user);
  const onAuthPage =
    current.name === 'login' || current.name === 'signup' || current.name === 'forgot';
  // A reset link opens for anyone, signed in or not: it may be for another account.
  const onPublicPage = onAuthPage || current.name === 'reset';

  // The guard: private screens need a session, sign-in pages must not have one.
  useEffect(() => {
    if (!state) return;
    if (!signedIn && !onPublicPage) {
      const back = location.pathname + location.search;
      navigate(`${paths.login}?next=${encodeURIComponent(back)}`, { replace: true });
    } else if (signedIn && onAuthPage) {
      navigate(nextAfterAuth(), { replace: true });
    }
  }, [state, signedIn, onAuthPage, onPublicPage]);

  const wsId = workspaceId.value;
  useEffect(() => {
    if (signedIn && wsId) void loadWorkspace();
  }, [signedIn, wsId]);

  // Tab title: where you are, then the product.
  const recordTitle =
    current.name === 'record' ? details.value[current.id]?.record.title : undefined;
  useEffect(() => {
    if (!signedIn || onPublicPage) return;
    const place =
      current.name === 'home'
        ? (workspace.value?.name ?? 'Hôm nay')
        : current.name === 'records'
          ? 'Ghi chép'
          : current.name === 'tasks'
            ? 'Việc cần làm'
            : current.name === 'record'
              ? recordTitle || 'Ghi chép'
              : 'Không tìm thấy';
    document.title = `${place} — Blooom`;
  }, [current, signedIn, onPublicPage, recordTitle]);

  // Warn only when something truly has not reached the server yet.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (hasUnsavedWork()) event.preventDefault();
    };
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, []);

  if (bootError.value && !state) {
    return (
      <div class="fatal">
        <Empty
          title="Chưa mở được không gian"
          action={
            <button type="button" class="btn btn--primary" onClick={() => void boot()}>
              Thử lại
            </button>
          }
        >
          {bootError.value}
        </Empty>
      </div>
    );
  }
  if (!state) return null; // the boot splash is still showing

  if (current.name === 'reset') {
    return (
      <>
        <ResetPage />
        <Toaster />
      </>
    );
  }
  if (onAuthPage) {
    if (signedIn) return null;
    return (
      <>
        {current.name === 'forgot' ? (
          <ForgotPage />
        ) : (
          <AuthPage mode={current.name === 'signup' ? 'signup' : 'login'} />
        )}
        <Toaster />
      </>
    );
  }
  if (!signedIn) return null; // being redirected to sign in

  const viewKey = current.name === 'record' ? `record:${current.id}` : current.name;
  return (
    <>
      <Shell>
        <div class="view" key={viewKey}>
          {current.name === 'home' && <Home />}
          {current.name === 'records' && <Records />}
          {current.name === 'record' && <RecordView id={current.id} />}
          {current.name === 'tasks' && <Tasks />}
          {current.name === 'not-found' && (
            <Empty
              title="Không có trang này"
              action={
                <a class="btn btn--primary" {...link(paths.home)}>
                  Về Hôm nay
                </a>
              }
            >
              Đường dẫn này không dẫn tới đâu cả. Có thể nó đã bị gõ nhầm.
            </Empty>
          )}
        </div>
      </Shell>
      <Palette />
      <AccountDrawer />
      <ConfirmHost />
      <Toaster />
    </>
  );
}

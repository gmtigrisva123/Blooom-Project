import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { useRoute, navigate } from './router.js';
import { RoomShell } from './RoomShell.jsx';
import { prefetchRoom } from './rooms.js';
import { suggestionFor } from './instruments.js';
import { Landing } from '../landing/Landing.jsx';
import { journey } from '../landing/director.js';
import { Header, DayRail, Menu } from '../ui/Chrome.jsx';
import { Toaster } from '../ui/toast.jsx';
import { lockScroll } from '../engine/scroll.js';
import { pauseScenes } from '../engine/scenes.js';
import { addTick } from '../engine/ticker.js';
import { sky } from '../gl/stage.js';
import { hourOf } from '../logic/format.js';

const HOME_TITLE = 'Blooom — Cho một ngày dễ thở hơn';

export function App() {
  const route = useRoute();
  const target = route.name === 'room' ? route.id : null;
  const [room, setRoom] = useState(target);
  const [closing, setClosing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const firstRoom = useRef(target);
  const roomRef = useRef(room);
  roomRef.current = room;

  // Follow the URL: open the room it names, or play the closing reveal.
  useEffect(() => {
    if (target) {
      setClosing(false);
      setRoom(target);
      setMenuOpen(false);
    } else if (roomRef.current) {
      setClosing(true);
    }
  }, [target]);

  // While a room is up, the journey goes quiet underneath it.
  const open = Boolean(room) && !closing;
  useEffect(() => {
    journey.owns = !open;
    lockScroll(open || menuOpen);
    pauseScenes(open);
    document.documentElement.classList.toggle('room-open', open);
    if (!open) {
      document.title = HOME_TITLE;
      sky.rates.hour = 1.3;
      const t = setTimeout(() => sky.resetRates(), 2200);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open, menuOpen]);

  // First paint of the journey: jump the sky straight to where the page is,
  // instead of easing up from the default hour behind the splash.
  useEffect(() => {
    if (firstRoom.current) return undefined;
    let frames = 0;
    const off = addTick(() => {
      if (++frames === 3) {
        sky.snap();
        off();
      }
    }, 200);
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500));
    idle(() => prefetchRoom(suggestionFor(hourOf(new Date())).id));
    return off;
  }, []);

  const close = useCallback(() => {
    if (history.state?.fromApp) history.back();
    else navigate('', { replace: true });
  }, []);

  const closed = useCallback(() => {
    firstRoom.current = null;
    setRoom(null);
    setClosing(false);
    // The room's own clean-up (e.g. putting its orb away) runs on unmount,
    // after the journey has taken the sky back; hand every scene the stage
    // once more so the page re-asserts exactly what it shows.
    requestAnimationFrame(() => pauseScenes(false));
  }, []);

  const toggleMenu = useCallback(() => setMenuOpen((v) => !v), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <a class="skip-link" href="#main">
        Bỏ qua tới nội dung
      </a>
      <Header menuOpen={menuOpen} onMenu={toggleMenu} hidden={open} />
      <DayRail hidden={open || menuOpen} />
      <Landing inert={open || menuOpen} />
      <Menu open={menuOpen} onClose={closeMenu} />
      {room && (
        <RoomShell
          key="room"
          id={room}
          params={route.params}
          closing={closing}
          initial={room === firstRoom.current}
          onClose={close}
          onClosed={closed}
        />
      )}
      <Toaster />
    </>
  );
}

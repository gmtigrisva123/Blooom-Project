import { useEffect, useRef, useState } from 'preact/hooks';
import { useStored, useFrame, usePatch } from '../../lib/hooks.js';
import {
  PATTERNS,
  patternById,
  breathAt,
  cycleLength,
  cyclesFor,
  FEELINGS
} from '../../logic/breath.js';
import { sky } from '../../gl/stage.js';
import { lerp } from '../../engine/math.js';
import { motion } from '../../engine/motion.js';
import { Panel, useRoomRect } from '../shared.jsx';
import { Segmented, Toggle, Button } from '../../ui/controls.jsx';
import { Icon } from '../../ui/Icon.jsx';
import { createBreathAudio } from './audio.js';
import './tho.css';

const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator;

function Checkin({ question, onPick, onSkip }) {
  return (
    <div class="checkin">
      <p class="checkin__q">{question}</p>
      <div class="checkin__scale" role="group" aria-label={question}>
        {FEELINGS.map((f) => (
          <button
            type="button"
            key={f.value}
            class="feel"
            style={{ '--v': f.value }}
            onClick={() => onPick(f.value)}
          >
            <span class="feel__dot" aria-hidden="true" />
            <span class="feel__label">{f.label}</span>
          </button>
        ))}
      </div>
      {onSkip && (
        <button type="button" class="link-btn" onClick={onSkip}>
          Bỏ qua
        </button>
      )}
    </div>
  );
}

function History({ items }) {
  if (!items.length) return null;
  const rated = items.filter((x) => x.before && x.after);
  const avg = rated.length
    ? rated.reduce((s, x) => s + (x.after - x.before), 0) / rated.length
    : null;
  return (
    <Panel kicker="Của riêng bạn" title="Những lần thở gần đây" id="tho-hist" class="tho__hist">
      {avg !== null && (
        <p class="tho__avg">
          Trung bình, sau mỗi lần thở bạn thấy{' '}
          <strong>
            {avg > 0.05 ? `nhẹ hơn ${avg.toFixed(1).replace('.', ',')} bậc` : 'như cũ'}
          </strong>{' '}
          trên thang năm bậc.
        </p>
      )}
      <ol class="hist" role="list">
        {items
          .slice(-8)
          .reverse()
          .map((x) => {
            const d = new Date(x.at);
            return (
              <li key={x.at} class="hist__row">
                <span class="hist__when">
                  {d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}{' '}
                  {d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span class="hist__what">
                  {patternById(x.pattern).name} · {x.minutes} phút
                </span>
                {x.before && x.after ? (
                  <span class="hist__delta" style={{ '--d': x.after - x.before }}>
                    {FEELINGS[x.before - 1].label} → {FEELINGS[x.after - 1].label}
                  </span>
                ) : (
                  <span class="hist__delta">—</span>
                )}
              </li>
            );
          })}
      </ol>
    </Panel>
  );
}

export default function ThoRoom({ params }) {
  const [prefs, setPrefs] = useStored('tho', {
    pattern: 'sigh',
    minutes: 1,
    sound: false,
    vibrate: true
  });
  const setPref = usePatch(setPrefs);
  const [history, setHistory] = useStored('tho:history', []);
  const [phase, setPhase] = useState('setup');
  const [paused, setPaused] = useState(false);
  const [before, setBefore] = useState(null);
  const [result, setResult] = useState(null);

  // A link can ask for a pattern (?p=478 from Đêm nay or Gỡ rối).
  useEffect(() => {
    const p = params?.get?.('p');
    if (p && PATTERNS.some((x) => x.id === p)) setPref({ pattern: p });
  }, [params, setPref]);

  const pattern = patternById(prefs.pattern);
  const total = cyclesFor(pattern, prefs.minutes) * cycleLength(pattern);

  const stage = useRef(null);
  const rect = useRoomRect(stage);
  const elapsed = useRef(0);
  const lastIndex = useRef(-1);
  const audio = useRef(null);
  const wake = useRef(null);
  const live = useRef(null);

  const running = phase === 'run' && !paused;

  // The orb is the guide: when a session starts, bring it to the middle.
  useEffect(() => {
    if (phase === 'before' || phase === 'run') {
      stage.current?.scrollIntoView({
        block: 'center',
        behavior: motion.reduced ? 'auto' : 'smooth'
      });
    }
  }, [phase]);

  useEffect(() => {
    sky.rates.orbR = 9;
    sky.rates.orb = 2.2;
    return () => {
      sky.set({ orb: 0, rings: 0 });
      sky.busy = false;
      sky.resetRates();
      audio.current?.close();
      wake.current?.release?.().catch(() => {});
    };
  }, []);

  const finish = () => {
    setPhase('after');
    audio.current?.stop();
    wake.current?.release?.().catch(() => {});
    wake.current = null;
  };

  useFrame((dt, t) => {
    const r = rect.current;
    if (!r) return;
    let level;
    let kind = 'rest';
    if (phase === 'run') {
      if (running) elapsed.current += dt;
      if (elapsed.current >= total) {
        finish();
        return;
      }
      const b = breathAt(pattern, elapsed.current);
      level = b.level;
      kind = b.phase.kind;
      const el = stage.current;
      if (el) {
        const key = b.cycle * 10 + b.index;
        if (key !== lastIndex.current) {
          lastIndex.current = key;
          if (live.current) live.current.textContent = b.phase.label;
          if (prefs.vibrate && canVibrate && running)
            navigator.vibrate(b.phase.kind === 'hold' ? 8 : 18);
        }
        const cycles = Math.round(total / cycleLength(pattern));
        const put = (sel, text) => {
          const n = el.querySelector(sel);
          if (n && n.textContent !== text) n.textContent = text;
        };
        put('.tho__phase', paused ? 'Đang tạm dừng' : b.phase.label);
        put('.tho__count', String(Math.max(1, Math.ceil(b.remaining))));
        put('.tho__meta', `Nhịp ${Math.min(b.cycle + 1, cycles)}/${cycles}`);
        el.style.setProperty('--done', (elapsed.current / total).toFixed(4));
      }
      if (prefs.sound && running) audio.current?.set(level, kind === 'in' || kind === 'out');
    } else {
      // Idle: the orb breathes on its own, slowly, as an invitation.
      level = motion.reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.55);
    }
    const size = Math.min(r.width, r.height) / innerHeight;
    sky.busy = true;
    sky.set({
      orb: 1,
      orbX: (r.left + r.width / 2) / innerWidth,
      orbY: 1 - (r.top + r.height / 2) / innerHeight,
      orbR: lerp(size * 0.17, size * 0.36, level),
      rings: phase === 'run' ? 0.4 + level * 0.6 : 0.35
    });
    sky.cur.orbX = sky.target.orbX;
    sky.cur.orbY = sky.target.orbY;
  }, 40);

  const begin = async () => {
    elapsed.current = 0;
    lastIndex.current = -1;
    setPaused(false);
    setResult(null);
    setPhase('run');
    if (prefs.sound) {
      if (!audio.current) audio.current = createBreathAudio();
      await audio.current?.start();
    }
    try {
      wake.current = await navigator.wakeLock?.request('screen');
    } catch {
      wake.current = null;
    }
  };

  const stop = () => {
    audio.current?.stop();
    wake.current?.release?.().catch(() => {});
    wake.current = null;
    setPhase(elapsed.current > 20 ? 'after' : 'setup');
  };

  // Space pauses and resumes during a session.
  useEffect(() => {
    if (phase !== 'run') return undefined;
    const onKey = (e) => {
      if (e.code !== 'Space' || e.target.closest?.('input, textarea, button')) return;
      e.preventDefault();
      setPaused((p) => !p);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'run') return;
    if (paused) audio.current?.stop();
    else if (prefs.sound) audio.current?.start();
  }, [paused, phase, prefs.sound]);

  const record = (after) => {
    const entry = {
      at: Date.now(),
      pattern: pattern.id,
      minutes: Math.max(1, Math.round(elapsed.current / 60)),
      before,
      after
    };
    setHistory((h) => [...h.slice(-59), entry]);
    setResult(before && after ? after - before : null);
    setPhase('done');
  };

  return (
    <div class={`tho tho--${phase} ${paused ? 'is-paused' : ''}`}>
      <div class="tho__stage" ref={stage} style={{ '--done': 0 }}>
        <svg class="tho__ring" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="48" class="tho__track" />
          <circle cx="50" cy="50" r="48" class="tho__progress" pathLength="1" />
        </svg>
        {phase === 'run' ? (
          // Filled in by the frame loop; Preact never renders text in here.
          <div class="tho__center" key="run">
            <p class="tho__phase" />
            <p class="tho__count" aria-hidden="true" />
            <p class="tho__meta" />
          </div>
        ) : (
          <div class="tho__center" key="idle">
            <p class="tho__phase">{pattern.name}</p>
            <p class="tho__count" aria-hidden="true">
              {prefs.minutes}′
            </p>
            <p class="tho__meta">{pattern.short}</p>
          </div>
        )}
        <span class="sr-only" aria-live="polite" ref={live} />
      </div>

      {phase === 'setup' && (
        <Panel
          kicker="Chọn bài thở"
          title="Hôm nay bạn cần gì?"
          id="tho-setup"
          class="tho__setup"
        >
          <div class="patterns" role="radiogroup" aria-label="Bài thở">
            {PATTERNS.map((p) => (
              <button
                type="button"
                role="radio"
                aria-checked={p.id === pattern.id}
                key={p.id}
                class={`pattern ${p.id === pattern.id ? 'is-active' : ''}`}
                onClick={() => setPref({ pattern: p.id })}
              >
                <span class="pattern__short">{p.short}</span>
                <span class="pattern__name">{p.name}</span>
                <span class="pattern__about">{p.about}</span>
              </button>
            ))}
          </div>
          <div class="tho__options">
            <Segmented
              label="Thời lượng"
              value={prefs.minutes}
              onChange={(v) => setPref({ minutes: v })}
              options={[
                { value: 1, label: '1 phút' },
                { value: 3, label: '3 phút' },
                { value: 5, label: '5 phút' }
              ]}
            />
            <div class="tho__toggles">
              <Toggle
                label="Âm thanh dẫn nhịp"
                checked={prefs.sound}
                onChange={(v) => setPref({ sound: v })}
              />
              {canVibrate && (
                <Toggle
                  label="Rung khi đổi nhịp"
                  checked={prefs.vibrate}
                  onChange={(v) => setPref({ vibrate: v })}
                />
              )}
            </div>
          </div>
          <div class="tho__go">
            <Button size="lg" icon="play" onClick={() => setPhase('before')}>
              Bắt đầu
            </Button>
            <p class="muted">
              Ngồi hoặc nằm thoải mái. Nếu thấy choáng, quay về thở bình thường.
            </p>
          </div>
        </Panel>
      )}

      {phase === 'before' && (
        <Panel class="tho__check" id="tho-before">
          <Checkin
            question="Trước khi bắt đầu: lúc này bạn thấy thế nào?"
            onPick={(v) => {
              setBefore(v);
              begin();
            }}
            onSkip={() => {
              setBefore(null);
              begin();
            }}
          />
        </Panel>
      )}

      {phase === 'run' && (
        <div class="tho__controls">
          <Button
            variant="soft"
            icon={paused ? 'play' : 'pause'}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? 'Tiếp tục' : 'Tạm dừng'}
          </Button>
          <Button variant="ghost" icon="stop" onClick={stop}>
            Kết thúc
          </Button>
          <span class="muted tho__keys">Phím cách để tạm dừng</span>
        </div>
      )}

      {phase === 'after' && (
        <Panel class="tho__check" id="tho-after">
          <Checkin
            question="Xong rồi. Còn bây giờ thì sao?"
            onPick={record}
            onSkip={() => record(null)}
          />
        </Panel>
      )}

      {phase === 'done' && (
        <Panel class="tho__check" id="tho-done">
          <p class="tho__result">
            {result === null
              ? 'Cảm ơn bạn đã dành ra vài phút cho mình.'
              : result > 0
                ? `Bạn đã nhẹ hơn ${result} bậc. Cơ thể vẫn nhớ cách tự bình tĩnh.`
                : result === 0
                  ? 'Chưa thấy khác lắm — đôi khi cần thêm một lượt, hoặc chỉ cần thời gian.'
                  : 'Có vẻ lúc này vẫn còn nặng. Thử bài khác, hoặc đứng dậy đi vài bước nhé.'}
          </p>
          <div class="tho__go">
            <Button icon="refresh" onClick={() => setPhase('before')}>
              Thở thêm một lượt
            </Button>
            <Button variant="ghost" onClick={() => setPhase('setup')}>
              Chọn bài khác
            </Button>
          </div>
        </Panel>
      )}

      <History items={history} />
      <p class="tho__credit">
        <Icon name="sparkle" size={14} /> Thở dài theo chu kỳ: Balban và cộng sự, Cell Reports
        Medicine, 2023. Đây là bài tập thư giãn, không thay cho điều trị khi bạn có vấn đề sức
        khoẻ.
      </p>
    </div>
  );
}

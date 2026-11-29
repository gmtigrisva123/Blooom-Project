import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStored } from '../../lib/hooks.js';
import { timeTogether, callHours, FREQUENCIES } from '../../logic/life.js';
import { WEEKDAYS, nextWeekday } from '../../logic/ics.js';
import { formatNumber, formatClock } from '../../logic/format.js';
import { Panel, saveIcs, uid } from '../shared.jsx';
import { Stepper, Segmented, TextField, Chip, Toggle, TimeField } from '../../ui/controls.jsx';
import { Icon } from '../../ui/Icon.jsx';
import './con-bao-nhieu.css';

const NEW_PEOPLE = [
  { name: 'Bố', sex: 'male', age: 58 },
  { name: 'Ông', sex: 'male', age: 80 },
  { name: 'Bà', sex: 'female', age: 78 },
  { name: 'Người thương', sex: 'both', age: 27 },
  { name: 'Bạn thân', sex: 'both', age: 26 }
];

const person = (p) => ({ id: uid(), visits: 2, days: 5, ...p });

/** One dot per day; extra days from the levers glow in a second colour. */
function DayField({ base, extra }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const total = base + extra;
    const perDot = total > 1800 ? 7 : 1;
    const nBase = Math.round(base / perDot);
    const n = Math.round(total / perDot);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = c.clientWidth;
    const cols = Math.max(12, Math.floor(w / 13));
    const rows = Math.max(1, Math.ceil(n / cols));
    const gap = w / cols;
    const h = rows * gap;
    c.style.height = `${h}px`;
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    const css = getComputedStyle(c);
    const a = css.getPropertyValue('--dot').trim() || '#ffad8f';
    const b = css.getPropertyValue('--dot-extra').trim() || '#ffe0a3';
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.arc(
        (i % cols) * gap + gap / 2,
        Math.floor(i / cols) * gap + gap / 2,
        gap * 0.3,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = i < nBase ? a : b;
      ctx.fill();
    }
    c.setAttribute('data-per-dot', String(perDot));
  }, [base, extra]);
  return <canvas ref={ref} class="dayfield" aria-hidden="true" />;
}

export default function ConBaoNhieuRoom() {
  const [people, setPeople] = useStored('con:people', () => [
    person({ name: 'Mẹ', sex: 'female', age: 55 })
  ]);
  const [activeId, setActiveId] = useStored('con:active', null);
  const [levers, setLevers] = useStored('con:levers', {
    moreVisits: false,
    longerStays: false,
    calls: false
  });
  const [call, setCall] = useStored('con:call', { day: 'SU', hour: 20 });
  const [visitDate, setVisitDate] = useState('');
  const p = people.find((x) => x.id === activeId) ?? people[0];

  const update = (patch) =>
    setPeople((list) => list.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
  const add = (preset) => {
    const np = person(preset);
    setPeople((list) => [...list, np]);
    setActiveId(np.id);
  };
  const remove = () => {
    if (people.length < 2) return;
    setPeople((list) => list.filter((x) => x.id !== p.id));
    setActiveId(null);
  };

  const base = useMemo(
    () =>
      timeTogether({ age: p.age, sex: p.sex, visitsPerYear: p.visits, daysPerVisit: p.days }),
    [p.age, p.sex, p.visits, p.days]
  );
  const boosted = useMemo(
    () =>
      timeTogether({
        age: p.age,
        sex: p.sex,
        visitsPerYear: Math.min(365, p.visits + (levers.moreVisits ? 1 : 0)),
        daysPerVisit: p.days + (levers.longerStays ? 2 : 0)
      }),
    [p.age, p.sex, p.visits, p.days, levers.moreVisits, levers.longerStays]
  );
  const extra = Math.max(0, boosted.days - base.days);
  const hoursOfCalls = levers.calls
    ? callHours({ age: p.age, sex: p.sex, minutes: 15, perWeek: 1 })
    : 0;
  const preset =
    FREQUENCIES.find((f) => f.visits === p.visits && f.days === p.days)?.id ?? 'custom';
  const livingTogether = p.visits * p.days >= 365;
  const name = p.name || 'người ấy';

  const callReminder = () => {
    const wd = WEEKDAYS.find((d) => d.code === call.day);
    saveIcs(
      `blooom-goi-cho-${(p.name || 'nguoi-than').toLowerCase().replace(/\s+/g, '-')}.ics`,
      {
        title: `Gọi cho ${name}`,
        description: 'Không cần lý do. Hỏi hôm nay thế nào, kể một chuyện vui.',
        start: nextWeekday(wd.js, call.hour),
        minutes: 20,
        rrule: `FREQ=WEEKLY;BYDAY=${wd.code}`,
        alarm: 5
      },
      `Đã tạo lịch gọi cho ${name} mỗi ${wd.label.toLowerCase()}.`
    );
  };

  const visitReminder = () => {
    if (!visitDate) return;
    const [y, m, d] = visitDate.split('-').map(Number);
    saveIcs(
      'blooom-chuyen-ve-nha.ics',
      {
        title: `Về thăm ${name}`,
        description: 'Chuyến về đã hẹn. Nhớ mua quà nhỏ.',
        start: new Date(y, m - 1, d, 9, 0),
        minutes: 60 * 24,
        alarm: 60 * 24 * 7
      },
      'Đã tạo lịch chuyến về, kèm nhắc trước một tuần.'
    );
  };

  return (
    <div class="con">
      <div class="people" role="tablist" aria-label="Người thân">
        {people.map((x) => (
          <button
            type="button"
            role="tab"
            aria-selected={x.id === p.id}
            key={x.id}
            class={`person ${x.id === p.id ? 'is-active' : ''}`}
            onClick={() => setActiveId(x.id)}
          >
            <Icon name="heart" size={16} /> {x.name || 'Không tên'}
          </button>
        ))}
        <span class="people__add">
          {NEW_PEOPLE.filter((n) => !people.some((x) => x.name === n.name))
            .slice(0, 3)
            .map((n) => (
              <Chip key={n.name} icon="plus" onClick={() => add(n)}>
                {n.name}
              </Chip>
            ))}
        </span>
      </div>

      <div class="con__grid">
        <Panel kicker="Người ấy" title={`Về ${name}`} id="con-who" class="con__who">
          <div class="form-grid">
            <TextField
              label="Bạn gọi là"
              value={p.name}
              onInput={(v) => update({ name: v })}
              maxLength={30}
            />
            <Stepper
              label="Tuổi hiện tại"
              value={p.age}
              min={1}
              max={105}
              onChange={(v) => update({ age: v })}
              unit="tuổi"
            />
            <Segmented
              label="Giới tính (để ước tính tuổi thọ)"
              value={p.sex}
              onChange={(v) => update({ sex: v })}
              options={[
                { value: 'female', label: 'Nữ' },
                { value: 'male', label: 'Nam' },
                { value: 'both', label: 'Không nói' }
              ]}
            />
          </div>
          <Segmented
            label="Bạn gặp người ấy"
            wrap
            value={preset}
            onChange={(id) => {
              const f = FREQUENCIES.find((x) => x.id === id);
              if (f) update({ visits: f.visits, days: f.days });
            }}
            options={[
              ...FREQUENCIES.map((f) => ({ value: f.id, label: f.label })),
              { value: 'custom', label: 'Khác' }
            ]}
          />
          <div class="form-grid form-grid--2">
            <Stepper
              label="Số lần gặp mỗi năm"
              value={p.visits}
              min={0}
              max={365}
              onChange={(v) => update({ visits: v })}
              unit="lần"
            />
            <Stepper
              label="Mỗi lần mấy ngày"
              value={p.days}
              min={1}
              max={60}
              onChange={(v) => update({ days: v })}
              unit="ngày"
            />
          </div>
          {people.length > 1 && (
            <button type="button" class="link-btn" onClick={remove}>
              <Icon name="trash" size={15} /> Bỏ {name} khỏi danh sách
            </button>
          )}
        </Panel>

        <Panel
          kicker="Nếu mọi thứ cứ như bây giờ"
          title="Thời gian còn lại bên nhau"
          id="con-out"
          class="con__out"
        >
          {livingTogether ? (
            <p class="con__home">
              Hai bên đang ở cùng nhà — mỗi ngày đều là một ngày bên nhau. Có lẽ điều đáng đếm
              lúc này là những bữa cơm có mặt đủ cả nhà, chứ không phải số ngày.
            </p>
          ) : (
            <>
              <p class="con__big">
                <span class="con__num">≈ {formatNumber(Math.round(boosted.days))}</span>
                <span class="con__unit">ngày gặp {name}</span>
              </p>
              <DayField base={base.days} extra={extra} />
              <ul class="con__stats" role="list">
                <li>
                  <strong>{formatNumber(Math.round(boosted.visits))}</strong> lần gặp nữa
                </li>
                <li>
                  <strong>{formatNumber(Math.round(base.tet))}</strong> cái Tết, nếu Tết nào
                  cũng về
                </li>
                {hoursOfCalls > 0 && (
                  <li>
                    <strong>+{formatNumber(hoursOfCalls)}</strong> giờ trò chuyện qua điện thoại
                  </li>
                )}
              </ul>
            </>
          )}
          <div class="levers">
            <p class="levers__title">Thử thay đổi một chút</p>
            <Toggle
              label="Về thêm một chuyến mỗi năm"
              hint={`+${formatNumber(Math.round(timeTogether({ age: p.age, sex: p.sex, visitsPerYear: p.visits + 1, daysPerVisit: p.days }).days - base.days))} ngày`}
              checked={levers.moreVisits}
              onChange={(v) => setLevers((l) => ({ ...l, moreVisits: v }))}
            />
            <Toggle
              label="Mỗi chuyến ở lại thêm hai ngày"
              hint={`+${formatNumber(Math.round(timeTogether({ age: p.age, sex: p.sex, visitsPerYear: p.visits, daysPerVisit: p.days + 2 }).days - base.days))} ngày`}
              checked={levers.longerStays}
              onChange={(v) => setLevers((l) => ({ ...l, longerStays: v }))}
            />
            <Toggle
              label="Gọi video 15 phút mỗi tuần"
              hint={`+${formatNumber(callHours({ age: p.age, sex: p.sex, minutes: 15, perWeek: 1 }))} giờ trò chuyện`}
              checked={levers.calls}
              onChange={(v) => setLevers((l) => ({ ...l, calls: v }))}
            />
          </div>
        </Panel>
      </div>

      <Panel
        kicker="Biến con số thành việc làm"
        title="Đặt lịch, rồi để lịch nhớ giùm bạn"
        id="con-act"
        class="con__act"
      >
        <div class="con__actions">
          <div class="action">
            <p class="action__title">
              <Icon name="phone" size={18} /> Cuộc gọi hằng tuần cho {name}
            </p>
            <div class="form-grid form-grid--2">
              <div class="field">
                <label class="field__label" htmlFor="call-day">
                  Vào
                </label>
                <select
                  id="call-day"
                  class="select"
                  value={call.day}
                  onChange={(e) => setCall((c) => ({ ...c, day: e.currentTarget.value }))}
                >
                  {WEEKDAYS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <TimeField
                label="Lúc"
                value={call.hour}
                onChange={(v) => setCall((c) => ({ ...c, hour: v }))}
              />
            </div>
            <button type="button" class="btn btn--primary" onClick={callReminder}>
              <Icon name="calendar" size={18} />
              <span class="btn__label">Tạo lịch gọi · {formatClock(call.hour)}</span>
            </button>
          </div>
          <div class="action">
            <p class="action__title">
              <Icon name="heart" size={18} /> Chuyến về sắp tới
            </p>
            <div class="field">
              <label class="field__label" htmlFor="visit-date">
                Ngày về
              </label>
              <input
                id="visit-date"
                type="date"
                class="time-input"
                value={visitDate}
                min={new Date().toISOString().slice(0, 10)}
                onInput={(e) => setVisitDate(e.currentTarget.value)}
              />
            </div>
            <button
              type="button"
              class="btn btn--soft"
              onClick={visitReminder}
              disabled={!visitDate}
            >
              <Icon name="calendar" size={18} />
              <span class="btn__label">Lưu vào lịch</span>
            </button>
          </div>
        </div>
      </Panel>

      <p class="con__note">
        Ước tính dựa trên tuổi thọ trung bình của người Việt (khoảng 74–75 tuổi; nam khoảng 72,
        nữ khoảng 77) và xác suất sống qua từng năm. Đó là con số của cả một dân số, không phải
        của riêng ai. Nó ở đây không để bạn buồn — mà để mỗi lần về nhà được đối xử như một điều
        quý.
      </p>
    </div>
  );
}

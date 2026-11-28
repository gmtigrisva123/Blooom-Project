import { useMemo } from 'preact/hooks';
import { useStored, usePatch } from '../../lib/hooks.js';
import {
  hourlyRate,
  priceInHours,
  workSpan,
  subscriptionTotals,
  habitCost,
  monthlyOf,
  SUBSCRIPTION_PRESETS,
  PRICE_PRESETS
} from '../../logic/money.js';
import { formatVnd, formatVndShort, formatHours, formatNumber } from '../../logic/format.js';
import { Panel, saveIcs, uid } from '../shared.jsx';
import { MoneyField, Stepper, Chip, TextField, Toggle } from '../../ui/controls.jsx';
import { Icon } from '../../ui/Icon.jsx';
import './gia-that.css';

const DEFAULTS = {
  income: 12000000,
  hoursPerWeek: 44,
  daysPerWeek: 5,
  commuteMinutes: 60,
  workCosts: 0,
  item: 'Đôi giày mới',
  price: 1200000,
  habit: { name: 'Trà sữa', price: 45000, perWeek: 4 }
};

/** Working days as blocks: full days solid, the last one partly filled. */
function DayBlocks({ hours }) {
  const days = hours / 8;
  const full = Math.floor(days);
  const part = days - full;
  const shown = Math.min(full, 40);
  return (
    <div class="blocks" aria-hidden="true">
      {Array.from({ length: shown }, (_, i) => (
        <span class="block" key={i} style={{ '--i': i }} />
      ))}
      {full <= 40 && part > 0.02 && (
        <span class="block block--part" style={{ '--fill': part, '--i': shown }} />
      )}
      {full > 40 && <span class="blocks__more">+{formatNumber(full - 40)} ngày nữa</span>}
    </div>
  );
}

export default function GiaThatRoom() {
  const [s, setS] = useStored('gia', DEFAULTS);
  const set = usePatch(setS);
  const [subs, setSubs] = useStored('gia:subs', () => [
    { id: uid(), ...SUBSCRIPTION_PRESETS[0], used: true },
    { id: uid(), ...SUBSCRIPTION_PRESETS[1], used: true },
    { id: uid(), ...SUBSCRIPTION_PRESETS[4], used: false }
  ]);

  const r = hourlyRate(s);
  const hours = priceInHours(s.price, r.rate);
  const span = workSpan(hours);
  const totals = useMemo(() => subscriptionTotals(subs), [subs]);
  const habit = habitCost({
    price: s.habit.price,
    timesPerWeek: s.habit.perWeek,
    years: 10,
    annualRate: 0.05
  });
  const setHabit = (patch) => set({ habit: { ...s.habit, ...patch } });

  const updateSub = (id, patch) =>
    setSubs((list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const removeSub = (id) => setSubs((list) => list.filter((x) => x.id !== id));
  const addSub = (preset) =>
    setSubs((list) => [
      ...list,
      { id: uid(), name: 'Khoản mới', price: 50000, cycle: 'month', ...preset, used: true }
    ]);

  const remind = () => {
    const at = new Date(Date.now() + 24 * 3600 * 1000);
    saveIcs(
      'blooom-xem-lai-sau-24h.ics',
      {
        title: `Xem lại: có còn muốn mua ${s.item || 'món này'}?`,
        description: `${formatVnd(s.price)} = ${formatHours(hours)} làm việc của bạn. Nếu sau 24 giờ vẫn muốn, có lẽ là thật sự cần.`,
        start: at,
        minutes: 10,
        alarm: 0
      },
      'Đã tạo lời nhắc sau 24 giờ.'
    );
  };

  return (
    <div class="gia">
      <Panel
        kicker="Bước 1"
        title="Một giờ đời bạn đáng bao nhiêu?"
        id="gia-rate"
        class="gia__rate"
      >
        <div class="form-grid">
          <MoneyField
            label="Thu nhập thực nhận mỗi tháng"
            value={s.income}
            onChange={(v) => set({ income: v })}
          />
          <Stepper
            label="Giờ làm mỗi tuần"
            value={s.hoursPerWeek}
            min={1}
            max={100}
            onChange={(v) => set({ hoursPerWeek: v })}
            unit="giờ"
          />
          <Stepper
            label="Ngày đi làm mỗi tuần"
            value={s.daysPerWeek}
            min={0}
            max={7}
            step={0.5}
            onChange={(v) => set({ daysPerWeek: v })}
            unit="ngày"
          />
          <Stepper
            label="Đi lại mỗi ngày (cả đi lẫn về)"
            value={s.commuteMinutes}
            min={0}
            max={360}
            step={5}
            onChange={(v) => set({ commuteMinutes: v })}
            unit="phút"
          />
          <MoneyField
            label="Chi phí vì đi làm mỗi tháng"
            value={s.workCosts}
            onChange={(v) => set({ workCosts: v })}
            hint="Xăng xe, gửi xe, ăn trưa ngoài... để trống nếu không rõ"
            placeholder="VD: 1,5tr"
          />
        </div>
        <div class="rate-out">
          <p class="rate-out__label">Một giờ đời bạn ≈</p>
          <p class="rate-out__value">{formatVnd(Math.round(r.rate / 100) * 100)}</p>
          <p class="rate-out__note">
            Công việc lấy của bạn khoảng <strong>{formatNumber(r.hoursPerMonth)} giờ</strong>{' '}
            mỗi tháng
            {r.commuteHoursMonth >= 1 && (
              <>
                , trong đó <strong>{formatNumber(r.commuteHoursMonth)} giờ</strong> là đường đi
              </>
            )}
            . Đây là “giá thật” của mỗi giờ — thấp hơn con số trên hợp đồng.
          </p>
        </div>
      </Panel>

      <Panel kicker="Bước 2" title="Món này tốn bao nhiêu giờ?" id="gia-item" class="gia__item">
        <div class="chips-row">
          {PRICE_PRESETS.map((p) => (
            <Chip
              key={p.name}
              active={s.item === p.name && s.price === p.price}
              onClick={() => set({ item: p.name, price: p.price })}
            >
              {p.name}
            </Chip>
          ))}
        </div>
        <div class="form-grid form-grid--2">
          <TextField
            label="Món gì?"
            value={s.item}
            onInput={(v) => set({ item: v })}
            placeholder="VD: Tai nghe"
          />
          <MoneyField label="Giá" value={s.price} onChange={(v) => set({ price: v })} />
        </div>
        <div class="cost-out" aria-live="polite">
          <p class="cost-out__value">{formatHours(hours)}</p>
          <p class="cost-out__unit">
            làm việc
            {hours >= 8 && (
              <>
                {' '}
                · khoảng{' '}
                <strong>
                  {formatNumber(span.value, 1)} {span.unit}
                </strong>
              </>
            )}
          </p>
          <DayBlocks hours={hours} />
          <p class="cost-out__legend">Mỗi ô là một ngày làm 8 tiếng.</p>
        </div>
        {hours >= 4 && (
          <div class="rule glass">
            <Icon name="clock" size={22} />
            <div>
              <p class="rule__title">Thử luật 24 giờ?</p>
              <p class="rule__text">
                Món này tốn hơn nửa ngày làm. Đợi một ngày rồi hẵng quyết: nếu khi đó vẫn muốn,
                nhiều khả năng bạn thật sự cần nó.
              </p>
            </div>
            <button type="button" class="btn btn--soft btn--sm" onClick={remind}>
              <Icon name="calendar" size={16} />
              <span class="btn__label">Nhắc tôi sau 24 giờ</span>
            </button>
          </div>
        )}
      </Panel>

      <Panel
        kicker="Bước 3"
        title="Thói quen nhỏ, con số lớn"
        id="gia-habit"
        class="gia__habit"
      >
        <div class="form-grid">
          <TextField
            label="Thói quen"
            value={s.habit.name}
            onInput={(v) => setHabit({ name: v })}
          />
          <MoneyField
            label="Mỗi lần"
            value={s.habit.price}
            onChange={(v) => setHabit({ price: v })}
          />
          <Stepper
            label="Số lần mỗi tuần"
            value={s.habit.perWeek}
            min={0}
            max={21}
            step={0.5}
            onChange={(v) => setHabit({ perWeek: v })}
            unit="lần"
          />
        </div>
        <div class="habit-out">
          <p>
            <span class="habit-out__big">{formatVndShort(habit.perYear)}</span>
            <span class="habit-out__small">
              mỗi năm · {formatHours(priceInHours(habit.perYear, r.rate))} làm việc
            </span>
          </p>
          <p>
            <span class="habit-out__big">{formatVndShort(habit.futureValue)}</span>
            <span class="habit-out__small">
              nếu mười năm gửi tiết kiệm số tiền ấy (lãi tham khảo 5%/năm)
            </span>
          </p>
        </div>
        <p class="muted">
          Không phải để bạn bỏ {s.habit.name.toLowerCase() || 'thói quen này'}. Chỉ để mỗi lần
          mua là một lần chọn, chứ không phải phản xạ.
        </p>
      </Panel>
      <Panel
        kicker="Bước 4"
        title="Những khoản âm thầm trừ tiền"
        id="gia-subs"
        class="gia__subs"
        aside={<p class="panel__aside">Giá tham khảo — sửa lại cho đúng gói bạn dùng.</p>}
      >
        <ul class="subs" role="list">
          {subs.map((x) => (
            <li class={`sub ${x.used ? '' : 'is-idle'}`} key={x.id}>
              <input
                class="sub__name"
                value={x.name}
                aria-label="Tên khoản"
                onInput={(e) => updateSub(x.id, { name: e.currentTarget.value })}
              />
              <div class="sub__price">
                <MoneyField
                  label="Giá"
                  value={x.price}
                  onChange={(v) => updateSub(x.id, { price: v })}
                />
              </div>
              <button
                type="button"
                class="sub__cycle"
                onClick={() =>
                  updateSub(x.id, { cycle: x.cycle === 'year' ? 'month' : 'year' })
                }
                aria-label={`Chu kỳ: ${x.cycle === 'year' ? 'theo năm' : 'theo tháng'} — bấm để đổi`}
              >
                /{x.cycle === 'year' ? 'năm' : 'tháng'}
              </button>
              <span class="sub__hours">
                {formatHours(priceInHours(monthlyOf(x) * 12, r.rate))}/năm
              </span>
              <Toggle
                label="Còn dùng"
                checked={x.used}
                onChange={(v) => updateSub(x.id, { used: v })}
              />
              <button
                type="button"
                class="icon-btn"
                onClick={() => removeSub(x.id)}
                aria-label={`Xoá ${x.name}`}
              >
                <Icon name="trash" size={18} />
              </button>
            </li>
          ))}
        </ul>
        <div class="chips-row">
          {SUBSCRIPTION_PRESETS.filter((p) => !subs.some((x) => x.name === p.name)).map((p) => (
            <Chip key={p.name} icon="plus" onClick={() => addSub(p)}>
              {p.name}
            </Chip>
          ))}
          <Chip icon="plus" onClick={() => addSub({})}>
            Khoản khác
          </Chip>
        </div>
        <div class="subs-sum">
          <div>
            <span class="subs-sum__label">Mỗi tháng</span>
            <span class="subs-sum__value">{formatVnd(totals.monthly)}</span>
          </div>
          <div>
            <span class="subs-sum__label">Mỗi năm</span>
            <span class="subs-sum__value">{formatVndShort(totals.yearly)}</span>
          </div>
          <div>
            <span class="subs-sum__label">Bằng</span>
            <span class="subs-sum__value">
              {formatHours(priceInHours(totals.yearly, r.rate))} làm/năm
            </span>
          </div>
        </div>
        {totals.idleYearly > 0 && (
          <p class="subs-idle">
            <Icon name="sparkle" size={18} /> Huỷ những khoản bạn đã tắt “Còn dùng” là lấy lại{' '}
            <strong>{formatVndShort(totals.idleYearly)}</strong> mỗi năm — tức{' '}
            <strong>{formatHours(priceInHours(totals.idleYearly, r.rate))}</strong> làm việc.
          </p>
        )}
      </Panel>
    </div>
  );
}

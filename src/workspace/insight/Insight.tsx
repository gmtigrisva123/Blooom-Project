/**
 * The review canvas: what Blooom makes of a note, as cards rather than chat.
 *
 * One layout serves three moments. Before a review it shows what will be
 * looked at. During one, the same cards fill in as the answer streams: the
 * sun rises with each criterion score, the verdict writes itself, the lists
 * grow. Afterwards every card is something to act on — add a step to the
 * to-do list, swap a sentence, re-check one criterion — without leaving it.
 */
import { useState } from 'preact/hooks';
import { diffWords } from '@shared/diff';
import { kindOf, LIMITS, type Criterion } from '@shared/kinds';
import { bandOf, overallScore } from '@shared/score';
import { contentHash } from '@shared/text';
import type { ApiError, EvalStage, RecordDetail, Rewrite } from '@shared/types';
import { minutesUntil, MOD, when } from '../lib/format';
import { useCountUp, useSmoothText } from '../lib/hooks';
import {
  adoptAllSteps,
  adoptStep,
  aiStatus,
  applyRewrite,
  applying,
  clearRun,
  restoreRevision,
  runs,
  startReview,
  stopReview,
  type ReviewRun
} from '../state';
import { Icon } from '../ui/Icon';
import { Kbd } from '../ui/primitives';
import { Sparkline, Sun } from './Sun';

const STAGES: { id: EvalStage; label: string }[] = [
  { id: 'reading', label: 'Đọc ghi chép của bạn' },
  { id: 'weighing', label: 'Đối chiếu với bốn tiêu chí' },
  { id: 'writing', label: 'Viết nhận xét' }
];

/** Text that writes itself while streaming and simply stands once done. */
function Typed({ text, live }: { text: string; live: boolean }) {
  const shown = useSmoothText(text, live);
  return (
    <>
      {shown}
      {live && shown.length < text.length && <span class="caret" aria-hidden="true" />}
    </>
  );
}

export function Insight({ detail }: { detail: RecordDetail }) {
  const { record, evaluation, history } = detail;
  const kind = kindOf(record.kind);
  const run = runs.value[record.id];
  const live = run && !run.error ? run : undefined;
  const liveFull = live?.request.scope === 'full' ? live : undefined;
  const recheckId = live?.request.scope === 'criterion' ? live.request.criterionId : null;
  const hash = contentHash(record.title, record.content);
  const tooShort = record.content.trim().length < LIMITS.minContentForReview;
  const status = aiStatus.value;
  const aiOff = status?.state === 'off';

  const review = () => void startReview(record.id, { scope: 'full' });

  // ---- nothing yet, and nothing running
  if (!evaluation && !live) {
    return (
      <section class="insight" aria-label="Nhận xét của Blooom">
        {run?.error && (
          <Problem error={run.error} onRetry={review} onDismiss={() => clearRun(record.id)} />
        )}
        <div class="insight__blank">
          <Sun score={null} size="lg" />
          <h2 class="insight__blank-title">Viết xong thì để Blooom đọc giúp.</h2>
          <p class="insight__blank-text">
            Blooom xem ghi chép này qua bốn điều dưới đây, chấm <em>độ sáng tỏ</em>, rồi gợi ý
            việc nên làm tiếp.
          </p>
          <ol class="insight__lens" role="list">
            {kind.criteria.map((c, i) => (
              <li key={c.id}>
                <span class="insight__lens-n mono">{i + 1}</span>
                <span>
                  <strong>{c.label}</strong>
                  <span class="insight__lens-q">{c.question}</span>
                </span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            class="btn btn--primary btn--lg btn--block"
            disabled={tooShort || aiOff}
            onClick={review}
          >
            <Icon name="sparkle" />
            Nhờ Blooom nhận xét
            {!tooShort && !aiOff && <Kbd keys={`${MOD} ↵`} />}
          </button>
          <p class="insight__hint">
            {aiOff
              ? 'Phần nhận xét bằng AI chưa được bật ở đây. Bạn vẫn viết và lưu ghi chép bình thường.'
              : tooShort
                ? 'Viết thêm vài câu nữa để Blooom có đủ ý mà đọc.'
                : status?.state === 'paused'
                  ? `AI đang tạm nghỉ${status.retryAt ? `, khoảng ${minutesUntil(status.retryAt)} phút nữa sẽ trở lại` : ''}. Bạn vẫn có thể thử.`
                  : 'Mất chừng mười giây. Khi bạn bấm, nội dung ghi chép được gửi tới dịch vụ AI để đọc; ghi chép của bạn không bị thay đổi.'}
          </p>
        </div>
      </section>
    );
  }

  // ---- the model the cards draw from: live partial data, or the saved review
  const partial = liveFull?.partial;
  const rows = kind.criteria.map((criterion) => {
    const saved = evaluation?.criteria.find((c) => c.id === criterion.id);
    if (liveFull) {
      const arriving = partial?.criteria.find((c) => c.id === criterion.id);
      return {
        criterion,
        score: arriving?.score ?? null,
        note: arriving?.note ?? '',
        outdated: false,
        busy: !arriving || arriving.score === null,
        streaming: true,
        autoOpen: false
      };
    }
    if (recheckId === criterion.id) {
      const arriving = live?.partial?.criteria[0];
      return {
        criterion,
        score: arriving?.score ?? saved?.score ?? null,
        note: arriving?.note || '',
        outdated: false,
        busy: !arriving?.note,
        streaming: true,
        autoOpen: true
      };
    }
    return {
      criterion,
      score: saved?.score ?? null,
      note: saved?.note ?? '',
      outdated: saved ? saved.hash !== hash : false,
      busy: false,
      streaming: false,
      autoOpen: false
    };
  });

  const arrived = rows.flatMap((r) => (r.score === null ? [] : [r.score]));
  const score = liveFull
    ? arrived.length
      ? overallScore(arrived)
      : null
    : (evaluation?.score ?? null);
  const stale = !live && evaluation ? evaluation.contentHash !== hash : false;
  const previous = history.length >= 2 ? history[history.length - 2]!.score : null;
  const delta = !live && evaluation && previous !== null ? evaluation.score - previous : null;

  const summary = liveFull ? (partial?.summary ?? '') : (evaluation?.summary ?? '');
  const strengths = liveFull ? (partial?.strengths ?? []) : (evaluation?.strengths ?? []);
  const gaps = liveFull ? (partial?.gaps ?? []) : (evaluation?.gaps ?? []);

  return (
    <section
      class={`insight ${live ? 'is-live' : ''}`}
      aria-label="Nhận xét của Blooom"
      aria-busy={Boolean(live)}
    >
      {run?.error && (
        <Problem
          error={run.error}
          onRetry={() => void startReview(record.id, run.request)}
          onDismiss={() => clearRun(record.id)}
        />
      )}

      <Verdict
        score={score}
        thinking={Boolean(liveFull)}
        delta={delta}
        history={liveFull ? [] : history}
      />

      {liveFull && <Progress run={liveFull} onStop={() => stopReview(record.id)} />}

      {stale && (
        <div class="insight__stale">
          <Icon name="info" />
          <span>Bạn đã sửa ghi chép sau lần nhận xét này.</span>
          <button
            type="button"
            class="btn btn--sm btn--dawn"
            onClick={review}
            disabled={tooShort}
          >
            <Icon name="refresh" size={14} />
            Nhận xét lại
          </button>
        </div>
      )}

      {summary && (
        <div class="insight__block insight__summary">
          <h3 class="label">Nhận xét cốt lõi</h3>
          <p class="insight__verdict-text">
            <Typed text={summary} live={Boolean(liveFull)} />
          </p>
        </div>
      )}

      <div class="insight__block">
        <h3 class="label">Bốn điều Blooom đã xem</h3>
        <ul class="criteria" role="list">
          {rows.map((row) => (
            <CriterionRow
              key={row.criterion.id}
              {...row}
              canRecheck={!live && Boolean(evaluation) && !tooShort}
              onRecheck={() =>
                void startReview(record.id, {
                  scope: 'criterion',
                  criterionId: row.criterion.id
                })
              }
            />
          ))}
        </ul>
      </div>

      {(strengths.length > 0 || gaps.length > 0) && (
        <div class="insight__pair">
          <Points
            title="Điểm sáng"
            tone="ok"
            icon="check"
            items={strengths}
            live={Boolean(liveFull)}
          />
          <Points
            title="Điểm nghẽn"
            tone="warn"
            icon="alert"
            items={gaps}
            live={Boolean(liveFull)}
          />
        </div>
      )}

      {liveFull
        ? (partial?.nextSteps.length ?? 0) > 0 && (
            <div class="insight__block">
              <h3 class="label">Việc nên làm tiếp</h3>
              <ul class="steps" role="list">
                {partial!.nextSteps.map((text, i) => (
                  <li class="steps__item" key={i}>
                    <span class="steps__n mono">{i + 1}</span>
                    <span class="steps__text">
                      <Typed text={text} live />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )
        : evaluation &&
          evaluation.nextSteps.length > 0 && (
            <div class="insight__block">
              <div class="insight__block-head">
                <h3 class="label">Việc nên làm tiếp</h3>
                {evaluation.nextSteps.some((s) => !s.taskId) && (
                  <button
                    type="button"
                    class="btn btn--sm btn--ghost"
                    onClick={() => void adoptAllSteps(record.id)}
                  >
                    <Icon name="plus" size={14} />
                    Thêm tất cả
                  </button>
                )}
              </div>
              <ul class="steps" role="list">
                {evaluation.nextSteps.map((step, i) => (
                  <li class={`steps__item ${step.taskId ? 'is-added' : ''}`} key={step.id}>
                    <span class="steps__n mono">{i + 1}</span>
                    <span class="steps__text">{step.text}</span>
                    {step.taskId ? (
                      <span class="steps__added">
                        <Icon name="check" size={14} />
                        Đã thêm
                      </span>
                    ) : (
                      <button
                        type="button"
                        class="btn btn--sm"
                        onClick={() => void adoptStep(record.id, step.id)}
                        data-tip="Thêm vào việc cần làm của ghi chép này"
                        data-tip-side="left"
                      >
                        <Icon name="plus" size={14} />
                        Thêm
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

      {liveFull
        ? (partial?.rewrites.length ?? 0) > 0 && (
            <div class="insight__block">
              <h3 class="label">Gợi ý viết lại</h3>
              {partial!.rewrites.map((r, i) => (
                <div class="rewrite" key={i}>
                  <p class="rewrite__diff">
                    <del>{r.before}</del>{' '}
                    <ins>
                      <Typed text={r.after} live />
                    </ins>
                  </p>
                </div>
              ))}
            </div>
          )
        : evaluation &&
          evaluation.rewrites.length > 0 && (
            <div class="insight__block">
              <h3 class="label">Gợi ý viết lại</h3>
              {evaluation.rewrites.map((rewrite) => (
                <RewriteCard
                  key={rewrite.id}
                  rewrite={rewrite}
                  stillThere={
                    Boolean(rewrite.appliedAt) || record.content.includes(rewrite.before)
                  }
                  onApply={() => void applyRewrite(record.id, rewrite.id)}
                  onUndo={() =>
                    rewrite.revisionId && void restoreRevision(record.id, rewrite.revisionId)
                  }
                />
              ))}
            </div>
          )}

      {!live && evaluation && (
        <footer class="insight__foot">
          <span>Nhận xét {when(evaluation.createdAt)}. Do AI viết, chỉ để bạn tham khảo.</span>
          {!stale && (
            <button
              type="button"
              class="btn btn--sm btn--ghost"
              onClick={review}
              disabled={tooShort}
            >
              <Icon name="refresh" size={14} />
              Nhận xét lại
            </button>
          )}
        </footer>
      )}
    </section>
  );
}

function Verdict({
  score,
  thinking,
  delta,
  history
}: {
  score: number | null;
  thinking: boolean;
  delta: number | null;
  history: RecordDetail['history'];
}) {
  const shown = useCountUp(score ?? 0);
  const band = score === null ? null : bandOf(score);
  return (
    <div class="verdict card" data-band={band?.id ?? 'none'}>
      <div class="verdict__glow" aria-hidden="true" />
      <Sun score={score} thinking={thinking && score === null} />
      <div class="verdict__read">
        <p class="label">Độ sáng tỏ</p>
        <p class="verdict__score">
          {score === null ? (
            <span class="verdict__dash" aria-label="đang chấm">
              ··
            </span>
          ) : (
            <span class="num">{shown}</span>
          )}
          <span class="verdict__max mono">/100</span>
        </p>
        <p class="verdict__band">
          {band ? band.label : 'Đang xem…'}
          {delta !== null && delta !== 0 && (
            <span class={`verdict__delta ${delta > 0 ? 'is-up' : 'is-down'}`}>
              <Icon name="arrowUp" size={12} />
              <span class="num">{Math.abs(delta)}</span>
              <span class="sr-only">
                {delta > 0 ? 'điểm, tăng' : 'điểm, giảm'} so với lần trước
              </span>
            </span>
          )}
        </p>
        {band && !thinking && <p class="verdict__meaning">{band.meaning}</p>}
      </div>
      {history.length >= 2 && (
        <div
          class="verdict__trend"
          data-tip={`${history.length} lần nhận xét, mới nhất bên phải`}
          data-tip-side="left"
        >
          <Sparkline points={history} width={84} height={28} />
        </div>
      )}
    </div>
  );
}

function Progress({ run, onStop }: { run: ReviewRun; onStop: () => void }) {
  const at = STAGES.findIndex((s) => s.id === run.stage);
  return (
    <div class="progress" role="status" aria-live="polite">
      <ol class="progress__steps" role="list">
        {STAGES.map((stage, i) => (
          <li
            key={stage.id}
            class={`progress__step ${i < at ? 'is-done' : i === at ? 'is-now' : ''}`}
            aria-current={i === at ? 'step' : undefined}
          >
            <span class="progress__mark" aria-hidden="true">
              {i < at ? <Icon name="check" size={12} /> : <i />}
            </span>
            {stage.label}
          </li>
        ))}
      </ol>
      <button type="button" class="btn btn--sm btn--ghost progress__stop" onClick={onStop}>
        <Icon name="stop" size={14} />
        Dừng
      </button>
      {run.waiting !== null && (
        <p class="progress__wait">
          AI đang đông người dùng. Blooom tự thử lại sau {run.waiting} giây, bạn không cần làm
          gì.
        </p>
      )}
    </div>
  );
}

function CriterionRow({
  criterion,
  score,
  note,
  outdated,
  busy,
  streaming,
  autoOpen,
  canRecheck,
  onRecheck
}: {
  criterion: Criterion;
  score: number | null;
  note: string;
  outdated: boolean;
  busy: boolean;
  streaming: boolean;
  /** Open without being asked, to show a re-check arriving. */
  autoOpen: boolean;
  canRecheck: boolean;
  onRecheck: () => void;
}) {
  const [open, setOpen] = useState(false);
  const shown = useCountUp(score ?? 0, 500);
  const expanded = open || autoOpen;
  const band = score === null ? 'none' : bandOf(score).id;
  return (
    <li
      class={`criterion ${busy ? 'is-busy' : ''} ${outdated ? 'is-outdated' : ''}`}
      data-band={band}
    >
      <button
        type="button"
        class="criterion__head"
        aria-expanded={expanded}
        onClick={() => setOpen((v) => !v)}
        disabled={score === null && !note}
      >
        <span class="criterion__label">{criterion.label}</span>
        <span class="criterion__bar" aria-hidden="true">
          <span
            class="criterion__fill"
            style={{ transform: `scaleX(${(score ?? 0) / 100})` }}
          />
        </span>
        <span class="criterion__score num">{score === null ? '··' : shown}</span>
        <Icon name="chevronDown" size={14} class="criterion__chev" />
      </button>
      {expanded && (
        <div class="criterion__body">
          <p class="criterion__q">{criterion.question}</p>
          {note && (
            <p class="criterion__note">
              <Typed text={note} live={streaming} />
            </p>
          )}
          {outdated && <p class="criterion__old">Điểm này chưa tính phần bạn vừa sửa.</p>}
          {canRecheck && (
            <button type="button" class="btn btn--sm btn--dawn" onClick={onRecheck}>
              <Icon name="refresh" size={14} />
              Xem lại riêng điều này
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function Points({
  title,
  tone,
  icon,
  items,
  live
}: {
  title: string;
  tone: 'ok' | 'warn';
  icon: 'check' | 'alert';
  items: string[];
  live: boolean;
}) {
  return (
    <div class={`points points--${tone} card`}>
      <h3 class="label">{title}</h3>
      {items.length === 0 ? (
        <span class="skel" style={{ width: '70%', height: '12px' }} />
      ) : (
        <ul role="list">
          {items.map((item, i) => (
            <li key={i}>
              <Icon name={icon} size={14} />
              <span>
                <Typed text={item} live={live} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RewriteCard({
  rewrite,
  stillThere,
  onApply,
  onUndo
}: {
  rewrite: Rewrite;
  stillThere: boolean;
  onApply: () => void;
  onUndo: () => void;
}) {
  const [sideBySide, setSideBySide] = useState(false);
  const applied = Boolean(rewrite.appliedAt);
  const busy = applying.value === rewrite.id;
  return (
    <div class={`rewrite card ${applied ? 'is-applied' : ''}`}>
      {sideBySide ? (
        <div class="rewrite__sides">
          <div>
            <span class="label">Trước</span>
            <p>{rewrite.before}</p>
          </div>
          <div>
            <span class="label">Sau</span>
            <p>{rewrite.after}</p>
          </div>
        </div>
      ) : (
        <p class="rewrite__diff">
          {diffWords(rewrite.before, rewrite.after).map((part, i) =>
            part.op === 'same' ? (
              <span key={i}>{part.text}</span>
            ) : part.op === 'del' ? (
              <del key={i}>{part.text}</del>
            ) : (
              <ins key={i}>{part.text}</ins>
            )
          )}
        </p>
      )}
      {rewrite.reason && <p class="rewrite__why">{rewrite.reason}</p>}
      <div class="rewrite__actions">
        {applied ? (
          <>
            <span class="rewrite__done">
              <Icon name="check" size={14} />
              Đã thay vào ghi chép
            </span>
            {rewrite.revisionId && (
              <button type="button" class="btn btn--sm btn--ghost" onClick={onUndo}>
                <Icon name="undo" size={14} />
                Hoàn tác
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              class="btn btn--sm btn--primary"
              onClick={onApply}
              disabled={!stillThere || busy}
            >
              {busy ? <span class="spinner" /> : <Icon name="check" size={14} />}
              Áp dụng ngay
            </button>
            <button
              type="button"
              class="btn btn--sm btn--ghost"
              aria-pressed={sideBySide}
              onClick={() => setSideBySide((v) => !v)}
            >
              <Icon name="compare" size={14} />
              {sideBySide ? 'Xem gộp' : 'So sánh trước / sau'}
            </button>
            {!stillThere && <span class="rewrite__gone">Câu này bạn đã sửa khác đi rồi.</span>}
          </>
        )}
      </div>
    </div>
  );
}

function Problem({
  error,
  onRetry,
  onDismiss
}: {
  error: ApiError;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  const canRetry = error.code !== 'ai_off' && error.code !== 'too_short';
  return (
    <div class="problem card" role="alert">
      <Icon
        name={error.code === 'ai_paused' || error.code === 'ai_limit' ? 'clock' : 'alert'}
        size={18}
      />
      <div class="problem__text">
        <p>{error.message}</p>
        {error.retryAt && (
          <p class="problem__when">
            Thử lại sau khoảng {minutesUntil(error.retryAt)} phút nữa.
          </p>
        )}
      </div>
      <div class="problem__actions">
        {canRetry && (
          <button type="button" class="btn btn--sm" onClick={onRetry}>
            <Icon name="refresh" size={14} />
            Thử lại
          </button>
        )}
        <button
          type="button"
          class="icon-btn"
          onClick={onDismiss}
          aria-label="Ẩn thông báo này"
        >
          <Icon name="close" size={14} />
        </button>
      </div>
    </div>
  );
}

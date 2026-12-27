import {
  BookOpenIcon,
  CalendarIcon,
  ClockIcon,
  LayersIcon,
  LoaderIcon,
  PauseIcon,
  PlayIcon,
  StopIcon,
  TargetIcon,
  TrendingUpIcon,
} from '../../../components/Icons.jsx';
import { usePlanAudio } from '../../../hooks/usePlanAudio.js';
import { getPlanLanguageCode } from '../../../utils/planLanguage.js';

function formatMinutes(minutes) {
  const value = Number(minutes) || 0;
  if (value < 60) return `${value}m`;
  const h = Math.floor(value / 60);
  const m = value % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function AgentPlanCard({ plan, model }) {
  const languageCode = getPlanLanguageCode(plan);
  const {
    status: audioStatus,
    error: audioError,
    audioReady,
    togglePlayback,
    stop,
    replay,
  } = usePlanAudio(plan, languageCode);
  const uniqueDays = new Set(plan.tasks.map((t) => t.day)).size;
  const totalMinutes = plan.tasks.reduce(
    (sum, task) => sum + (Number(task.estimatedMinutes) || 0),
    0,
  );
  const avgDailyMinutes = uniqueDays > 0 ? Math.round(totalMinutes / uniqueDays) : totalMinutes;
  const highPriorityCount = plan.tasks.filter((t) => t.priority === 'high').length;

  return (
    <div className="w-full rounded-2xl border border-border-subtle bg-surface p-4 shadow-2xs sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-mint-soft text-primary-deep">
            <BookOpenIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold leading-snug text-ink">{plan.planTitle}</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
              {plan.goalSummary}
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-peach-soft px-3 py-1.5 text-xs font-semibold text-[#c15b2d]">
          <CalendarIcon className="h-3.5 w-3.5" />
          <span>{uniqueDays} {uniqueDays === 1 ? 'Day' : 'Days'} Plan</span>
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={togglePlayback}
          disabled={audioStatus === 'loading'}
          aria-label={
            audioStatus === 'playing'
              ? 'Pause plan audio'
              : audioStatus === 'paused'
                ? 'Resume plan audio'
                : 'Listen to plan'
          }
          className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-mint-soft bg-mint-pale px-3 py-2 text-xs font-semibold text-primary-deep transition-colors hover:bg-mint-soft disabled:cursor-wait disabled:opacity-70"
        >
          {audioStatus === 'loading' ? (
            <LoaderIcon className="h-4 w-4 animate-spin" />
          ) : audioStatus === 'playing' ? (
            <PauseIcon className="h-4 w-4" />
          ) : (
            <PlayIcon className="h-4 w-4" />
          )}
          {audioStatus === 'loading'
            ? 'Generating audio…'
            : audioStatus === 'playing'
              ? 'Pause'
              : audioStatus === 'paused'
                ? 'Resume'
                : audioReady
                  ? 'Listen again'
                  : 'Listen'}
        </button>
        {audioReady && audioStatus !== 'playing' && (
          <button
            type="button"
            onClick={replay}
            className="rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:bg-canvas"
          >
            Replay
          </button>
        )}
        {audioReady && audioStatus !== 'stopped' && (
          <button
            type="button"
            onClick={stop}
            aria-label="Stop plan audio"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:bg-canvas"
          >
            <StopIcon className="h-3.5 w-3.5" />
            Stop
          </button>
        )}
        <span className="text-[11px] text-ink-muted">{languageCode}</span>
      </div>
      {audioError && (
        <p className="mt-2 text-xs text-[#a13b24]" role="alert">{audioError}</p>
      )}

      {/* Summary metric chips matching approved reference */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <div className="flex items-center gap-2 rounded-xl bg-peach-soft/75 px-2.5 py-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-amber-warm">
            <ClockIcon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold tabular-nums text-ink">
              {formatMinutes(avgDailyMinutes)} / day
            </p>
            <p className="truncate text-[10px] text-ink-secondary">Daily avg</p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-lavender/80 px-2.5 py-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#5b4bc4]">
            <LayersIcon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold tabular-nums text-ink">
              {plan.tasks.length} Tasks
            </p>
            <p className="truncate text-[10px] text-ink-secondary">
              {highPriorityCount} high priority
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-mint-pale px-2.5 py-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-primary">
            <TargetIcon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold tabular-nums text-ink">
              {formatMinutes(totalMinutes)}
            </p>
            <p className="truncate text-[10px] text-ink-secondary">Total time</p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-blue-pale px-2.5 py-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#3b579c]">
            <TrendingUpIcon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-ink">
              {plan.deadline || 'Flexible'}
            </p>
            <p className="truncate text-[10px] text-ink-secondary">
              {model || 'sarvam-105b'}
            </p>
          </div>
        </div>
      </div>

      {/* Day-by-day vertical timeline */}
      <div className="mt-5">
        <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink">
          Action Plan
        </h4>

        <div className="relative space-y-3 pl-5">
          {/* Vertical amber timeline line */}
          <div
            className="absolute bottom-3 left-[6px] top-3 w-[2px] rounded-full bg-amber-warm/60"
            aria-hidden="true"
          />

          {plan.tasks.map((task, index) => (
            <div
              key={`${task.day}-${task.title}-${index}`}
              className="relative flex items-start justify-between gap-3 rounded-xl border border-border-subtle/80 bg-canvas/70 px-3.5 py-3 transition-colors hover:border-border-strong"
            >
              {/* Timeline node dot */}
              <span
                className="absolute -left-[20px] top-4 h-3.5 w-3.5 rounded-full border-2 border-amber-warm bg-surface"
                aria-hidden="true"
              />

              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <span className="mt-0.5 shrink-0 rounded-lg bg-mint-soft px-2 py-0.5 text-[11px] font-bold tabular-nums text-primary-deep">
                  Day {task.day}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink sm:text-[13px]">{task.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                    {task.description}
                  </p>
                </div>
              </div>

              <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-medium tabular-nums text-ink-secondary">
                <ClockIcon className="h-3.5 w-3.5 text-ink-muted" />
                <span>{formatMinutes(task.estimatedMinutes)}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Next action & encouragement */}
      <div className="mt-4 rounded-xl border border-mint-soft bg-mint-pale px-3.5 py-3">
        <p className="text-[11px] font-bold uppercase tracking-wide text-primary-deep">
          Next action
        </p>
        <p className="mt-1 text-xs leading-relaxed text-ink">{plan.nextAction}</p>
      </div>

      <p className="mt-3 text-[11px] italic text-ink-secondary">{plan.encouragement}</p>
    </div>
  );
}

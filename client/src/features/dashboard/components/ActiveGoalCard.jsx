import { CalendarIcon, TargetIcon } from '../../../components/Icons.jsx';

export function ActiveGoalCard({ goal, completedCount, totalCount, progressPercent }) {
  return (
    <section
      aria-labelledby="active-goal-heading"
      className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
            <TargetIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-accent">
                Active Goal
              </span>
              <span className="rounded-md border border-border-subtle bg-surface-elevated px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                {goal.category}
              </span>
              <span className="rounded-md border border-border-subtle px-2 py-0.5 text-[11px] text-ink-muted">
                Demo data
              </span>
            </div>
            <h2
              id="active-goal-heading"
              className="mt-1 text-lg font-semibold text-ink sm:text-xl"
            >
              {goal.title}
            </h2>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs text-ink-secondary">
          <CalendarIcon className="h-3.5 w-3.5 text-ink-muted" />
          <span>Due {goal.deadline}</span>
        </div>
      </div>

      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-secondary">
        {goal.description}
      </p>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-ink-secondary">
            Overall progress ({completedCount} of {totalCount} tasks completed)
          </span>
          <span className="font-semibold tabular-nums text-ink">{progressPercent}%</span>
        </div>
        <div
          className="h-2.5 w-full overflow-hidden rounded-full bg-surface-elevated"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Active goal progress"
        >
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </section>
  );
}

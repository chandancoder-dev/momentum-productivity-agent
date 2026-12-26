import { CalendarIcon, TargetIcon } from "../../../components/Icons.jsx";
import { StackedBooksIllustration } from "../../../components/Illustrations.jsx";

export function ActiveGoalCard({
  goal,
  completedCount,
  totalCount,
  progressPercent,
}) {
  return (
    <section
      aria-labelledby="active-goal-heading"
      className="relative overflow-hidden rounded-2xl border border-lavender bg-linear-to-br from-lavender via-[#f6f4ff] to-blue-pale p-5 shadow-2xs"
    >
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 pr-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5b4bc4]">
            <TargetIcon className="h-4 w-4" />
            <span>Active Goal</span>
          </div>
          <h2
            id="active-goal-heading"
            className="mt-1.5 text-base font-bold leading-snug text-ink"
          >
            {goal.title}
          </h2>
        </div>

        <StackedBooksIllustration className="h-16 w-20 shrink-0" />
      </div>

      <div className="relative z-10 mt-3 flex items-center gap-3">
        <div
          className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/85"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Active goal progress"
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <span className="text-sm font-bold tabular-nums text-ink">
          {progressPercent}%
        </span>
      </div>

      <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <CalendarIcon className="h-3.5 w-3.5 text-ink-secondary" />
          <span>{goal.daysLeftLabel || `Due ${goal.deadline}`}</span>
        </span>
        <span className="tabular-nums text-ink-muted">
          {completedCount}/{totalCount} tasks · Demo
        </span>
      </div>
    </section>
  );
}

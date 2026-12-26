import { CalendarIcon, TargetIcon } from '../../../components/Icons.jsx';
import { StackedBooksIllustration } from '../../../components/Illustrations.jsx';

function formatDeadline(deadline) {
  if (!deadline) return 'No deadline set';
  const date = new Date(`${String(deadline).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return 'Deadline unavailable';
  return `Due ${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

export function ActiveGoalCard({
  goal,
  goals = [],
  onSelectGoal,
  completedCount = 0,
  totalCount = 0,
  progressPercent = 0,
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
            <span>{goal ? 'Active Goal' : 'Your Goals'}</span>
          </div>
          <h2 id="active-goal-heading" className="mt-1.5 text-base font-bold leading-snug text-ink">
            {goal?.title || 'No goals yet'}
          </h2>
          {goals.length > 1 && (
            <label className="mt-2 block max-w-full">
              <span className="sr-only">Choose a saved goal</span>
              <select
                value={goal?._id || ''}
                onChange={(event) => onSelectGoal?.(event.target.value)}
                className="max-w-full rounded-lg border border-lavender bg-white/80 px-2 py-1 text-xs text-ink"
              >
                {goals.map((item) => (
                  <option key={item._id} value={item._id}>{item.title}</option>
                ))}
              </select>
            </label>
          )}
        </div>
        <StackedBooksIllustration className="h-16 w-20 shrink-0" />
      </div>

      {goal ? (
        <>
          {goal.description && <p className="relative z-10 mt-2 text-xs leading-relaxed text-ink-secondary">{goal.description}</p>}
          <div className="relative z-10 mt-3 flex items-center gap-3">
            <div
              className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/85"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Active goal progress"
            >
              <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${progressPercent}%` }} />
            </div>
            <span className="text-sm font-bold tabular-nums text-ink">{progressPercent}%</span>
          </div>
          <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CalendarIcon className="h-3.5 w-3.5 text-ink-secondary" />
              <span>{formatDeadline(goal.deadline)}</span>
            </span>
            <span className="tabular-nums text-ink-muted">{completedCount}/{totalCount} tasks</span>
          </div>
        </>
      ) : (
        <p className="relative z-10 mt-3 text-xs leading-relaxed text-ink-secondary">
          Create a goal with Momentum AI and it will appear here with its saved tasks.
        </p>
      )}
    </section>
  );
}

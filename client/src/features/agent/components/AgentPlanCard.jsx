import {
  CalendarIcon,
  ClockIcon,
  SparklesIcon,
  TargetIcon,
} from '../../../components/Icons.jsx';

const PRIORITY_BADGE = {
  high: 'border-rose-500/25 bg-rose-500/10 text-rose-300',
  medium: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
  low: 'border-slate-500/25 bg-slate-500/15 text-slate-300',
};

export function AgentPlanCard({ plan, model }) {
  const totalMinutes = plan.tasks.reduce(
    (sum, task) => sum + (Number(task.estimatedMinutes) || 0),
    0,
  );

  return (
    <div className="w-full space-y-3 rounded-xl border border-accent/30 bg-surface p-3.5 text-left">
      {/* AI attribution & header */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md border border-accent/30 bg-accent/15 px-2 py-0.5 text-[10px] font-medium text-sky-200">
            <SparklesIcon className="h-3 w-3 text-accent" />
            <span>AI-generated · {model || 'sarvam-105b'}</span>
          </span>
          {plan.deadline && (
            <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
              <CalendarIcon className="h-3 w-3" />
              <span>Due {plan.deadline}</span>
            </span>
          )}
        </div>

        <h3 className="text-sm font-semibold leading-snug text-ink">{plan.planTitle}</h3>
        <p className="text-xs leading-relaxed text-ink-secondary">{plan.goalSummary}</p>
      </div>

      {/* Tasks */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-ink-muted">
          <span className="font-medium uppercase tracking-wider">Action plan</span>
          <span className="tabular-nums">
            {plan.tasks.length} tasks · {totalMinutes} min total
          </span>
        </div>

        <ul className="space-y-2">
          {plan.tasks.map((task, index) => {
            const priorityClass = PRIORITY_BADGE[task.priority] || PRIORITY_BADGE.medium;
            return (
              <li
                key={`${task.day}-${task.title}-${index}`}
                className="rounded-lg border border-border-subtle bg-canvas/55 px-3 py-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-accent">
                      Day {task.day}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0 text-[10px] font-medium capitalize ${priorityClass}`}
                    >
                      {task.priority}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] tabular-nums text-ink-muted">
                    <ClockIcon className="h-3 w-3" />
                    <span>{task.estimatedMinutes}m</span>
                  </span>
                </div>

                <p className="mt-1.5 text-xs font-medium text-ink">{task.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                  {task.description}
                </p>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Next action */}
      <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
          <TargetIcon className="h-3.5 w-3.5" />
          <span>Next action</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-emerald-100">{plan.nextAction}</p>
      </div>

      {/* Encouragement */}
      <p className="border-t border-border-subtle/70 pt-2 text-[11px] italic text-ink-secondary">
        {plan.encouragement}
      </p>
    </div>
  );
}

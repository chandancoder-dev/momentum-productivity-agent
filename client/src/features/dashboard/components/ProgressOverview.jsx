import {
  CheckSquareIcon,
  ClockIcon,
  TargetIcon,
  TimerIcon,
} from '../../../components/Icons.jsx';

export function ProgressOverview({
  completedCount,
  pendingCount,
  totalCount,
  focusMinutes,
  goalProgressPercent,
}) {
  const metrics = [
    {
      id: 'completed',
      label: 'Completed tasks',
      value: `${completedCount}`,
      subtext: `of ${totalCount} total tasks`,
      icon: CheckSquareIcon,
      accentClass: 'text-emerald-400 bg-emerald-500/10',
    },
    {
      id: 'pending',
      label: 'Pending tasks',
      value: `${pendingCount}`,
      subtext: pendingCount === 1 ? 'task remaining' : 'tasks remaining',
      icon: ClockIcon,
      accentClass: 'text-amber-400 bg-amber-500/10',
    },
    {
      id: 'focus-time',
      label: 'Focus time',
      value: `${focusMinutes}m`,
      subtext: 'includes live timer',
      icon: TimerIcon,
      accentClass: 'text-accent bg-accent/10',
    },
    {
      id: 'goal-progress',
      label: 'Goal progress',
      value: `${goalProgressPercent}%`,
      subtext: 'derived from tasks',
      icon: TargetIcon,
      accentClass: 'text-sky-400 bg-sky-500/10',
    },
  ];

  return (
    <section aria-labelledby="progress-overview-heading">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="progress-overview-heading" className="text-sm font-semibold text-ink">
          Progress Overview
        </h2>
        <span className="text-xs text-ink-muted">Live from workspace state</span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.id}
              className="rounded-xl border border-border-subtle bg-surface p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-secondary">{metric.label}</span>
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${metric.accentClass}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2.5 text-2xl font-semibold tabular-nums text-ink">
                {metric.value}
              </div>
              <p className="mt-0.5 text-[11px] text-ink-muted">{metric.subtext}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

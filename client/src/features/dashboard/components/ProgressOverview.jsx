import { BarChartIcon } from '../../../components/Icons.jsx';

export function ProgressOverview({
  completedCount,
  pendingCount,
  totalCount,
  focusMinutes,
  goalProgressPercent,
}) {
  const bars = [
    { label: 'Done', value: totalCount ? Math.round((completedCount / totalCount) * 100) : 0, color: '#078B65' },
    { label: 'Left', value: totalCount ? Math.round((pendingCount / totalCount) * 100) : 0, color: '#FF704F' },
    { label: 'Focus', value: Math.min(100, Math.round((focusMinutes / 180) * 100)), color: '#6E62E5' },
    { label: 'Goal', value: goalProgressPercent, color: '#086747' },
  ];

  return (
    <section
      aria-labelledby="progress-overview-heading"
      className="card-soft rounded-2xl p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <BarChartIcon className="h-4 w-4 text-primary" />
          <h2 id="progress-overview-heading" className="text-sm font-bold text-ink">
            Progress Overview
          </h2>
        </div>
        <span className="text-[11px] font-medium text-ink-muted">Live stats</span>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-mint-pale px-3 py-2.5">
          <p className="text-[11px] font-medium text-ink-secondary">Completed</p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-primary-deep">
            {completedCount}
            <span className="ml-1 text-xs font-medium text-ink-secondary">/ {totalCount}</span>
          </p>
        </div>
        <div className="rounded-xl bg-peach-soft px-3 py-2.5">
          <p className="text-[11px] font-medium text-ink-secondary">Pending</p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-ink">{pendingCount}</p>
        </div>
      </div>

      <div className="mt-4 flex h-24 items-end justify-between gap-3 rounded-xl border border-border-subtle bg-canvas px-4 pb-2.5 pt-3">
        {bars.map((bar) => (
          <div key={bar.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <div className="flex w-full flex-1 items-end justify-center">
              <div
                className="w-full max-w-[30px] rounded-t-md transition-all duration-300"
                style={{
                  height: `${Math.max(8, bar.value)}%`,
                  backgroundColor: bar.color,
                }}
                title={`${bar.label}: ${bar.value}%`}
              />
            </div>
            <span className="text-[10px] font-medium text-ink-secondary">{bar.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

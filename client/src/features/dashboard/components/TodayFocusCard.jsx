import { TimerIcon } from '../../../components/Icons.jsx';

function formatHoursMinutes(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function TodayFocusCard({ focusMinutes, targetMinutes = 180 }) {
  const percent = Math.min(100, Math.round((focusMinutes / targetMinutes) * 100));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - percent / 100);

  return (
    <section
      aria-labelledby="today-focus-heading"
      className="card-soft rounded-2xl p-5"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary-deep">
            <TimerIcon className="h-4 w-4 text-primary" />
            <h2 id="today-focus-heading">Today&apos;s Focus</h2>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-ink sm:text-[28px]">
            {formatHoursMinutes(focusMinutes)}
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Focus target: {formatHoursMinutes(targetMinutes)}
          </p>
        </div>

        {/* Circular SVG progress indicator */}
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
          <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke="#E8E9EE"
              strokeWidth="7.5"
            />
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke="#078B65"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-300"
            />
          </svg>
          <span className="absolute text-base font-bold tabular-nums text-primary-deep">
            {percent}%
          </span>
        </div>
      </div>
    </section>
  );
}

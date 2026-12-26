import { PauseIcon, PlayIcon, RotateCcwIcon, TimerIcon } from '../../../components/Icons.jsx';
import { FOCUS_PRESETS } from '../../workspace/data/demoData.js';

const STATUS_LABELS = {
  idle: 'Ready to focus',
  running: 'Session active',
  paused: 'Paused',
  completed: 'Session complete',
};

export function FocusTimer({ timer }) {
  const {
    durationMinutes,
    formattedTime,
    progress,
    status,
    completedSessions,
    start,
    pause,
    resume,
    reset,
    selectDuration,
  } = timer;

  const progressPercent = Math.round(progress * 100);

  return (
    <section
      aria-labelledby="focus-session-heading"
      className="card-soft rounded-2xl p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="focus-session-heading" className="text-sm font-bold text-ink">
            Focus Timer
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">{STATUS_LABELS[status]}</p>
        </div>
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-mint-soft text-primary-deep">
          <TimerIcon className="h-4 w-4" />
        </span>
      </div>

      {/* Duration presets */}
      <div className="mt-3.5 grid grid-cols-3 gap-2" role="group" aria-label="Focus duration presets">
        {FOCUS_PRESETS.map((minutes) => {
          const isActive = durationMinutes === minutes;
          return (
            <button
              key={minutes}
              type="button"
              onClick={() => selectDuration(minutes)}
              className={`rounded-lg border px-2 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                isActive
                  ? 'border-primary/30 bg-mint-soft text-primary-deep'
                  : 'border-border-subtle bg-surface-subtle/60 text-ink-secondary hover:border-border-strong hover:text-ink'
              }`}
            >
              {minutes}m
            </button>
          );
        })}
      </div>

      {/* Countdown readout */}
      <div className="my-4 flex flex-col items-center justify-center rounded-xl border border-border-subtle bg-canvas px-4 py-4">
        <div className="text-4xl font-bold tracking-tight tabular-nums text-ink">
          {formattedTime}
        </div>
        <div className="mt-3 h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-border-subtle">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        {status === 'idle' || status === 'completed' ? (
          <button
            type="button"
            onClick={start}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-deep"
          >
            <PlayIcon className="h-3.5 w-3.5" />
            <span>{status === 'completed' ? 'Start again' : 'Start focus'}</span>
          </button>
        ) : status === 'running' ? (
          <button
            type="button"
            onClick={pause}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-deep"
          >
            <PauseIcon className="h-3.5 w-3.5" />
            <span>Pause</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={resume}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-deep"
          >
            <PlayIcon className="h-3.5 w-3.5" />
            <span>Resume</span>
          </button>
        )}

        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center justify-center rounded-xl border border-border-subtle bg-surface px-3 py-2 text-ink-secondary transition-colors hover:border-border-strong hover:bg-surface-subtle hover:text-ink"
          aria-label="Reset focus timer"
        >
          <RotateCcwIcon className="h-4 w-4" />
        </button>
      </div>

      {completedSessions > 0 && (
        <p className="mt-2.5 text-center text-xs font-medium text-primary-deep">
          {completedSessions} session{completedSessions > 1 ? 's' : ''} completed today
        </p>
      )}
    </section>
  );
}

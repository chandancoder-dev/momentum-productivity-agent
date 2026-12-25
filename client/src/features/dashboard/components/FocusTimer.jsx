import { PauseIcon, PlayIcon, RotateCcwIcon, TimerIcon } from '../../../components/Icons.jsx';
import { FOCUS_PRESETS } from '../../workspace/data/demoData.js';

const STATUS_LABELS = {
  idle: 'Ready to start',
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
      className="flex flex-col rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="focus-session-heading" className="text-base font-semibold text-ink">
            Focus Session
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">{STATUS_LABELS[status]}</p>
        </div>
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-surface-elevated text-accent">
          <TimerIcon className="h-4 w-4" />
        </span>
      </div>

      {/* Preset duration selector */}
      <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Focus duration presets">
        {FOCUS_PRESETS.map((minutes) => {
          const isActive = durationMinutes === minutes;
          return (
            <button
              key={minutes}
              type="button"
              onClick={() => selectDuration(minutes)}
              className={`rounded-lg border px-2 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                isActive
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border-subtle bg-surface-elevated/60 text-ink-secondary hover:border-border-strong hover:text-ink'
              }`}
            >
              {minutes} min
            </button>
          );
        })}
      </div>

      {/* Countdown readout */}
      <div className="my-5 flex flex-col items-center justify-center rounded-xl border border-border-subtle bg-canvas/55 px-4 py-6">
        <div
          className="text-4xl font-semibold tracking-tight tabular-nums text-ink sm:text-5xl"
          aria-live="off"
        >
          {formattedTime}
        </div>
        <p className="mt-1.5 text-xs text-ink-muted">
          {durationMinutes}-minute deep work block
        </p>

        <div className="mt-4 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-surface-elevated">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="mt-auto flex items-center gap-2">
        {status === 'idle' || status === 'completed' ? (
          <button
            type="button"
            onClick={start}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            <PlayIcon className="h-4 w-4" />
            <span>{status === 'completed' ? 'Start again' : 'Start focus'}</span>
          </button>
        ) : status === 'running' ? (
          <button
            type="button"
            onClick={pause}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            <PauseIcon className="h-4 w-4" />
            <span>Pause</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={resume}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            <PlayIcon className="h-4 w-4" />
            <span>Resume</span>
          </button>
        )}

        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-surface-elevated px-3.5 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
          aria-label="Reset focus timer"
        >
          <RotateCcwIcon className="h-4 w-4" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>

      {completedSessions > 0 && (
        <p className="mt-3 text-center text-xs text-emerald-300">
          {completedSessions} session{completedSessions > 1 ? 's' : ''} completed this visit
        </p>
      )}
    </section>
  );
}

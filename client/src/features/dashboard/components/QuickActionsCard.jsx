import { PlayIcon, PlusIcon, ZapIcon } from '../../../components/Icons.jsx';

export function QuickActionsCard({ onSetNewGoal, onStartFocus, onAddTask }) {
  return (
    <section
      aria-labelledby="quick-actions-heading"
      className="card-soft rounded-2xl p-5"
    >
      <div className="flex items-center gap-1.5 text-sm font-bold text-ink">
        <ZapIcon className="h-4 w-4 fill-amber-warm text-amber-warm" />
        <h2 id="quick-actions-heading">Quick Actions</h2>
      </div>

      <div className="mt-3.5 space-y-2.5">
        <button
          type="button"
          onClick={onSetNewGoal}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-coral px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-coral-hover"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Set a New Goal</span>
        </button>

        <button
          type="button"
          onClick={onStartFocus}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-surface-subtle/70 px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle"
        >
          <PlayIcon className="h-3.5 w-3.5 text-ink-secondary" />
          <span>Start Focus Session</span>
        </button>

        <button
          type="button"
          onClick={onAddTask}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle"
        >
          <PlusIcon className="h-4 w-4 text-ink-secondary" />
          <span>Add a Task</span>
        </button>
      </div>
    </section>
  );
}

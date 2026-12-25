import { CheckIcon, ClockIcon } from '../../../components/Icons.jsx';

const PRIORITY_STYLES = {
  High: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
  Medium: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
  Low: 'bg-slate-500/15 text-slate-300 border-slate-500/25',
};

const STATUS_STYLES = {
  Completed: 'text-emerald-300',
  'In Progress': 'text-accent',
  Pending: 'text-ink-muted',
};

export function TaskItem({ task, onToggle }) {
  const priorityClass = PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium;
  const statusClass = STATUS_STYLES[task.status] || STATUS_STYLES.Pending;

  return (
    <li
      className={`group flex items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors ${
        task.completed
          ? 'border-border-subtle/70 bg-canvas/40'
          : 'border-border-subtle bg-surface-elevated/45 hover:border-border-strong'
      }`}
    >
      <button
        type="button"
        onClick={() => onToggle(task.id)}
        aria-pressed={task.completed}
        aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'completed'}`}
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
          task.completed
            ? 'border-accent bg-accent text-white'
            : 'border-border-strong bg-canvas/60 hover:border-accent'
        }`}
      >
        {task.completed && <CheckIcon className="h-3.5 w-3.5" />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onToggle(task.id)}
            className={`text-left text-sm font-medium leading-snug transition-colors ${
              task.completed ? 'text-ink-muted line-through' : 'text-ink group-hover:text-white'
            }`}
          >
            {task.title}
          </button>
          <span
            className={`inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${priorityClass}`}
          >
            {task.priority}
          </span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1 text-ink-secondary">
            <ClockIcon className="h-3.5 w-3.5 text-ink-muted" />
            <span className="tabular-nums">{task.durationMinutes} min</span>
          </span>
          <span className={`font-medium ${statusClass}`}>{task.status}</span>
          {task.category && <span className="text-ink-muted">{task.category}</span>}
        </div>
      </div>
    </li>
  );
}

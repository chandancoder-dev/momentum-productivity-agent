import { CheckIcon, ClockIcon } from '../../../components/Icons.jsx';

const PRIORITY_STYLES = {
  High: 'bg-peach-soft text-[#b8442a] border-coral/25',
  Medium: 'bg-lavender text-[#5343b8] border-lavender',
  Low: 'bg-blue-pale text-[#3b579c] border-blue-pale',
};

const STATUS_STYLES = {
  Completed: 'text-primary-deep',
  'In Progress': 'text-[#5343b8]',
  Pending: 'text-ink-muted',
};

export function TaskItem({ task, onToggle }) {
  const priorityClass = PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium;
  const statusClass = STATUS_STYLES[task.status] || STATUS_STYLES.Pending;

  return (
    <li
      className={`group flex items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
        task.completed
          ? 'border-border-subtle/80 bg-canvas'
          : 'border-border-subtle bg-surface hover:border-border-strong'
      }`}
    >
      <button
        type="button"
        onClick={() => onToggle(task.id)}
        aria-pressed={task.completed}
        aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'completed'}`}
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
          task.completed
            ? 'border-primary bg-primary text-white'
            : 'border-border-strong bg-surface hover:border-primary'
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
              task.completed ? 'text-ink-muted line-through' : 'text-ink'
            }`}
          >
            {task.title}
          </button>
          <span
            className={`inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold ${priorityClass}`}
          >
            {task.priority}
          </span>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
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

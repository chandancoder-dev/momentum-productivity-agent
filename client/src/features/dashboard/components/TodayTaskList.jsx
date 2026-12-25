import { TaskItem } from './TaskItem.jsx';

const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };

export function TodayTaskList({ tasks, onToggleTask }) {
  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return (PRIORITY_RANK[a.priority] ?? 3) - (PRIORITY_RANK[b.priority] ?? 3);
  });

  const remainingMinutes = tasks
    .filter((task) => !task.completed)
    .reduce((sum, task) => sum + task.durationMinutes, 0);

  return (
    <section
      aria-labelledby="action-plan-heading"
      className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="action-plan-heading" className="text-base font-semibold text-ink">
            Today&apos;s Action Plan
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Prioritised steps for your active goal. Toggle any task to update progress.
          </p>
        </div>
        <div className="text-xs font-medium text-ink-secondary tabular-nums">
          {remainingMinutes > 0 ? `${remainingMinutes} min remaining` : 'All tasks completed'}
        </div>
      </div>

      <ul className="mt-4 space-y-2.5">
        {sortedTasks.map((task) => (
          <TaskItem key={task.id} task={task} onToggle={onToggleTask} />
        ))}
      </ul>
    </section>
  );
}

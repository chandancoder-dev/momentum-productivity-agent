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
      className="card-soft rounded-2xl p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="action-plan-heading" className="text-sm font-bold text-ink">
            Today&apos;s Action Plan
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Prioritised tasks linked to your active goal.
          </p>
        </div>
        <span className="text-xs font-semibold tabular-nums text-primary-deep">
          {remainingMinutes > 0 ? `${remainingMinutes} min left` : 'All done!'}
        </span>
      </div>

      <ul className="mt-3.5 space-y-2">
        {sortedTasks.map((task) => (
          <TaskItem key={task.id} task={task} onToggle={onToggleTask} />
        ))}
      </ul>
    </section>
  );
}

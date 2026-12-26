import { useMemo, useState } from 'react';
import { PlusIcon } from '../../../components/Icons.jsx';
import { TaskItem } from './TaskItem.jsx';

const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };
const API_STATUS = {
  Pending: 'pending',
  'In Progress': 'in_progress',
  Completed: 'completed',
};

export function TodayTaskList({
  tasks,
  goals = [],
  defaultGoalId = '',
  onToggleTask,
  onDeleteTask,
  deletingTaskIds = new Set(),
  onCreateTask,
  error = '',
  showFilters = false,
}) {
  const [goalFilter, setGoalFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [taskGoalId, setTaskGoalId] = useState(defaultGoalId);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('30');
  const [priority, setPriority] = useState('medium');
  const [formError, setFormError] = useState('');

  const visibleTasks = useMemo(() => [...tasks]
    .filter((task) => goalFilter === 'all' || String(task.associatedGoal || '') === goalFilter)
    .filter((task) => statusFilter === 'all' || API_STATUS[task.status] === statusFilter)
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return (PRIORITY_RANK[a.priority] ?? 3) - (PRIORITY_RANK[b.priority] ?? 3);
    }), [tasks, goalFilter, statusFilter]);

  const remainingMinutes = visibleTasks
    .filter((task) => !task.completed)
    .reduce((sum, task) => sum + task.durationMinutes, 0);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!title.trim() || !description.trim()) {
      setFormError('Add a title and description for this task.');
      return;
    }
    const minutes = Number(estimatedMinutes);
    if (!Number.isFinite(minutes) || minutes <= 0) {
      setFormError('Estimated minutes must be a positive number.');
      return;
    }
    setIsSaving(true);
    try {
      const created = await onCreateTask?.({
        title: title.trim(),
        description: description.trim(),
        estimatedMinutes: minutes,
        priority,
        associatedGoal: taskGoalId || null,
      });
      if (created) {
        setTitle('');
        setDescription('');
        setEstimatedMinutes('30');
        setPriority('medium');
        setShowCreateForm(false);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section aria-labelledby="action-plan-heading" className="card-soft rounded-2xl p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="action-plan-heading" className="text-sm font-bold text-ink">Today&apos;s Action Plan</h2>
          <p className="mt-0.5 text-xs text-ink-secondary">Prioritised tasks linked to your saved goals.</p>
        </div>
        <span className="text-xs font-semibold tabular-nums text-primary-deep">
          {remainingMinutes > 0 ? `${remainingMinutes} min left` : visibleTasks.length ? 'All done!' : 'No tasks'}
        </span>
      </div>

      {showFilters && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="text-[11px] font-medium text-ink-secondary">
            Goal
            <select value={goalFilter} onChange={(event) => setGoalFilter(event.target.value)} className="mt-1 block w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-2 text-xs text-ink">
              <option value="all">All goals</option>
              <option value="">No associated goal</option>
              {goals.map((goal) => <option key={goal._id} value={goal._id}>{goal.title}</option>)}
            </select>
          </label>
          <label className="text-[11px] font-medium text-ink-secondary">
            Status
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="mt-1 block w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-2 text-xs text-ink">
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </select>
          </label>
        </div>
      )}

      {error && <p className="mt-3 rounded-lg border border-coral/30 bg-peach-soft px-3 py-2 text-xs text-[#a13b24]" role="alert">{error}</p>}
      {formError && <p className="mt-3 rounded-lg border border-coral/30 bg-peach-soft px-3 py-2 text-xs text-[#a13b24]" role="alert">{formError}</p>}

      <div className="mt-3 flex justify-end">
        <button type="button" onClick={() => setShowCreateForm((shown) => !shown)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary-deep hover:bg-mint-pale">
          <PlusIcon className="h-3.5 w-3.5" /> {showCreateForm ? 'Cancel' : 'Add task'}
        </button>
      </div>

      {showCreateForm && (
        <form onSubmit={handleSubmit} className="mt-1 space-y-2 rounded-xl border border-border-subtle bg-canvas p-3">
          <label className="block text-[11px] font-medium text-ink-secondary">
            Task title
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-ink" />
          </label>
          <label className="block text-[11px] font-medium text-ink-secondary">
            Description
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={2} maxLength={2000} required className="mt-1 w-full resize-y rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-ink" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] font-medium text-ink-secondary">
              Minutes
              <input type="number" min="1" step="1" value={estimatedMinutes} onChange={(event) => setEstimatedMinutes(event.target.value)} required className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-2 text-xs text-ink" />
            </label>
            <label className="text-[11px] font-medium text-ink-secondary">
              Priority
              <select value={priority} onChange={(event) => setPriority(event.target.value)} className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-2 text-xs text-ink">
                <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
              </select>
            </label>
          </div>
          {goals.length > 0 && (
            <label className="block text-[11px] font-medium text-ink-secondary">
              Goal
              <select value={taskGoalId} onChange={(event) => setTaskGoalId(event.target.value)} className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-2 text-xs text-ink">
                <option value="">No associated goal</option>
                {goals.map((goal) => <option key={goal._id} value={goal._id}>{goal.title}</option>)}
              </select>
            </label>
          )}
          <button disabled={isSaving} type="submit" className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">
            {isSaving ? 'Saving…' : 'Save task'}
          </button>
        </form>
      )}

      {visibleTasks.length ? (
        <ul className="mt-3.5 space-y-2">
          {visibleTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={onToggleTask}
              onDelete={onDeleteTask}
              isDeleting={deletingTaskIds.has(task.id)}
            />
          ))}
        </ul>
      ) : (
        <div className="mt-3 rounded-xl border border-dashed border-border-strong bg-canvas px-4 py-5 text-center">
          <p className="text-sm font-medium text-ink">{tasks.length ? 'No tasks match these filters' : 'No saved tasks yet'}</p>
          <p className="mt-1 text-xs text-ink-secondary">Add a task here or ask Momentum AI to create a plan.</p>
        </div>
      )}
    </section>
  );
}

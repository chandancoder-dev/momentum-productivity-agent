import { useMemo, useState } from 'react';
import { ActiveGoalCard } from '../features/dashboard/components/ActiveGoalCard.jsx';
import { FocusTimer } from '../features/dashboard/components/FocusTimer.jsx';
import { ProgressOverview } from '../features/dashboard/components/ProgressOverview.jsx';
import { TodayTaskList } from '../features/dashboard/components/TodayTaskList.jsx';
import {
  DEMO_BASE_FOCUS_MINUTES,
  INITIAL_GOAL,
  INITIAL_TASKS,
} from '../features/workspace/data/demoData.js';
import { useBackendHealth } from '../hooks/useBackendHealth.js';
import { useFocusTimer } from '../hooks/useFocusTimer.js';
import { DashboardLayout } from '../layouts/DashboardLayout.jsx';

export function DashboardPage() {
  const [activeNav, setActiveNav] = useState('dashboard');
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const backendHealth = useBackendHealth();
  const timer = useFocusTimer({ initialMinutes: 25 });

  const stats = useMemo(() => {
    const totalCount = tasks.length;
    const completedCount = tasks.filter((task) => task.completed).length;
    const pendingCount = totalCount - completedCount;
    const goalProgressPercent =
      totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    const focusMinutes =
      DEMO_BASE_FOCUS_MINUTES + Math.floor(timer.elapsedFocusSeconds / 60);

    return {
      totalCount,
      completedCount,
      pendingCount,
      goalProgressPercent,
      focusMinutes,
    };
  }, [tasks, timer.elapsedFocusSeconds]);

  const handleToggleTask = (taskId) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const nextCompleted = !task.completed;
        return {
          ...task,
          completed: nextCompleted,
          status: nextCompleted ? 'Completed' : 'Pending',
        };
      }),
    );
  };

  return (
    <DashboardLayout
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      focusMessage={INITIAL_GOAL.focusMessage}
      backendHealth={backendHealth}
    >
      {activeNav === 'settings' ? (
        <section className="rounded-xl border border-border-subtle bg-surface p-6">
          <h2 className="text-lg font-semibold text-ink">Workspace Settings</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Full preferences, MongoDB persistence, and Sarvam AI configuration will be
            introduced in upcoming milestones.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-border-subtle bg-surface-elevated/50 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Backend Endpoint
              </p>
              <p className="mt-1 text-sm font-medium text-ink">
                {import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/health
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                Current state: {backendHealth.status}
              </p>
            </div>
            <div className="rounded-lg border border-border-subtle bg-surface-elevated/50 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                AI Integration
              </p>
              <p className="mt-1 text-sm font-medium text-ink">Pending next milestone</p>
              <p className="mt-1 text-xs text-ink-secondary">
                No API keys are stored in the frontend client.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <div className="space-y-5">
          {(activeNav === 'dashboard' || activeNav === 'goals') && (
            <ActiveGoalCard
              goal={INITIAL_GOAL}
              completedCount={stats.completedCount}
              totalCount={stats.totalCount}
              progressPercent={stats.goalProgressPercent}
            />
          )}

          {(activeNav === 'dashboard' || activeNav === 'progress') && (
            <ProgressOverview
              completedCount={stats.completedCount}
              pendingCount={stats.pendingCount}
              totalCount={stats.totalCount}
              focusMinutes={stats.focusMinutes}
              goalProgressPercent={stats.goalProgressPercent}
            />
          )}

          {activeNav === 'dashboard' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
              <div className="md:col-span-7">
                <TodayTaskList tasks={tasks} onToggleTask={handleToggleTask} />
              </div>
              <div className="md:col-span-5">
                <FocusTimer timer={timer} />
              </div>
            </div>
          )}

          {activeNav === 'tasks' && (
            <TodayTaskList tasks={tasks} onToggleTask={handleToggleTask} />
          )}

          {activeNav === 'focus' && (
            <div className="mx-auto max-w-md">
              <FocusTimer timer={timer} />
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}

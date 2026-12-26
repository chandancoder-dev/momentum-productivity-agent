import { useMemo, useState } from 'react';
import { ActiveGoalCard } from '../features/dashboard/components/ActiveGoalCard.jsx';
import { FocusTimer } from '../features/dashboard/components/FocusTimer.jsx';
import { HeroBanner } from '../features/dashboard/components/HeroBanner.jsx';
import { ProgressOverview } from '../features/dashboard/components/ProgressOverview.jsx';
import { QuickActionsCard } from '../features/dashboard/components/QuickActionsCard.jsx';
import { TodayFocusCard } from '../features/dashboard/components/TodayFocusCard.jsx';
import { TodayTaskList } from '../features/dashboard/components/TodayTaskList.jsx';
import {
  DEMO_BASE_FOCUS_MINUTES,
  FOCUS_TARGET_MINUTES,
  INITIAL_GOAL,
  INITIAL_TASKS,
} from '../features/workspace/data/demoData.js';
import { useBackendHealth } from '../hooks/useBackendHealth.js';
import { useFocusTimer } from '../hooks/useFocusTimer.js';
import { DashboardLayout } from '../layouts/DashboardLayout.jsx';

export function DashboardPage() {
  const [activeNav, setActiveNav] = useState('dashboard');
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [agentFocusTrigger, setAgentFocusTrigger] = useState(0);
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

  const handleSetNewGoal = () => {
    setAgentFocusTrigger((n) => n + 1);
  };

  const handleStartFocus = () => {
    timer.start();
    setActiveNav('focus');
  };

  const handleAddTask = () => {
    setActiveNav('tasks');
  };

  return (
    <DashboardLayout
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      focusMessage={INITIAL_GOAL.focusMessage}
      backendHealth={backendHealth}
      agentFocusTrigger={agentFocusTrigger}
    >
      <div className="space-y-4">
        {(activeNav === 'dashboard' || activeNav === 'agent') && (
          <>
            <HeroBanner />
            <TodayFocusCard
              focusMinutes={stats.focusMinutes}
              targetMinutes={FOCUS_TARGET_MINUTES}
            />
            <ActiveGoalCard
              goal={INITIAL_GOAL}
              completedCount={stats.completedCount}
              totalCount={stats.totalCount}
              progressPercent={stats.goalProgressPercent}
            />
            <QuickActionsCard
              onSetNewGoal={handleSetNewGoal}
              onStartFocus={handleStartFocus}
              onAddTask={handleAddTask}
            />
            <FocusTimer timer={timer} />
            <ProgressOverview
              completedCount={stats.completedCount}
              pendingCount={stats.pendingCount}
              totalCount={stats.totalCount}
              focusMinutes={stats.focusMinutes}
              goalProgressPercent={stats.goalProgressPercent}
            />
          </>
        )}

        {activeNav === 'tasks' && (
          <TodayTaskList tasks={tasks} onToggleTask={handleToggleTask} />
        )}

        {activeNav === 'goals' && (
          <div className="space-y-4">
            <ActiveGoalCard
              goal={INITIAL_GOAL}
              completedCount={stats.completedCount}
              totalCount={stats.totalCount}
              progressPercent={stats.goalProgressPercent}
            />
            <TodayTaskList tasks={tasks} onToggleTask={handleToggleTask} />
          </div>
        )}

        {activeNav === 'focus' && (
          <div className="space-y-4">
            <TodayFocusCard
              focusMinutes={stats.focusMinutes}
              targetMinutes={FOCUS_TARGET_MINUTES}
            />
            <FocusTimer timer={timer} />
          </div>
        )}

        {activeNav === 'progress' && (
          <div className="space-y-4">
            <TodayFocusCard
              focusMinutes={stats.focusMinutes}
              targetMinutes={FOCUS_TARGET_MINUTES}
            />
            <ProgressOverview
              completedCount={stats.completedCount}
              pendingCount={stats.pendingCount}
              totalCount={stats.totalCount}
              focusMinutes={stats.focusMinutes}
              goalProgressPercent={stats.goalProgressPercent}
            />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

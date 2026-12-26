import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActiveGoalCard } from '../features/dashboard/components/ActiveGoalCard.jsx';
import { FocusTimer } from '../features/dashboard/components/FocusTimer.jsx';
import { HeroBanner } from '../features/dashboard/components/HeroBanner.jsx';
import { ProgressOverview } from '../features/dashboard/components/ProgressOverview.jsx';
import { QuickActionsCard } from '../features/dashboard/components/QuickActionsCard.jsx';
import { TodayFocusCard } from '../features/dashboard/components/TodayFocusCard.jsx';
import { TodayTaskList } from '../features/dashboard/components/TodayTaskList.jsx';
import { FOCUS_TARGET_MINUTES } from '../features/workspace/data/demoData.js';
import { useBackendHealth } from '../hooks/useBackendHealth.js';
import { useFocusTimer } from '../hooks/useFocusTimer.js';
import {
  completeTask,
  createTask,
  deleteTask,
  getGoals,
  getTasks,
  updateTask,
} from '../services/api.js';
import { DashboardLayout } from '../layouts/DashboardLayout.jsx';

function toTaskView(task) {
  const statusLabel = {
    pending: 'Pending',
    in_progress: 'In Progress',
    completed: 'Completed',
  }[task.status] || 'Pending';

  return {
    ...task,
    id: task._id,
    durationMinutes: task.estimatedMinutes,
    priority: `${task.priority || 'medium'}`.replace(/^./, (letter) => letter.toUpperCase()),
    status: statusLabel,
    completed: task.status === 'completed',
  };
}

function defaultGoalId(goals) {
  return goals.find((goal) => goal.status === 'active')?._id || goals[0]?._id || '';
}

export function DashboardPage() {
  const [activeNav, setActiveNav] = useState('dashboard');
  const [goals, setGoals] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [activeGoalId, setActiveGoalId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [mutationError, setMutationError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [deletingTaskIds, setDeletingTaskIds] = useState(() => new Set());
  const [agentFocusTrigger, setAgentFocusTrigger] = useState(0);
  const hasLoadedRef = useRef(false);
  const backendHealth = useBackendHealth();
  const timer = useFocusTimer({ initialMinutes: 25 });

  const loadWorkspace = useCallback(async (preferredGoalId) => {
    if (!hasLoadedRef.current) setIsLoading(true);
    setLoadError('');
    try {
      const [savedGoals, savedTasks] = await Promise.all([getGoals(), getTasks()]);
      setGoals(savedGoals);
      setTasks(savedTasks.map(toTaskView));
      setActiveGoalId((current) => {
        if (preferredGoalId && savedGoals.some((goal) => goal._id === preferredGoalId)) {
          return preferredGoalId;
        }
        if (current && savedGoals.some((goal) => goal._id === current)) return current;
        return defaultGoalId(savedGoals);
      });
      hasLoadedRef.current = true;
    } catch (error) {
      setLoadError(error?.message || 'Could not load your saved goals and tasks.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const activeGoal = goals.find((goal) => goal._id === activeGoalId) || null;
  const goalTasks = activeGoal
    ? tasks.filter((task) => String(task.associatedGoal) === String(activeGoal._id))
    : [];

  const stats = useMemo(() => {
    const totalCount = tasks.length;
    const completedCount = tasks.filter((task) => task.completed).length;
    const pendingCount = totalCount - completedCount;
    const goalCompleted = goalTasks.filter((task) => task.completed).length;
    const goalProgressPercent =
      goalTasks.length > 0 ? Math.round((goalCompleted / goalTasks.length) * 100) : 0;

    return {
      totalCount,
      completedCount,
      pendingCount,
      goalCompleted,
      goalTotal: goalTasks.length,
      goalProgressPercent,
      focusMinutes: Math.floor(timer.elapsedFocusSeconds / 60),
    };
  }, [tasks, goalTasks, timer.elapsedFocusSeconds]);

  const updateTaskInState = (updated) => {
    const task = toTaskView(updated);
    setTasks((current) => current.map((item) => (item.id === task.id ? task : item)));
  };

  const handleToggleTask = async (taskId) => {
    const current = tasks.find((task) => task.id === taskId);
    if (!current) return;
    setMutationError('');
    setFeedback('');
    try {
      const updated = current.completed
        ? await updateTask(taskId, { status: 'pending' })
        : await completeTask(taskId);
      updateTaskInState(updated);
      setFeedback('Task progress saved.');
    } catch (error) {
      setMutationError(error?.message || 'Could not update this task. Please try again.');
    }
  };

  const handleCreateTask = async (input) => {
    setMutationError('');
    setFeedback('');
    try {
      const task = await createTask({
        ...input,
        associatedGoal: input.associatedGoal || null,
        status: 'pending',
      });
      setTasks((current) => [toTaskView(task), ...current]);
      setFeedback('Task added.');
      return true;
    } catch (error) {
      setMutationError(error?.message || 'Could not create this task. Please try again.');
      return false;
    }
  };

  const handleDeleteTask = async (taskId) => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task || deletingTaskIds.has(taskId)) return;
    if (
      !window.confirm(
        `Delete “${task.title}”? The associated goal and saved plan will remain.`,
      )
    ) {
      return;
    }

    setDeletingTaskIds((current) => new Set(current).add(taskId));
    setMutationError('');
    setFeedback('');
    try {
      await deleteTask(taskId);
      setTasks((current) => current.filter((item) => item.id !== taskId));
      setFeedback('Task deleted.');
    } catch (error) {
      setMutationError(error?.message || 'Could not delete this task. Please try again.');
    } finally {
      setDeletingTaskIds((current) => {
        const next = new Set(current);
        next.delete(taskId);
        return next;
      });
    }
  };

  const handlePlanSaved = async (response) => {
    await loadWorkspace(response?.meta?.goalId);
  };

  const handlePlanDeleted = async () => {
    await loadWorkspace(activeGoalId);
  };

  const handleStartFocus = () => {
    timer.start();
    setActiveNav('focus');
  };

  return (
    <DashboardLayout
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      focusMessage="Plan · Focus · Execute · Grow"
      backendHealth={backendHealth}
      agentFocusTrigger={agentFocusTrigger}
      onPlanSaved={handlePlanSaved}
      onPlanDeleted={handlePlanDeleted}
    >
      {isLoading ? (
        <section className="card-soft rounded-2xl p-6" role="status" aria-live="polite">
          <p className="text-sm font-medium text-ink-secondary">Loading your saved workspace…</p>
        </section>
      ) : loadError ? (
        <section className="rounded-2xl border border-coral/30 bg-peach-soft p-5" role="alert">
          <p className="text-sm font-semibold text-[#a13b24]">{loadError}</p>
          <button
            type="button"
            onClick={() => loadWorkspace()}
            className="mt-3 rounded-lg border border-coral/30 bg-surface px-3 py-1.5 text-xs font-semibold text-[#a13b24]"
          >
            Retry loading workspace
          </button>
        </section>
      ) : (
        <div className="space-y-4">
          {(activeNav === 'dashboard' || activeNav === 'agent') && (
            <>
              <HeroBanner />
              <TodayFocusCard focusMinutes={stats.focusMinutes} targetMinutes={FOCUS_TARGET_MINUTES} />
              <ActiveGoalCard
                goal={activeGoal}
                goals={goals}
                onSelectGoal={setActiveGoalId}
                completedCount={stats.goalCompleted}
                totalCount={stats.goalTotal}
                progressPercent={stats.goalProgressPercent}
              />
              <QuickActionsCard
                onSetNewGoal={() => setAgentFocusTrigger((value) => value + 1)}
                onStartFocus={handleStartFocus}
                onAddTask={() => setActiveNav('tasks')}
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

          {(activeNav === 'tasks' || activeNav === 'goals') && (
            <>
              {activeNav === 'goals' && (
                <ActiveGoalCard
                  goal={activeGoal}
                  goals={goals}
                  onSelectGoal={setActiveGoalId}
                  completedCount={stats.goalCompleted}
                  totalCount={stats.goalTotal}
                  progressPercent={stats.goalProgressPercent}
                />
              )}
              {feedback && (
                <p className="rounded-xl border border-mint-soft bg-mint-pale px-4 py-3 text-xs text-primary-deep" role="status">
                  {feedback}
                </p>
              )}
              <TodayTaskList
                tasks={activeNav === 'goals' && activeGoal ? goalTasks : tasks}
                goals={goals}
                defaultGoalId={activeGoal?._id || ''}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                deletingTaskIds={deletingTaskIds}
                onCreateTask={handleCreateTask}
                error={mutationError}
                showFilters={activeNav === 'tasks'}
              />
            </>
          )}

          {activeNav === 'focus' && (
            <div className="space-y-4">
              <TodayFocusCard focusMinutes={stats.focusMinutes} targetMinutes={FOCUS_TARGET_MINUTES} />
              <FocusTimer timer={timer} />
            </div>
          )}

          {activeNav === 'progress' && (
            <div className="space-y-4">
              <TodayFocusCard focusMinutes={stats.focusMinutes} targetMinutes={FOCUS_TARGET_MINUTES} />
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
      )}
    </DashboardLayout>
  );
}

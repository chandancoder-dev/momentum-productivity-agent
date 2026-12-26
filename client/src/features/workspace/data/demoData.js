export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'agent', label: 'AI Agent', icon: 'agent' },
  { id: 'tasks', label: 'Tasks', icon: 'checkSquare' },
  { id: 'goals', label: 'Goals', icon: 'target' },
  { id: 'focus', label: 'Focus', icon: 'timer' },
  { id: 'progress', label: 'Progress', icon: 'barChart' },
];

export const FOCUS_PRESETS = [15, 25, 45];
export const FOCUS_TARGET_MINUTES = 180; // 3h daily focus target

export const INITIAL_GOAL = {
  id: 'goal-semester-exams',
  title: 'Prepare for Semester Exams',
  description:
    'Complete structured revision, short notes, and previous-year question practice ahead of upcoming exams.',
  deadline: 'Dec 31, 2026',
  daysLeftLabel: '5 days left',
  category: 'Study Goal',
  focusMessage: 'Plan · Focus · Execute · Grow',
};

export const INITIAL_TASKS = [
  {
    id: 'task-1',
    title: 'List important topics for all subjects and do a quick revision',
    durationMinutes: 45,
    priority: 'High',
    status: 'Completed',
    completed: true,
    category: 'Revision',
  },
  {
    id: 'task-2',
    title: 'Study core concepts and create short notes',
    durationMinutes: 60,
    priority: 'High',
    status: 'Completed',
    completed: true,
    category: 'Notes',
  },
  {
    id: 'task-3',
    title: 'Review remaining cloud, frontend, and backend topics',
    durationMinutes: 50,
    priority: 'High',
    status: 'In Progress',
    completed: false,
    category: 'Core Concepts',
  },
  {
    id: 'task-4',
    title: 'Solve previous year questions and important problem sets',
    durationMinutes: 60,
    priority: 'Medium',
    status: 'Pending',
    completed: false,
    category: 'Practice',
  },
  {
    id: 'task-5',
    title: 'Summarize weak areas for final mock revision',
    durationMinutes: 30,
    priority: 'Low',
    status: 'Completed',
    completed: true,
    category: 'Review',
  },
];

// Baseline completed focus time for demonstration before live timer sessions accumulate.
export const DEMO_BASE_FOCUS_MINUTES = 150; // 2h 30m

// Exactly two compact suggested prompts (auto-hidden after the first user message).
export const SUGGESTED_PROMPTS = [
  'Help me plan my goal',
  'Hey pls generate a plan to study for my exams',
];

export const INITIAL_AGENT_MESSAGES = [
  {
    id: 'msg-welcome',
    role: 'assistant',
    isSample: false,
    timestamp: 'Ready',
    content:
      "Hi Chandan! Tell me a goal or exam you're working toward, and I'll generate a clear, day-by-day execution plan.",
  },
];

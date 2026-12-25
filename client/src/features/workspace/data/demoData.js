export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'goals', label: 'My Goals', icon: 'target' },
  { id: 'tasks', label: 'Tasks', icon: 'checkSquare' },
  { id: 'focus', label: 'Focus Sessions', icon: 'timer' },
  { id: 'progress', label: 'Progress', icon: 'barChart' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export const FOCUS_PRESETS = [15, 25, 45];

export const INITIAL_GOAL = {
  id: 'goal-hackathon-mvp',
  title: 'Ship Momentum Hackathon MVP',
  description:
    'Build and validate the core integrated productivity workspace ahead of the Sarvam Year-End Hackathon 2026 submission.',
  deadline: 'Dec 31, 2026',
  category: 'Hackathon Build',
  focusMessage: 'One clear block of deep work today moves the entire week forward.',
};

export const INITIAL_TASKS = [
  {
    id: 'task-1',
    title: 'Finalize integrated workspace layout and navigation',
    durationMinutes: 45,
    priority: 'High',
    status: 'Completed',
    completed: true,
    category: 'UI Architecture',
  },
  {
    id: 'task-2',
    title: 'Verify Express health endpoint connectivity from client',
    durationMinutes: 25,
    priority: 'High',
    status: 'In Progress',
    completed: false,
    category: 'Integration',
  },
  {
    id: 'task-3',
    title: 'Draft prompt workflows for Sarvam AI agent milestone',
    durationMinutes: 40,
    priority: 'High',
    status: 'Pending',
    completed: false,
    category: 'Agent Design',
  },
  {
    id: 'task-4',
    title: 'Plan MongoDB schemas for goals, tasks, and focus logs',
    durationMinutes: 35,
    priority: 'Medium',
    status: 'Pending',
    completed: false,
    category: 'Backend',
  },
  {
    id: 'task-5',
    title: 'Run responsive layout review across mobile and desktop',
    durationMinutes: 20,
    priority: 'Low',
    status: 'Completed',
    completed: true,
    category: 'Quality',
  },
  {
    id: 'task-6',
    title: 'Prepare concise demo script for Stop Procrastinating track',
    durationMinutes: 30,
    priority: 'Medium',
    status: 'Pending',
    completed: false,
    category: 'Pitch',
  },
];

// Baseline completed focus time for demonstration before live timer sessions accumulate.
export const DEMO_BASE_FOCUS_MINUTES = 50;

export const SUGGESTED_PROMPTS = [
  'Help me plan my goal.',
  "I'm falling behind.",
  'What should I focus on next?',
  'Help me start a focus session.',
];

export const INITIAL_AGENT_MESSAGES = [
  {
    id: 'msg-welcome',
    role: 'assistant',
    isSample: false,
    timestamp: 'Just now',
    content:
      "Welcome to Momentum. I'm your personal productivity agent workspace. Live AI intelligence via Sarvam AI will connect in the next milestone — for now, explore the interface or draft a prompt below.",
  },
  {
    id: 'msg-sample-user',
    role: 'user',
    isSample: true,
    timestamp: 'Sample',
    content: 'What should I focus on next? I only have 30 minutes before my next meeting.',
  },
  {
    id: 'msg-sample-agent',
    role: 'assistant',
    isSample: true,
    timestamp: 'Sample',
    content:
      'Start with "Verify Express health endpoint connectivity from client" (25 min, High priority). It fits cleanly inside your window and clears the main blocker for your next milestone.',
  },
];

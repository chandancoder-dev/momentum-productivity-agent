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
    content: 'Hi Chandan! How can I help you today?',
  },
];

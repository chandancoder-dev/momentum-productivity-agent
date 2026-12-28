const DAY_COUNT = /\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s*-?\s*days?\b/i;
const DAY_COUNTS = Object.freeze({
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
});
const FOLLOW_UP_FILLER_WORDS = new Set([
  'a', 'an', 'and', 'create', 'do', 'for', 'generate', 'it', 'make', 'me',
  'okay', 'ok', 'plan', 'please', 'prepare', 'roadmap', 'the', 'then',
]);

export function buildPlanLengthFollowUpGoal(originalGoal, followUp) {
  if (typeof originalGoal !== 'string' || typeof followUp !== 'string') return null;

  const dayMatches = [...followUp.matchAll(new RegExp(DAY_COUNT.source, 'gi'))];
  if (dayMatches.length !== 1) return null;

  const match = dayMatches[0];
  const rawDays = match[1].toLowerCase();
  const requestedDays = DAY_COUNTS[rawDays] || Number(rawDays);
  if (!Number.isInteger(requestedDays) || requestedDays < 1 || requestedDays > 99) return null;

  const remainingWords = followUp
    .replace(match[0], ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (remainingWords.some((word) => !FOLLOW_UP_FILLER_WORDS.has(word))) return null;

  const originalDayCount = new RegExp(DAY_COUNT.source, 'i');
  const preservedGoal = originalGoal
    .replace(originalDayCount, ' ')
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .replace(/[,.!?;]+$/g, '');
  if (!preservedGoal) return null;

  return `${preservedGoal}. Create an exactly ${requestedDays}-day plan for this goal.`;
}

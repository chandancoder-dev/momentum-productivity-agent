const HOUR_UNIT = '(?:hours?|hrs?|h)';
const MIN_UNIT = '(?:minutes?|mins?|m)';

const COMBINED_RE = new RegExp(
  `^(\\d+(?:\\.\\d+)?)\\s*${HOUR_UNIT}\\s*(?:and\\s*)?(\\d+(?:\\.\\d+)?)\\s*${MIN_UNIT}$`,
  'i',
);
const HOURS_ONLY_RE = new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*${HOUR_UNIT}$`, 'i');
const MINS_ONLY_RE = new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*${MIN_UNIT}$`, 'i');
const PLAIN_NUMBER_RE = /^(\d+(?:\.\d+)?)$/;

const INLINE_DURATION_RE = new RegExp(
  `\\b(\\d+(?:\\.\\d+)?)\\s*${HOUR_UNIT}(?:\\s*(?:and\\s*)?(\\d+(?:\\.\\d+)?)\\s*${MIN_UNIT})?|\\b(\\d+(?:\\.\\d+)?)\\s*${MIN_UNIT}\\b`,
  'gi',
);

const DAILY_SCOPE_RE = /\b(per\s+day|a\s+day|each\s+day|every\s+day|daily|\/\s*day)\b/i;
const TOTAL_SCOPE_RE = /\b(total|in\s+total|altogether|overall|in\s+all|total\s+time)\b/i;

/**
 * Parses a numeric value or natural-language duration string into integer minutes.
 * Returns null if the input cannot be parsed as a positive duration.
 *
 * Examples:
 * - "6 hours" -> 360
 * - "2.5 hours" -> 150
 * - "90 minutes" -> 90
 * - "1 hour 30 minutes" -> 90
 * - "45 mins" -> 45
 */
export function parseDurationToMinutes(input) {
  if (input === null || input === undefined || input === '') return null;

  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input <= 0) return null;
    return Math.round(input);
  }

  if (typeof input !== 'string') return null;

  const normalized = input.trim().toLowerCase().replace(/,/g, '');
  if (!normalized) return null;

  let match = normalized.match(COMBINED_RE);
  if (match) {
    const hours = Number(match[1]);
    const mins = Number(match[2]);
    if (Number.isFinite(hours) && Number.isFinite(mins) && hours >= 0 && mins >= 0) {
      const total = Math.round(hours * 60 + mins);
      return total > 0 ? total : null;
    }
  }

  match = normalized.match(HOURS_ONLY_RE);
  if (match) {
    const hours = Number(match[1]);
    if (Number.isFinite(hours) && hours > 0) {
      return Math.round(hours * 60);
    }
  }

  match = normalized.match(MINS_ONLY_RE);
  if (match) {
    const mins = Number(match[1]);
    if (Number.isFinite(mins) && mins > 0) {
      return Math.round(mins);
    }
  }

  match = normalized.match(PLAIN_NUMBER_RE);
  if (match) {
    const mins = Number(match[1]);
    if (Number.isFinite(mins) && mins > 0) {
      return Math.round(mins);
    }
  }

  return null;
}

/**
 * Extracts a mentioned duration and whether the user meant daily, total,
 * or ambiguous preparation time from natural-language text.
 */
export function extractAvailabilityFromText(text) {
  if (typeof text !== 'string' || !text.trim()) return null;

  INLINE_DURATION_RE.lastIndex = 0;
  const match = INLINE_DURATION_RE.exec(text);
  if (!match) return null;

  let minutes = null;
  if (match[1] !== undefined) {
    const hours = Number(match[1]);
    const extraMins = match[2] !== undefined ? Number(match[2]) : 0;
    minutes = Math.round(hours * 60 + extraMins);
  } else if (match[3] !== undefined) {
    minutes = Math.round(Number(match[3]));
  }

  if (!minutes || minutes <= 0) return null;

  const isDaily = DAILY_SCOPE_RE.test(text);
  const isTotal = TOTAL_SCOPE_RE.test(text);

  let scope = 'ambiguous';
  if (isDaily && !isTotal) scope = 'daily';
  else if (isTotal && !isDaily) scope = 'total';

  return {
    minutes,
    scope,
    matchedText: match[0].trim(),
  };
}

/**
 * Formats integer minutes into a friendly string (e.g. 360 -> "6 hours", 90 -> "1h 30m").
 */
export function formatMinutesLabel(minutes) {
  const m = Math.round(Number(minutes) || 0);
  if (m < 60) return `${m} minutes`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (rem === 0) return `${h} ${h === 1 ? 'hour' : 'hours'}`;
  return `${h} ${h === 1 ? 'hour' : 'hours'} ${rem} minutes`;
}

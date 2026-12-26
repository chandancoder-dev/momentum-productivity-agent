const HOUR_UNIT = '(?:hours?|hrs?|h)';
const MIN_UNIT = '(?:minutes?|mins?|m)';

const COMBINED_RE = new RegExp(
  `^(\\d+(?:\\.\\d+)?)\\s*${HOUR_UNIT}\\s*(?:and\\s*)?(\\d+(?:\\.\\d+)?)\\s*${MIN_UNIT}$`,
  'i',
);
const HOURS_ONLY_RE = new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*${HOUR_UNIT}$`, 'i');
const MINS_ONLY_RE = new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*${MIN_UNIT}$`, 'i');
const PLAIN_NUMBER_RE = /^(\d+(?:\.\d+)?)$/;

/**
 * Converts a natural-language duration string (e.g. "6 hours", "2.5 hours",
 * "1 hour 30 minutes", "90 minutes", "45 mins") into integer minutes.
 * Returns null if invalid.
 */
export function parseDurationToMinutes(input) {
  if (input === null || input === undefined || input === '') return null;
  if (typeof input === 'number') {
    return Number.isFinite(input) && input > 0 ? Math.round(input) : null;
  }
  if (typeof input !== 'string') return null;

  const normalized = input.trim().toLowerCase().replace(/,/g, '');
  if (!normalized) return null;

  let match = normalized.match(COMBINED_RE);
  if (match) {
    const total = Math.round(Number(match[1]) * 60 + Number(match[2]));
    return total > 0 ? total : null;
  }

  match = normalized.match(HOURS_ONLY_RE);
  if (match) {
    const total = Math.round(Number(match[1]) * 60);
    return total > 0 ? total : null;
  }

  match = normalized.match(MINS_ONLY_RE);
  if (match) {
    const total = Math.round(Number(match[1]));
    return total > 0 ? total : null;
  }

  match = normalized.match(PLAIN_NUMBER_RE);
  if (match) {
    const total = Math.round(Number(match[1]));
    return total > 0 ? total : null;
  }

  return null;
}

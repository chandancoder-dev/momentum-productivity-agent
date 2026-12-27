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

function normalizeWrittenNumbers(text) {
  const digits = '೦೧೨೩೪೫೬೭೮೯';
  const normalizedDigits = text.replace(/[೦-೯]/g, (digit) => String(digits.indexOf(digit)));
  const numberWords = new Map([
    ['ಒಂದು', '1'], ['ಎರಡು', '2'], ['ಮೂರು', '3'], ['ನಾಲ್ಕು', '4'], ['ಐದು', '5'],
    ['ಆರು', '6'], ['ಏಳು', '7'], ['ಎಂಟು', '8'], ['ಒಂಬತ್ತು', '9'], ['ಹತ್ತು', '10'],
    ['ondu', '1'], ['eradu', '2'], ['mooru', '3'], ['naalku', '4'], ['aidu', '5'],
    ['aaru', '6'], ['elu', '7'], ['entu', '8'], ['ombattu', '9'], ['hattu', '10'],
    ['one', '1'], ['two', '2'], ['three', '3'], ['four', '4'], ['five', '5'],
    ['six', '6'], ['seven', '7'], ['eight', '8'], ['nine', '9'], ['ten', '10'],
  ]);
  return normalizedDigits.replace(/ಒಂದು|ಎರಡು|ಮೂರು|ನಾಲ್ಕು|ಐದು|ಆರು|ಏಳು|ಎಂಟು|ಒಂಬತ್ತು|ಹತ್ತು|ondu|eradu|mooru|naalku|aidu|aaru|elu|entu|ombattu|hattu|one|two|three|four|five|six|seven|eight|nine|ten/giu, (word) => numberWords.get(word.toLowerCase()) || numberWords.get(word));
}

function extractLocalizedAvailability(text) {
  const normalized = normalizeWrittenNumbers(text);
  const durationMatch = normalized.match(
    /(\d+(?:\.\d+)?)\s*(ಗಂಟೆ(?:ಗಳ|ಗಳು)?|ಗಂಟೆಗಳು|ಗಂಟೆ|gante|ganthe|ghante|ನಿಮಿಷ(?:ಗಳ|ಗಳು)?|nimisha(?:gala|galu)?)/iu,
  );
  if (!durationMatch) return null;

  const amount = Number(durationMatch[1]);
  const unit = durationMatch[2].toLowerCase();
  const isHour = /ಗಂಟೆ|gante|ganthe|ghante/u.test(unit);
  const minutes = Math.round(amount * (isHour ? 60 : 1));
  if (!Number.isFinite(minutes) || minutes <= 0) return null;

  const daily = /ಪ್ರತಿದಿನ|ಪ್ರತಿ\s*ದಿನ|ದಿನಕ್ಕೆ|ಪ್ರತಿದಿನವೂ|\b(?:pratidina|prati\s+dina|dinakke|daily|per\s+day|each\s+day)\b/iu.test(normalized);
  const total = /ಒಟ್ಟು|\b(?:ottu|total|overall|altogether)\b/iu.test(normalized);
  return {
    minutes,
    scope: daily && !total ? 'daily' : total && !daily ? 'total' : 'ambiguous',
    matchedText: durationMatch[0].trim(),
  };
}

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

  const localized = extractLocalizedAvailability(text);
  if (localized) return localized;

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

export function extractRequestedPlanDays(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  const normalized = normalizeWrittenNumbers(text);
  const match = normalized.match(
    /(\d{1,2})\s*-?\s*(?:days?|ದಿನ(?:ಗಳ|ಗಳು)?|din(?:a|agala|agalu))/iu,
  );
  if (!match) return null;
  const days = Number(match[1]);
  return Number.isInteger(days) && days >= 1 ? days : null;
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

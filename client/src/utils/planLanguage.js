import { PLAN_OUTPUT_LANGUAGE_CODES } from './supportedLanguages.js';

const SUPPORTED_PLAN_LANGUAGES = new Set(PLAN_OUTPUT_LANGUAGE_CODES);
const ROMANIZED_KANNADA_TERMS = new Set([
  'naanu', 'nanu', 'nanage', 'nanna', 'neevu', 'nimma', 'avaru', 'beku', 'bekagide', 'agbeku', 'aagbeku',
  'maadu', 'maadi', 'madi', 'madalu', 'maadalu', 'madbeku', 'maadbeku', 'madona',
  'pratidina', 'dinakke', 'dinagala', 'dinagalu', 'dina', 'gante', 'ganthe', 'ghante',
  'nimisha', 'nimishagala', 'samaya', 'ide', 'illa', 'yojane', 'kaliyalu', 'kalike',
  'odalu', 'abhyasa', 'guri', 'guriyatta', 'hege', 'yenu', 'enu', 'kodu', 'kodi',
  'dalli', 'alli', 'ge', 'inda', 'mele', 'jote', 'kannada', 'kannadadalli', 'bagge', 'mundhe', 'munde', 'tayaragabeku', 'tayaragalu', 'tayaaragalu', 'tayari', 'kelsa', 'ella',
]);
const ENGLISH_TERMS = new Set([
  'a', 'about', 'and', 'build', 'create', 'daily', 'day', 'days', 'for', 'goal', 'help',
  'hour', 'hours', 'i', 'interview', 'learn', 'make', 'minutes', 'my', 'need', 'plan',
  'please', 'prepare', 'practice', 'study', 'the', 'to', 'want', 'with', 'write', 'you',
]);

export function detectLanguageCode(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  if (/[\u0C80-\u0CFF]/u.test(text)) return 'kn-IN';
  const tokens = text.toLowerCase().match(/[a-z]+/g) || [];
  const kannadaCount = new Set(tokens.filter((token) => ROMANIZED_KANNADA_TERMS.has(token))).size;
  if (kannadaCount >= 2) return 'kn-IN';
  const englishCount = new Set(tokens.filter((token) => ENGLISH_TERMS.has(token))).size;
  return englishCount >= 2 ? 'en-IN' : null;
}

export function getPlanLanguageCode(plan) {
  if (SUPPORTED_PLAN_LANGUAGES.has(plan?.languageCode)) return plan.languageCode;

  const planText = [
    plan?.planTitle,
    plan?.goalSummary,
    ...(Array.isArray(plan?.tasks)
      ? plan.tasks.flatMap((task) => [task?.title, task?.description])
      : []),
    plan?.nextAction,
    plan?.encouragement,
  ]
    .filter((value) => typeof value === 'string')
    .join(' ');

  return detectLanguageCode(planText) || 'en-IN';
}

export function associatePlanLanguage(plan) {
  if (!plan || typeof plan !== 'object') return plan;
  return { ...plan, languageCode: getPlanLanguageCode(plan) };
}

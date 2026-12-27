export const SUPPORTED_LANGUAGE_CODES = Object.freeze([
  'en-IN', 'hi-IN', 'bn-IN', 'gu-IN', 'mr-IN', 'ta-IN', 'te-IN', 'kn-IN', 'ml-IN', 'pa-IN', 'od-IN',
]);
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

export function normalizeLanguageCode(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  const aliases = {
    en: 'en-IN', english: 'en-IN',
    hi: 'hi-IN', hindi: 'hi-IN',
    bn: 'bn-IN', bengali: 'bn-IN',
    gu: 'gu-IN', gujarati: 'gu-IN',
    mr: 'mr-IN', marathi: 'mr-IN',
    ta: 'ta-IN', tamil: 'ta-IN',
    te: 'te-IN', telugu: 'te-IN',
    kn: 'kn-IN', kannada: 'kn-IN',
    ml: 'ml-IN', malayalam: 'ml-IN',
    pa: 'pa-IN', punjabi: 'pa-IN',
    od: 'od-IN', odia: 'od-IN',
  };
  if (Object.hasOwn(aliases, normalized)) return aliases[normalized];
  const code = SUPPORTED_LANGUAGE_CODES.find((supported) => supported.toLowerCase() === normalized);
  return code || null;
}

export function detectLanguageCode(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  if (/[\u0C80-\u0CFF]/u.test(text)) return 'kn-IN';

  const tokens = text.toLowerCase().match(/[a-z]+/g) || [];
  const romanizedKannadaTerms = new Set(tokens.filter((token) => ROMANIZED_KANNADA_TERMS.has(token)));
  if (romanizedKannadaTerms.size >= 2) return 'kn-IN';

  const englishCount = new Set(tokens.filter((token) => ENGLISH_TERMS.has(token))).size;
  if (englishCount >= 2) return 'en-IN';
  return null;
}

export function isSupportedLanguageCode(value) {
  return SUPPORTED_LANGUAGE_CODES.includes(value);
}

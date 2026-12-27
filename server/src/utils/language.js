const SUPPORTED_LANGUAGE_CODES = Object.freeze(['en-IN', 'kn-IN']);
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
  if (normalized === 'en-in' || normalized === 'en' || normalized === 'english') return 'en-IN';
  if (normalized === 'kn-in' || normalized === 'kn' || normalized === 'kannada') return 'kn-IN';
  return null;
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

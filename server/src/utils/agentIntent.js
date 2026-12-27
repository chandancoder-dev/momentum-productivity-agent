import { detectLanguageCode, normalizeLanguageCode } from './language.js';

const RESOURCE_REQUEST = /\b(youtube|tutorial|article|documentation|docs|link|resource|course|video|website|blog|search|find|show me)\b|\b(link|article|tutorial|video|documentation)\b.{0,50}\b(kodi|beku|give|find|show)\b|(?:ಲೇಖನ|ದಾಖಲೆ|ಟ್ಯುಟೋರಿಯಲ್|ವೀಡಿಯೊ|ಲಿಂಕ್|ಹುಡುಕಿ)/iu;
const EXPLICIT_PLAN = /\b(create|make|build|generate|draft|prepare|give me)\b.{0,100}\b(plan|schedule|roadmap|routine)\b|\b(plan|schedule|roadmap|routine)\b.{0,80}\b(for|to|that|including|with)\b|\b(?:ಯೋಜನೆ|ಕಾರ್ಯಯೋಜನೆ|ಅಧ್ಯಯನ ಯೋಜನೆ)\b/iu;
const ENGLISH_GOAL = /\b(help me|i want to|i need to|i would like to|i have to|i must)\b.{0,100}\b(learn|study|prepare|practice|improve|become|achieve|work toward|build|develop|finish|complete|organize|write|pass|launch|start|ship|create)\b|\b(prepare for|study for|become more productive|reach my goal)\b|\b(learn|study|practice)\b.{0,70}\b(in|over|within)\s+\d+\s+(days?|weeks?)\b/iu;
const KANNADA_GOAL = /(?:ಕಲಿಯಬೇಕು|ಕಲಿಯಲು|ತಯಾರಾಗಬೇಕು|ಅಭ್ಯಾಸ ಮಾಡಬೇಕು|ಗುರಿ ಸಾಧಿಸ|ಉತ್ಪಾದಕವಾಗಿರ|ಸಿದ್ಧರಾಗಬೇಕು)/u;
const ROMANIZED_KANNADA_GOAL = /\b(?:nanu|naanu|nanage)\b.{0,140}\b(?:kaliyalu|kalibeku|tayaragabeku|tayaaragabeku|abhyasa|yojane|guri|madbeku|maadbeku)\b/iu;

export function classifyAgentIntent(text, suppliedLanguageCode) {
  const normalized = typeof text === 'string' ? text.trim() : '';
  const languageCode =
    normalizeLanguageCode(suppliedLanguageCode) || detectLanguageCode(normalized) || 'en-IN';

  if (
    EXPLICIT_PLAN.test(normalized) ||
    ENGLISH_GOAL.test(normalized) ||
    KANNADA_GOAL.test(normalized) ||
    ROMANIZED_KANNADA_GOAL.test(normalized)
  ) {
    return { intent: 'productivity-plan', languageCode };
  }
  if (RESOURCE_REQUEST.test(normalized)) return { intent: 'external-resource', languageCode };
  return { intent: 'general', languageCode };
}

export function getUnsupportedIntentMessage(intent, languageCode) {
  if (languageCode === 'kn-IN') {
    return intent === 'external-resource'
      ? 'ಹೊರಗಿನ ಲಿಂಕ್‌ಗಳು ಅಥವಾ ಸಂಪನ್ಮೂಲ ಹುಡುಕಾಟ ಈಗ ಲಭ್ಯವಿಲ್ಲ. ನಿಮ್ಮ ಗುರಿಯನ್ನು ತಿಳಿಸಿ, ಅದಕ್ಕಾಗಿ ಕಾರ್ಯಯೋಜನೆಯನ್ನು ರಚಿಸುತ್ತೇನೆ.'
      : 'ನಾನು ಉತ್ಪಾದಕತೆ ಕಾರ್ಯಯೋಜನೆಗಳನ್ನು ರಚಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. ನಿಮ್ಮ ಗುರಿಯನ್ನು ತಿಳಿಸಿ, ಅದಕ್ಕಾಗಿ ಯೋಜನೆ ಮಾಡೋಣ.';
  }
  return intent === 'external-resource'
    ? 'External resource search is not available yet. Tell me your goal and I can create a productivity plan for it.'
    : 'I’m here to create productivity plans. Share a goal you want to work toward and I’ll help plan it.';
}

export const VOICE_AGENT_LANGUAGES = Object.freeze([
  { value: 'English', label: 'English' },
  { value: 'Kannada', label: 'ಕನ್ನಡ' },
  { value: 'Hindi', label: 'हिन्दी' },
  { value: 'Bengali', label: 'বাংলা' },
  { value: 'Gujarati', label: 'ગુજરાતી' },
  { value: 'Marathi', label: 'मराठी' },
  { value: 'Tamil', label: 'தமிழ்' },
  { value: 'Telugu', label: 'తెలుగు' },
  { value: 'Malayalam', label: 'മലയാളം' },
  { value: 'Punjabi', label: 'ਪੰਜਾਬੀ' },
  { value: 'Odia', label: 'ଓଡ଼ିଆ' },
]);

export function buildVoiceAgentInteractionConfig(config, languageName, userIdentifier) {
  if (
    !config ||
    !['org_id', 'workspace_id', 'app_id'].every(
      (field) => typeof config[field] === 'string' && config[field].trim(),
    )
  ) {
    throw new Error('Sarvam Voice Agents configuration is incomplete.');
  }
  if (!VOICE_AGENT_LANGUAGES.some((language) => language.value === languageName)) {
    throw new Error('Choose a supported Voice Agents starting language.');
  }
  if (typeof userIdentifier !== 'string' || !userIdentifier.trim()) {
    throw new Error('A temporary Voice Agents session identifier is required.');
  }

  return {
    org_id: config.org_id,
    workspace_id: config.workspace_id,
    app_id: config.app_id,
    user_identifier: userIdentifier,
    user_identifier_type: 'custom',
    interaction_type: 'call',
    input_sample_rate: 16000,
    output_sample_rate: 16000,
    initial_language_name: languageName,
  };
}

export function getVoiceAgentErrorMessage(error) {
  const isDomException = typeof DOMException !== 'undefined' && error instanceof DOMException;
  if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
    return 'Microphone access was denied. Allow microphone access in your browser settings, then retry.';
  }
  if (
    error?.name === 'NotFoundError' &&
    (isDomException || (error?.status === undefined && error?.statusCode === undefined && !error?.code))
  ) {
    return 'No microphone was found. Connect a microphone, then retry.';
  }
  if (error?.name === 'NotReadableError') {
    return 'The microphone is busy in another app. Close that app, then retry.';
  }
  if (error?.name === 'RateLimitError' || error?.status === 429) {
    const retrySeconds = Number(error?.retryAfter || error?.retryAfterSeconds);
    return retrySeconds > 0
      ? `Voice sessions are temporarily rate limited. Try again in ${retrySeconds} seconds.`
      : 'Voice sessions are temporarily rate limited. Please try again shortly.';
  }
  if (error?.code === 'VOICE_AGENT_NOT_CONFIGURED' || /^SARVAM_VOICE_AGENT_/.test(error?.code || '')) {
    return error.message;
  }
  if (error?.code === 'NETWORK_ERROR' || error?.code === 'BACKEND_UNAVAILABLE') {
    return error.message;
  }
  if (error?.name === 'AuthenticationError' || error?.name === 'ForbiddenError') {
    return 'Sarvam denied access to this Voice Agent. Check the server key and workspace permissions.';
  }
  if (error?.name === 'NotFoundError') {
    return 'The configured Sarvam Voice Agent app was not found. Check its deployment and server-side identifiers.';
  }
  return 'The live voice connection failed. Check your connection and try again.';
}

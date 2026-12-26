import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const SARVAM_STT_ENDPOINT = 'https://api.sarvam.ai/speech-to-text';

export async function transcribeWithSarvam(audioFile) {
  if (!env.sarvamApiKey) {
    throw new AppError('Sarvam speech-to-text is not configured on the server.', {
      statusCode: 503,
      code: 'SARVAM_API_KEY_MISSING',
    });
  }

  const form = new FormData();
  const audio = new Blob([audioFile.buffer], { type: audioFile.mimetype });
  form.append('file', audio, audioFile.originalname || 'momentum-recording.webm');
  form.append('model', env.sarvamSttModelId);
  form.append('mode', 'transcribe');
  form.append('language_code', 'unknown');

  let response;
  try {
    response = await fetch(SARVAM_STT_ENDPOINT, {
      method: 'POST',
      headers: { 'api-subscription-key': env.sarvamApiKey },
      body: form,
      signal: AbortSignal.timeout(env.sarvamSttTimeoutMs),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new AppError('Sarvam transcription timed out. Please try a shorter recording.', {
        statusCode: 504,
        code: 'SARVAM_STT_TIMEOUT',
      });
    }
    throw new AppError('Sarvam speech-to-text is temporarily unavailable.', {
      statusCode: 502,
      code: 'SARVAM_STT_UNAVAILABLE',
    });
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new AppError('Sarvam authentication failed. Check the server API configuration.', {
        statusCode: 502,
        code: 'SARVAM_STT_AUTH_FAILED',
      });
    }
    if (response.status === 429) {
      throw new AppError('Sarvam is rate limiting transcription requests. Please try again shortly.', {
        statusCode: 429,
        code: 'SARVAM_STT_RATE_LIMITED',
      });
    }
    throw new AppError('Sarvam could not transcribe this recording.', {
      statusCode: response.status >= 500 ? 502 : 422,
      code: 'SARVAM_STT_REQUEST_FAILED',
    });
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AppError('Sarvam returned an invalid transcription response.', {
      statusCode: 502,
      code: 'SARVAM_STT_INVALID_RESPONSE',
    });
  }

  if (typeof payload?.transcript !== 'string' || !payload.transcript.trim()) {
    throw new AppError('No speech was detected. Please try recording again.', {
      statusCode: 422,
      code: 'SARVAM_STT_EMPTY_TRANSCRIPT',
    });
  }

  return {
    transcript: payload.transcript.trim(),
    languageCode: typeof payload.language_code === 'string' ? payload.language_code : null,
  };
}

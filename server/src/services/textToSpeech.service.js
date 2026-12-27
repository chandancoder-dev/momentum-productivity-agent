import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const SARVAM_TTS_ENDPOINT = 'https://api.sarvam.ai/text-to-speech';
const SARVAM_TTS_MODEL = 'bulbul:v4-flash';
const TTS_TIMEOUT_MS = 60000;

function getSpeakersByLanguage() {
  return {
    'en-IN': env.sarvamTtsEnglishSpeaker,
    'kn-IN': env.sarvamTtsKannadaSpeaker,
  };
}

function validateTextToSpeechInput(text, languageCode) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new AppError('Text is required for speech generation.', {
      statusCode: 400,
      code: 'TTS_TEXT_REQUIRED',
    });
  }

  const normalizedText = text.trim();
  if ([...normalizedText].length > 2500) {
    throw new AppError('Text must be 2,500 characters or fewer.', {
      statusCode: 400,
      code: 'TTS_TEXT_TOO_LONG',
    });
  }

  const speakersByLanguage = getSpeakersByLanguage();
  if (!Object.hasOwn(speakersByLanguage, languageCode)) {
    throw new AppError('Audio playback is not configured for this plan language yet. This plan remains available as text.', {
      statusCode: 400,
      code: 'TTS_VOICE_NOT_CONFIGURED',
    });
  }

  return { text: normalizedText, speaker: speakersByLanguage[languageCode] };
}

function mapSarvamError(status) {
  if (status === 401 || status === 403) {
    return new AppError('Sarvam authentication failed. Check the server API configuration.', {
      statusCode: 502,
      code: 'SARVAM_TTS_AUTH_FAILED',
    });
  }
  if (status === 429) {
    return new AppError('Sarvam is rate limiting speech generation. Please try again shortly.', {
      statusCode: 429,
      code: 'SARVAM_TTS_RATE_LIMITED',
    });
  }
  if (status >= 500) {
    return new AppError('Sarvam speech generation is temporarily unavailable.', {
      statusCode: 502,
      code: 'SARVAM_TTS_UNAVAILABLE',
    });
  }
  return new AppError('Sarvam could not generate audio for this request.', {
    statusCode: 502,
    code: 'SARVAM_TTS_REQUEST_FAILED',
  });
}

function decodeMp3(payload) {
  const encodedAudio = payload?.audios?.[0];
  if (
    typeof encodedAudio !== 'string' ||
    encodedAudio.length === 0 ||
    encodedAudio.length % 4 === 1 ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(encodedAudio)
  ) {
    throw new AppError('Sarvam returned no valid audio data.', {
      statusCode: 502,
      code: 'SARVAM_TTS_INVALID_AUDIO',
    });
  }

  const audio = Buffer.from(encodedAudio, 'base64');
  const canonicalBase64 = audio.toString('base64').replace(/=+$/, '');
  const suppliedBase64 = encodedAudio.replace(/=+$/, '');
  const hasMp3Signature =
    audio.length >= 4 &&
    ((audio.toString('ascii', 0, 3) === 'ID3') ||
      (audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0));

  if (audio.length === 0 || canonicalBase64 !== suppliedBase64 || !hasMp3Signature) {
    throw new AppError('Sarvam returned audio in an unexpected format.', {
      statusCode: 502,
      code: 'SARVAM_TTS_INVALID_AUDIO',
    });
  }

  return audio;
}

export async function synthesizeSpeech({ text, languageCode }) {
  const input = validateTextToSpeechInput(text, languageCode);
  if (!env.sarvamApiKey) {
    throw new AppError('Sarvam speech generation is not configured on the server.', {
      statusCode: 503,
      code: 'SARVAM_API_KEY_MISSING',
    });
  }

  let response;
  try {
    response = await fetch(SARVAM_TTS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': env.sarvamApiKey,
      },
      body: JSON.stringify({
        text: input.text,
        language_code: languageCode,
        model: SARVAM_TTS_MODEL,
        speaker: input.speaker,
        output_audio_codec: 'mp3',
        pace: 0.95,
        pitch: 0.0,
        loudness: 1.0,
        temperature: 0.6,
      }),
      signal: AbortSignal.timeout(TTS_TIMEOUT_MS),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new AppError('Sarvam speech generation timed out. Please try again.', {
        statusCode: 504,
        code: 'SARVAM_TTS_TIMEOUT',
      });
    }
    throw new AppError('Sarvam speech generation is temporarily unavailable.', {
      statusCode: 502,
      code: 'SARVAM_TTS_UNAVAILABLE',
    });
  }

  if (!response.ok) throw mapSarvamError(response.status);

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AppError('Sarvam returned an unreadable speech response.', {
      statusCode: 502,
      code: 'SARVAM_TTS_INVALID_RESPONSE',
    });
  }

  return {
    audio: decodeMp3(payload),
    requestId: typeof payload.request_id === 'string' ? payload.request_id : null,
  };
}

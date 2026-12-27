import { createHash } from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';
import { normalizeLanguageCode } from '../utils/language.js';

const SARVAM_STT_ENDPOINT = 'https://api.sarvam.ai/speech-to-text';

function hashBytes(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function attachDiagnostics(error, diagnostics) {
  if (diagnostics) error.audioDiagnostics = diagnostics;
  return error;
}

export async function transcribeWithSarvam(audioFile, { clientAudioDigest } = {}) {
  if (!env.sarvamApiKey) {
    throw new AppError('Sarvam speech-to-text is not configured on the server.', {
      statusCode: 503,
      code: 'SARVAM_API_KEY_MISSING',
    });
  }

  const form = new FormData();
  const audio = new Blob([audioFile.buffer], { type: audioFile.mimetype });
  const filename = audioFile.originalname || 'momentum-recording.webm';
  const forwardedBytes = Buffer.from(await audio.arrayBuffer());
  const receivedDigest = hashBytes(audioFile.buffer);
  const validClientDigest = /^[a-f0-9]{64}$/i.test(clientAudioDigest || '')
    ? clientAudioDigest.toLowerCase()
    : null;
  const diagnostics = env.nodeEnv === 'development'
    ? {
        receivedBytes: audioFile.size,
        receivedMimeType: audioFile.mimetype,
        receivedFilename: filename,
        clientBytesMatch: validClientDigest ? validClientDigest === receivedDigest : null,
        forwardedBytes: forwardedBytes.length,
        forwardedBytesMatch: hashBytes(forwardedBytes) === receivedDigest,
        upstreamFieldName: 'file',
        upstreamFilename: filename,
      }
    : null;
  if (diagnostics) console.info('[speech-to-text] upload integrity', diagnostics);

  if (diagnostics && diagnostics.clientBytesMatch === false) {
    throw attachDiagnostics(
      new AppError('The audio changed during upload. Please record again.', {
        statusCode: 400,
        code: 'AUDIO_INTEGRITY_CHECK_FAILED',
      }),
      diagnostics,
    );
  }
  if (diagnostics && !diagnostics.forwardedBytesMatch) {
    throw attachDiagnostics(
      new AppError('The audio could not be forwarded intact. Please record again.', {
        statusCode: 500,
        code: 'AUDIO_FORWARD_CHECK_FAILED',
      }),
      diagnostics,
    );
  }

  form.append('file', audio, filename);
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
      throw attachDiagnostics(
        new AppError('Sarvam transcription timed out. Please try a shorter recording.', {
          statusCode: 504,
          code: 'SARVAM_STT_TIMEOUT',
        }),
        diagnostics,
      );
    }
    throw attachDiagnostics(
      new AppError('Sarvam speech-to-text is temporarily unavailable.', {
        statusCode: 502,
        code: 'SARVAM_STT_UNAVAILABLE',
      }),
      diagnostics,
    );
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw attachDiagnostics(
        new AppError('Sarvam authentication failed. Check the server API configuration.', {
          statusCode: 502,
          code: 'SARVAM_STT_AUTH_FAILED',
        }),
        diagnostics,
      );
    }
    if (response.status === 429) {
      throw attachDiagnostics(
        new AppError('Sarvam is rate limiting transcription requests. Please try again shortly.', {
          statusCode: 429,
          code: 'SARVAM_STT_RATE_LIMITED',
        }),
        diagnostics,
      );
    }
    const isInputError = response.status === 400 || response.status === 422;
    throw attachDiagnostics(
      new AppError(
        isInputError
          ? `Sarvam rejected the recording (HTTP ${response.status}). Check the audio format and 30-second limit.`
          : `Sarvam transcription failed (HTTP ${response.status}). Please try again shortly.`,
        {
          statusCode: response.status >= 500 ? 502 : 422,
          code: 'SARVAM_STT_REQUEST_FAILED',
        },
      ),
      diagnostics,
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw attachDiagnostics(
      new AppError('Sarvam returned an invalid transcription response.', {
        statusCode: 502,
        code: 'SARVAM_STT_INVALID_RESPONSE',
      }),
      diagnostics,
    );
  }

  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload) ||
    !Object.hasOwn(payload, 'transcript') ||
    typeof payload.transcript !== 'string'
  ) {
    throw attachDiagnostics(
      new AppError('Sarvam returned an invalid transcription response.', {
        statusCode: 502,
        code: 'SARVAM_STT_INVALID_RESPONSE',
      }),
      diagnostics,
    );
  }

  if (!payload.transcript.trim()) {
    throw attachDiagnostics(
      new AppError('No speech was detected. Please try recording again.', {
        statusCode: 422,
        code: 'SARVAM_STT_EMPTY_TRANSCRIPT',
      }),
      diagnostics,
    );
  }

  return {
    transcript: payload.transcript.trim(),
    languageCode: normalizeLanguageCode(payload.language_code),
  };
}

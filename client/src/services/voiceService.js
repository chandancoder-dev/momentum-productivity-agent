/**
 * Dedicated voice transcription service boundary.
 *
 * Future milestone:
 * - Send captured audio FormData to the Express backend (e.g. POST /api/voice/transcribe).
 * - Backend calls Sarvam Saaras V4 with automatic language detection for
 *   multilingual and code-mixed audio.
 * - Never place Sarvam API keys or credentials in frontend code.
 */
export class VoiceServiceUnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = 'VoiceServiceUnavailableError';
  }
}

export async function transcribeAudio(audioBlob, { durationSeconds = 0 } = {}) {
  if (!audioBlob || audioBlob.size === 0) {
    throw new Error('No audio was captured. Please try speaking again.');
  }

  // Prepare multipart payload matching the planned backend transcription endpoint.
  const formData = new FormData();
  formData.append('audio', audioBlob, 'momentum-voice-input.webm');
  formData.append('language', 'auto');
  formData.append('durationSeconds', String(durationSeconds));

  const roundedSeconds = Math.max(0.1, durationSeconds).toFixed(1);
  const sizeKb = Math.max(1, Math.round(audioBlob.size / 1024));

  throw new VoiceServiceUnavailableError(
    `Audio captured (${roundedSeconds}s, ${sizeKb} KB). Live transcription via Sarvam Saaras V4 will connect in the voice integration milestone.`,
  );
}

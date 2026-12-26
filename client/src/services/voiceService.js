import { apiRequest } from './api.js';

export async function transcribeAudio(audioBlob, { durationSeconds = 0 } = {}) {
  if (!audioBlob || audioBlob.size === 0) {
    throw new Error('No audio was captured. Please try speaking again.');
  }
  if (durationSeconds > 30) {
    throw new Error('Recordings can be up to 30 seconds. Please try again with a shorter recording.');
  }

  const formData = new FormData();
  const mimeType = audioBlob.type.toLowerCase().split(';')[0];
  const extensionByMime = {
    'audio/webm': 'webm',
    'video/webm': 'webm',
    'audio/ogg': 'ogg',
    'audio/mp4': 'mp4',
    'audio/mpeg': 'mp3',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/aac': 'aac',
    'audio/flac': 'flac',
    'audio/3gpp': '3gp',
    'audio/amr': 'amr',
    'audio/aiff': 'aiff',
    'audio/x-aiff': 'aiff',
    'audio/x-ms-wma': 'wma',
  };
  const extension = extensionByMime[mimeType];
  if (!extension) {
    throw new Error('This browser recorded an unsupported audio format. Please try another browser.');
  }
  formData.append('audio', audioBlob, `momentum-voice-input.${extension}`);
  formData.append('durationSeconds', String(durationSeconds));

  const headers = {};
  if (import.meta.env.DEV && globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', await audioBlob.arrayBuffer());
    headers['X-Momentum-Audio-SHA256'] = [...new Uint8Array(digest)]
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  const result = await apiRequest('/api/agent/transcribe', {
    method: 'POST',
    body: formData,
    timeoutMs: 70000,
    headers,
  });
  if (typeof result?.transcript !== 'string') {
    throw new Error('The transcription service returned an invalid response. Please try again.');
  }
  const text = result.transcript.trim();
  if (!text) {
    throw new Error('No speech was detected. Please try recording again.');
  }
  return {
    text,
    languageCode: result.languageCode || null,
  };
}

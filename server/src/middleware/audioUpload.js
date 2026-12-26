import multer from 'multer';
import { AppError } from '../utils/appError.js';

const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const SUPPORTED_MIME_TYPES = new Set([
  'audio/webm',
  'video/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
  'audio/flac',
  'audio/3gpp',
  'audio/amr',
  'audio/aiff',
  'audio/x-aiff',
  'audio/x-ms-wma',
]);

export const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_AUDIO_BYTES,
    files: 1,
    fields: 1,
    fieldSize: 100,
  },
  fileFilter(_req, file, callback) {
    const mimeType = file.mimetype.toLowerCase().split(';')[0].trim();
    if (!SUPPORTED_MIME_TYPES.has(mimeType)) {
      return callback(
        new AppError('Unsupported audio format. Please record or upload WebM, WAV, MP3, OGG, MP4, AAC, or FLAC audio.', {
          statusCode: 415,
          code: 'UNSUPPORTED_AUDIO_FORMAT',
        }),
      );
    }
    return callback(null, true);
  },
});

export { MAX_AUDIO_BYTES };

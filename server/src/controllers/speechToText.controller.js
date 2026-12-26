import { transcribeWithSarvam } from '../services/speechToText.service.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

export async function transcribeAudio(req, res, next) {
  try {
    if (!req.file || !Buffer.isBuffer(req.file.buffer) || req.file.size === 0) {
      throw new AppError('An audio recording is required and cannot be empty.', {
        statusCode: 400,
        code: 'AUDIO_REQUIRED',
      });
    }

    const durationSeconds = Number(req.body?.durationSeconds);
    if (
      req.body?.durationSeconds !== undefined &&
      (!Number.isFinite(durationSeconds) || durationSeconds < 0 || durationSeconds > 30)
    ) {
      throw new AppError('Audio recording must be no longer than 30 seconds.', {
        statusCode: 400,
        code: 'AUDIO_DURATION_LIMIT',
      });
    }

    const clientAudioDigest =
      env.nodeEnv === 'development' ? req.get('X-Momentum-Audio-SHA256') : undefined;
    const result = await transcribeWithSarvam(req.file, { clientAudioDigest });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

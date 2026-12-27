import { synthesizeSpeech } from '../services/textToSpeech.service.js';

export async function textToSpeech(req, res, next) {
  try {
    const { audio, requestId } = await synthesizeSpeech({
      text: req.body?.text,
      languageCode: req.body?.languageCode,
    });

    res.status(200);
    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(audio.length),
      'Content-Disposition': 'inline; filename="momentum-speech.mp3"',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    if (requestId) res.set('X-Sarvam-Request-Id', requestId);
    return res.send(audio);
  } catch (error) {
    return next(error);
  }
}

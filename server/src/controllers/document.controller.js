import { getDocumentParseStatus, submitDocumentParse } from '../services/documentAi.service.js';

export async function parseDocument(req, res, next) {
  try {
    const result = await submitDocumentParse(req.file, {
      language: req.body?.language,
      contentType: req.body?.contentType,
      idempotencyKey: req.get('Idempotency-Key'),
    });
    return res.status(202).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function getDocumentJob(req, res, next) {
  try {
    const result = await getDocumentParseStatus(req.params.jobId);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

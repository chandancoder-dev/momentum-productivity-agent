import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';
import { validateDocumentFile } from '../utils/documentValidation.js';

const SARVAM_DOCUMENT_AI_BASE = 'https://api.sarvam.ai/doc-ai/v1/job';
const REQUEST_TIMEOUT_MS = 30000;
const JOB_TTL_MS = 30 * 60 * 1000;
const JOB_CAPACITY = 2000;
const TERMINAL_STATUSES = new Set(['completed', 'partially_completed', 'failed', 'rejected']);
const knownJobs = new Map();

function requireApiKey() {
  if (!env.sarvamApiKey) {
    throw new AppError('Document parsing is not configured on the server.', {
      statusCode: 503,
      code: 'SARVAM_API_KEY_MISSING',
    });
  }
}

function retryAfterSeconds(value) {
  if (!value) return null;
  const seconds = Number(value);
  const parsed = Number.isFinite(seconds) ? seconds : Math.ceil((Date.parse(value) - Date.now()) / 1000);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 300) : null;
}

function mapSarvamError(response) {
  const status = response.status;
  if (status === 401 || status === 403) {
    return new AppError('Sarvam Document AI authentication failed. Check the server API configuration.', {
      statusCode: 502,
      code: 'DOCUMENT_AI_AUTH_FAILED',
    });
  }
  if (status === 402) {
    return new AppError('Sarvam Document AI credits are unavailable for this request.', {
      statusCode: 402,
      code: 'DOCUMENT_AI_CREDITS_REQUIRED',
    });
  }
  if (status === 413) {
    return new AppError('Sarvam rejected the document size or page count. Use a file up to 100 MiB and 20 pages.', {
      statusCode: 413,
      code: 'DOCUMENT_AI_INPUT_TOO_LARGE',
    });
  }
  if (status === 429) {
    const error = new AppError('Sarvam Document AI is rate limiting requests. Wait and try again.', {
      statusCode: 429,
      code: 'DOCUMENT_AI_RATE_LIMITED',
    });
    error.retryAfterSeconds = retryAfterSeconds(response.headers.get('retry-after'));
    return error;
  }
  if (status === 503) {
    return new AppError('Sarvam Document AI is temporarily unavailable. Please try again shortly.', {
      statusCode: 503,
      code: 'DOCUMENT_AI_UNAVAILABLE',
    });
  }
  return new AppError('Sarvam Document AI could not process this request.', {
    statusCode: status >= 500 ? 502 : 400,
    code: 'DOCUMENT_AI_REQUEST_FAILED',
  });
}

async function requestSarvam(url, options = {}) {
  requireApiKey();
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        'api-subscription-key': env.sarvamApiKey,
        ...options.headers,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new AppError(
      error?.name === 'TimeoutError' || error?.name === 'AbortError'
        ? 'Sarvam Document AI timed out. Please try again.'
        : 'Unable to reach Sarvam Document AI right now.',
      {
        statusCode: error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 504 : 502,
        code: error?.name === 'TimeoutError' || error?.name === 'AbortError'
          ? 'DOCUMENT_AI_TIMEOUT'
          : 'DOCUMENT_AI_UNAVAILABLE',
      },
    );
  }
  if (!response.ok) throw mapSarvamError(response);
  return response;
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    throw new AppError('Sarvam Document AI returned an unreadable response.', {
      statusCode: 502,
      code: 'DOCUMENT_AI_INVALID_RESPONSE',
    });
  }
}

function rememberJob(jobId, filename) {
  const now = Date.now();
  for (const [id, job] of knownJobs) {
    if (job.expiresAt <= now) knownJobs.delete(id);
  }
  if (knownJobs.size >= JOB_CAPACITY) {
    const oldest = knownJobs.keys().next().value;
    if (oldest) knownJobs.delete(oldest);
  }
  knownJobs.set(jobId, { filename, expiresAt: now + JOB_TTL_MS });
}

export async function submitDocumentParse(file, { language, contentType, idempotencyKey }) {
  const document = await validateDocumentFile(file, { language, contentType });
  if (
    typeof idempotencyKey !== 'string' ||
    !/^[\x21-\x7E]{1,128}$/.test(idempotencyKey)
  ) {
    throw new AppError('A valid Idempotency-Key is required for document parsing.', {
      statusCode: 400,
      code: 'INVALID_IDEMPOTENCY_KEY',
    });
  }

  const form = new FormData();
  form.append('file', new Blob([document.buffer], { type: document.mimeType }), document.filename);
  form.append('language', document.language);
  form.append('output_format', 'md');
  form.append('content_type', document.contentType);

  const response = await requestSarvam(`${SARVAM_DOCUMENT_AI_BASE}/parse`, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: form,
  });
  const payload = await readJson(response);
  if (typeof payload?.job_id !== 'string' || !/^[A-Za-z0-9_-]{8,128}$/.test(payload.job_id)) {
    throw new AppError('Sarvam Document AI did not return a valid job identifier.', {
      statusCode: 502,
      code: 'DOCUMENT_AI_INVALID_RESPONSE',
    });
  }
  rememberJob(payload.job_id, document.filename);
  return {
    jobId: payload.job_id,
    status: typeof payload.status === 'string' ? payload.status : 'pending',
    filename: document.filename,
    pageCount: document.pageCount,
  };
}

function validateJobId(jobId) {
  if (typeof jobId !== 'string' || !/^[A-Za-z0-9_-]{8,128}$/.test(jobId)) {
    throw new AppError('Document job ID is invalid.', { statusCode: 400, code: 'INVALID_DOCUMENT_JOB_ID' });
  }
  const job = knownJobs.get(jobId);
  if (!job || job.expiresAt <= Date.now()) {
    knownJobs.delete(jobId);
    throw new AppError('This document job is unknown or expired. Upload the document again to restart parsing.', {
      statusCode: 404,
      code: 'DOCUMENT_JOB_NOT_FOUND',
    });
  }
  return job;
}

function extractText(payload) {
  const documents = Array.isArray(payload?.documents) ? payload.documents : [];
  const sections = [];
  for (const document of documents) {
    const pages = Array.isArray(document?.pages) ? [...document.pages] : [];
    pages.sort((a, b) => Number(a?.page_num || 0) - Number(b?.page_num || 0));
    for (const page of pages) {
      const blocks = Array.isArray(page?.blocks) ? [...page.blocks] : [];
      blocks.sort((a, b) => Number(a?.reading_order || 0) - Number(b?.reading_order || 0));
      for (const block of blocks) {
        if (typeof block?.text === 'string' && block.text.trim()) sections.push(block.text.trim());
      }
    }
  }
  return sections.join('\n\n');
}

export async function getDocumentParseStatus(jobId) {
  const job = validateJobId(jobId);
  const response = await requestSarvam(`${SARVAM_DOCUMENT_AI_BASE}/${encodeURIComponent(jobId)}/status`);
  const statusPayload = await readJson(response);
  const status = statusPayload?.status;
  if (!['pending', 'running', ...TERMINAL_STATUSES].includes(status)) {
    throw new AppError('Sarvam Document AI returned an unknown job status.', {
      statusCode: 502,
      code: 'DOCUMENT_AI_INVALID_STATUS',
    });
  }
  if (status === 'pending' || status === 'running') {
    return {
      jobId,
      filename: job.filename,
      status,
      retryAfterSeconds: retryAfterSeconds(response.headers.get('retry-after')) || 3,
      progress: statusPayload?.usage
        ? {
            pagesTotal: Number(statusPayload.usage.pages_total) || null,
            pagesProcessed: Number(statusPayload.usage.pages_processed) || null,
          }
        : null,
    };
  }

  if (status === 'failed' || status === 'rejected') {
    throw new AppError(
      status === 'rejected'
        ? 'Sarvam rejected this document. Check its format, clarity, and page limit, then try another copy.'
        : 'Sarvam could not parse this document. Try a clearer scan or a supported file format.',
      {
        statusCode: 422,
        code: status === 'rejected' ? 'DOCUMENT_PARSE_REJECTED' : 'DOCUMENT_PARSE_FAILED',
      },
    );
  }

  const resultsResponse = await requestSarvam(`${SARVAM_DOCUMENT_AI_BASE}/${encodeURIComponent(jobId)}/results`);
  const results = await readJson(resultsResponse);
  const content = extractText(results);
  const usage = statusPayload?.usage || results?.usage || {};
  const docs = Array.isArray(results?.documents) ? results.documents : [];
  const hasPageFailure = Number(usage.pages_failed) > 0 || docs.some((document) => document?.partial || document?.status === 'failed');
  const isPartial = status === 'partially_completed' || hasPageFailure;
  if (!content) {
    throw new AppError('Sarvam finished the job but returned no readable text. Try a clearer or different document.', {
      statusCode: 422,
      code: 'DOCUMENT_PARSE_EMPTY',
    });
  }

  return {
    jobId,
    filename: job.filename,
    status: isPartial ? 'partially_completed' : 'completed',
    content,
    warning: isPartial
      ? 'Some pages or sections could not be read. Review the available text carefully before creating a plan.'
      : null,
    pages: {
      total: Number(usage.pages_total) || null,
      succeeded: Number(usage.pages_succeeded) || null,
      failed: Number(usage.pages_failed) || 0,
    },
  };
}

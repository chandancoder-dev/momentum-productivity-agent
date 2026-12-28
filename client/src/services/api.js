import { parseDurationToMinutes } from '../utils/duration.js';

const configuredBaseUrl = import.meta.env?.VITE_API_BASE_URL?.trim();

// In development, empty base URL uses Vite's /api proxy to http://localhost:5000.
// Set VITE_API_BASE_URL to target a different backend host directly.
export const API_BASE_URL = configuredBaseUrl
  ? configuredBaseUrl.replace(/\/$/, '')
  : import.meta.env?.DEV
    ? ''
    : 'http://localhost:5000';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', retryAfterSeconds = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/**
 * Performs a JSON request against the Momentum backend API.
 */
export async function apiRequest(path, options = {}) {
  const { timeoutMs = 10000, signal: externalSignal, headers, ...rest } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException('Request aborted', 'AbortError');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: {
        Accept: 'application/json',
        ...headers,
      },
      signal: controller.signal,
    });

    let data = null;
    let responseText = '';
    try {
      responseText = await response.text();
      data = JSON.parse(responseText);
    } catch {
      data = null;
    }

    if (!response.ok) {
      const serverMessage = data?.error?.message;
      const serverCode = data?.error?.code || 'HTTP_ERROR';
      const isProxyFailure =
        response.status === 500 &&
        data === null &&
        /ECONNREFUSED|proxy error|http proxy error/i.test(responseText);
      throw new ApiError(
        serverMessage || (isProxyFailure
          ? 'The frontend could not connect to the backend. Make sure Express is running on port 5000.'
          : `Request failed (${response.status} ${response.statusText})`),
        {
          status: response.status,
          code: isProxyFailure ? 'BACKEND_UNAVAILABLE' : serverCode,
          retryAfterSeconds:
            Number(data?.error?.retryAfterSeconds) || Number(response.headers.get('retry-after')) || null,
        },
      );
    }

    if (data === null) {
      throw new ApiError('The server returned an invalid JSON response.', {
        status: response.status,
        code: 'INVALID_RESPONSE',
      });
    }

    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error?.name === 'AbortError' && !externalSignal?.aborted) {
      throw new ApiError('The request timed out. Please try again.', {
        status: 504,
        code: 'REQUEST_TIMEOUT',
      });
    }
    if (error instanceof TypeError) {
      const target = API_BASE_URL || 'http://localhost:5000';
      throw new ApiError(
        `Cannot reach the Momentum backend at ${target}. Make sure the server is running (npm run dev --prefix server).`,
        {
          status: 0,
          code: 'NETWORK_ERROR',
        },
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/** Requests generated plan speech and returns validated MP3 bytes as a Blob. */
export async function synthesizeSpeech({ text, languageCode }, options = {}) {
  const { timeoutMs = 70000, signal: externalSignal } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException('Request aborted', 'AbortError');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/agent/tts`, {
      method: 'POST',
      headers: {
        Accept: 'audio/mpeg',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text, languageCode }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      throw new ApiError(
        data?.error?.message || 'Could not generate audio for this plan. Please try again.',
        {
          status: response.status,
          code: data?.error?.code || 'TTS_REQUEST_FAILED',
        },
      );
    }

    if (!response.headers.get('content-type')?.toLowerCase().startsWith('audio/mpeg')) {
      throw new ApiError('The server returned an unsupported audio format.', {
        status: response.status,
        code: 'TTS_INVALID_AUDIO_TYPE',
      });
    }

    const audioBlob = await response.blob();
    if (audioBlob.size === 0) {
      throw new ApiError('The server returned an empty audio response.', {
        status: response.status,
        code: 'TTS_EMPTY_AUDIO',
      });
    }
    return audioBlob;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error?.name === 'AbortError' && !externalSignal?.aborted) {
      throw new ApiError('Audio generation timed out. Please try again.', {
        status: 504,
        code: 'TTS_TIMEOUT',
      });
    }
    if (error instanceof TypeError) {
      throw new ApiError('Could not reach the Momentum backend to generate audio.', {
        status: 0,
        code: 'TTS_NETWORK_ERROR',
      });
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
  }
}

/**
 * Checks connectivity with the Express backend health endpoint.
 */
export function checkBackendHealth(options) {
  return apiRequest('/api/health', options);
}

export async function getGoals(options = {}) {
  const response = await apiRequest('/api/goals', { timeoutMs: 15000, ...options });
  return response.goals || [];
}

export async function createGoal(goal, options = {}) {
  const response = await apiRequest('/api/goals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(goal),
    ...options,
  });
  return response.goal;
}

export async function updateGoal(id, changes, options = {}) {
  const response = await apiRequest(`/api/goals/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
    ...options,
  });
  return response.goal;
}

export async function getTasks(filters = {}, options = {}) {
  const query = new URLSearchParams();
  if (filters.associatedGoal) query.set('associatedGoal', filters.associatedGoal);
  if (filters.status) query.set('status', filters.status);
  const suffix = query.size ? `?${query.toString()}` : '';
  const response = await apiRequest(`/api/tasks${suffix}`, { timeoutMs: 15000, ...options });
  return response.tasks || [];
}

export async function createTask(task, options = {}) {
  const response = await apiRequest('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task),
    ...options,
  });
  return response.task;
}

export async function updateTask(id, changes, options = {}) {
  const response = await apiRequest(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
    ...options,
  });
  return response.task;
}

export async function completeTask(id, options = {}) {
  const response = await apiRequest(`/api/tasks/${encodeURIComponent(id)}/complete`, {
    method: 'PATCH',
    ...options,
  });
  return response.task;
}

export async function deleteTask(id, options = {}) {
  return apiRequest(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    ...options,
  });
}

export async function getPlans(options = {}) {
  const response = await apiRequest('/api/plans', { timeoutMs: 15000, ...options });
  return response.plans || [];
}

export async function getVoiceAgentConfig(options = {}) {
  const response = await apiRequest('/api/agent/voice/config', {
    timeoutMs: 15000,
    ...options,
  });
  return response.config;
}

export function submitDocumentParse({ file, language, contentType }, options = {}) {
  const formData = new FormData();
  formData.append('file', file, file.name);
  formData.append('language', language);
  formData.append('contentType', contentType);
  const idempotencyKey =
    options.idempotencyKey ||
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  const { idempotencyKey: _key, ...requestOptions } = options;
  return apiRequest('/api/documents/parse', {
    ...requestOptions,
    method: 'POST',
    headers: { ...requestOptions.headers, 'Idempotency-Key': idempotencyKey },
    body: formData,
    timeoutMs: requestOptions.timeoutMs ?? 120000,
  });
}

export function getDocumentParseStatus(jobId, options = {}) {
  return apiRequest(`/api/documents/parse/${encodeURIComponent(jobId)}`, {
    timeoutMs: 15000,
    ...options,
  });
}

export async function getPlan(id, options = {}) {
  const response = await apiRequest(`/api/plans/${encodeURIComponent(id)}`, options);
  return response.plan;
}

export async function deletePlan(id, options = {}) {
  return apiRequest(`/api/plans/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    ...options,
  });
}

/**
 * Submits a natural-language goal to Sarvam 105B via the Express backend.
 * Converts natural-language durations into integer minutes before sending.
 */
export function generateAgentPlan(
  { goal, deadline, dailyAvailableMinutes, totalAvailableMinutes, languageCode, referenceMaterial },
  options = {},
) {
  const payload = { goal, languageCode };
  if (referenceMaterial !== undefined) payload.referenceMaterial = referenceMaterial;
  if (deadline) payload.deadline = deadline;

  if (
    dailyAvailableMinutes !== undefined &&
    dailyAvailableMinutes !== null &&
    dailyAvailableMinutes !== ''
  ) {
    const parsedDaily = parseDurationToMinutes(dailyAvailableMinutes);
    if (parsedDaily === null) {
      return Promise.reject(
        new ApiError(
          'Could not understand the daily available time. Try "90 minutes", "2.5 hours", or "1 hour 30 minutes".',
          { status: 400, code: 'INVALID_DURATION' },
        ),
      );
    }
    payload.dailyAvailableMinutes = parsedDaily;
  }

  if (
    totalAvailableMinutes !== undefined &&
    totalAvailableMinutes !== null &&
    totalAvailableMinutes !== ''
  ) {
    const parsedTotal = parseDurationToMinutes(totalAvailableMinutes);
    if (parsedTotal === null) {
      return Promise.reject(
        new ApiError(
          'Could not understand the total available time. Try "6 hours", "2.5 hours", or "90 minutes".',
          { status: 400, code: 'INVALID_DURATION' },
        ),
      );
    }
    payload.totalAvailableMinutes = parsedTotal;
  }

  const { idempotencyKey: suppliedIdempotencyKey, headers: suppliedHeaders, ...requestOptions } = options;
  const idempotencyKey =
    suppliedIdempotencyKey ||
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

  return apiRequest('/api/agent/plan', {
    ...requestOptions,
    method: 'POST',
    headers: {
      ...suppliedHeaders,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(payload),
    timeoutMs: requestOptions.timeoutMs ?? 65000,
  });
}

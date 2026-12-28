import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

const SARVAM_APP_RUNTIME_URL = 'https://apps.sarvam.ai/api/app-runtime/';
const VOICE_AGENT_REQUEST_TIMEOUT_MS = 15000;

function requireVoiceAgentConfiguration() {
  const config = {
    apiKey: env.sarvamVoiceAgentApiKey,
    orgId: env.sarvamVoiceAgentOrgId,
    workspaceId: env.sarvamVoiceAgentWorkspaceId,
    appId: env.sarvamVoiceAgentAppId,
  };
  const missing = Object.entries(config)
    .filter(([, value]) => typeof value !== 'string' || !value.trim())
    .map(([name]) => name);

  if (missing.length) {
    throw new AppError(
      'Sarvam Voice Agents is not configured. Set SARVAM_VOICE_AGENT_API_KEY and the organization, workspace, and app IDs on the server.',
      { statusCode: 503, code: 'VOICE_AGENT_NOT_CONFIGURED' },
    );
  }
  return config;
}

export function getVoiceAgentClientConfig() {
  const { orgId, workspaceId, appId } = requireVoiceAgentConfiguration();
  return {
    org_id: orgId,
    workspace_id: workspaceId,
    app_id: appId,
  };
}

function invalidSessionRequest() {
  throw new AppError('Voice session configuration is invalid.', {
    statusCode: 400,
    code: 'VOICE_AGENT_INVALID_SESSION',
  });
}

function mapUpstreamError(status, retryAfterSeconds) {
  const messages = {
    401: 'Sarvam Voice Agents authentication failed. Check its server-side API key.',
    402: 'Sarvam Voice Agents has insufficient credits for this session.',
    403: 'Sarvam Voice Agents denied access. Check the key and workspace permissions.',
    404: 'The configured Sarvam Voice Agent app, workspace, or organization was not found.',
    429: 'Sarvam Voice Agents is rate limiting session requests. Please try again shortly.',
  };
  const statusCode = status === 401 || status === 402 || status === 403 || status === 404 || status === 429
    ? status
    : 502;
  const error = new AppError(
    messages[status] || 'Sarvam Voice Agents is temporarily unavailable.',
    { statusCode, code: `SARVAM_VOICE_AGENT_${status}` },
  );
  if (statusCode === 429 && retryAfterSeconds) {
    error.retryAfterSeconds = retryAfterSeconds;
  }
  return error;
}

export async function getVoiceAgentSignedUrl({
  orgId,
  workspaceId,
  appId,
  interactionType,
  version,
}) {
  const config = requireVoiceAgentConfiguration();
  if (
    orgId !== config.orgId ||
    workspaceId !== config.workspaceId ||
    appId !== config.appId ||
    interactionType !== 'call'
  ) {
    invalidSessionRequest();
  }

  if (version !== undefined && !/^[1-9]\d{0,5}$/.test(version)) {
    invalidSessionRequest();
  }

  const requestUrl = new URL(
    `orgs/${encodeURIComponent(config.orgId)}/workspaces/${encodeURIComponent(config.workspaceId)}/apps/${encodeURIComponent(config.appId)}/url`,
    SARVAM_APP_RUNTIME_URL,
  );
  requestUrl.searchParams.set('interaction_type', interactionType);
  if (version !== undefined) requestUrl.searchParams.set('version', version);

  let response;
  try {
    response = await fetch(requestUrl, {
      method: 'GET',
      headers: { 'X-API-Key': config.apiKey },
      signal: AbortSignal.timeout(VOICE_AGENT_REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new AppError('Sarvam Voice Agents session setup timed out. Please try again.', {
        statusCode: 504,
        code: 'SARVAM_VOICE_AGENT_TIMEOUT',
      });
    }
    throw new AppError('Could not reach Sarvam Voice Agents. Please try again shortly.', {
      statusCode: 502,
      code: 'SARVAM_VOICE_AGENT_UNAVAILABLE',
    });
  }

  if (!response.ok) {
    const retryAfter = Number(response.headers.get('x-retry-after') || response.headers.get('retry-after'));
    throw mapUpstreamError(
      response.status,
      Number.isInteger(retryAfter) && retryAfter > 0 ? retryAfter : null,
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AppError('Sarvam Voice Agents returned an unreadable session response.', {
      statusCode: 502,
      code: 'SARVAM_VOICE_AGENT_INVALID_RESPONSE',
    });
  }

  if (typeof payload?.url !== 'string' || typeof payload?.reference_id !== 'string' || !payload.reference_id.trim()) {
    throw new AppError('Sarvam Voice Agents returned an incomplete session response.', {
      statusCode: 502,
      code: 'SARVAM_VOICE_AGENT_INVALID_RESPONSE',
    });
  }

  let signedUrl;
  try {
    signedUrl = new URL(payload.url);
  } catch {
    throw new AppError('Sarvam Voice Agents returned an invalid session URL.', {
      statusCode: 502,
      code: 'SARVAM_VOICE_AGENT_INVALID_RESPONSE',
    });
  }
  if (signedUrl.protocol !== 'wss:') {
    throw new AppError('Sarvam Voice Agents returned an insecure session URL.', {
      statusCode: 502,
      code: 'SARVAM_VOICE_AGENT_INVALID_RESPONSE',
    });
  }

  return { url: signedUrl.href, reference_id: payload.reference_id };
}

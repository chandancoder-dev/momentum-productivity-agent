import {
  getVoiceAgentClientConfig,
  getVoiceAgentSignedUrl,
} from '../services/voiceAgent.service.js';

export function getVoiceAgentConfig(_req, res, next) {
  try {
    res.set('Cache-Control', 'no-store').json({
      config: getVoiceAgentClientConfig(),
    });
  } catch (error) {
    next(error);
  }
}

export async function getVoiceAgentSessionUrl(req, res, next) {
  try {
    const session = await getVoiceAgentSignedUrl({
      orgId: req.params.orgId,
      workspaceId: req.params.workspaceId,
      appId: req.params.appId,
      interactionType: req.query.interaction_type,
      version: req.query.version,
    });
    res.set('Cache-Control', 'no-store');
    res.json(session);
  } catch (error) {
    if (Number.isInteger(error?.retryAfterSeconds)) {
      res.set('X-Retry-After', String(error.retryAfterSeconds));
    }
    next(error);
  }
}

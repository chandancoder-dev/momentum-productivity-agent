import { Router } from 'express';
import { createAgentPlan } from '../controllers/agent.controller.js';
import { transcribeAudio } from '../controllers/speechToText.controller.js';
import { textToSpeech } from '../controllers/textToSpeech.controller.js';
import { audioUpload } from '../middleware/audioUpload.js';
import {
  getVoiceAgentConfig,
  getVoiceAgentSessionUrl,
} from '../controllers/voiceAgent.controller.js';
import { voiceAgentSessionRateLimit } from '../middleware/voiceAgentRateLimit.js';

const router = Router();

router.post('/plan', createAgentPlan);
router.post('/transcribe', audioUpload.single('audio'), transcribeAudio);
router.post('/tts', textToSpeech);
router.get('/voice/config', getVoiceAgentConfig);
router.get(
  '/voice/orgs/:orgId/workspaces/:workspaceId/apps/:appId/url',
  voiceAgentSessionRateLimit,
  getVoiceAgentSessionUrl,
);

export default router;

import { Router } from 'express';
import { createAgentPlan } from '../controllers/agent.controller.js';
import { transcribeAudio } from '../controllers/speechToText.controller.js';
import { textToSpeech } from '../controllers/textToSpeech.controller.js';
import { audioUpload } from '../middleware/audioUpload.js';

const router = Router();

router.post('/plan', createAgentPlan);
router.post('/transcribe', audioUpload.single('audio'), transcribeAudio);
router.post('/tts', textToSpeech);

export default router;

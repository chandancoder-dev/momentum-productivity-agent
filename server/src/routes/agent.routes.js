import { Router } from 'express';
import { createAgentPlan } from '../controllers/agent.controller.js';
import { transcribeAudio } from '../controllers/speechToText.controller.js';
import { audioUpload } from '../middleware/audioUpload.js';

const router = Router();

router.post('/plan', createAgentPlan);
router.post('/transcribe', audioUpload.single('audio'), transcribeAudio);

export default router;

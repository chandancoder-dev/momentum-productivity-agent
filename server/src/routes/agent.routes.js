import { Router } from 'express';
import { createAgentPlan } from '../controllers/agent.controller.js';

const router = Router();

router.post('/plan', createAgentPlan);

export default router;

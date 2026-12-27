import { Router } from 'express';
import { getDocumentJob, parseDocument } from '../controllers/document.controller.js';
import { documentUpload } from '../middleware/documentUpload.js';

const router = Router();

router.post('/parse', documentUpload.single('file'), parseDocument);
router.get('/parse/:jobId', getDocumentJob);

export default router;

// server/routes/weightLogs.js
import express from 'express';
import { createWeightLog, listWeightLogs } from '../controllers/weightLogController.js';

const router = express.Router();

router.post('/users/:id/weight-logs', createWeightLog);
router.get('/users/:id/weight-logs', listWeightLogs);

export default router;

// server/routes/weighins.js
import express from 'express';
import {
  getWeighInSettings,
  updateWeighInSettings,
  createWeighIn,
  listWeighIns,
  verifyWeighIn,
} from '../controllers/weighInController.js';

const router = express.Router();

// Tournament weigh-in settings
router.get('/tournaments/:id/weighin-settings', getWeighInSettings);
router.put('/tournaments/:id/weighin-settings', updateWeighInSettings);

// Tournament weigh-in submissions & listing
router.post('/tournaments/:id/weighins', createWeighIn);
router.get('/tournaments/:id/weighins', listWeighIns);

// Verification of a submitted weigh-in
router.post('/weighins/:weighInId/verify', verifyWeighIn);

export default router;

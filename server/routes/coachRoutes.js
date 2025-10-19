// File: server/routes/coachRoutes.ts
import express from 'express';
import { authenticateToken } from '../middleware/authenticateToken.js';
import {
  getCoachOverview,
  getCoachWrestlers,
  getCoachTournaments,
  updateCoachProfile,
  addMyWrestler,
  removeMyWrestler,
  assignCoachRole,
  getCoachNotifications,
} from '../controllers/coachController.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/overview', getCoachOverview);
router.get('/my-wrestlers', getCoachWrestlers);
router.get('/my-tournaments', getCoachTournaments);

router.put('/', updateCoachProfile);
router.post('/my-wrestlers', addMyWrestler);
router.delete('/my-wrestlers/:wrestlerId', removeMyWrestler);
router.post('/:id/roles', assignCoachRole);
router.get('/notifications', getCoachNotifications);

export default router;

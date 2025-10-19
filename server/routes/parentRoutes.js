import express from 'express';
import { authenticateToken } from '../middleware/authenticateToken.js';
import { authorizeRole } from '../middleware/authorizeRole.js';
import { getChildrenWithTournaments,
    getChildRegistrations,
  getChildPayments,
  getChildSubscriptions
 } from '../controllers/parentController.js';

const router = express.Router();

// GET /api/parents/:id/children
router.get('/:id/children', authenticateToken ,getChildrenWithTournaments);
router.get('/:id/children/:childId/registrations',
    authenticateToken, getChildRegistrations);
router.get('/:id/children/:childId/payments',
    authenticateToken, getChildPayments);
router.get('/:id/children/:childId/subscriptions',
    authenticateToken, getChildSubscriptions);

export default router;

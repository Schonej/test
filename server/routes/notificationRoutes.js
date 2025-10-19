import express from 'express';
import { authenticateToken } from '../middleware/authenticateToken.js';
import { authorizeRole } from '../middleware/authorizeRole.js';
import {
  listMyNotifications,
  markRead,
  sendToUsers,
  broadcastToTournament,
} from '../controllers/notificationController.js';

const router = express.Router();

// Auth required for everything here
router.use(authenticateToken);

// Read / manage my own notifications
router.get('/', listMyNotifications);
router.patch('/:id/read', markRead);

// Send notifications
// Broad permission for platform operators:
router.post('/send',
  authorizeRole(['Admin', 'SuperAdmin', 'Staff']),
  sendToUsers
);

// Tournament-scoped broadcast (allow Coaches too)
router.post('/tournaments/:id/broadcast',
  authorizeRole(['Admin', 'SuperAdmin', 'Staff', 'Coach']),
  broadcastToTournament
);

export default router;

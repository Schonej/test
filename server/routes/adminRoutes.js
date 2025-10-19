// routes/adminRouter.js

import express from 'express';
import { authenticateToken } from '../middleware/authenticateToken.js';
import { authorizeRole } from '../middleware/authorizeRole.js';
import {
  getUserStats,
  getRoleAssignmentStats,
  getDashboardStats,
  getSystemLogs,
} from '../controllers/adminController.js';

const router = express.Router();

// Only Admins and SuperAdmins may access these
router.get(
  '/user-counts',
  authenticateToken,
  authorizeRole(['Admin', 'SuperAdmin']),
  getUserStats
);

router.get(
  '/role-assignments',
  authenticateToken,
  authorizeRole(['Admin', 'SuperAdmin']),
  getRoleAssignmentStats
);

// 📊 General system stats (any authenticated user)
router.get(
  '/dashboard-stats',
  authenticateToken,
  getDashboardStats
);

// 📜 System logs – Admin & SuperAdmin only
router.get(
  '/system-logs',
  authenticateToken,
  authorizeRole(['Admin', 'SuperAdmin']),
  getSystemLogs
);

export default router;

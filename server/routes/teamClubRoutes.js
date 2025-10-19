// File: server/routes/teamClubRoutes.js

import express from 'express';
import {
  getTeamById,
  getTeamRoster,
  getTeamTournaments,
  getCoachTeams,
} from '../controllers/teamClubController.js';
import { authenticateToken } from '../middleware/authenticateToken.js';
import { authorizeRole } from '../middleware/authorizeRole.js';

const router = express.Router();

/**
 * Public (or authenticated) team lookup
 * GET /api/teams/:id
 */
router.get(
  '/:id',
  authenticateToken,
  getTeamById
);

/**
 * Team roster (members)
 * GET /api/teams/:id/wrestlers
 */
router.get(
  '/:id/wrestlers',
  authenticateToken,
  getTeamRoster
);

/**
 * Tournaments affiliated with a team
 * GET /api/teams/:id/tournaments
 */
router.get(
  '/:id/tournaments',
  authenticateToken,
  getTeamTournaments
);

/**
 * Teams for the logged-in coach
 * GET /api/teams/my-teams
 */
router.get(
  '/my-teams',
  authenticateToken,
  authorizeRole(['Coach', 'SuperAdmin']),
  getCoachTeams
);

export default router;

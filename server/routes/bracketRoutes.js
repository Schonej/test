// File: server/routes/bracketRoutes.js

import express from 'express';
import {
  getBracketByTournamentId,
  generateBrackets,
  getWrestlerBracketMatches,
  updateBracketMatch,
} from '../controllers/bracketController.js';

import { authenticateToken } from '../middleware/authenticateToken.js';
import { authorizeRole }     from '../middleware/authorizeRole.js';
import { hasMatchControl } from '../lib/auth/roleUtils.js';


const router = express.Router();

/**
 * GET  /api/brackets/:tournamentId
 * Fetch full bracket + matches + rankings
 */
router.get(
  '/:tournamentId',
  authenticateToken,
  getBracketByTournamentId
);

/**
 * POST /api/brackets/:tournamentId/generate
 * Regenerate bracket(s); only SuperAdmin or Admin
 */
router.post(
  '/:tournamentId/generate',
  authenticateToken,
  authorizeRole(['SuperAdmin', 'Admin']),
  generateBrackets
);

/**
 * GET  /api/brackets/:tournamentId/wrestlers/:wrestlerId/matches
 * Fetch a wrestler’s matches in this bracket
 */
router.get(
  '/:tournamentId/wrestlers/:wrestlerId/matches',
  authenticateToken,
  getWrestlerBracketMatches
);

/**
 * PATCH /api/brackets/:tournamentId/matches/:matchId
 * Update a single match; requires match-control permission
 */
router.patch(
  '/:tournamentId/matches/:matchId',
  authenticateToken,
  hasMatchControl,
  updateBracketMatch
);

export default router;

// server/routes/tournamentRoutes.js
import express from 'express';
import { authenticateToken } from '../middleware/authenticateToken.js';
import { authorizeRole } from '../middleware/authorizeRole.js';
import * as ctrl from '../controllers/tournamentController.js';

const publicRouter = express.Router();
const protectedRouter = express.Router();

// ── PUBLIC READ-ONLY ───────────────────────────────────────────────────────────
publicRouter.get('/', ctrl.getTournaments);

publicRouter.get(
  '/my-tournaments',
  authenticateToken,
  ctrl.getMyTournaments
);

publicRouter.get('/:id', ctrl.getTournamentPublicById);
publicRouter.get('/:id/matches', ctrl.getTournamentMatches);
publicRouter.get('/:id/wrestlers', ctrl.getTournamentWrestlers);

// ── PROTECTED WRITE & MODIFY ───────────────────────────────────────────────────
protectedRouter.use(
  authenticateToken,
  authorizeRole(['Coach', 'Staff', 'Admin', 'SuperAdmin'])
);

protectedRouter.get('/:id', ctrl.getTournamentById );
protectedRouter.post('/', ctrl.createTournament);
protectedRouter.post('/:id/wrestlers', ctrl.bulkAddWrestlers);
protectedRouter.post('/:id/generate-matches', ctrl.generateMatches);
protectedRouter.post('/:id/regenerate-matches', ctrl.regenerateMatches);
protectedRouter.post('/:id/register-wrestlers', ctrl.registerWrestlers); // New bulk registration route

protectedRouter.put('/:id/wrestlers/:twId/check-in', ctrl.checkInWrestler);

protectedRouter.put('/:id/wrestlers/:twId/weigh-in', ctrl.weighInWrestler);
protectedRouter.put('/:id', ctrl.updateTournament);
protectedRouter.delete('/:id', ctrl.deleteTournament);

export { publicRouter, protectedRouter };

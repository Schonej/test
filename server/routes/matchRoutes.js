// server/routes/matchRoutes.js
import express from 'express';
import { authenticateToken } from '../middleware/authenticateToken.js';
import {
  createMatch,
  getMatches,
  getMyMatches,
  updateMatch,
  deleteMatch,
  updateMatchStartTime,
  getHighlightMatches,
  seedTournament,
  generateMatchesController,
  getScheduleController,
  getLiveMatches,
  commitScheduleController,
  getMatchById,
  scoreMatch,          // <-- ADD THIS
  completeMatch  
} from '../controllers/matchController.js';

const publicRouter = express.Router();
const protectedRouter = express.Router();

// PUBLIC (no JWT required)
publicRouter.get('/',               getMatches);          // GET    /api/matches
publicRouter.get('/highlights',     getHighlightMatches); // GET    /api/matches/highlights


// PROTECTED (JWT + per-method auth)
protectedRouter.use(authenticateToken);
protectedRouter.get('/my',                                getMyMatches);             // GET    /api/matches/my
protectedRouter.post('/',                                createMatch);              // POST   /api/matches
protectedRouter.patch('/:id',                            updateMatch);              // PATCH  /api/matches/:id
protectedRouter.delete('/:id',                           deleteMatch);              // DELETE /api/matches/:id
protectedRouter.post('/:id/start',                       updateMatchStartTime);     // POST   /api/matches/:id/start

// Tournament-scoped under /api/matches/tournaments/:id/*
protectedRouter.post(
  '/tournaments/:id/seed',                              seedTournament           // POST   /api/matches/tournaments/:id/seed
);
protectedRouter.post(
  '/tournaments/:id/matches/generate',                   generateMatchesController // POST   /api/matches/tournaments/:id/matches/generate
);
protectedRouter.get(
  '/tournaments/:id/schedule',                          getScheduleController     // GET    /api/matches/tournaments/:id/schedule
);
protectedRouter.post(
  '/tournaments/:id/schedule/commit',                    commitScheduleController  // POST   /api/matches/tournaments/:id/schedule/commit
);

// In server/routes/matchRoutes.js (protectedRouter section)
protectedRouter.get('/:id',            getMatchById);      // GET    /api/matches/:id
protectedRouter.get('/live',           getLiveMatches);    // GET    /api/matches/live
protectedRouter.patch('/:id/score',    scoreMatch);        // PATCH  /api/matches/:id/score
protectedRouter.post('/:id/complete',  completeMatch);     // POST   /api/matches/:id/complete


export { publicRouter, protectedRouter };

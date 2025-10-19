// server/routes/roster.js
import express from 'express';
import {
  checkInWrestler,
  updateSeed,
  removeFromTournament,
} from '../controllers/rosterController.js';

const router = express.Router();

// Check-in / seed / remove for a TournamentWrestler
router.post('/tournaments/:id/roster/:userId/check-in', checkInWrestler);
router.put('/tournaments/:id/roster/:userId/seed', updateSeed);
router.delete('/tournaments/:id/roster/:userId', removeFromTournament);

export default router;

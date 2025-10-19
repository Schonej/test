// server/routes/generateMatchesRoutes.js
import express from 'express';
import prisma from '../prisma.js';
import { hasMatchControl } from '../../web/src/lib/auth/roleUtils.js';
import { generateSingleElimBracket } from '../services/singleElimGenerator.js';
import { generateRoundRobinBracket } from '../services/roundRobinGenerator.js';

const router = express.Router();

/**
 * POST /api/tournaments/:id/generate-matches
 * Regenerate the bracket for a tournament, provided no match has been scored yet.
 */
router.post('/:id/generate-matches', async (req, res) => {
  const tournamentId = Number(req.params.id);
  if (Number.isNaN(tournamentId)) {
    return res.status(400).json({ error: 'Invalid tournament ID' });
  }

  try {
    // Tournament-scoped guard
    if (!hasMatchControl(req.user, tournamentId)) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }

    // Load tournament with bracket structure and existing matches
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        bracketStructure: true,
        matches: true,
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    // Block regeneration if any match is scored
    if (tournament.matches.some(m => m.scoreCompetitor1 !== null || m.scoreCompetitor2 !== null)) {
      return res.status(400).json({ error: 'Matches already scored; cannot regenerate.' });
    }

    // Delete existing matches
    await prisma.match.deleteMany({ where: { tournamentId } });

    // Get participant IDs
    const entries = await prisma.tournamentWrestler.findMany({
      where: { tournamentId },
      select: { userId: true },
    });

    const participantIds = entries.map(e => e.userId);
    if (participantIds.length < 2) {
      return res.status(400).json({ error: 'Not enough participants to generate a bracket' });
    }

    // Select generator
    let newMatches = [];
    const typeName = tournament.bracketStructure.name;

    if (typeName === 'Single Elimination') {
      newMatches = generateSingleElimBracket(participantIds);
    } else if (typeName === 'Round Robin') {
      newMatches = generateRoundRobinBracket(participantIds);
    } else {
      return res.status(400).json({ error: `Unsupported bracket type: ${typeName}` });
    }

    // Insert matches
    await prisma.match.createMany({
      data: newMatches.map(m => ({
        tournamentId,
        competitor1Id: m.competitor1Id,
        competitor2Id: m.competitor2Id,
        scoreCompetitor1: m.scoreCompetitor1,
        scoreCompetitor2: m.scoreCompetitor2,
        round: m.round,
        scheduled_at: m.scheduled_at || null,
        video_url: m.video_url || null,
        matNumber: m.matNumber,
      })),
    });

    return res.json({
      message: 'Matches regenerated successfully',
      count: newMatches.length,
    });
  } catch (err) {
    console.error('Error in generate-matches route:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

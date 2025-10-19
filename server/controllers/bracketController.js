// server/controllers/bracketController.js

import prisma from '../prisma.js';
import { runSingleElimination } from '../lib/brackets/singleElim.js';
import { runDoubleElimination } from '../lib/brackets/doubleElim.js';
import { runPoolPlay } from '../lib/brackets/poolElim.js';
import { runRoundRobin } from '../lib/brackets/roundRobin.js';
import { generateRankingTable } from '../lib/brackets/utils/bracketHelpers.js';

/** ────────────────────────────────────────────────────────────────────────────
 * Helpers
 * ─────────────────────────────────────────────────────────────────────────── */
function normalizeStyle(style, tournament) {
  const s = (style || tournament?.bracketStructure?.name || 'single elimination')
    .toString()
    .trim()
    .toLowerCase();

  if (s.startsWith('single')) return 'single';
  if (s.startsWith('double')) return 'double';
  if (s.startsWith('round')) return 'round-robin';
  if (s.includes('pool')) return 'pool';
  // default
  return 'single';
}

function sexMatches(grouping, userSex) {
  // grouping: 'Boys' | 'Girls' | 'Mixed' | undefined
  if (!grouping || grouping === 'Mixed') return true;
  const val = (userSex || '').toString().toLowerCase();
  if (grouping === 'Boys') return val === 'm' || val === 'male' || val === 'boy' || val === 'boys';
  if (grouping === 'Girls') return val === 'f' || val === 'female' || val === 'girl' || val === 'girls';
  return true;
}

function buildGroups(tournamentWrestlers, {
  genderGrouping,
  divisionFilters,
  weightFilters,
} = {}) {
  const groups = {};
  for (const tw of tournamentWrestlers) {
    const u = tw.user;
    if (!sexMatches(genderGrouping, u?.sex)) continue;

    const division = tw.division || 'Any';
    const weight   = tw.weight_class || 'Open';

    if (Array.isArray(divisionFilters) && divisionFilters.length && !divisionFilters.includes(division)) {
      continue;
    }
    if (Array.isArray(weightFilters) && weightFilters.length && !weightFilters.includes(weight)) {
      continue;
    }

    const key = `${division}::${weight}`;
    if (!groups[key]) groups[key] = [];
    // enrich minimal shape used by generators
    groups[key].push({
      ...tw.user,
      ...tw,
      userId: tw.userId,
      teamId: tw.user?.teamId ?? null,
      division,
      weight_class: weight,
    });
  }
  return groups;
}

function conditionsFromGroupKeys(tournamentId, groupKeys) {
  // delete only the slices we’re regenerating
  return groupKeys.map((k) => {
    const [division, weight_class] = k.split('::');
    return { tournamentId, division, weight_class };
  });
}

/** ────────────────────────────────────────────────────────────────────────────
 * GET /api/brackets/:tournamentId
 * Fetch full bracket + matches + rankings
 * ─────────────────────────────────────────────────────────────────────────── */
export async function getBracketByTournamentId(req, res) {
  const tournamentId = Number(req.params.tournamentId);
  try {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        tournamentWrestlers: { include: { user: true } },
        bracketStructure: true,
      },
    });
    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const matches = await prisma.match.findMany({
      where: { tournamentId },
      orderBy: [{ round: 'asc' }, { matNumber: 'asc' }],
    });

    return res.json({
      tournament,
      matches,
      rankings: generateRankingTable(
        tournament.tournamentWrestlers.map(tw => ({ ...tw.user, userId: tw.userId })),
        matches
      ),
    });
  } catch (err) {
    console.error('Error fetching bracket:', err);
    return res.status(500).json({ error: 'Failed to fetch bracket' });
  }
}

/** ────────────────────────────────────────────────────────────────────────────
 * @swagger
 * /api/brackets/{tournamentId}/generate:
 *   post:
 *     summary: Generate or regenerate bracket(s) for a tournament
 *     tags: [Brackets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: tournamentId
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               style:
 *                 type: string
 *                 enum: [single, double, round-robin, pool]
 *                 description: Bracket style; falls back to tournament.bracketStructure
 *               options:
 *                 type: object
 *                 properties:
 *                   genderGrouping: { type: string, enum: [Boys, Girls, Mixed] }
 *                   divisionFilters: { type: array, items: { type: string } }
 *                   weightFilters: { type: array, items: { type: string } }
 *                   manualSeedOrder:
 *                     type: object
 *                     additionalProperties:
 *                       type: array
 *                       items: { type: integer }
 *                     description: Map of "Division::Weight" -> ordered userId[] seed list
 *                   seedingWeights:
 *                     type: object
 *                     description: Optional weighting for seeding composite
 *                   avoidSameTeamMatchups: { type: boolean }
 *                   includeConsolationMatches: { type: boolean }
 *                   includePlacementMatches: { type: boolean }
 *                   trueSecond: { type: boolean }
 *                   numMats: { type: integer }
 *                   startTime: { type: string, format: date-time }
 *                   matchIntervalMinutes: { type: integer }
 *                   poolSize: { type: integer }
 *     responses:
 *       200:
 *         description: Generated matches and rankings
 *       404:
 *         description: Tournament not found
 *       500:
 *         description: Failed to generate brackets
 * ─────────────────────────────────────────────────────────────────────────── */
export async function generateBrackets(req, res) {
  const tournamentId = Number(req.params.tournamentId);
  const { style: rawStyle, options = {} } = req.body || {};

  try {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        tournamentWrestlers: { include: { user: true } },
        bracketStructure: true,
      },
    });
    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const style = normalizeStyle(rawStyle, tournament);

    // Build groups from TW rows with optional filters
    const groupsAll = buildGroups(tournament.tournamentWrestlers, {
      genderGrouping: options.genderGrouping,                 // Boys | Girls | Mixed
      divisionFilters: options.divisionFilters,               // [ 'Bantam', ... ]
      weightFilters: options.weightFilters,                   // [ '90', '100', ... ]
    });

    const groupKeys = Object.keys(groupsAll);
    if (groupKeys.length === 0) {
      return res.json({ matches: [], rankings: {}, note: 'No eligible wrestlers for selected filters.' });
    }

    // Delete only the affected slices
    const deleteWhere =
      groupKeys.length > 0
        ? { OR: conditionsFromGroupKeys(tournamentId, groupKeys) }
        : { tournamentId };
    await prisma.match.deleteMany({ where: deleteWhere });

    // Common config passed into generators
    const baseCfg = {
      numMats: options.numMats || tournament.num_mats || 4,
      startTime: options.startTime ? new Date(options.startTime) : undefined,
      matchIntervalMinutes: options.matchIntervalMinutes || 8,
    };

    let createdMatches = [];
    const rankingsOut = {};

    switch (style) {
      case 'single': {
        const { matches, rankingsByGroup } = runSingleElimination({
          tournamentId,
          groups: groupsAll,
          seedingWeights: options.seedingWeights,
          manualSeedOrder: options.manualSeedOrder || {},
          avoidSameTeamMatchups: options.avoidSameTeamMatchups ?? true,
          includeConsolationMatches: options.includeConsolationMatches ?? false,
          config: baseCfg,
        });
        createdMatches = matches;
        Object.assign(rankingsOut, rankingsByGroup);
        break;
      }

      case 'double': {
        for (const key of groupKeys) {
          const [division, weight_class] = key.split('::');
          const wrestlers = groupsAll[key];
          const { matches, rankings } = runDoubleElimination(wrestlers, {
            tournamentId,
            division,
            weight_class,
            manualSeedOrder: options.manualSeedOrder?.[key] || [],
            includeConsolationMatches: options.includeConsolationMatches ?? true,
            numMats: baseCfg.numMats,
            startTime: baseCfg.startTime,
            matchIntervalMinutes: baseCfg.matchIntervalMinutes,
            seedingWeights: options.seedingWeights,
          });
          createdMatches.push(...matches);
          rankingsOut[key] = rankings;
        }
        break;
      }

      case 'pool': {
        for (const key of groupKeys) {
          const [division, weight_class] = key.split('::');
          const wrestlers = groupsAll[key];
          const { matches, rankings } = runPoolPlay(wrestlers, {
            tournamentId,
            division,
            weight_class,
            poolSize: options.poolSize || 6,
            includePlacementMatches: options.includePlacementMatches ?? true,
            includeConsolationMatches: options.includeConsolationMatches ?? false,
            trueSecond: options.trueSecond ?? false,
            numMats: baseCfg.numMats,
            startTime: baseCfg.startTime,
            matchIntervalMinutes: baseCfg.matchIntervalMinutes,
            seedingWeights: options.seedingWeights,
            advancementCutoff: options.advancementCutoff || 2,
            useTiebreakers: options.useTiebreakers ?? true,
          });
          createdMatches.push(...matches);
          rankingsOut[key] = rankings;
        }
        break;
      }

      case 'round-robin': {
        for (const key of groupKeys) {
          const [division, weight_class] = key.split('::');
          const wrestlers = groupsAll[key];
          const { matches, rankings } = runRoundRobin(wrestlers, {
            tournamentId,
            division,
            weight_class,
            enablePools: options.enablePools ?? true,
            poolSize: options.poolSize || 6,
            includePlacementMatches: options.includePlacementMatches ?? true,
            includeConsolationMatches: options.includeConsolationMatches ?? false,
            trueSecond: options.trueSecond ?? false,
            numMats: baseCfg.numMats,
            startTime: baseCfg.startTime,
            matchIntervalMinutes: baseCfg.matchIntervalMinutes,
          });
          createdMatches.push(...matches);
          rankingsOut[key] = rankings;
        }
        break;
      }

      default:
        return res.status(400).json({ error: `Unsupported style "${style}"` });
    }

    // Persist new matches (normalized to DB shape)
    if (createdMatches.length) {
      await prisma.match.createMany({
        data: createdMatches.map((m) => ({
          tournamentId,
          round:        m.round        ?? 1,
          matNumber:    m.matNumber    ?? 1,
          scheduled_at: m.scheduled_at ? new Date(m.scheduled_at) : null,
          competitor1Id: m.competitor1Id ?? null,
          competitor2Id: m.competitor2Id ?? null,
          status:       m.status       || 'scheduled',
          division:     m.division     ?? null,
          weight_class: m.weight_class ?? null,
          score_type:   m.score_type   || 'Regular',
          win_method:   m.win_method   || 'Decision',
          round_label:  m.round_label  || null,
          video_url:    m.video_url    || null,
          winnerId:     m.winnerId     ?? null,
          is_test:      false,
          is_bye:       m.isBye ?? false,
          is_forfeit:   m.is_forfeit ?? false,
        })),
        skipDuplicates: true,
      });
    }

    // Return the fresh slice we just generated (same filter we deleted with)
    const updated = await prisma.match.findMany({
      where: deleteWhere,
      orderBy: [{ round: 'asc' }, { matNumber: 'asc' }],
      include: {
        competitor1: { select: { id: true, full_name: true, division: true, weight_class: true, team: { select: { name: true } } } },
        competitor2: { select: { id: true, full_name: true, division: true, weight_class: true, team: { select: { name: true } } } },
      },
    });

    return res.json({ matches: updated, rankings: rankingsOut, style });
  } catch (err) {
    console.error('Error generating brackets:', err);
    return res.status(500).json({ error: 'Failed to generate brackets' });
  }
}

/** ────────────────────────────────────────────────────────────────────────────
 * GET /api/brackets/:tournamentId/wrestlers/:wrestlerId/matches
 * Fetch a wrestler’s matches in a bracket
 * ─────────────────────────────────────────────────────────────────────────── */
export async function getWrestlerBracketMatches(req, res) {
  const tournamentId = Number(req.params.tournamentId);
  const wrestlerId   = Number(req.params.wrestlerId);

  try {
    const matches = await prisma.match.findMany({
      where: {
        tournamentId,
        OR: [{ competitor1Id: wrestlerId }, { competitor2Id: wrestlerId }],
      },
      orderBy: [{ round: 'asc' }, { matNumber: 'asc' }],
    });
    return res.json({ matches });
  } catch (err) {
    console.error('Error fetching wrestler matches:', err);
    return res.status(500).json({ error: 'Failed to fetch wrestler matches' });
  }
}

/** ────────────────────────────────────────────────────────────────────────────
 * PATCH /api/brackets/:tournamentId/matches/:matchId
 * Update a match’s score/status within its bracket
 * ─────────────────────────────────────────────────────────────────────────── */
export async function updateBracketMatch(req, res) {
  const tournamentId = Number(req.params.tournamentId);
  const matchId      = Number(req.params.matchId);
  const data         = req.body;

  try {
    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match || match.tournamentId !== tournamentId) {
      return res.status(404).json({ error: 'Match not found in this bracket' });
    }
    const updated = await prisma.match.update({
      where: { id: matchId },
      data,
    });
    return res.json(updated);
  } catch (err) {
    console.error('Error updating bracket match:', err);
    return res.status(500).json({ error: 'Failed to update bracket match' });
  }
}

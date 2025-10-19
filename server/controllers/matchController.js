// server/controllers/matchController.js
import prisma from '../prisma.js';
import { sendNotification, notifyFollowers } from '../services/notificationService.js';
import { hasMatchControl, hasRole } from '../lib/auth/roleUtils.js';
import { generateMatches } from '../services/bracketService.js';
import { generateDoubleElimBracket } from '../services/doubleElimGenerator.js';
import { calculateTournamentSchedule } from '../services/tournamentScheduler.js';
import { runSingleElimination, runPoolPlay, runRoundRobin } from '../lib/brackets/index.js';
import { logTournamentEvent, logMatchEvent } from '../lib/logService.js';


const normalizeRoles = (roles) =>
  (Array.isArray(roles) ? roles : [roles]).map((r) => r.toLowerCase());

/**
 * POST /api/matches
 */
export async function createMatch(req, res) {
  const {
    tournamentId,
    round,
    matchNumber,
    competitor1Id,
    competitor2Id,
    scheduledAt,
    videoUrl,
    refereeName
  } = req.body;

  // Only users with match‐control can create
  if (!hasMatchControl(req.user, Number(tournamentId))) {
    return res.status(403).json({ error: 'Forbidden: cannot create match' });
  }

  // Validate required fields
  if (!tournamentId || round == null || matchNumber == null || !competitor1Id || !competitor2Id) {
    return res.status(400).json({
      error: 'Missing required fields: tournamentId, round, matchNumber, competitor1Id, competitor2Id'
    });
  }

  try {
    // Persist
    const match = await prisma.match.create({
      data: {
        tournamentId: Number(tournamentId),
        round,
        matchNumber,
        competitor1Id,
        competitor2Id,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        videoUrl,
        refereeName
      }
    });

    // Audit log
    await logMatchEvent({
      actorId: req.user.id,
      matchId: match.id,
      type: 'MATCH_CREATED',
      message: `Created match ${match.id} in tournament ${tournamentId}`,
      metadata: { round, matchNumber }
    });

    return res.status(201).json({ match });
  } catch (error) {
    console.error('Error creating match:', error);
    return res.status(500).json({ error: 'Server error' });
  }
}


/**
 * GET /api/matches
 * Query params: ?tournamentId=<number> (optional)
 */
export async function getMatches(req, res) {
  // Require authentication
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const { tournamentId } = req.query;
    const where = tournamentId ? { tournamentId: Number(tournamentId) } : {};

    const matches = await prisma.match.findMany({
      where,
      orderBy: [
        { round: 'asc' },
        { matchNumber: 'asc' }
      ]
    });

    // Audit log: record that this user fetched match listings
    if (tournamentId) {
      await logTournamentEvent({
        actorId: req.user.id,
        tournamentId: Number(tournamentId),
        type: 'MATCHES_FETCHED',
        message: `User fetched matches for tournament ${tournamentId}`,
        metadata: {}
      });
    } else {
      await logMatchEvent({
        actorId: req.user.id,
        matchId: null,
        type: 'MATCHES_FETCHED_ALL',
        message: 'User fetched all matches',
        metadata: {}
      });
    }

    return res.json({ matches });
  } catch (error) {
    console.error('Error fetching matches:', error);
    return res.status(500).json({ error: 'Server error' });
  }
}


/**
 * GET /api/matches/my
 * Returns matches where the current user is a competitor.
 */
export async function getMyMatches(req, res) {
  // Must be authenticated and a wrestler
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!hasRole(req.user, 'Wrestler')) {
    return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
  }

  try {
    const userId = req.user.id;
    const rawMatches = await prisma.match.findMany({
      where: {
        OR: [
          { competitor1Id: userId },
          { competitor2Id: userId },
        ],
      },
      orderBy: { scheduledAt: 'asc' },
      select: {
        id: true,
        competitor1Id: true,
        competitor2Id: true,
        scheduledAt: true,
        matNumber: true,
        matchStatus: true,
      },
    });

    const matches = rawMatches.map((m) => ({
      id: m.id,
      opponent1Id: m.competitor1Id,
      opponent2Id: m.competitor2Id,
      start_time: m.scheduledAt,
      mat_number: m.matNumber,
      match_status: m.matchStatus,
    }));

    // Audit log with count and IDs
    await logMatchEvent({
      actorId: userId,
      matchId: null,
      type: 'MY_MATCHES_FETCHED',
      message: `User ${userId} fetched ${matches.length} matches`,
      metadata: {
        count: matches.length,
        matchIds: matches.map((m) => m.id)
      }
    });

    return res.json({ matches });
  } catch (err) {
    console.error('Error fetching my matches:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}


/**
 * PATCH /api/matches/:id
 * Update scores, winner, video URL, or referee name.
 */
export async function updateMatch(req, res) {
  const id = Number(req.params.id);
  const {
    winnerId,
    scoreCompetitor1,
    scoreCompetitor2,
    videoUrl,
    refereeName
  } = req.body;

  try {
    // 1) Fetch existing match and authorize
    const existing = await prisma.match.findUnique({
      where: { id },
      select: {
        tournamentId: true,
        winnerId: true,
        scoreCompetitor1: true,
        scoreCompetitor2: true,
        videoUrl: true,
        refereeName: true
      }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Match not found' });
    }
    if (!hasMatchControl(req.user, existing.tournamentId)) {
      return res.status(403).json({ error: 'Forbidden: cannot update match' });
    }

    // 2) Build update payload and track what changed
    const changes = {};
    if (winnerId !== undefined && winnerId !== existing.winnerId) {
      changes.winnerId = { from: existing.winnerId, to: winnerId };
    }
    if (scoreCompetitor1 !== undefined && scoreCompetitor1 !== existing.scoreCompetitor1) {
      changes.scoreCompetitor1 = { from: existing.scoreCompetitor1, to: scoreCompetitor1 };
    }
    if (scoreCompetitor2 !== undefined && scoreCompetitor2 !== existing.scoreCompetitor2) {
      changes.scoreCompetitor2 = { from: existing.scoreCompetitor2, to: scoreCompetitor2 };
    }
    if (videoUrl !== undefined && videoUrl !== existing.videoUrl) {
      changes.videoUrl = { from: existing.videoUrl, to: videoUrl };
    }
    if (refereeName !== undefined && refereeName !== existing.refereeName) {
      changes.refereeName = { from: existing.refereeName, to: refereeName };
    }

    if (Object.keys(changes).length === 0) {
      return res.status(400).json({ error: 'No changes detected' });
    }

    // 3) Persist only the new values
    const updateData = {};
    for (const field in changes) {
      updateData[field] = changes[field].to;
    }

    const match = await prisma.match.update({
      where: { id },
      data: updateData
    });

    // 4) Detailed audit log
    await logMatchEvent({
      actorId: req.user.id,
      matchId: match.id,
      type: 'MATCH_UPDATED',
      message: `Updated match ${match.id}: ${Object.keys(changes).join(', ')}`,
      metadata: changes
    });

    return res.json({ match });
  } catch (error) {
    console.error('Error updating match:', error);
    return res.status(500).json({ error: 'Server error' });
  }
}


/**
 * DELETE /api/matches/:id
 * Remove a match by its ID.
 */
export async function deleteMatch(req, res) {
  const id = Number(req.params.id);

  try {
    // 1) Fetch existing match & authorize
    const existing = await prisma.match.findUnique({
      where: { id },
      select: { tournamentId: true }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Match not found' });
    }
    if (!hasMatchControl(req.user, existing.tournamentId)) {
      return res.status(403).json({ error: 'Forbidden: cannot delete match' });
    }

    // 2) Delete from DB
    await prisma.match.delete({ where: { id } });

    // 3) Audit log with context
    await logMatchEvent({
      actorId: req.user.id,
      matchId: id,
      type: 'MATCH_DELETED',
      message: `Deleted match ${id} from tournament ${existing.tournamentId}`,
      metadata: { tournamentId: existing.tournamentId }
    });

    return res.json({ message: 'Match deleted successfully' });
  } catch (error) {
    console.error('Error deleting match:', error);
    return res.status(500).json({ error: 'Server error' });
  }
}


/**
 * POST /api/matches/:id/start
 * Mark a match as “in_progress” and notify competitors + followers.
 */
export async function updateMatchStartTime(req, res) {
  const id = Number(req.params.id);
  const { newStartTime } = req.body;

  if (!newStartTime) {
    return res.status(400).json({ error: 'New start time is required' });
  }

  try {
    // 1) Fetch match info & authorize
    const existing = await prisma.match.findUnique({
      where: { id },
      select: {
        tournamentId: true,
        competitor1Id: true,
        competitor2Id: true
      }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Match not found' });
    }
    if (!hasMatchControl(req.user, existing.tournamentId)) {
      return res.status(403).json({ error: 'Forbidden: cannot start match' });
    }

    // 2) Update status and actualStartTime
    const updatedMatch = await prisma.match.update({
      where: { id },
      data: {
        actualStartTime: new Date(newStartTime),
        matchStatus: 'in_progress'
      }
    });

    // 3) Audit log
    await logMatchEvent({
      actorId: req.user.id,
      matchId: updatedMatch.id,
      type: 'MATCH_STARTED',
      message: `Match ${updatedMatch.id} started at ${updatedMatch.actualStartTime.toISOString()}`,
      metadata: {
        tournamentId: existing.tournamentId,
        competitor1Id: existing.competitor1Id,
        competitor2Id: existing.competitor2Id
      }
    });

    // 4) Send notifications to the two competitors
    const [p1, p2] = await Promise.all([
      prisma.user.findUnique({ where: { id: existing.competitor1Id } }),
      prisma.user.findUnique({ where: { id: existing.competitor2Id } })
    ]);
    const payload = {
      title: 'Match Starting Now!',
      body: `Your match #${updatedMatch.id} is live.`,
      data: { matchId: String(updatedMatch.id) }
    };
    if (p1) await sendNotification(p1, payload);
    if (p2) await sendNotification(p2, payload);

    // 5) Notify all followers of both wrestlers
    const followers1 = await prisma.follower.findMany({ where: { followedId: existing.competitor1Id } });
    const followers2 = await prisma.follower.findMany({ where: { followedId: existing.competitor2Id } });
    const uniqueFollowerIds = Array.from(new Set([
      ...followers1.map(f => f.follower),
      ...followers2.map(f => f.follower)
    ]));
    const notificationResults = await notifyFollowers(uniqueFollowerIds, payload);

    return res.json({ match: updatedMatch, notifications: notificationResults });
  } catch (error) {
    console.error('Error starting match:', error);
    return res.status(500).json({ error: 'Server error' });
  }
}


/**
 * GET /api/matches/highlights
 * Returns a curated list of featured matches.
 */
export async function getHighlightMatches(req, res) {
  // Require authentication
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    // 1) Fetch raw matches with related competitor info
    const raw = await prisma.match.findMany({
      orderBy: { scheduledAt: 'asc' },
      include: {
        competitor1: { select: { full_name: true, team: { select: { name: true } } } },
        competitor2: { select: { full_name: true, team: { select: { name: true } } } },
        winner:      { select: { full_name: true } }
      }
    });

    // 2) Transform into highlight payload
    const highlights = raw.map(m => ({
      id:            m.id,
      matchUrl:      `/matches/${m.id}`,
      round:         m.round,
      matNumber:     m.matNumber,
      wrestlerRed:   m.competitor1.full_name,
      wrestlerGreen: m.competitor2.full_name,
      redTeam:       m.competitor1.team?.name || null,
      greenTeam:     m.competitor2.team?.name || null,
      weightClass:   m.weightClass,
      scoreRed:      m.scoreCompetitor1,
      scoreGreen:    m.scoreCompetitor2,
      scheduledAt:   m.scheduledAt,
      status:        m.matchStatus,
      videoUrl:      m.videoUrl || null,
      winner:        m.matchStatus === 'complete' ? m.winner?.full_name : undefined,
      isFeatured:    true
    }));

    // 3) Audit log
    await logMatchEvent({
      actorId: req.user.id,
      matchId: null,
      type: 'HIGHLIGHTS_FETCHED',
      message: `User fetched ${highlights.length} highlight matches`,
      metadata: { count: highlights.length, matchIds: highlights.map(h => h.id) }
    });

    return res.json({ highlights });
  } catch (err) {
    console.error('Error fetching highlight matches:', err);
    return res.status(500).json({ error: 'Failed to fetch highlights' });
  }
}


/**
 * POST /api/tournaments/:id/seed
 * Generate & persist a bracket (single-elim, pool, or round-robin).
 */
export async function seedTournament(req, res) {
  const tourneyId = Number(req.params.id);

  // Authorization: only match controllers (admins/coaches) with control
  if (!hasMatchControl(req.user, tourneyId)) {
    return res.status(403).json({ error: 'Forbidden: cannot seed tournament' });
  }

  try {
    // 1) Load tournament settings & participants
    const tourney = await prisma.tournament.findUnique({
      where: { id: tourneyId },
      include: {
        settings: true,
        tournamentWrestlers: true,
      },
    });
    if (!tourney) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    // 2) Map to bracket runners
    const wrestlers = tourney.tournamentWrestlers.map(tw => ({
      userId:       tw.userId,
      division:     tw.division,
      weight_class: tw.weight_class,
      coachRank:    tw.coach_rank,
      win_count:    tw.win_count,
      loss_count:   tw.loss_count,
      state_rank:   tw.state_rank,
      teamId:       tw.team_id,
    }));

    const fmt = tourney.settings.format; // 'single-elim' | 'pool' | 'round-robin'
    let bracketResult;

    // 3) Delegate to the correct runner
    if (fmt === 'single-elim') {
      // group by division::weight_class
      const groups = wrestlers.reduce((acc, w) => {
        const key = `${w.division}::${w.weight_class}`;
        acc[key] = acc[key] || [];
        acc[key].push(w);
        return acc;
      }, {});

      bracketResult = runSingleElimination({
        tournamentId: tourneyId,
        groups,
        seedingWeights:      tourney.settings.seedingWeights,
        manualSeedOrder:     tourney.settings.manualSeedOrder,
        avoidSameTeamMatchups: tourney.settings.avoidTeamConflicts,
        config: {
          numMats:               tourney.settings.numMats,
          startTime:             tourney.start_date,
          matchIntervalMinutes:  tourney.settings.matchIntervalMinutes,
        },
      });
    } else if (fmt === 'pool') {
      bracketResult = runPoolPlay(wrestlers, {
        tournamentId,
        manualSeedOrder:      tourney.settings.manualSeedOrder,
        poolSize:             tourney.settings.poolSize,
        includePlacementMatches: tourney.settings.includePlacementMatches,
        trueSecond:           tourney.settings.trueSecond,
        numMats:              tourney.settings.numMats,
        startTime:            tourney.start_date,
        matchIntervalMinutes: tourney.settings.matchIntervalMinutes,
        seedingWeights:       tourney.settings.seedingWeights,
        advancementCutoff:    tourney.settings.advancementCutoff,
        useTiebreakers:       tourney.settings.useTiebreakers,
      });
    } else if (fmt === 'round-robin') {
      bracketResult = runRoundRobin(wrestlers, {
        tournamentId,
        manualSeedOrder:       tourney.settings.manualSeedOrder,
        poolSize:              tourney.settings.poolSize,
        enablePools:           tourney.settings.enablePools,
        includePlacementMatches: tourney.settings.includePlacementMatches,
        trueSecond:            tourney.settings.trueSecond,
        numMats:               tourney.settings.numMats,
        startTime:             tourney.start_date,
        matchIntervalMinutes:  tourney.settings.matchIntervalMinutes,
      });
    } else if (fmt === 'double-elim') {
      // --- BEGIN DOUBLE ELIM SUPPORT ---
      const groups = wrestlers.reduce((acc, w) => {
        const key = `${w.division}::${w.weight_class}`;
        acc[key] = acc[key] || [];
        acc[key].push(w);
        return acc;
      }, {});
    
      const allMatches = [];
      Object.entries(groups).forEach(([key, groupWrestlers]) => {
        const userIds = groupWrestlers.map(w => w.userId);
        const generated = generateDoubleElimBracket(userIds);
    
        const [division, weight_class] = key.split('::');
        generated.forEach(m => {
          m.division = division;
          m.weight_class = weight_class;
          m.tournamentId = tourneyId;
        });
    
        allMatches.push(...generated);
      });
    
      bracketResult = { matches: allMatches, rankings: [] };
      // --- END DOUBLE ELIM SUPPORT ---
    } else {
      return res.status(400).json({ error: 'Unsupported tournament format' });
    }

    // 4) Persist generated matches
    await prisma.match.createMany({
      data: bracketResult.matches,
      skipDuplicates: true
    });

    // 5) Audit log
    await logTournamentEvent({
      actorId: req.user.id,
      tournamentId: tourneyId,
      type: 'TOURNAMENT_SEEDED',
      message: `Seeded tournament ${tourneyId} with format ${fmt}. Generated ${bracketResult.matches.length} matches.`,
      metadata: {
        format: fmt,
        matchCount: bracketResult.matches.length,
      }
    });

    // 6) Return both matches & optional rankings
    return res.status(201).json({
      matches:  bracketResult.matches,
      rankings: bracketResult.rankings
    });
  } catch (err) {
    console.error('Error seeding tournament:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}


/**
 * POST /api/tournaments/:id/matches/generate
 * Quickly generate initial matchups using the legacy bracketService.
 */
export async function generateMatchesController(req, res) {
  const tournamentId = Number(req.params.id);
  const { strategy, seeding } = req.body; // e.g. { strategy: 'single_elim', seeding: 'random' }

  // Only users with match-control can invoke
  if (!hasMatchControl(req.user, tournamentId)) {
    return res.status(403).json({ error: 'Forbidden: cannot generate matches' });
  }

  try {
    // Delegate to the shared service
    const count = await generateMatches(tournamentId, strategy, seeding);

    // Audit log
    await logTournamentEvent({
      actorId: req.user.id,
      tournamentId,
      type: 'MATCHES_GENERATED',
      message: `Generated ${count} matches for tournament ${tournamentId} (strategy=${strategy}, seeding=${seeding})`,
      metadata: { strategy, seeding, created: count }
    });

    return res.json({ created: count });
  } catch (err) {
    console.error('Error generating matches:', err);
    return res.status(500).json({ error: err.message || 'Server error' });
  }
}


/**
 * GET /api/tournaments/:id/schedule
 * Preview the time & mat allocations without persisting.
 */
export async function getScheduleController(req, res) {
  const tourneyId = Number(req.params.id);
  try {
    const tourney = await prisma.tournament.findUnique({
      where: { id: tourneyId },
      include: { settings: true },
    });
    if (!tourney) return res.status(404).json({ error: 'Not found' });

    const sched = calculateTournamentSchedule({
      numWrestlers: await prisma.tournamentWrestler.count({ where: { tournamentId: tourneyId } }),
      bracketType: tourney.settings.format,
      numMats: tourney.settings.numMats,
      periodDuration: tourney.settings.periodDuration,
      breakDuration: tourney.settings.breakDuration,
      numPeriods: tourney.settings.numPeriods,
      matZones: tourney.settings.matZones,
      adminBuffer: tourney.settings.adminBuffer,
    });

    return res.json(sched);
  } catch (err) {
    console.error('Error fetching schedule:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

/**
 * POST /api/tournaments/:id/schedule/commit
 * Calculate and persist the schedule to all existing matches.
 */
export async function commitScheduleController(req, res) {
  const tournamentId = Number(req.params.id);

  // Require auth
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  // Only users with match-control can commit
  if (!hasMatchControl(req.user, tournamentId)) {
    return res.status(403).json({ error: 'Forbidden: cannot commit schedule' });
  }

  try {
    // 1) Fetch tournament + settings + existing matches
    const tourney = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: { settings: true }
    });
    if (!tourney) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const matches = await prisma.match.findMany({
      where: { tournamentId },
      orderBy: [{ round: 'asc' }, { matchNumber: 'asc' }]
    });

    // 2) Compute new schedule mapping: index → {scheduledAt, matNumber}
    const schedule = calculateTournamentSchedule({
      numWrestlers: matches.length,
      bracketType: tourney.settings.format,
      numMats: tourney.settings.numMats,
      periodDuration: tourney.settings.periodDuration,
      breakDuration: tourney.settings.breakDuration,
      numPeriods: tourney.settings.numPeriods,
      matZones: tourney.settings.matZones,
      adminBuffer: tourney.settings.adminBuffer
    });

    // 3) Apply to each match
    //    Here we simply iterate in order and assign slot times/matNumbers.
    await Promise.all(matches.map((m, idx) =>
      prisma.match.update({
        where: { id: m.id },
        data: {
          scheduledAt: new Date(schedule.slotTimes[idx]),
          matNumber: schedule.matAssignments[idx]
        }
      })
    ));

    // 4) Audit log
    await logTournamentEvent({
      actorId: req.user.id,
      tournamentId,
      type: 'SCHEDULE_COMMITTED',
      message: `Committed schedule for tournament ${tournamentId}`,
      metadata: { matchCount: matches.length }
    });

    return res.json({ message: 'Schedule committed', count: matches.length });
  } catch (error) {
    console.error('Error committing schedule:', error);
    return res.status(500).json({ error: 'Server error' });
  }
}


/**
 * GET /api/matches/:id
 */
export async function getMatchById(req, res) {
  const id = Number(req.params.id);
  try {
    const match = await prisma.match.findUnique({ where: { id } });
    if (!match) return res.status(404).json({ error: 'Match not found' });
    return res.json(match);
  } catch (err) {
    console.error('Error fetching match by ID:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

/**
 * GET /api/matches/live
 */
export async function getLiveMatches(req, res) {
  try {
    const live = await prisma.match.findMany({
      where: { matchStatus: 'in_progress' },
      orderBy: { scheduledAt: 'asc' }
    });
    return res.json(live);
  } catch (err) {
    console.error('Error fetching live matches:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

/**
 * PATCH /api/matches/:id/score
 */
export async function scoreMatch(req, res) {
  const id = Number(req.params.id);
  const { redPoints, greenPoints } = req.body;
  try {
    const existing = await prisma.match.findUnique({
      where: { id },
      select: { tournamentId: true }
    });
    if (!existing) return res.status(404).json({ error: 'Match not found' });
    if (!hasMatchControl(req.user, existing.tournamentId)) {
      return res.status(403).json({ error: 'Forbidden: cannot score match' });
    }

    const updated = await prisma.match.update({
      where: { id },
      data: {
        scoreCompetitor1: redPoints,
        scoreCompetitor2: greenPoints
      }
    });

    await logMatchEvent({
      actorId: req.user.id,
      matchId: id,
      type: 'MATCH_SCORED',
      message: `Match ${id} scored: red=${redPoints}, green=${greenPoints}`,
      metadata: { redPoints, greenPoints }
    });

    return res.json(updated);
  } catch (err) {
    console.error('Error scoring match:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

/**
 * POST /api/matches/:id/complete
 */
export async function completeMatch(req, res) {
  const id = Number(req.params.id);
  try {
    const existing = await prisma.match.findUnique({
      where: { id },
      select: { tournamentId: true, winnerId: true }
    });
    if (!existing) return res.status(404).json({ error: 'Match not found' });
    if (!hasMatchControl(req.user, existing.tournamentId)) {
      return res.status(403).json({ error: 'Forbidden: cannot complete match' });
    }

    await prisma.match.update({
      where: { id },
      data: { matchStatus: 'complete' }
    });

    await logMatchEvent({
      actorId: req.user.id,
      matchId: id,
      type: 'MATCH_COMPLETED',
      message: `Match ${id} marked complete, winner=${existing.winnerId}`,
      metadata: { winnerId: existing.winnerId }
    });

    return res.json({ message: 'Match marked complete' });
  } catch (err) {
    console.error('Error completing match:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}


// server/controllers/tournamentController.js
import prisma from '../prisma.js';
import { hasMatchControl } from '../lib/auth/roleUtils.js';
import { stat } from 'fs';
import defaults from 'pg/lib/defaults.js';
const { password, user } = defaults;
import { logTournamentEvent } from '../lib/logService.js'; 
import {
  createMatch,                // not used here, but shown for reference
  seedTournament as seedBracket,
  generateMatchesController,
  getScheduleController,
  commitScheduleController,
} from './matchController.js';
//console.log('🗂️ Loaded tournamentController from', __filename);

// simple slug generator
function makeSlug(str) {
  return str
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')    // strip invalid chars
    .replace(/\s+/g, '-')        // collapse whitespace to hyphens
    .replace(/-+/g, '-');        // collapse multiple hyphens
}

/**
 * Helper: generate first-round single-elimination matches including
 * @param {{ id: number }[]} participants
 * @param {number} tournamentId
 * @returns {Array<Object>}
 */
// Helper: generate first-round single-elimination matches, including byes
function generateInitialMatches(participants, tournamentId) {
  const matches = [];
  const shuffled = [...participants];
  const totalSlots = Math.pow(2, Math.ceil(Math.log2(shuffled.length)));
  const byesNeeded = totalSlots - shuffled.length;

  for (let i = 0; i < byesNeeded; i++) {
    shuffled.push(null);
  }

  const roundMatches = [];
  const rounds = Math.log2(totalSlots);

  let matchId = 1;
  for (let round = 1; round <= rounds; round++) {
    const numMatches = totalSlots / Math.pow(2, round);
    for (let i = 0; i < numMatches; i++) {
      if (round === 1) {
        const idx = i * 2;
        const c1 = shuffled[idx];
        const c2 = shuffled[idx + 1];
        roundMatches.push({
          tournamentId,
          competitor1Id: c1?.id ?? null,
          competitor2Id: c2?.id ?? null,
          scoreCompetitor1: 0,
          scoreCompetitor2: 0,
          round,
          matNumber: i + 1,
          scheduled_at: null,
          video_url: null,
          winnerId: c2 === null ? c1?.id ?? null : null,
        });
      } else {
        // Placeholder matches for later rounds
        roundMatches.push({
          tournamentId,
          competitor1Id: null,
          competitor2Id: null,
          scoreCompetitor1: 0,
          scoreCompetitor2: 0,
          round,
          matNumber: i + 1,
          scheduled_at: null,
          video_url: null,
          winnerId: null,
        });
      }
      matchId++;
    }
  }

  return roundMatches;
}
/**
 * @swagger
 * /api/tournaments:
 *   post:
 *     summary: Create a new tournament
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - date
 *               - slug
 *               - sportId
 *               - typeId
 *               - bracketId
 *             properties:
 *               name:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date-time
 *               slug:
 *                 type: string
 *               sportId:
 *                 type: integer
 *               typeId:
 *                 type: integer
 *               bracketId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Tournament created successfully
 *       400:
 *         description: Missing required tournament fields
 *       403:
 *         description: 'Forbidden: insufficient permissions'
 *       500:
 *         description: Server error
 */
export async function createTournament(req, res) {
  const { name, date, slug, sportId, typeId, bracketId } = req.body;

  // 1) Ensure caller has permission: must be Staff, Coach, Admin or SuperAdmin
  const roles = req.user.roles || [];
  if (!roles.some(r => ['Staff','Coach','Admin','SuperAdmin'].includes(r))) {
    return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
  }

  // 2) Validate required fields
  if (!name || !date || !slug || !sportId || !typeId || !bracketId) {
    return res.status(400).json({ error: 'Missing required tournament fields' });
  }

  try {
    // 3) Create
    const t = await prisma.tournament.create({
      data: {
        name,
        slug,
        date: new Date(date),
        sport:           { connect: { id: sportId       } },
        tournamentType:  { connect: { id: typeId        } },
        bracketStructure:{ connect: { id: bracketId     } },
        organizer:       { connect: { id: req.user.id   } },
        creator:         { connect: { id: req.user.id   } },
      },
    });

    // 4) Audit log
    await logTournamentEvent({
      actorId: req.user.id,
      tournamentId: t.id,
      type: 'TOURNAMENT_CREATED',
      message: `Tournament "${t.name}" (ID ${t.id}) created by user ${req.user.id}`,
      metadata: { slug, sportId, typeId, bracketId },
    });

    // 5) Return
    return res.status(201).json(t);
  } catch (err) {
    console.error('Error creating tournament:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * POST /api/tournaments/:id/register-wrestlers
 * Bulk‐add wrestlers to a tournament
 */
export async function registerWrestlers(req, res) {
  const tournamentId = Number(req.params.id);
  const { wrestlerIds } = req.body;

  // 1) Authorization: only organizer or admins
  const roles = req.user.roles || [];
  const tourney = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    select: { organizerId: true }
  });
  if (!tourney) {
    return res.status(404).json({ error: 'Tournament not found' });
  }
  const isOrganizer = tourney.organizerId === req.user.id;
  const isAdmin = roles.includes('Admin') || roles.includes('SuperAdmin');
  if (!isOrganizer && !isAdmin) {
    return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
  }

  // 2) Validation
  if (!Array.isArray(wrestlerIds) || wrestlerIds.length === 0) {
    return res.status(400).json({ error: 'wrestlerIds array is required' });
  }

  try {
    // 3) Fetch and filter valid wrestlers
    const users = await prisma.user.findMany({
      where: {
        id: { in: wrestlerIds },
        roles: { has: 'Wrestler' }
      },
      select: { id: true }
    });
    const validIds = users.map(u => u.id);
    const invalidIds = wrestlerIds.filter(id => !validIds.includes(id));

    // 4) Bulk insert (skip duplicates)
    const { count: addedCount } = await prisma.tournamentWrestler.createMany({
      data: validIds.map(id => ({ tournamentId, userId: id })),
      skipDuplicates: true
    });

    // 5) Audit log
    await logTournamentEvent({
      actorId: req.user.id,
      tournamentId,
      type: 'WRESTLERS_REGISTERED',
      message: `Added ${addedCount} wrestlers; invalid IDs: ${invalidIds.join(', ')}`,
      metadata: { addedCount, invalidIds }
    });

    // 6) Response
    return res.json({ addedCount, invalidIds });
  } catch (err) {
    console.error('Error bulk-registering wrestlers:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}



/**
 * @swagger
 * /api/tournaments/my-tournaments:
 *   get:
 *     summary: Get all tournaments the authenticated user is registered in
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Array of tournaments
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                   name:
 *                     type: string
 *                   slug:
 *                     type: string
 *                   date:
 *                     type: string
 *                     format: date-time
 *       401:
 *         description: Missing or invalid token
 *       500:
 *         description: Server error
 */
export async function getMyTournaments(req, res) {
  try {
    const userId = req.user.id;

    const tournaments = await prisma.tournament.findMany({
      where: {
        tournamentWrestlers: {
          some: { userId }
        }
      },
      orderBy: { date: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        date: true
      }
    });
    console.log('✔️ Found tournaments:', tournaments);

    if (tournaments.length === 0) {
      return res.status(404).json({ error: 'No registered tournaments found for this user' });
    }
    await logEvent({
      actorId: userId,
      type: 'TOURNAMENT_LOOKUP',
      message: `User ${userId} fetched their tournaments (count=${tourneys.length})`,
      targetType: 'Tournament',
      metadata: { count: tourneys.length }
    });

    return res.json(tournaments);
  } catch (err) {
    console.error('Error fetching user tournaments:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}



/**
 * @swagger
 * /api/tournaments/{id}/wrestlers:
 *   post:
 *     summary: Bulk‐add wrestlers to a tournament
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Tournament ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userIds:
 *                 type: array
 *                 items:
 *                   type: integer
 *             required:
 *               - userIds
 *     responses:
 *       200:
 *         description: Bulk add result
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 addedCount:
 *                   type: integer
 *                 invalidIds:
 *                   type: array
 *                   items: { type: integer }
 *                 nonWrestlers:
 *                   type: array
 *                   items: { type: integer }
 *       400:
 *         description: Missing or invalid input
 *       403:
 *         description: 'Forbidden: insufficient permissions'
 *       500:
 *         description: Server error
 */
export async function bulkAddWrestlers(req, res) {
  const tournamentId = Number(req.params.id);
  const { userIds } = req.body;

  if (!Array.isArray(userIds) || userIds.length === 0) {
    return res.status(400).json({ error: 'userIds array is required' });
  }

  try {
    // Fetch all those users
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, roles: true }
    });

    const foundIds = new Set(users.map(u => u.id));
    const invalidIds = userIds.filter(id => !foundIds.has(id));
    const nonWrestlers = users
      .filter(u => !u.roles.includes('Wrestler'))
      .map(u => u.id);

    const validIds = users
      .filter(u => u.roles.includes('Wrestler'))
      .map(u => u.id);

    // Bulk insert only valid wrestler entries
    const { count: addedCount } = await prisma.tournamentWrestler.createMany({
      data: validIds.map(id => ({ tournamentId, userId: id })),
      skipDuplicates: true
    });

    // --- LOG THIS ACTION ---
    await logEvent({
      actorId: req.user.id,
      tournamentId,
      type: 'BULK_ADD_WRESTLERS',
      message: `Added ${addedCount} wrestlers to tournament ${tournamentId}`,
      metadata: {
        requested: userIds,
        added: validIds,
        invalid: invalidIds,
        nonWrestlers
      }
    });

    return res.json({ addedCount, invalidIds, nonWrestlers });
  } catch (err) {
    console.error('Error bulk-adding wrestlers:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}



/**
 * @swagger
 * /api/tournaments/{id}/generate-matches:
 *   post:
 *     summary: Generate single-elimination bracket for a tournament
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Tournament ID
 *     responses:
 *       200:
 *         description: Matches generated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 count:
 *                   type: integer
 *                   description: Number of matches created
 *                 matches:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Match'
 *       400:
 *         description: Not enough participants
 *       403:
 *         description: Forbidden—insufficient permissions
 *       500:
 *         description: Internal server error
 */
export async function generateMatches(req, res) {
  const tournamentId = Number(req.params.id);
  if (!hasMatchControl(req.user, tournamentId)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const entries = await prisma.tournamentWrestler.findMany({
      where: { tournamentId },
      select: { userId: true }
    });
    if (entries.length < 2) {
      return res.status(400).json({ error: 'Need at least 2 participants' });
    }
    // Pair first-to-last, second-to-second-last…
    const participants = entries.map(e => e.userId);
    const matchesData = [];
    for (let i = 0; i < Math.floor(participants.length / 2); i++) {
      matchesData.push({
        tournamentId,
        competitor1Id: participants[i],
        competitor2Id: participants[participants.length - 1 - i],
        scoreCompetitor1: 0,
        scoreCompetitor2: 0,
        round: 1,
        matNumber: i + 1,
        winnerId: null, 
      });
    }
    await prisma.match.deleteMany({ where: { tournamentId } });
    const created = await prisma.match.createMany({ data: matchesData });
    const all = await prisma.match.findMany({ where: { tournamentId } });
    return res.json({ count: created.count, matches: all });
  } catch (err) {
    console.error('Error generating matches:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * @swagger
 * /api/tournaments:
 *   get:
 *     summary: List all tournaments
 *     tags: [Tournaments]
 *     responses:
 *       200:
 *         description: Array of tournaments with participant & match counts
 *       500:
 *         description: Server error
 */
export async function getTournaments(req, res) {
  try {
    const list = await prisma.tournament.findMany({
      include: {
        _count: { select: { matches: true, tournamentWrestlers: true } }
      },
      orderBy: { date: 'desc' }
    });
    return res.json(list);
  } catch (err) {
    console.error('Error fetching tournaments:', err);
    return res.status(500).json({ error: 'Failed to load tournaments' });
  }
}

// 🔒 Secure public-facing version of getTournamentById
export async function getTournamentPublicById(req, res) {
  try {
    const id = Number(req.params.id);
    console.log('🌐 getTournamentPublicById invoked, id =', id);

    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        tournamentWrestlers: {
          include: {
            user: {
              select: {
                full_name: true,
                weight_class: true,
                state_rank: true,
                school: { select: { name: true } },
                team: { select: { name: true } },
              },
            },
          },
        },
        matches: {
          include: {
            competitor1: { select: { full_name: true,division:true,weight_class:true, team: { select: { name: true } } } },
            competitor2: { select: { full_name: true,division:true,weight_class:true, team: { select: { name: true } } } },
          },
        },
        sport: true,
        tournamentType: true,
        bracketStructure: true,
        _count: {
          select: {
            matches: true,
            tournamentWrestlers: true,
          },
        },
      },
    });

    if (!tournament) return res.status(404).json({ error: 'Tournament not found' });
    console.log('✔️ Public tournament found:', tournament);
    return res.json(tournament);
  } catch (err) {
    console.error('❌ Error fetching public tournament by id:', err.message, err.stack);
    return res.status(500).json({ error: err.message });
  }
}


/**
 * @swagger
 * /api/tournaments/{id}:
 *   get:
 *     summary: Get a tournament by ID
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Tournament ID
 *     responses:
 *       200:
 *         description: Tournament object
 *       404:
 *         description: Tournament not found
 *       500:
 *         description: Server error
 */
export async function getTournamentById(req, res) {
  try {
    const id = Number(req.params.id);
    console.log('▶️ getTournamentById invoked, req.params.id =', req.params.id);

    const t = await prisma.tournament.findUnique({
      where: { id },
      include: {
        tournamentWrestlers: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                first_name: true,
                last_name: true,
                full_name: true,
                email: true,
                password: true,
                sex: true,
                weight_class: true,
                weight_at_weigh_in: true,
                state_rank: true,
                win_count: true,
                loss_count: true,
                has_weighed_in: true,
                age: true,
                school: true,
                team: true
              },
            },
          },
        },
        matches: {
          include: {
            competitor1: true,
            competitor2: true,
          },
        },
        registrations: {
          include: {
            user: true,
        }
      },
      
      
        sport: true,
        tournamentType: true,
        bracketStructure: true,
        weighIns: true,
        roleAssignments: true,
        Payment: true,
        notifications: true,
        _count: {
          select: {
            matches: true,
            tournamentWrestlers: true,
          },
        },
      },
      
    });

    if (!t) return res.status(404).json({ error: 'Tournament not found' });
    console.log('✔️ Tournament found:', t);
    return res.json(t);
  } catch (err) {
    console.error('❌ Error fetching tournament by id:', err.message, err.stack);
    return res.status(500).json({ error: err.message });
  }
}

/**
 * @swagger
 * /api/tournaments/{id}/wrestlers:
 *   get:
 *     summary: List wrestlers for a tournament
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Array of tournament-wrestler records
 *       500:
 *         description: Server error
 */
export async function getTournamentWrestlers(req, res) {
  try {
    const tid = Number(req.params.id);
    const wrestlers = await prisma.tournamentWrestler.findMany({
      where: { tournamentId: tid },
      include: { user: true }
    });
    return res.json(wrestlers);
  } catch (err) {
    console.error('Error fetching tournament wrestlers:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * @swagger
 * /api/tournaments/{id}/wrestlers/{twId}/weigh-in:
 *   put:
 *     summary: Record a weigh-in for a participant
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: twId
 *         required: true
 *         schema:
 *           type: integer
 *         description: TournamentWrestler ID
 *     responses:
 *       200:
 *         description: Updated tournament-wrestler record
 *       403:
 *         description: 'Forbidden: insufficient permissions'
 *       500:
 *         description: Server error
 */
export async function weighInWrestler(req, res) {
  try {
    const tid = Number(req.params.id);
    if (!hasMatchControl(req.user, tid)) {
      return res.status(403).json({ error: 'Forbidden: cannot record weigh-in' });
    }
    const twId = Number(req.params.twId);
    const { weight } = req.body;
    const updated = await prisma.tournamentWrestler.update({
      where: { id: twId },
      data: {
        checked_in: true,
        weight: weight !== undefined ? weight : undefined
      }
    });
    return res.json(updated);
  } catch (err) {
    console.error('Error during weigh-in:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}


/**
 * @swagger
 * /api/tournaments/{id}/matches:
 *   get:
 *     summary: List matches for a tournament
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Array of match records
 *       404:
 *         description: No matches found
 *       500:
 *         description: Server error
 */
export async function getTournamentMatches(req, res) {
  try {
    console.log('inside the getTournamentMatches function in the backend');
    const tid = Number(req.params.id);
    console.log('Tournament ID:', tid);
    const matches = await prisma.match.findMany({
      where: { tournamentId: tid },
      orderBy: { matNumber: 'asc' }
    });
    console.log(matches);
    if (!matches.length) return res.status(404).json({ error: 'No matches found' });
    return res.json(matches);
  } catch (err) {
    console.error('Error fetching matches:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * @swagger
 * /api/tournaments/{id}/regenerate-matches:
 *   post:
 *     summary: Regenerate all matches for a tournament
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Array of new matches
 *       400:
 *         description: No participants to seed
 *       500:
 *         description: Server error
 */
export async function regenerateMatches(req, res) {
  try {
    const tid = Number(req.params.id);
    if (!hasMatchControl(req.user, tid)) {
      return res.status(403).json({ error: 'Forbidden: cannot regenerate matches' });
    }
    const entries = await prisma.tournamentWrestler.findMany({
      where: { tournamentId: tid },
      select: { userId: true }
    });
    if (!entries.length) {
      return res.status(400).json({ error: 'No participants to seed matches' });
    }
    await prisma.match.deleteMany({ where: { tournamentId: tid } });
    const matchRows = generateInitialMatches(
      entries.map(e => ({ id: e.userId })),
      tid
    );
    await prisma.match.createMany({ data: matchRows });
    const newMatches = await prisma.match.findMany({ where: { tournamentId: tid } });
    return res.json(newMatches);
  } catch (err) {
    console.error('Error regenerating matches:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * @swagger
 * /api/tournaments/{id}/wrestlers/{twId}/check-in:
 *   put:
 *     summary: Set or toggle a wrestler's check-in status for a tournament
 *     description: >
 *       Updates the `checked_in` flag on a TournamentWrestler record.
 *       If the request body omits `checked_in`, the handler defaults to `true`.
 *       **Note:** `twId` refers to the TournamentWrestler.id (not the user id).
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Tournament ID
 *       - in: path
 *         name: twId
 *         required: true
 *         schema:
 *           type: integer
 *         description: TournamentWrestler ID
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               checked_in:
 *                 type: boolean
 *                 description: Explicit value to set; if omitted, defaults to true.
 *             example:
 *               checked_in: true
 *     responses:
 *       200:
 *         description: Updated tournament-wrestler record
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       400:
 *         description: Invalid tournament or TournamentWrestler id
 *       403:
 *         description: Forbidden — caller lacks permission
 *       404:
 *         description: TournamentWrestler not found
 *       500:
 *         description: Internal server error
 */
export async function checkInWrestler(req, res) {
  try {
    const tid = Number(req.params.id);
    const twId = Number(req.params.twId);

    if (!Number.isFinite(tid) || !Number.isFinite(twId)) {
      return res.status(400).json({ error: 'Invalid tournament or TW id' });
    }
    if (!hasMatchControl(req.user, tid)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Default to true if not provided
    const { checked_in } = req.body ?? {};
    const nextValue = typeof checked_in === 'boolean' ? checked_in : true;

    const updated = await prisma.tournamentWrestler.update({
      where: { id: twId },
      data: { checked_in: nextValue },
      include: {
        user: { select: { id: true, full_name: true } },
      },
    });

    await logTournamentEvent({
      actorId: req.user?.id ?? null,
      tournamentId: tid,
      type: nextValue ? 'WRESTLER_CHECKED_IN' : 'WRESTLER_CHECKED_OUT',
      message: `TW #${twId} ${nextValue ? 'checked in' : 'checked out'}`,
      metadata: { twId, userId: updated.userId ?? updated.user?.id ?? null },
    });

    return res.json(updated);
  } catch (err) {
    console.error('checkInWrestler error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}


/**
 * @swagger
 * /api/tournaments/{id}:
 *   put:
 *     summary: Update a tournament’s name, date, or participants
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date-time
 *               participants:
 *                 type: array
 *                 items:
 *                   type: integer
 *     responses:
 *       200:
 *         description: Updated tournament object
 *       403:
 *         description: 'Forbidden: cannot update'
 *       404:
 *         description: Tournament not found
 *       500:
 *         description: Server error
 */
export async function updateTournament(req, res) {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.tournament.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Tournament not found' });
    const roles = req.user.roles || [];
    const isOrganizer = existing.organizerId === req.user.id;
    const isAdmin = roles.includes('Admin') || roles.includes('SuperAdmin');
    if (!isAdmin && !isOrganizer) {
      return res.status(403).json({ error: 'Forbidden: cannot update tournament' });
    }

    const { name, date, participants } = req.body;
    await prisma.tournament.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(date && { date: new Date(date) })
      }
    });

    if (Array.isArray(participants) && participants.length >= 2) {
      await prisma.tournamentWrestler.deleteMany({ where: { tournamentId: id } });
      await prisma.match.deleteMany({ where: { tournamentId: id } });
      const users = await prisma.user.findMany({ where: { id: { in: participants } } });
      await prisma.tournamentWrestler.createMany({
        data: users.map(u => ({ tournamentId: id, userId: u.id }))
      });
      const matchRows = generateInitialMatches(users, id);
      await prisma.match.createMany({ data: matchRows });
    }

    const updated = await prisma.tournament.findUnique({
      where: { id },
      include: { tournamentWrestlers: true, matches: true }
    });
    return res.json(updated);
  } catch (err) {
    console.error('Error updating tournament:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * @swagger
 * /api/tournaments/{id}:
 *   delete:
 *     summary: Delete a tournament
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       204:
 *         description: Tournament deleted
 *       403:
 *         description: 'Forbidden: cannot delete tournament'
 *       404:
 *         description: Tournament not found
 *       500:
 *         description: Server error
 */
export async function deleteTournament(req, res) {
  const id = Number(req.params.id);

  try {
    // 1) Fetch organizer to enforce permissions
    const existing = await prisma.tournament.findUnique({
      where: { id },
      select: { organizerId: true }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Tournament not found' });
    }
    const roles = req.user.roles || [];
    const isOrganizer = existing.organizerId === req.user.id;
    const isAdmin     = roles.includes('Admin') || roles.includes('SuperAdmin');
    if (!isAdmin && !isOrganizer) {
      return res.status(403).json({ error: 'Forbidden: cannot delete tournament' });
    }

    // 2) Delete dependent records in the correct order:
    await prisma.weighIn.deleteMany({ where: { tournamentId: id } });
    await prisma.notification.deleteMany({ where: { tournamentId: id } });
    await prisma.tournamentRegistration.deleteMany({ where: { tournamentId: id } });
    await prisma.roleAssignment.deleteMany({ where: { tournamentId: id } });

    // 3) Then the ones you already had:
    await prisma.match.deleteMany({ where: { tournamentId: id } });
    await prisma.tournamentWrestler.deleteMany({ where: { tournamentId: id } });

    // 4) Finally the tournament itself
    await prisma.tournament.delete({ where: { id } });

    return res.status(204).send();
  } catch (err) {
    console.error('Error deleting tournament:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/*module.exports = {
  createTournament,
  bulkAddWrestlers,
  generateMatches,
  getTournaments,
  getTournamentById,
  getTournamentWrestlers,
  getMyTournaments, 
  weighInWrestler,
  getTournamentMatches,
  regenerateMatches,
  updateTournament,
  deleteTournament
};*/

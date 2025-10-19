// controllers/matchSocketController.js
import jwt from 'jsonwebtoken';
import prisma from '../prisma.js';

/* -------------------- constants -------------------- */
const STATUS_SCHEDULED   = 'scheduled';
const STATUS_IN_PROGRESS = 'in-progress';
const STATUS_COMPLETE    = 'complete';
const ALLOWED_ROLES      = ['Admin', 'Staff', 'Volunteer', 'SuperAdmin'];

/* -------------------- utils -------------------- */
const roomT = (id) => `tournament:${Number(id)}`;
const roomM = (id) => `match:${Number(id)}`;

const getRoles = (user) => {
  if (!user) return [];
  if (Array.isArray(user.roles)) return user.roles;
  if (typeof user.role === 'string') return [user.role];
  return [];
};
const can = (user, allowed) => getRoles(user).some((r) => allowed.includes(r));

const normalizeId = (maybeId, key) => {
  if (maybeId == null) return undefined;
  if (typeof maybeId === 'number' || typeof maybeId === 'string') return Number(maybeId);
  if (typeof maybeId === 'object' && maybeId !== null && key in maybeId) {
    return Number(maybeId[key]);
  }
  return undefined;
};

/* -------------------- seeding helpers -------------------- */
function buildRoundOnePairs(userIds, tournamentId) {
  const pairs = [];
  const len = userIds.length;
  for (let i = 0; i < Math.floor(len / 2); i++) {
    pairs.push({
      tournamentId,
      competitor1Id: userIds[i],
      competitor2Id: userIds[len - 1 - i],
      scoreCompetitor1: 0,
      scoreCompetitor2: 0,
      round: 1,
      matNumber: i + 1,
      winnerId: null,
      status: STATUS_SCHEDULED,
      is_completed: false,
    });
  }
  return pairs;
}

async function regenerateMatchesForTournament(tournamentId) {
  const tid = Number(tournamentId);

  const entries = await prisma.tournamentWrestler.findMany({
    where: { tournamentId: tid },
    select: { userId: true },
  });
  const userIds = entries.map((e) => e.userId);

  await prisma.match.deleteMany({ where: { tournamentId: tid } });

  if (userIds.length < 2) return [];

  const data = buildRoundOnePairs(userIds, tid);
  if (data.length) await prisma.match.createMany({ data });

  return prisma.match.findMany({
    where: { tournamentId: tid },
    orderBy: { matNumber: 'asc' },
  });
}

async function deleteMatchesForTournament(tournamentId) {
  const tid = Number(tournamentId);
  await prisma.match.deleteMany({ where: { tournamentId: tid } });
}

async function addWrestlerToTournament(tournamentId, wrestlerId) {
  const tid = Number(tournamentId);
  const uid = Number(wrestlerId);
  if (!tid || !uid) throw new Error('Invalid tournamentId or wrestlerId');

  await prisma.tournamentWrestler.createMany({
    data: [{ tournamentId: tid, userId: uid }],
    skipDuplicates: true,
  });

  // simple: regenerate bracket after add
  return regenerateMatchesForTournament(tid);
}

/* -------------------- main registration -------------------- */
export default function registerMatchSockets(io) {
  // auth via JWT in handshake
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication error'));
      const user = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = user;
      next();
    } catch {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;

    const guard = (action) => {
      if (!can(user, ALLOWED_ROLES)) {
        socket.emit('error', { message: `Unauthorized to perform ${action}` });
        return false;
      }
      return true;
    };

    /* -------- rooms -------- */
    socket.on('joinTournament', (payload) => {
      const tid = normalizeId(payload, 'tournamentId');
      if (tid) socket.join(roomT(tid));
    });

    socket.on('joinMatch', (payload) => {
      const mid = normalizeId(payload, 'matchId');
      if (mid) socket.join(roomM(mid));
    });

    /* -------- scoring -------- */
    socket.on('updateScore', async ({ matchId, color, delta }) => {
      if (!guard('updateScore')) return;
      try {
        const mid = Number(matchId);
        const field = color === 'red' ? 'scoreCompetitor1' : 'scoreCompetitor2';

        const current = await prisma.match.findUnique({ where: { id: mid } });
        if (!current) return;

        const newVal = Math.max(0, Number(current[field] ?? 0) + Number(delta ?? 0));

        const updated = await prisma.match.update({
          where: { id: mid },
          data: { [field]: newVal },
        });

        io.to(roomM(mid)).emit('matchUpdate', updated);
      } catch (err) {
        console.error('updateScore error:', err);
        socket.emit('error', { message: 'Failed to update score' });
      }
    });

    /* -------- lifecycle (now persisted) -------- */
    socket.on('startMatch', async (payload) => {
      if (!guard('startMatch')) return;
      try {
        const mid = normalizeId(payload, 'matchId') ?? Number(payload);
        const updated = await prisma.match.update({
          where: { id: mid },
          data: {
            status: STATUS_IN_PROGRESS,
            actualStartTime: new Date(),
            is_completed: false,
          },
        });
        io.to(roomM(mid)).emit('matchStarted', updated);
      } catch (err) {
        console.error('startMatch error:', err);
        socket.emit('error', { message: 'Failed to start match' });
      }
    });

    socket.on('completeMatch', async (payload) => {
      if (!guard('completeMatch')) return;
      try {
        const mid = normalizeId(payload, 'matchId') ?? Number(payload);
        const updated = await prisma.match.update({
          where: { id: mid },
          data: {
            status: STATUS_COMPLETE,
            is_completed: true,
          },
        });
        io.to(roomM(mid)).emit('matchCompleted', updated);
      } catch (err) {
        console.error('completeMatch error:', err);
        socket.emit('error', { message: 'Failed to complete match' });
      }
    });

    socket.on('resetMatch', async (payload) => {
      if (!guard('resetMatch')) return;
      try {
        const mid = normalizeId(payload, 'matchId') ?? Number(payload);
        const updated = await prisma.match.update({
          where: { id: mid },
          data: {
            scoreCompetitor1: 0,
            scoreCompetitor2: 0,
            status: STATUS_SCHEDULED,
            is_completed: false,
            actualStartTime: null,
          },
        });
        io.to(roomM(mid)).emit('matchReset', updated);
      } catch (err) {
        console.error('resetMatch error:', err);
        socket.emit('error', { message: 'Failed to reset match' });
      }
    });

    /* -------- tournament-level ops -------- */
    socket.on('regenerateMatches', async (payload) => {
      if (!guard('regenerateMatches')) return;
      try {
        const tid = normalizeId(payload, 'tournamentId') ?? Number(payload);
        const matches = await regenerateMatchesForTournament(tid);
        io.to(roomT(tid)).emit('matchesRegenerated', matches);
      } catch (err) {
        console.error('regenerateMatches error:', err);
        socket.emit('error', { message: 'Failed to regenerate matches' });
      }
    });

    socket.on('deleteMatches', async (payload) => {
      if (!guard('deleteMatches')) return;
      try {
        const tid = normalizeId(payload, 'tournamentId') ?? Number(payload);
        await deleteMatchesForTournament(tid);
        io.to(roomT(tid)).emit('matchesDeleted');
      } catch (err) {
        console.error('deleteMatches error:', err);
        socket.emit('error', { message: 'Failed to delete matches' });
      }
    });

    // from UI: socket.emit('addWrestler', { tournamentId, wrestler }) or { tournamentId, wrestlerId }
    socket.on('addWrestler', async (payload) => {
      if (!guard('addWrestler')) return;
      try {
        const tid = normalizeId(payload, 'tournamentId');
        const wid =
          normalizeId(payload, 'wrestlerId') ??
          normalizeId(payload?.wrestler, 'id');

        if (!tid || !wid) {
          socket.emit('error', { message: 'Missing tournamentId or wrestlerId' });
          return;
        }

        const matches = await addWrestlerToTournament(tid, wid);

        // compatibility: notify both a lightweight event and the new full list
        io.to(roomT(tid)).emit('wrestlerAdded', { wrestlerId: wid });
        io.to(roomT(tid)).emit('matchesRegenerated', matches);
      } catch (err) {
        console.error('addWrestler error:', err);
        socket.emit('error', { message: 'Failed to add wrestler' });
      }
    });

    // optional: UI sends tournamentId to "add a new match" => just regenerate with current entrants
    socket.on('addNewMatch', async (payload) => {
      if (!guard('addNewMatch')) return;
      try {
        const tid = normalizeId(payload, 'tournamentId') ?? Number(payload);
        const matches = await regenerateMatchesForTournament(tid);
        io.to(roomT(tid)).emit('matchesRegenerated', matches);
      } catch (err) {
        console.error('addNewMatch error:', err);
        socket.emit('error', { message: 'Failed to add match' });
      }
    });

    /* -------- read current -------- */
    socket.on('loadMatch', async (payload) => {
      if (!guard('loadMatch')) return;
      try {
        const mid = normalizeId(payload, 'matchId') ?? Number(payload);
        const match = await prisma.match.findUnique({ where: { id: mid } });
        if (match) socket.emit('matchUpdate', match);
      } catch (err) {
        console.error('loadMatch error:', err);
        socket.emit('error', { message: 'Failed to load match' });
      }
    });
  });
}

// server/controllers/rosterController.js
import { PrismaClient } from '@prisma/client';
import { logTournamentEvent } from '../lib/logService.js';

const prisma = new PrismaClient();

function hasGlobalRole(user, roles = []) {
  return user?.roles?.some(r => roles.includes(r));
}
async function hasTournamentRole(userId, tournamentId, roles = []) {
  if (!userId || !tournamentId) return false;
  const ra = await prisma.roleAssignment.findFirst({
    where: { userId, tournamentId, role: { in: roles } },
    select: { id: true },
  });
  return Boolean(ra);
}

export async function checkInWrestler(req, res) {
  try {
    const tournamentId = Number(req.params.id);
    const userId = Number(req.params.userId);
    const { checked_in } = req.body || {};
    const auth = req.user;

    const can =
      hasGlobalRole(auth, ['SuperAdmin']) ||
      (await hasTournamentRole(auth?.id, tournamentId, ['Admin', 'Staff', 'Volunteer']));
    if (!can) return res.status(403).json({ error: 'Forbidden' });

    const updated = await prisma.tournamentWrestler.update({
      where: { userId_tournamentId: { userId, tournamentId } },
      data: { checked_in: Boolean(checked_in) },
    });

    // LOG
    await logTournamentEvent({
      actorId: auth?.id ?? null,
      tournamentId,
      type: 'WRESTLER_CHECKIN_UPDATED',
      message: `Wrestler #${userId} check-in set to ${Boolean(checked_in)}`,
      metadata: { userId, checked_in: Boolean(checked_in) },
    });

    res.json(updated);
  } catch (e) {
    console.error('checkInWrestler error:', e);
    if (e.code === 'P2025') return res.status(404).json({ error: 'Not registered' });
    res.status(500).json({ error: 'Failed to update check-in' });
  }
}

export async function updateSeed(req, res) {
  try {
    const tournamentId = Number(req.params.id);
    const userId = Number(req.params.userId);
    const { seedNumber } = req.body || {};
    const auth = req.user;

    const can =
      hasGlobalRole(auth, ['SuperAdmin']) ||
      (await hasTournamentRole(auth?.id, tournamentId, ['Admin', 'Staff']));
    if (!can) return res.status(403).json({ error: 'Forbidden' });

    const updated = await prisma.tournamentWrestler.update({
      where: { userId_tournamentId: { userId, tournamentId } },
      data: { seedNumber: seedNumber === null ? null : Number(seedNumber) },
    });

    // LOG
    await logTournamentEvent({
      actorId: auth?.id ?? null,
      tournamentId,
      type: 'WRESTLER_SEED_UPDATED',
      message: `Wrestler #${userId} seed set to ${updated.seedNumber ?? 'null'}`,
      metadata: { userId, seedNumber: updated.seedNumber },
    });

    res.json(updated);
  } catch (e) {
    console.error('updateSeed error:', e);
    if (e.code === 'P2025') return res.status(404).json({ error: 'Not registered' });
    res.status(500).json({ error: 'Failed to update seed' });
  }
}

export async function removeFromTournament(req, res) {
  try {
    const tournamentId = Number(req.params.id);
    const userId = Number(req.params.userId);
    const auth = req.user;

    const can =
      hasGlobalRole(auth, ['SuperAdmin']) ||
      (await hasTournamentRole(auth?.id, tournamentId, ['Admin', 'Staff']));
    if (!can) return res.status(403).json({ error: 'Forbidden' });

    await prisma.tournamentWrestler.delete({
      where: { userId_tournamentId: { userId, tournamentId } },
    });

    // LOG
    await logTournamentEvent({
      actorId: auth?.id ?? null,
      tournamentId,
      type: 'WRESTLER_REMOVED_FROM_TOURNAMENT',
      message: `Wrestler #${userId} removed from tournament`,
      metadata: { userId },
    });

    res.status(204).send();
  } catch (e) {
    console.error('removeFromTournament error:', e);
    if (e.code === 'P2025') return res.status(404).json({ error: 'Not registered' });
    res.status(500).json({ error: 'Failed to remove wrestler from tournament' });
  }
}

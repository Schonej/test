// server/controllers/weighInController.js
import { PrismaClient, WeighInStatus } from '@prisma/client';
import {
  logTournamentEvent,
  logWeighInEvent,
  logUserEvent,
} from '../lib/logService.js';

const prisma = new PrismaClient();

/** Util: basic role checks */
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

/** -------- Weigh-in settings (Tournament) -------- */
export async function getWeighInSettings(req, res) {
  try {
    const tournamentId = Number(req.params.id);
    const t = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: {
        id: true,
        name: true,
        weigh_in_mode: true,
        weigh_in_start_at: true,
        weigh_in_end_at: true,
        weigh_in_unit: true,
        weigh_in_variance_lbs: true,
        weigh_in_require_attestation: true,
        weigh_in_require_photo: true,
        weigh_in_location: true,
        weigh_in_notes: true,
      },
    });
    if (!t) return res.status(404).json({ error: 'Tournament not found' });
    res.json(t);
  } catch (e) {
    console.error('getWeighInSettings error:', e);
    res.status(500).json({ error: 'Failed to load weigh-in settings' });
  }
}

export async function updateWeighInSettings(req, res) {
  try {
    const tournamentId = Number(req.params.id);
    const user = req.user;

    const can =
      hasGlobalRole(user, ['SuperAdmin']) ||
      (await hasTournamentRole(user?.id, tournamentId, ['Admin', 'Staff']));
    if (!can) return res.status(403).json({ error: 'Forbidden' });

    const {
      weigh_in_mode,
      weigh_in_start_at,
      weigh_in_end_at,
      weigh_in_unit,
      weigh_in_variance_lbs,
      weigh_in_require_attestation,
      weigh_in_require_photo,
      weigh_in_location,
      weigh_in_notes,
    } = req.body || {};

    const updated = await prisma.tournament.update({
      where: { id: tournamentId },
      data: {
        weigh_in_mode,
        weigh_in_start_at: weigh_in_start_at ? new Date(weigh_in_start_at) : null,
        weigh_in_end_at: weigh_in_end_at ? new Date(weigh_in_end_at) : null,
        weigh_in_unit,
        weigh_in_variance_lbs,
        weigh_in_require_attestation: Boolean(weigh_in_require_attestation),
        weigh_in_require_photo: Boolean(weigh_in_require_photo),
        weigh_in_location,
        weigh_in_notes,
      },
      select: {
        id: true,
        name: true,
        weigh_in_mode: true,
        weigh_in_start_at: true,
        weigh_in_end_at: true,
        weigh_in_unit: true,
        weigh_in_variance_lbs: true,
        weigh_in_require_attestation: true,
        weigh_in_require_photo: true,
        weigh_in_location: true,
        weigh_in_notes: true,
      },
    });

    // LOG
    await logTournamentEvent({
      actorId: user?.id ?? null,
      tournamentId,
      type: 'WEIGHIN_SETTINGS_UPDATED',
      message: `Weigh-in settings updated by user #${user?.id ?? 'unknown'}`,
      metadata: {
        weigh_in_mode,
        weigh_in_start_at,
        weigh_in_end_at,
        weigh_in_unit,
        weigh_in_variance_lbs,
        weigh_in_require_attestation,
        weigh_in_require_photo,
        weigh_in_location,
      },
    });

    res.json(updated);
  } catch (e) {
    console.error('updateWeighInSettings error:', e);
    res.status(500).json({ error: 'Failed to update weigh-in settings' });
  }
}

/** -------- Weigh-in submissions -------- */
function kgToLbsInt(kg) {
  return Math.round(Number(kg) * 2.20462);
}
function lbsToLbsInt(lbs) {
  return Math.round(Number(lbs));
}

export async function createWeighIn(req, res) {
  try {
    const tournamentId = Number(req.params.id);
    const {
      userId,
      weight,
      unit,
      source,
      attestedByParent,
      photoUrl,
      station,
      stationWorker,
      attemptNumber,
      notes,
    } = req.body || {};
    if (!userId || !weight) {
      return res.status(400).json({ error: 'userId and weight are required' });
    }

    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: {
        id: true,
        weigh_in_unit: true,
        weigh_in_mode: true,
        weigh_in_require_attestation: true,
        weigh_in_require_photo: true,
      },
    });
    if (!tournament) return res.status(404).json({ error: 'Tournament not found' });

    const auth = req.user;
    const isAdminish =
      hasGlobalRole(auth, ['SuperAdmin']) ||
      (await hasTournamentRole(auth?.id, tournamentId, ['Admin', 'Staff', 'Volunteer']));
    const isSelf = auth?.id === Number(userId);
    const isParent = auth?.roles?.includes('Parent');

    if (source === 'ONSITE') {
      if (!isAdminish) return res.status(403).json({ error: 'Forbidden' });
    } else {
      if (!(isSelf || isParent || isAdminish)) {
        return res.status(403).json({ error: 'Forbidden' });
      }
    }

    // Coerce to tournament unit (store as int)
    let storedWeightInt;
    if (tournament.weigh_in_unit === 'LBS') {
      storedWeightInt = unit === 'KG' ? kgToLbsInt(weight) : lbsToLbsInt(weight);
    } else {
      storedWeightInt = unit === 'LBS' ? Math.round(Number(weight) / 2.20462) : Math.round(Number(weight));
    }

    const status = source === 'ONSITE' ? WeighInStatus.APPROVED : WeighInStatus.PENDING;

    if (source === 'HOME') {
      if (tournament.weigh_in_require_attestation && !attestedByParent) {
        return res.status(400).json({ error: 'Parent attestation required' });
      }
      if (tournament.weigh_in_require_photo && !photoUrl) {
        return res.status(400).json({ error: 'Weigh-in photo required' });
      }
    }

    const created = await prisma.weighIn.create({
      data: {
        tournamentId,
        userId: Number(userId),
        weight: storedWeightInt,
        source,
        status,
        attestedByParent: Boolean(attestedByParent),
        photoUrl: photoUrl || null,
        station: station || null,
        stationWorker: stationWorker || null,
        attemptNumber: attemptNumber ?? null,
        reviewNotes: notes || null,
        verifiedByUserId: source === 'ONSITE' ? auth?.id ?? null : null,
        verifiedAt: source === 'ONSITE' ? new Date() : null,
      },
      include: {
        user: { select: { id: true, full_name: true, first_name: true, last_name: true } },
      },
    });

    if (created.status === 'APPROVED') {
      await prisma.user.update({
        where: { id: created.userId },
        data: { has_weighed_in: true, weight_at_weigh_in: created.weight },
      });
    }

    // LOG
    await logWeighInEvent({
      actorId: auth?.id ?? null,
      weighInId: created.id,
      type: 'WEIGHIN_SUBMITTED',
      message: `Weigh-in submitted for user #${created.userId} (${source})`,
      metadata: {
        tournamentId,
        userId: created.userId,
        storedWeightInt,
        tournamentUnit: tournament.weigh_in_unit,
        source,
        status: created.status,
        attestedByParent: Boolean(attestedByParent),
        hasPhoto: Boolean(photoUrl),
        attemptNumber: created.attemptNumber ?? null,
      },
    });

    res.status(201).json(created);
  } catch (e) {
    console.error('createWeighIn error:', e);
    res.status(500).json({ error: 'Failed to submit weigh-in' });
  }
}

export async function listWeighIns(req, res) {
  try {
    const tournamentId = Number(req.params.id);
    const { status, source, mine } = req.query;
    const user = req.user;

    const adminish =
      hasGlobalRole(user, ['SuperAdmin']) ||
      (await hasTournamentRole(user?.id, tournamentId, ['Admin', 'Staff', 'Volunteer']));

    if (!(adminish || mine === 'true')) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const where = {
      tournamentId,
      ...(status ? { status } : {}),
      ...(source ? { source } : {}),
      ...(mine === 'true' ? { userId: user?.id } : {}),
    };

    const items = await prisma.weighIn.findMany({
      where,
      orderBy: { recorded_at: 'desc' },
      include: {
        user: { select: { id: true, full_name: true, first_name: true, last_name: true, teamId: true } },
        verifiedBy: { select: { id: true, full_name: true } },
      },
    });

    res.json(items);
  } catch (e) {
    console.error('listWeighIns error:', e);
    res.status(500).json({ error: 'Failed to load weigh-ins' });
  }
}

/** -------- Verification (approve/reject) -------- */
export async function verifyWeighIn(req, res) {
  try {
    const weighInId = Number(req.params.weighInId);
    const { approve, notes } = req.body || {};
    const user = req.user;

    const existing = await prisma.weighIn.findUnique({
      where: { id: weighInId },
      select: { id: true, tournamentId: true, userId: true, weight: true },
    });
    if (!existing) return res.status(404).json({ error: 'Weigh-in not found' });

    const can =
      hasGlobalRole(user, ['SuperAdmin']) ||
      (await hasTournamentRole(user?.id, existing.tournamentId, ['Admin', 'Staff']));
    if (!can) return res.status(403).json({ error: 'Forbidden' });

    const newStatus = approve ? WeighInStatus.APPROVED : WeighInStatus.REJECTED;

    const updated = await prisma.weighIn.update({
      where: { id: weighInId },
      data: {
        status: newStatus,
        verifiedByUserId: user?.id ?? null,
        verifiedAt: new Date(),
        reviewNotes: notes || null,
      },
    });

    if (approve) {
      await prisma.user.update({
        where: { id: existing.userId },
        data: { has_weighed_in: true, weight_at_weigh_in: existing.weight },
      });
    }

    // LOG
    await logWeighInEvent({
      actorId: user?.id ?? null,
      weighInId,
      type: approve ? 'WEIGHIN_APPROVED' : 'WEIGHIN_REJECTED',
      message: `Weigh-in ${approve ? 'approved' : 'rejected'} for user #${existing.userId}`,
      metadata: { notes: notes || null, tournamentId: existing.tournamentId },
    });
    if (approve) {
      await logUserEvent({
        actorId: user?.id ?? null,
        userId: existing.userId,
        type: 'USER_WEIGHIN_STATUS_UPDATED',
        message: `User has_weighed_in set true with weight ${existing.weight}`,
        metadata: { weighInId, tournamentId: existing.tournamentId },
      });
    }

    res.json(updated);
  } catch (e) {
    console.error('verifyWeighIn error:', e);
    res.status(500).json({ error: 'Failed to verify weigh-in' });
  }
}

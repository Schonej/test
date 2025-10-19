// server/controllers/weightLogController.js
import { PrismaClient } from '@prisma/client';
import { logUserEvent } from '../lib/logService.js';

const prisma = new PrismaClient();

function hasGlobalRole(user, roles = []) {
  return user?.roles?.some(r => roles.includes(r));
}

export async function createWeightLog(req, res) {
  try {
    const userId = Number(req.params.id);
    const auth = req.user;

    if (!(auth?.id === userId || hasGlobalRole(auth, ['Coach', 'Admin', 'SuperAdmin']))) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { weight, unit = 'LBS', source = 'SELF', notes, tournamentId } = req.body || {};
    if (!weight) return res.status(400).json({ error: 'weight required' });

    const created = await prisma.weightLog.create({
      data: {
        userId,
        weight: Math.round(Number(weight)),
        unit,
        source,
        notes: notes || null,
        tournamentId: tournamentId ? Number(tournamentId) : null,
      },
    });

    // LOG
    await logUserEvent({
      actorId: auth?.id ?? null,
      userId,
      type: 'WEIGHT_LOG_CREATED',
      message: `Weight log created (${created.weight} ${created.unit})`,
      metadata: { weightLogId: created.id, source: created.source, tournamentId: created.tournamentId ?? null },
    });

    res.status(201).json(created);
  } catch (e) {
    console.error('createWeightLog error:', e);
    res.status(500).json({ error: 'Failed to create weight log' });
  }
}

export async function listWeightLogs(req, res) {
  try {
    const userId = Number(req.params.id);
    const auth = req.user;

    if (!(auth?.id === userId || hasGlobalRole(auth, ['Coach', 'Admin', 'SuperAdmin']))) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { from, to, limit = 100 } = req.query;
    const where = {
      userId,
      ...(from || to
        ? {
            recorded_at: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to) } : {}),
            },
          }
        : {}),
    };

    const logs = await prisma.weightLog.findMany({
      where,
      orderBy: { recorded_at: 'desc' },
      take: Number(limit),
    });

    res.json(logs);
  } catch (e) {
    console.error('listWeightLogs error:', e);
    res.status(500).json({ error: 'Failed to load weight logs' });
  }
}

// server/controllers/weightGoalController.js
import { PrismaClient } from '@prisma/client';
import { logUserEvent } from '../lib/logService.js';

const prisma = new PrismaClient();

function hasGlobalRole(user, roles = []) {
  return user?.roles?.some(r => roles.includes(r));
}

export async function listWeightGoals(req, res) {
  try {
    const userId = Number(req.params.id);
    const auth = req.user;
    if (!(auth?.id === userId || hasGlobalRole(auth, ['Coach', 'Admin', 'SuperAdmin']))) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { active } = req.query;
    const where = {
      userId,
      ...(active === 'true' ? { is_active: true } : {}),
      ...(active === 'false' ? { is_active: false } : {}),
    };
    const goals = await prisma.weightGoal.findMany({
      where,
      orderBy: { created_at: 'desc' },
    });
    res.json(goals);
  } catch (e) {
    console.error('listWeightGoals error:', e);
    res.status(500).json({ error: 'Failed to load weight goals' });
  }
}

export async function createWeightGoal(req, res) {
  try {
    const userId = Number(req.params.id);
    const auth = req.user;
    if (!(auth?.id === userId || hasGlobalRole(auth, ['Coach', 'Admin', 'SuperAdmin']))) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { target_weight, unit = 'LBS', target_date, notes, is_active = true } = req.body || {};
    if (!target_weight) return res.status(400).json({ error: 'target_weight required' });

    const created = await prisma.weightGoal.create({
      data: {
        userId,
        target_weight: Math.round(Number(target_weight)),
        unit,
        target_date: target_date ? new Date(target_date) : null,
        notes: notes || null,
        is_active: Boolean(is_active),
      },
    });

    // LOG
    await logUserEvent({
      actorId: auth?.id ?? null,
      userId,
      type: 'WEIGHT_GOAL_CREATED',
      message: `Weight goal set to ${created.target_weight} ${created.unit}`,
      metadata: { weightGoalId: created.id, target_date: created.target_date ?? null },
    });

    res.status(201).json(created);
  } catch (e) {
    console.error('createWeightGoal error:', e);
    res.status(500).json({ error: 'Failed to create weight goal' });
  }
}

export async function updateWeightGoal(req, res) {
  try {
    const userId = Number(req.params.id);
    const goalId = Number(req.params.goalId);
    const auth = req.user;
    if (!(auth?.id === userId || hasGlobalRole(auth, ['Coach', 'Admin', 'SuperAdmin']))) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { target_weight, unit, target_date, notes, is_active } = req.body || {};
    const before = await prisma.weightGoal.findUnique({ where: { id: goalId } });
    if (!before) return res.status(404).json({ error: 'Goal not found' });

    const updated = await prisma.weightGoal.update({
      where: { id: goalId },
      data: {
        ...(target_weight !== undefined ? { target_weight: Math.round(Number(target_weight)) } : {}),
        ...(unit ? { unit } : {}),
        ...(target_date !== undefined ? { target_date: target_date ? new Date(target_date) : null } : {}),
        ...(notes !== undefined ? { notes } : {}),
        ...(is_active !== undefined ? { is_active: Boolean(is_active) } : {}),
      },
    });

    // LOG
    await logUserEvent({
      actorId: auth?.id ?? null,
      userId,
      type: 'WEIGHT_GOAL_UPDATED',
      message: `Weight goal updated`,
      metadata: { weightGoalId: goalId, before, after: updated },
    });

    res.json(updated);
  } catch (e) {
    console.error('updateWeightGoal error:', e);
    if (e.code === 'P2025') return res.status(404).json({ error: 'Goal not found' });
    res.status(500).json({ error: 'Failed to update weight goal' });
  }
}

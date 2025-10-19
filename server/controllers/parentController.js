// File: server/controllers/parentController.js
import prisma from '../prisma.js';
import { hasRole } from '../lib/auth/roleUtils.js';
import { logEvent } from '../lib/logService.js';

/**
 * GET /api/parents/:id/children
 */
export async function getChildrenWithTournaments(req, res) {
  const parentId = Number(req.params.id);
  if (isNaN(parentId) || parentId <= 0) {
    return res.status(400).json({ error: 'Invalid parent ID' });
  }

  // Authorization: only the parent themselves or an Admin/SuperAdmin may view
  const viewer = req.user;
  const isSelf = viewer.id === parentId;
  const isAdmin = hasRole(viewer, 'Admin') || hasRole(viewer, 'SuperAdmin');
  if (!isSelf && !isAdmin) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  // Pagination parameters
  const limit  = req.query.limit  ? parseInt(req.query.limit,  10) : 50;
  const offset = req.query.offset ? parseInt(req.query.offset, 10) : 0;

  try {
    // Fetch only needed fields
    const children = await prisma.user.findMany({
      where: { parentId },
      take: limit,
      skip: offset,
      select: {
        id:        true,
        full_name: true,
        email:     true,
        tournamentWrestlers: {
          select: {
            tournament: {
              select: {
                id:         true,
                name:       true,
                start_date: true,
                status:     true
              }
            }
          }
        }
      }
    });

    // Always return 200 with empty array if none found
    const result = children.map((child) => ({
      child: {
        id:        child.id,
        full_name: child.full_name,
        email:     child.email
      },
      tournaments: child.tournamentWrestlers.map((tw) => tw.tournament)
    }));

    // Audit log
    await logEvent({
      actorId:   viewer.id,
      userId:    parentId,
      type:      'VIEW_CHILDREN',
      message:   `${viewer.id} viewed children of parent ${parentId}`,
      metadata:  { limit, offset, count: result.length },
      targetType: 'User',
      targetId:   parentId
    });

    return res.json(result);
  } catch (err) {
    console.error('Error fetching children for parent:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Helper: ensure viewer can access this parent/child combo
 */
async function authorizeParentChild(viewer, parentId, childId) {
    if (viewer.id === parentId) return;
    if (hasRole(viewer, 'Admin') || hasRole(viewer, 'SuperAdmin')) return;
    throw { status: 403, message: 'Forbidden' };
  }
  
  /**
   * GET /api/parents/:id/children/:childId/registrations
   */
  export async function getChildRegistrations(req, res) {
    const parentId = Number(req.params.id);
    const childId  = Number(req.params.childId);
    try {
      await authorizeParentChild(req.user, parentId, childId);
      // verify child belongs to parent
      const child = await prisma.user.findUnique({ where:{ id: childId } });
      if (!child || child.parentId !== parentId) {
        return res.status(404).json({ error: 'Child not found for this parent' });
      }
      const regs = await prisma.tournamentRegistration.findMany({
        where: { userId: childId },
        include: {
          tournament: { select: { id:true, name:true, start_date:true, status:true } }
        }
      });
      await logEvent({
        actorId:   req.user.id,
        userId:    childId,
        type:      'VIEW_CHILD_REGISTRATIONS',
        message:   `Viewed registrations for child ${childId}`,
        metadata:  { count: regs.length },
        targetType:'User',
        targetId:  childId
      });
      return res.json(regs.map(r => r.tournament));
    } catch (err) {
      console.error(err);
      const status = err.status || 500;
      const msg    = err.message || 'Internal server error';
      return res.status(status).json({ error: msg });
    }
  }
  
  /**
   * GET /api/parents/:id/children/:childId/payments
   */
  export async function getChildPayments(req, res) {
    const parentId = Number(req.params.id);
    const childId  = Number(req.params.childId);
    try {
      await authorizeParentChild(req.user, parentId, childId);
      const child = await prisma.user.findUnique({ where:{ id: childId } });
      if (!child || child.parentId !== parentId) {
        return res.status(404).json({ error: 'Child not found for this parent' });
      }
      const payments = await prisma.payment.findMany({
        where: { userId: childId },
        select: { id:true, amount:true, status:true, createdAt:true }
      });
      await logEvent({
        actorId:  req.user.id,
        userId:   childId,
        type:     'VIEW_CHILD_PAYMENTS',
        message:  `Viewed payments for child ${childId}`,
        metadata: { count: payments.length },
        targetType:'User',
        targetId: childId
      });
      return res.json(payments);
    } catch (err) {
      console.error(err);
      const status = err.status || 500;
      const msg    = err.message || 'Internal server error';
      return res.status(status).json({ error: msg });
    }
  }
  
  /**
   * GET /api/parents/:id/children/:childId/subscriptions
   */
  export async function getChildSubscriptions(req, res) {
    const parentId = Number(req.params.id);
    const childId  = Number(req.params.childId);
    try {
      await authorizeParentChild(req.user, parentId, childId);
      const child = await prisma.user.findUnique({ where:{ id: childId } });
      if (!child || child.parentId !== parentId) {
        return res.status(404).json({ error: 'Child not found for this parent' });
      }
      const subs = await prisma.subscription.findMany({
        where: { userId: childId },
        select: { id:true, status:true, createdAt:true, updatedAt:true }
      });
      await logEvent({
        actorId:  req.user.id,
        userId:   childId,
        type:     'VIEW_CHILD_SUBSCRIPTIONS',
        message:  `Viewed subscriptions for child ${childId}`,
        metadata: { count: subs.length },
        targetType:'User',
        targetId: childId
      });
      return res.json(subs);
    } catch (err) {
      console.error(err);
      const status = err.status || 500;
      const msg    = err.message || 'Internal server error';
      return res.status(status).json({ error: msg });
    }
  }

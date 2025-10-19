import prisma from '../prisma.js';
import { sendNotification } from '../services/notificationService.js';

// GET /api/notifications
export async function listMyNotifications(req, res) {
  try {
    const userId = req.user.id;
    const notifications = await prisma.notification.findMany({
      where: {
        OR: [{ userId }, { receiverId: userId }],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { full_name: true } },
        sender: { select: { full_name: true } },
        receiver: { select: { full_name: true } },
        tournament: { select: { name: true } },
      },
    });
    res.json(notifications);
  } catch (err) {
    console.error('listMyNotifications error:', err);
    res.status(500).json({ error: 'Failed to load notifications' });
  }
}

// PATCH /api/notifications/:id/read
export async function markRead(req, res) {
  try {
    const userId = req.user.id;
    const id = Number(req.params.id);
    const existing = await prisma.notification.findUnique({ where: { id } });
    if (!existing || (existing.userId !== userId && existing.receiverId !== userId)) {
      return res.status(404).json({ error: 'Not found' });
    }
    const updated = await prisma.notification.update({
      where: { id },
      data: { status: 'READ' },
    });
    res.json(updated);
  } catch (err) {
    console.error('markRead error:', err);
    res.status(500).json({ error: 'Failed to mark as read' });
  }
}

// POST /api/notifications/send
// body: { userIds: number[], title: string, body: string, type?: string, data?: object }
export async function sendToUsers(req, res) {
  try {
    const senderId = req.user.id;
    const { userIds, title, body, type = 'GENERAL', data = {} } = req.body;

    if (!Array.isArray(userIds) || userIds.length === 0 || !title || !body) {
      return res.status(400).json({ error: 'userIds, title, and body are required' });
    }

    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        email: true,
        deviceToken: true,
        webPushSubscription: true,
        notificationPreference: true,
        full_name: true,
      },
    });

    const created = [];
    for (const u of users) {
      // persist a notification row
      const row = await prisma.notification.create({
        data: {
          type,
          message: body,
          subject: title,
          payload: data,
          status: 'QUEUED',
          userId: u.id,          // primary receiver
          senderId,
        },
      });

      // attempt delivery via delivery service
      try {
        const result = await sendNotification(u, {
          title,
          body,
          data: { ...data, notificationId: String(row.id) },
        });

        await prisma.notification.update({
          where: { id: row.id },
          data: {
            status: 'SENT',
            channel: result.channel,
            sent_at: new Date(),
          },
        });
      } catch (err) {
        console.error('Delivery failed for user', u.id, err);
        await prisma.notification.update({
          where: { id: row.id },
          data: { status: 'FAILED' },
        });
      }
      created.push(row);
    }

    res.json({ message: 'Queued notifications', count: created.length });
  } catch (err) {
    console.error('sendToUsers error:', err);
    res.status(500).json({ error: 'Failed to send notifications' });
  }
}

// POST /api/notifications/tournaments/:id/broadcast
// body: { title: string, body: string, type?: string, data?: object }
export async function broadcastToTournament(req, res) {
  try {
    const senderId = req.user.id;
    const tournamentId = Number(req.params.id);
    const { title, body, type = 'TOURNAMENT', data = {} } = req.body;

    if (!tournamentId || !title || !body) {
      return res.status(400).json({ error: 'title and body are required' });
    }

    // recipients: all registered wrestlers (users) in this tournament
    const entries = await prisma.tournamentWrestler.findMany({
      where: { tournamentId },
      select: { userId: true },
    });
    const userIds = Array.from(new Set(entries.map(e => e.userId)));

    if (userIds.length === 0) {
      return res.status(400).json({ error: 'No recipients for this tournament' });
    }

    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        email: true,
        deviceToken: true,
        webPushSubscription: true,
        notificationPreference: true,
        full_name: true,
      },
    });

    let sent = 0;
    for (const u of users) {
      const row = await prisma.notification.create({
        data: {
          type,
          message: body,
          subject: title,
          payload: { ...data, tournamentId },
          status: 'QUEUED',
          userId: u.id,
          senderId,
          tournamentId,
        },
      });

      try {
        const result = await sendNotification(u, {
          title,
          body,
          data: { ...data, tournamentId, notificationId: String(row.id) },
        });
        await prisma.notification.update({
          where: { id: row.id },
          data: { status: 'SENT', channel: result.channel, sent_at: new Date() },
        });
        sent += 1;
      } catch (err) {
        console.error('Tournament delivery failed for user', u.id, err);
        await prisma.notification.update({
          where: { id: row.id },
          data: { status: 'FAILED' },
        });
      }
    }

    res.json({ message: 'Broadcast complete', tournamentId, recipients: users.length, sent });
  } catch (err) {
    console.error('broadcastToTournament error:', err);
    res.status(500).json({ error: 'Failed to broadcast' });
  }
}

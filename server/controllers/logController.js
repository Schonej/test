// server/controllers/logController.js
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export async function getRecentLogs(req, res, next) {
  try {
    const logs = await prisma.systemLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        actor: { select: { id: true, username: true } },
        user: { select: { id: true, username: true } },
        match: { select: { id: true, scheduled_at: true } },
        // …etc., add other relations that you want to see
      },
    });
    res.json(logs);
  } catch (err) {
    next(err);
  }
}

// server/controllers/coachController.ts
import prisma from '../prisma.js';

// UPDATE PROFILE
// PUT /api/coaches
export async function updateCoachProfile(req, res) {
    const coachId = req.user?.id;
    const { email, full_name, phone_number } = req.body;
    if (!coachId) return res.status(400).json({ error: 'Missing coach credentials' });
  
    try {
      const updated = await prisma.user.update({
        where: { id: coachId },
        data: { email, full_name, phone_number },
        select: { id: true, username: true, email: true, full_name: true, phone_number: true, roles: true, team: true }
      });
      return res.json(updated);
    } catch (err) {
      console.error('Error in updateCoachProfile:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
  
  // ADD A WRESTLER TO MY TEAM
  // POST /api/coaches/my-wrestlers
  export async function addMyWrestler(req, res) {
    const coachTeamId = req.user?.team_id;
    const { wrestlerId } = req.body;
    if (!coachTeamId || !wrestlerId) return res.status(400).json({ error: 'Missing parameters' });
  
    try {
      const updated = await prisma.wrestler.update({
        where: { id: wrestlerId },
        data: { team_id: coachTeamId }
      });
      return res.json(updated);
    } catch (err) {
      console.error('Error in addMyWrestler:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
  
  // REMOVE A WRESTLER FROM MY TEAM
  // DELETE /api/coaches/my-wrestlers/:wrestlerId
  export async function removeMyWrestler(req, res) {
    const coachTeamId = req.user?.team_id;
    const { wrestlerId } = req.params;
    if (!coachTeamId || !wrestlerId) return res.status(400).json({ error: 'Missing parameters' });
  
    try {
      const updated = await prisma.wrestler.update({
        where: { id: Number(wrestlerId) },
        data: { team_id: null }
      });
      return res.json(updated);
    } catch (err) {
      console.error('Error in removeMyWrestler:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
  
  // ASSIGN ROLE TO ANOTHER COACH
  // POST /api/coaches/:id/roles
  export async function assignCoachRole(req, res) {
    const allowed = ['SuperAdmin', 'Admin'];
    if (!req.user.roles.some(r => allowed.includes(r))) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const targetId = Number(req.params.id);
    const { role } = req.body;
    if (!role) return res.status(400).json({ error: 'Role is required' });
  
    try {
      await prisma.user.update({
        where: { id: targetId },
        data: { roles: { push: role } }
      });
      return res.json({ message: `Role ${role} assigned to user ${targetId}` });
    } catch (err) {
      console.error('Error in assignCoachRole:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
  
  // GET MY NOTIFICATIONS
  // GET /api/coaches/notifications
  export async function getCoachNotifications(req, res) {
    const coachId = req.user?.id;
    if (!coachId) return res.status(400).json({ error: 'Missing coach credentials' });
  
    try {
      const notes = await prisma.notification.findMany({
        where: { userId: coachId },
        orderBy: { createdAt: 'desc' }
      });
      return res.json(notes);
    } catch (err) {
      console.error('Error in getCoachNotifications:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

// GET /api/coaches/overview
export async function getCoachOverview(req, res) {
  try {
    const userId = req.user?.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: true,
        team: true,
        tournaments_hosting: true,
      },
    });

    if (!user) return res.status(404).json({ error: 'Coach not found' });

    const affiliatedTeams = user.team ? [user.team] : [];
    const roles = user.roles.map(r => r.role_type);
    const tournamentCount = user.tournaments_hosting.length;

    return res.json({
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      roles,
      affiliatedTeams,
      tournamentCount,
    });
  } catch (err) {
    console.error('Error in getCoachOverview:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /api/coaches/my-wrestlers
export async function getCoachWrestlers(req, res) {
  try {
    const coachTeamId = req.user?.team_id;
    if (!coachTeamId) return res.status(400).json({ error: 'Coach is not linked to a team' });

    const wrestlers = await prisma.wrestler.findMany({
      where: { team_id: coachTeamId },
      include: {
        user: true,
        WeighInRecords: true,
      },
    });

    return res.json(wrestlers);
  } catch (err) {
    console.error('Error in getCoachWrestlers:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}


export async function getCoachTournaments(req, res) {
  try {
    const coachId = req.user?.id;
    const coachTeamId = req.user?.team_id;

    if (!coachId || !coachTeamId) {
      return res.status(400).json({ error: 'Missing coach credentials' });
    }

    const now = new Date();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // ✅ Tournaments this coach is part of (via their team)
    const teamTournaments = await prisma.tournament.findMany({
      where: {
        tournamentWrestlers: {
          some: {
            team_id: coachTeamId,
          },
        },
      },
      include: {
        tournamentWrestlers: true,
      },
      orderBy: {
        start_date: 'desc',
      },
    });

    const past = teamTournaments.filter((t) => new Date(t.start_date) < today);
    const upcoming = teamTournaments.filter((t) => new Date(t.start_date) >= today);

    // ✅ Suggested tournaments: public, open, starting 3+ days out, not already joined
    const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

    const suggested = await prisma.tournament.findMany({
      where: {
        is_public: true,
        status: 'Open',
        start_date: {
          gte: threeDaysFromNow,
        },
        registration_deadline: {
          gte: now,
        },
        tournamentWrestlers: {
          none: {
            team_id: coachTeamId,
          },
        },
      },
      orderBy: {
        start_date: 'asc',
      },
    });

    return res.json({
      past,
      upcoming,
      suggested,
    });
  } catch (err) {
    console.error('Error in getCoachTournaments:', err);
    return res.status(500).json({ error: 'Failed to fetch tournaments' });
  }
}


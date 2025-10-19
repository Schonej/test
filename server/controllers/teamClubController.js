// server/controllers/teamClubController.js

import prisma from '../prisma.js';

// GET /api/teams/:id
export async function getTeamById(req, res) {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid team ID' });

    const team = await prisma.teamClub.findUnique({
      where: { id },
      include: {
        school: true,        // include the associated school
        members: true,       // all User members
        coaches: {           // all coaches (from TeamCoach join table)
          include: {
            coach: true,     // details about the User who is a coach
          }
        },
        systemLogs: true,
      },
    });

    if (!team) return res.status(404).json({ error: 'Team not found' });

    // Optionally, you might want to shape the response to exclude sensitive fields on users/coaches.
    res.json(team);
  } catch (err) {
    console.error('[getTeamById]', err);
    res.status(500).json({ error: 'Server error fetching team' });
  }
}

// GET /api/teams/:id/wrestlers
export async function getTeamRoster(req, res) {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid team ID' });

    const team = await prisma.teamClub.findUnique({
      where: { id },
      include: {
        members: true, // All User records who are members of this team
      },
    });

    if (!team) return res.status(404).json({ error: 'Team not found' });

    res.json(team.members);
  } catch (err) {
    console.error('[getTeamRoster]', err);
    res.status(500).json({ error: 'Server error fetching team roster' });
  }
}

// GET /api/teams/:id/tournaments
export async function getTeamTournaments(req, res) {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid team ID' });

    // You do NOT have a direct tournaments relation on TeamClub in your schema,
    // so this is an interpretation: find tournaments where team is the organizer or affiliation.
    const tournaments = await prisma.tournament.findMany({
      where: {
        OR: [
          { affiliationId: id }, // TeamClub is set as the affiliation for the tournament
          // Optionally, add: { organizerId: ... } if organizer can be a team (right now it's a user)
        ],
      },
    });

    res.json(tournaments);
  } catch (err) {
    console.error('[getTeamTournaments]', err);
    res.status(500).json({ error: 'Server error fetching team tournaments' });
  }
}

// GET /api/teams/my-teams
export async function getCoachTeams(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    // Find all TeamClub records where the current user is a coach
    const coachTeams = await prisma.teamCoach.findMany({
      where: { coachId: userId },
      include: {
        club: true, // The TeamClub
      },
    });

    // Return just the clubs
    res.json(coachTeams.map(tc => tc.club));
  } catch (err) {
    console.error('[getCoachTeams]', err);
    res.status(500).json({ error: 'Server error fetching coach teams' });
  }
}

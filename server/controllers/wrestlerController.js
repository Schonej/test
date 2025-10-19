// server/controllers/wrestlerController.js
import prisma from '../prisma.js';

/**
 * @swagger
 * /api/wrestlers/profile/{id}:
 *   get:
 *     summary: Get detailed profile of a wrestler
 *     tags: [Wrestlers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Wrestler user ID
 *     responses:
 *       200:
 *         description: Wrestler profile
 *       404:
 *         description: Wrestler not found
 *       500:
 *         description: Server error
 */
// server/controllers/wrestlerController.js

export async function getWrestlerInformation(req, res) {
    const { id } = req.params;
  
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ error: 'Invalid wrestler ID' });
    }
  
    const userId = parseInt(id);
  
    try {
      // Only allow access if:
      // 1. User is requesting their own profile
      // 2. OR has elevated roles
      const requesterId = req.user.id;
      const allowedRoles = ['Coach', 'Staff', 'Admin', 'SuperAdmin'];
  
      const isSelf = requesterId === userId;
      const isElevated = req.user.roles?.some(role => allowedRoles.includes(role));
  
      if (!isSelf && !isElevated) {
        return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
      }
  
      const wrestler = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          username: true,
          first_name: true,
          last_name: true,
          full_name: true,
          email: true,
          roles: true,
          sex: true,
          weight_class: true,
          state_rank: true,
          win_count: true,
          loss_count: true,
          date_of_birth: true,
          age: true,
          division: true,
          data_source: true,
          phone_number: true,
          profile_picture_url: true,
          flags: true,
          team: true,
          followers: true,
          MatchAsWinner: true,
          roleAssignments: true,
          payments: true,
          subscriptions: true,
          created_at: true,
          updated_at: true,
          TournamentRegistration: true,
          is_test: true,
          user: true,
        },
      });
  
      if (!wrestler) {
        return res.status(404).json({ error: 'Wrestler not found' });
      }
  
      return res.json(wrestler);
    } catch (err) {
      console.error('Error fetching wrestler information:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
  

/**
 * @swagger
 * /api/wrestlers:
 *   get:
 *     summary: Get all public wrestler profiles
 *     tags: [Wrestlers]
 *     responses:
 *       200:
 *         description: A list of wrestlers
 *       500:
 *         description: Server error
 */
export async function getAllWrestlers(req, res) {
    try {
      const wrestlers = await prisma.user.findMany({
        where: {
          roles: { has: 'Wrestler' },
          is_test: false,
        },
        select: {
          id: true,
          full_name: true,
          first_name: true,
          last_name: true,
          weight_class: true,
          school: true,
          team: true,
          division: true,
          win_count: true,
          loss_count: true,
          state_rank: true,
          profile_picture_url: true,
          sex: true,
        },
      });
  
      return res.status(200).json(wrestlers);
    } catch (err) {
      console.error('Error fetching all wrestlers:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

/**
 * @swagger
 * /api/wrestlers/public/{id}:
 *   get:
 *     summary: Get a public wrestler profile by ID
 *     tags: [Wrestlers]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Wrestler profile
 *       404:
 *         description: Wrestler not found
 *       500:
 *         description: Server error
 */
export async function getPublicWrestlerById(req, res) {
    try {
      const id = Number(req.params.id);
      if (!id) return res.status(400).json({ error: 'Invalid wrestler ID' });
  
      const wrestler = await prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          full_name: true,
          first_name: true,
          last_name: true,
          weight_class: true,
          division: true,
          school: true,
          team: true,
          win_count: true,
          loss_count: true,
          profile_picture_url: true,
          sex: true,
          state_rank: true,
        },
      });
  
      if (!wrestler) {
        return res.status(404).json({ error: 'Wrestler not found' });
      }
  
      return res.status(200).json(wrestler);
    } catch (err) {
      console.error('Error fetching public wrestler profile:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
  

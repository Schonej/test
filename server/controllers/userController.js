// server/controllers/userController.js
import prisma from '../prisma.js';

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     summary: Get profile of the authenticated user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
export async function getUserProfile(req, res) {
  try {
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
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
        division: true,
        weight_class: true,
        state_rank: true,
        win_count: true,
        loss_count: true,
        has_weighed_in: true,
        date_of_birth: true,
        age: true,
        profile_picture_url: true,
        phone_number: true,
        created_at: true
      }
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user });
  } catch (err) {
    console.error('Error fetching user profile:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

/**
 * @swagger
 * /api/users/profile:
 *   patch:
 *     summary: Update the authenticated user’s profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               first_name:
 *                 type: string
 *               last_name:
 *                 type: string
 *               full_name:
 *                 type: string
 *               email:
 *                 type: string
 *               sex:
 *                 type: string
 *               division:
 *                 type: string
 *               weight_class:
 *                 type: string
 *               state_rank:
 *                 type: integer
 *               date_of_birth:
 *                 type: string
 *                 format: date-time
 *               age:
 *                 type: integer
 *               profile_picture_url:
 *                 type: string
 *               phone_number:
 *                 type: string
 *     responses:
 *       200:
 *         description: Updated user profile
 *       400:
 *         description: No fields to update
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
export async function updateUserProfile(req, res) {
  try {
    const userId = req.user.id;
    const updatable = [
      'first_name','last_name','full_name','email','sex','division',
      'weight_class','state_rank','date_of_birth','age',
      'profile_picture_url','phone_number'
    ];
    const data = {};
    for (const key of updatable) {
      if (req.body[key] !== undefined) data[key] = req.body[key];
    }
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'Please provide at least one field to update' });
    }
    const user = await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        username: true,
        first_name: true,
        last_name: true,
        full_name: true,
        email: true,
        roles: true,
        sex: true,
        division: true,
        weight_class: true,
        state_rank: true,
        win_count: true,
        loss_count: true,
        has_weighed_in: true,
        date_of_birth: true,
        age: true,
        profile_picture_url: true,
        phone_number: true,
        created_at: true
      }
    });
    res.json({ user });
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'User not found' });
    }
    console.error('Error updating user profile:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

/**
 * @swagger
 * /api/users/my-wrestlers:
 *   get:
 *     summary: Get wrestlers managed by the authenticated coach
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Array of wrestler profiles
 *       403:
 *         description: 'Forbidden: only coaches can access'
 *       500:
 *         description: Server error
 */
export async function getMyWrestlers(req, res) {
  try {
    const coachRoles = ['Coach','Staff','Admin','SuperAdmin'];
    if (!Array.isArray(req.user.roles) || !req.user.roles.some(r => coachRoles.includes(r))) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }
    const teams = await prisma.teamCoach.findMany({
      where: { coachId: req.user.id },
      select: { teamId: true }
    });
    const teamIds = teams.map(t => t.teamId);
    if (teamIds.length === 0) {
      return res.json({ wrestlers: [] });
    }
    const wrestlers = await prisma.user.findMany({
      where: {
        teamId: { in: teamIds },
        roles: { has: 'Wrestler' }
      },
      select: {
        id: true,
        username: true,
        first_name: true,
        last_name: true,
        full_name: true,
        weight_class: true,
        state_rank: true,
        win_count: true,
        loss_count: true
      }
    });
    res.json({ wrestlers });
  } catch (err) {
    console.error('Error fetching wrestlers for coach:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

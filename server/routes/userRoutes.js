import express from 'express';
import { authenticateToken } from '../middleware/authenticateToken.js';
import {
  getUserProfile,
  updateUserProfile,
  getMyWrestlers
} from '../controllers/userController.js';

const router = express.Router();

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     summary: Get profile of the authenticated user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.get('/profile', authenticateToken, getUserProfile);

/**
 * @swagger
 * /api/users/profile:
 *   patch:
 *     summary: Update the authenticated user's profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.patch('/profile', authenticateToken, updateUserProfile);

/**
 * @swagger
 * /api/users/my-wrestlers:
 *   get:
 *     summary: Get wrestlers managed by the authenticated coach
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.get('/my-wrestlers', authenticateToken, getMyWrestlers);

export default router;

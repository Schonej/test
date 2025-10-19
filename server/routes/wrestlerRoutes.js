// server/routes/wrestlerRoutes.js

import express from 'express';
import { authenticateToken } from '../middleware/authenticateToken.js';
import {
  getWrestlerInformation,
  getAllWrestlers,
  getPublicWrestlerById
} from '../controllers/wrestlerController.js';

const router = express.Router();

/**
 * @swagger
 * /api/wrestlers:
 *   get:
 *     summary: Get all wrestlers (public view)
 *     tags: [Wrestlers]
 */
router.get('/', getAllWrestlers);

/**
 * @swagger
 * /api/wrestlers/public/:id:
 *   get:
 *     summary: Get public-facing wrestler profile by ID
 *     tags: [Wrestlers]
 */
router.get('/public/:id', getPublicWrestlerById);

/**
 * @swagger
 * /api/wrestlers/profile/:id:
 *   get:
 *     summary: Get full authenticated profile for internal roles (Coach/Admin/etc)
 *     tags: [Wrestlers]
 *     security:
 *       - bearerAuth: []
 */
router.get('/profile/:id', authenticateToken, getWrestlerInformation);

// Legacy alias — supports old frontend routes if needed
router.get('/wrestler/:id', getPublicWrestlerById);

export default router;

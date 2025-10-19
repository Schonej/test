import express from 'express';
import { body, validationResult } from 'express-validator';
import { registerUser, loginUser, resetPassword, logoutUser, parentApprove } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/authenticateToken.js'; // Uncomment if needed

const router = express.Router();

// Validation middleware for registration
const validateRegistration = [
  body('username').notEmpty().withMessage('Username is required'),
  body('first_name').notEmpty().withMessage('First name is required'),
  body('last_name').notEmpty().withMessage('Last name is required'),
  body('email').isEmail().withMessage('A valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];

// Validation middleware for login
const validateLogin = [
  body('email').isEmail().withMessage('A valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 */
router.post('/register', validateRegistration, registerUser);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Log in a user
 *     tags: [Auth]
 */
router.post('/login', validateLogin, loginUser);

// New: reset-password
router.post('/reset-password', resetPassword);

router.post('/parent-approve', authenticateToken, parentApprove);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Log out the current user
 *     tags:
 *       - Auth
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 *       401:
 *         description: Missing or invalid token
 *       500:
 *         description: Server error
 */
router.post(
  '/logout',
  authenticateToken,
  logoutUser
);

/**
 * @swagger
 * /api/auth/parent-approve:
 *   post:
 *     summary: Parent approval for under-13 signup
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               token:
 *                 type: string
 *               action:
 *                 type: string
 *                 enum: [approved, rejected]
 *     responses:
 *       200:
 *         description: Approval or rejection result
 *       400:
 *         description: Invalid action or expired link
 *       401:
 *         description: Parent login required
 *       403:
 *         description: Must be logged in as correct parent
 *       404:
 *         description: Invalid or expired token
 *       500:
 *         description: Server error
 */
router.post('/api/auth/parent-approve', parentApprove);


export default router;

import express from 'express';
import multer from 'multer';
import { authenticateToken } from '../middleware/authenticateToken.js';
import {
  uploadWrestlers,
  uploadCoaches,
  uploadTeams,
} from '../controllers/bulkUploadController.js';

const router = express.Router();
const upload = multer(); // Uses memory storage by default

/**
 * @swagger
 * tags:
 *   name: Bulk Upload
 *   description: CSV-based upload of users, coaches, and teams
 */

// Mount protected upload routes
router.post('/wrestlers', authenticateToken, upload.single('file'), uploadWrestlers);
router.post('/coaches', authenticateToken, upload.single('file'), uploadCoaches);
router.post('/teams', authenticateToken, upload.single('file'), uploadTeams);

export default router;

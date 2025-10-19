// server/routes/weightGoals.js
import express from 'express';
import {
  listWeightGoals,
  createWeightGoal,
  updateWeightGoal,
} from '../controllers/weightGoalController.js';

const router = express.Router();

router.get('/users/:id/weight-goals', listWeightGoals);
router.post('/users/:id/weight-goals', createWeightGoal);
router.put('/users/:id/weight-goals/:goalId', updateWeightGoal);

export default router;

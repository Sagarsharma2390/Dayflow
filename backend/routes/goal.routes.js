const express = require('express');
const router = express.Router();
const {
  getGoals,
  createGoal,
  updateGoal,
  deleteGoal,
  recomputeProgress,
} = require('../controllers/goalController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').get(protect, getGoals).post(protect, createGoal);
router.route('/:id/recompute-progress').post(protect, recomputeProgress);
router.route('/:id').put(protect, updateGoal).delete(protect, deleteGoal);

module.exports = router;
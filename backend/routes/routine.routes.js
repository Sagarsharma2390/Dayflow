const express = require('express');
const router = express.Router();
const {
  getRoutines,
  createRoutine,
  updateRoutine,
  toggleRoutineComplete,
  deleteRoutine,
  checkDueAlerts,
  cronPushTick,
} = require('../controllers/routineController');
const { protect } = require('../middleware/authMiddleware');

router.post('/cron-tick', cronPushTick);
router.post('/check-alerts', protect, checkDueAlerts);
router.route('/').get(protect, getRoutines).post(protect, createRoutine);
router.patch('/:id/toggle', protect, toggleRoutineComplete);
router.route('/:id').put(protect, updateRoutine).delete(protect, deleteRoutine);

module.exports = router;

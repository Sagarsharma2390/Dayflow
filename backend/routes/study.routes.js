const express = require('express');
const router = express.Router();
const {
  getStudySessions,
  createStudySession,
  deleteStudySession,
} = require('../controllers/studyController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').get(protect, getStudySessions).post(protect, createStudySession);
router.route('/:id').delete(protect, deleteStudySession);

module.exports = router;

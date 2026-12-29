const express = require('express');
const router = express.Router();
const {
  getResults,
  createResult,
  updateResult,
  deleteResult,
} = require('../controllers/resultController');
const { protect } = require('../middleware/authMiddleware');

router.route('/').get(protect, getResults).post(protect, createResult);
router.route('/:id').put(protect, updateResult).delete(protect, deleteResult);

module.exports = router;

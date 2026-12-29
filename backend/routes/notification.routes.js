const express = require('express');
const router = express.Router();
const {
  getNotifications,
  markAsRead,
  getPublicKey,
  subscribePush,
  unsubscribePush,
  sendTestPush,
} = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getNotifications);
router.get('/vapid-public-key', protect, getPublicKey);
router.post('/subscribe', protect, subscribePush);
router.post('/unsubscribe', protect, unsubscribePush);
router.post('/test-push', protect, sendTestPush);
router.put('/:id', protect, markAsRead);

module.exports = router;

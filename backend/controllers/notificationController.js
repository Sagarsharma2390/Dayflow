const Notification = require('../models/Notification');
const PushSubscription = require('../models/PushSubscription');
const { getVapidPublicKey, sendPushToUser } = require('../utils/webPush');

// @desc    Get notifications
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark as read
// @route   PUT /api/notifications/:id
// @access  Private
const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (notification.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    notification.read = true;
    const updatedNotification = await notification.save();
    res.json(updatedNotification);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Return VAPID public key for browser PushManager subscription
// @route   GET /api/notifications/vapid-public-key
// @access  Private
const getPublicKey = (req, res) => {
  try {
    res.json({ publicKey: getVapidPublicKey() });
  } catch (error) {
    res.status(500).json({ message: 'Could not retrieve push public key' });
  }
};

// @desc    Save/update a browser Web Push subscription
// @route   POST /api/notifications/subscribe
// @access  Private
const subscribePush = async (req, res) => {
  try {
    const { subscription, timezoneOffsetMinutes } = req.body;
    if (!subscription || !subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
      return res.status(400).json({ message: 'Invalid push subscription object' });
    }

    await PushSubscription.findOneAndUpdate(
      { endpoint: subscription.endpoint },
      {
        user: req.user._id,
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
        },
        timezoneOffsetMinutes:
          typeof timezoneOffsetMinutes === 'number' ? timezoneOffsetMinutes : 0,
      },
      { upsert: true, new: true }
    );

    res.status(201).json({ message: 'Push notifications enabled for this device' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to save push subscription' });
  }
};

// @desc    Remove a browser Web Push subscription
// @route   POST /api/notifications/unsubscribe
// @access  Private
const unsubscribePush = async (req, res) => {
  try {
    const { endpoint } = req.body;
    if (endpoint) {
      await PushSubscription.deleteOne({ user: req.user._id, endpoint });
    }
    res.json({ message: 'Unsubscribed from push notifications' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to unsubscribe' });
  }
};

// @desc    Send a test real Web Push notification to user's subscribed devices
// @route   POST /api/notifications/test-push
// @access  Private
const sendTestPush = async (req, res) => {
  try {
    const result = await sendPushToUser(req.user._id, {
      title: 'DayFlow (Test)',
      body: 'Push notifications are active on this device.',
      url: '/routine',
      tag: 'dayflow-test-push',
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Failed to send test push notification' });
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  getPublicKey,
  subscribePush,
  unsubscribePush,
  sendTestPush,
};

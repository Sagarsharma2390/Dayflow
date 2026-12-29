const webpush = require('web-push');
const PushSubscription = require('../models/PushSubscription');

let publicKey = process.env.VAPID_PUBLIC_KEY;
let privateKey = process.env.VAPID_PRIVATE_KEY;
let initialized = false;

const ensureConfigured = () => {
  if (initialized) return true;

  publicKey = process.env.VAPID_PUBLIC_KEY;
  privateKey = process.env.VAPID_PRIVATE_KEY;

  if (!publicKey || !privateKey) {
    // Generate ephemeral VAPID keys for local testing so Web Push works out of the box
    const keys = webpush.generateVAPIDKeys();
    publicKey = keys.publicKey;
    privateKey = keys.privateKey;
    console.warn(
      '\n[WEB PUSH] VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY not set. Using temporary keys for this session.\n' +
        'For production (persistent home-screen push after restarts), set these in your backend env:\n' +
        `VAPID_PUBLIC_KEY=${publicKey}\n` +
        `VAPID_PRIVATE_KEY=${privateKey}\n`
    );
  }

  const subject = process.env.VAPID_SUBJECT || 'mailto:admin@dayflow.app';
  webpush.setVapidDetails(subject, publicKey, privateKey);
  initialized = true;
  return true;
};

const getVapidPublicKey = () => {
  ensureConfigured();
  return publicKey;
};

const sendPushToUser = async (userId, payload) => {
  ensureConfigured();
  const subs = await PushSubscription.find({ user: userId });
  if (!subs.length) return { sent: 0, total: 0 };

  let sent = 0;
  const body = JSON.stringify(payload);

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys,
          },
          body
        );
        sent += 1;
      } catch (err) {
        // Remove stale/unsubscribed endpoints automatically
        if (err.statusCode === 404 || err.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: sub._id }).catch(() => {});
        }
      }
    })
  );

  return { sent, total: subs.length };
};

module.exports = {
  getVapidPublicKey,
  sendPushToUser,
};

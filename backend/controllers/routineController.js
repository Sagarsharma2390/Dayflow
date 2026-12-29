const Routine = require('../models/Routine');
const Notification = require('../models/Notification');
const PushSubscription = require('../models/PushSubscription');
const { sendPushToUser } = require('../utils/webPush');

const toDateKey = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// Compute local YYYY-MM-DD and current minutes since midnight using JS getTimezoneOffset() value
const getLocalTimeInfo = (timezoneOffsetMinutes = 0) => {
  const nowUtcMs = Date.now();
  const localMs = nowUtcMs - timezoneOffsetMinutes * 60 * 1000;
  const local = new Date(localMs);
  const y = local.getUTCFullYear();
  const m = String(local.getUTCMonth() + 1).padStart(2, '0');
  const d = String(local.getUTCDate()).padStart(2, '0');
  return {
    dateKey: `${y}-${m}-${d}`,
    dayOfMonthNum: local.getUTCDate(),
    currentMinutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
  };
};

const routineAppliesOnDate = (routine, dateKey, dayOfMonthNum) => {
  if (routine.scheduleType === 'Daily') return true;
  if (routine.scheduleType === 'Monthly') {
    return Number(routine.dayOfMonth) === dayOfMonthNum;
  }
  return routine.scheduledDate === dateKey;
};

// Shared evaluator for both API polling and background Web Push scheduler
const evaluateAlertsForUser = async (userId, dateKey, currentMinutes, dayOfMonthNum, dispatchPush = true) => {
  const routines = await Routine.find({
    user: userId,
    notificationsEnabled: true,
  });

  const triggered = [];

  for (const routine of routines) {
    if (!routineAppliesOnDate(routine, dateKey, dayOfMonthNum)) continue;
    if (routine.completedDates.includes(dateKey)) continue;

    const [hh, mm] = (routine.time || '').split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) continue;

    const startMinutes = hh * 60 + mm;
    const alertAtMinutes = startMinutes - (routine.remindBeforeMinutes || 0);
    const notifyKey = `${dateKey}T${routine.time}`;

    if (routine.lastNotifiedKey === notifyKey) continue;

    if (currentMinutes >= alertAtMinutes && currentMinutes <= startMinutes + 10) {
      const minsLeft = Math.max(0, startMinutes - currentMinutes);
      const leadText =
        minsLeft === 0
          ? 'Starting right now!'
          : `Starts in ${minsLeft} minute${minsLeft === 1 ? '' : 's'} (at ${routine.time})`;

      const message = `${leadText}${routine.description ? ` — ${routine.description}` : ''}`;

      const notif = await Notification.create({
        user: userId,
        title: `Routine Reminder: ${routine.title}`,
        message,
        type: 'Task Due',
        read: false,
      });

      routine.lastNotifiedKey = notifyKey;
      await routine.save();

      if (dispatchPush) {
        await sendPushToUser(userId, {
          title: `Reminder: ${routine.title}`,
          body: message,
          url: '/routine',
          tag: `routine-${routine._id}-${notifyKey}`,
        }).catch(() => {});
      }

      triggered.push({
        notification: notif,
        routineId: routine._id,
        title: routine.title,
        time: routine.time,
        minsLeft,
        message,
      });
    }
  }

  return triggered;
};

const runPushTick = async () => {
  const subs = await PushSubscription.find({}, 'user timezoneOffsetMinutes').lean();
  if (!subs.length) return 0;

  const userTzMap = new Map();
  for (const s of subs) {
    userTzMap.set(s.user.toString(), s.timezoneOffsetMinutes || 0);
  }

  let totalTriggered = 0;
  for (const [userId, tzOffset] of userTzMap.entries()) {
    const info = getLocalTimeInfo(tzOffset);
    const triggered = await evaluateAlertsForUser(userId, info.dateKey, info.currentMinutes, info.dayOfMonthNum, true);
    totalTriggered += triggered.length;
  }
  return totalTriggered;
};

// Background scheduler: sends Web Push notifications even when users close the browser tab
const startRoutinePushScheduler = () => {
  setInterval(async () => {
    try {
      await runPushTick();
    } catch {
      // Never crash server on background tick
    }
  }, 60 * 1000);
};

// @desc    Protected cron endpoint for external free schedulers (cron-job.org / GitHub Actions)
// @route   POST /api/routines/cron-tick
// @access  Secret header (x-cron-secret)
const cronPushTick = async (req, res) => {
  const expected = process.env.CRON_SECRET;
  const provided = req.headers['x-cron-secret'];
  if (!expected || provided !== expected) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  try {
    const triggeredCount = await runPushTick();
    res.json({ ok: true, triggeredCount });
  } catch (error) {
    res.status(500).json({ message: 'Cron tick failed' });
  }
};

// @desc    Get all routines for user
// @route   GET /api/routines
// @access  Private
const getRoutines = async (req, res) => {
  try {
    const routines = await Routine.find({ user: req.user._id }).sort({ time: 1, createdAt: -1 });
    res.json(routines);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a routine item
// @route   POST /api/routines
// @access  Private
const createRoutine = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      priority,
      scheduleType,
      scheduledDate,
      dayOfMonth,
      time,
      durationMinutes,
      remindBeforeMinutes,
      notificationsEnabled,
    } = req.body;

    if (!title || !time) {
      return res.status(400).json({ message: 'Title and time are required' });
    }

    const routine = await Routine.create({
      user: req.user._id,
      title,
      description: description || '',
      category: category || 'Study',
      priority: priority || 'Medium',
      scheduleType: scheduleType || 'Daily',
      scheduledDate: scheduledDate || '',
      dayOfMonth: scheduleType === 'Monthly' ? Number(dayOfMonth) || 1 : null,
      time,
      durationMinutes: Number(durationMinutes) || 30,
      remindBeforeMinutes:
        remindBeforeMinutes !== undefined ? Math.max(0, Number(remindBeforeMinutes)) : 15,
      notificationsEnabled: notificationsEnabled !== undefined ? Boolean(notificationsEnabled) : true,
    });

    res.status(201).json(routine);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a routine item
// @route   PUT /api/routines/:id
// @access  Private
const updateRoutine = async (req, res) => {
  try {
    const routine = await Routine.findById(req.params.id);
    if (!routine) {
      return res.status(404).json({ message: 'Routine not found' });
    }
    if (routine.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    const updates = { ...req.body };
    if (updates.scheduleType === 'Monthly') {
      updates.dayOfMonth = Number(updates.dayOfMonth) || 1;
      updates.scheduledDate = '';
    } else if (updates.scheduleType && updates.scheduleType !== 'Monthly') {
      updates.dayOfMonth = null;
    }
    if (updates.remindBeforeMinutes !== undefined) {
      updates.remindBeforeMinutes = Math.max(0, Number(updates.remindBeforeMinutes));
    }
    if (updates.durationMinutes !== undefined) {
      updates.durationMinutes = Math.max(5, Number(updates.durationMinutes));
    }
    if (
      updates.time !== undefined ||
      updates.remindBeforeMinutes !== undefined ||
      updates.scheduledDate !== undefined ||
      updates.dayOfMonth !== undefined ||
      updates.scheduleType !== undefined
    ) {
      updates.lastNotifiedKey = '';
    }

    const updated = await Routine.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Toggle completion for a specific YYYY-MM-DD date
// @route   PATCH /api/routines/:id/toggle
// @access  Private
const toggleRoutineComplete = async (req, res) => {
  try {
    const routine = await Routine.findById(req.params.id);
    if (!routine) {
      return res.status(404).json({ message: 'Routine not found' });
    }
    if (routine.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    const dateKey = req.body.date || toDateKey(new Date());
    const idx = routine.completedDates.indexOf(dateKey);
    if (idx === -1) {
      routine.completedDates.push(dateKey);
    } else {
      routine.completedDates.splice(idx, 1);
    }
    await routine.save();
    res.json(routine);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a routine item
// @route   DELETE /api/routines/:id
// @access  Private
const deleteRoutine = async (req, res) => {
  try {
    const routine = await Routine.findById(req.params.id);
    if (!routine) {
      return res.status(404).json({ message: 'Routine not found' });
    }
    if (routine.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }
    await routine.deleteOne();
    res.json({ id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Check due routine alerts relative to client's local date/time
// @route   POST /api/routines/check-alerts
// @access  Private
const checkDueAlerts = async (req, res) => {
  try {
    const now = new Date();
    const dateKey = req.body.dateKey || toDateKey(now);
    const currentMinutes =
      typeof req.body.currentMinutes === 'number'
        ? req.body.currentMinutes
        : now.getHours() * 60 + now.getMinutes();
    const dayOfMonthNum = Number(dateKey.split('-')[2]) || now.getDate();

    // Foreground poll handles browser popup directly so pass dispatchPush: false to avoid double-popup
    const triggered = await evaluateAlertsForUser(req.user._id, dateKey, currentMinutes, dayOfMonthNum, false);
    res.json({ triggered });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getRoutines,
  createRoutine,
  updateRoutine,
  toggleRoutineComplete,
  deleteRoutine,
  checkDueAlerts,
  startRoutinePushScheduler,
  cronPushTick,
};

const Routine = require('../models/Routine');
const Task = require('../models/Task');
const Goal = require('../models/Goal');
const StudySession = require('../models/StudySession');
const Expense = require('../models/Expense');

const toDateKey = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatTime12 = (hhmm) => {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
};

// Parse natural time expressions like "7 pm", "7:30am", "18:00", "at 9:15 PM"
const parseTime = (text) => {
  const match = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (match) {
    let h = parseInt(match[1], 10);
    const m = match[2] ? parseInt(match[2], 10) : 0;
    const ampm = match[3].toLowerCase();
    if (ampm === 'pm' && h < 12) h += 12;
    if (ampm === 'am' && h === 12) h = 0;
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }
  const match24 = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (match24) {
    return `${String(parseInt(match24[1], 10)).padStart(2, '0')}:${match24[2]}`;
  }
  return '09:00';
};

// Parse duration like "for 2 hours", "for 45 min", "90m"
const parseDuration = (text) => {
  const hrMatch = text.match(/(?:for\s+)?(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/i);
  if (hrMatch) return Math.min(720, Math.max(5, Math.round(parseFloat(hrMatch[1]) * 60)));
  const minMatch = text.match(/(?:for\s+)?(\d+)\s*(?:minutes?|mins?|m)\b/i);
  if (minMatch) return Math.min(720, Math.max(5, parseInt(minMatch[1], 10)));
  return 60;
};

// Parse reminder lead time like "alert 15 min before", "remind me 30 minutes before"
const parseRemindBefore = (text) => {
  const match = text.match(/(?:alert|remind(?:er)?|notify)[^\d]*(\d+)\s*(?:minutes?|mins?|m|hours?|hrs?|h)?\s*(?:before|prior|early)/i);
  if (match) {
    const val = parseInt(match[1], 10);
    if (/hour|hr|\bh\b/i.test(match[0])) return Math.min(1440, val * 60);
    return Math.min(1440, Math.max(0, val));
  }
  return 15;
};

// Clean up command words to extract the human title
const extractTitle = (raw, fallback) => {
  let cleaned = raw
    .replace(/^(please\s+)?(schedule|add|create|set|plan|remind me to|book|put)\s+/i, '')
    .replace(/\b(a\s+|my\s+)?(daily|today|tomorrow|monthly|routine|task|goal|habit|event|schedule)\b/gi, '')
    .replace(/\b(at|from|on|by|due)\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?\b/gi, '')
    .replace(/\b(for\s+)?\d+(?:\.\d+)?\s*(?:hours?|hrs?|minutes?|mins?)\b/gi, '')
    .replace(/\b(alert|remind(?:er)?|notify)(?:\s+me)?\s*\d*\s*(?:minutes?|mins?|hours?|hrs?)?\s*(?:before|prior|early)?\b/gi, '')
    .replace(/\b(high|medium|low)\s+priority\b/gi, '')
    .replace(/\bin\s+\d+\s*(?:months?|weeks?|days?)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[-:,\s]+|[-:,\s]+$/g, '')
    .trim();

  if (!cleaned || cleaned.length < 2) return fallback;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
};

// Detect category from keywords
const detectCategory = (lower) => {
  if (/gym|workout|run|yoga|walk|exercise|health|sleep|meditat/.test(lower)) return 'Health';
  if (/class|lecture|lab|college|school|seminar/.test(lower)) return 'Class';
  if (/work|office|meeting|job|intern|project/.test(lower)) return 'Work';
  if (/dinner|lunch|breakfast|family|friend|movie|personal|break/.test(lower)) return 'Personal';
  return 'Study';
};

// @desc    Smart AI Scheduling Assistant chatbot (free built-in NLP connected to MongoDB)
// @route   POST /api/assistant/chat
// @access  Private
const chatWithAssistant = async (req, res) => {
  try {
    const rawMsg = String(req.body.message || '').trim();
    if (!rawMsg) {
      return res.status(400).json({ message: 'Please type a message' });
    }

    const lower = rawMsg.toLowerCase();
    const userId = req.user._id;
    const todayKey = req.body.dateKey || toDateKey(new Date());
    const tomorrowObj = new Date(`${todayKey}T00:00:00`);
    tomorrowObj.setDate(tomorrowObj.getDate() + 1);
    const tomorrowKey = toDateKey(tomorrowObj);

    // 1. Query today's or tomorrow's schedule
    if (/(what|show|list|view|my).*(schedule|routine|plan|agenda|today|tomorrow)/.test(lower) && !/^(add|create|schedule|set|plan)\b/.test(lower)) {
      const targetIsTomorrow = /tomorrow/.test(lower);
      const targetKey = targetIsTomorrow ? tomorrowKey : todayKey;
      const targetDay = Number(targetKey.split('-')[2]);

      const routines = await Routine.find({ user: userId }).sort({ time: 1 });
      const matching = routines.filter((r) => {
        if (r.scheduleType === 'Daily') return true;
        if (r.scheduleType === 'Monthly') return Number(r.dayOfMonth) === targetDay;
        return r.scheduledDate === targetKey;
      });

      const tasks = await Task.find({ user: userId, status: { $ne: 'Completed' } })
        .sort({ dueDate: 1 })
        .limit(5);

      const label = targetIsTomorrow ? 'tomorrow' : 'today';
      if (matching.length === 0 && tasks.length === 0) {
        return res.json({
          reply: `Your schedule for ${label} (${targetKey}) is completely clear! Try saying:\n"Schedule Math study ${label} at 7 pm for 1 hour alert 15 min before"`,
          action: null,
        });
      }

      const lines = [];
      if (matching.length > 0) {
        lines.push(`Here is your routine for ${label} (${targetKey}):`);
        matching.forEach((r) => {
          const done = r.completedDates?.includes(targetKey) ? 'Done' : 'Pending';
          lines.push(`• ${formatTime12(r.time)} — ${r.title} (${r.durationMinutes}m, ${done})`);
        });
      }
      if (!targetIsTomorrow && tasks.length > 0) {
        lines.push('\nUpcoming tasks:');
        tasks.forEach((t) => {
          lines.push(`• ${t.title} (Due ${new Date(t.dueDate).toLocaleDateString()})`);
        });
      }

      return res.json({ reply: lines.join('\n'), action: null });
    }

    // 2. Progress / Expenses summary
    if (/(summary|progress|stats|how am i doing|expense|spent|study time)/.test(lower)) {
      const [goals, tasks, sessions, expenses] = await Promise.all([
        Goal.find({ user: userId }),
        Task.find({ user: userId }),
        StudySession.find({ user: userId }),
        Expense.find({ user: userId }),
      ]);
      const doneTasks = tasks.filter((t) => t.status === 'Completed').length;
      const doneGoals = goals.filter((g) => g.status === 'Completed').length;
      const totalMins = sessions.reduce((s, x) => s + (x.durationMinutes || 0), 0);
      const totalSpent = expenses.reduce((s, x) => s + (x.amount || 0), 0);

      return res.json({
        reply:
          `Here is your live workspace summary:\n` +
          `• Goals: ${doneGoals}/${goals.length} completed\n` +
          `• Tasks: ${doneTasks}/${tasks.length} completed\n` +
          `• Study time: ${(totalMins / 60).toFixed(1)} hours (${sessions.length} sessions)\n` +
          `• Total expenses: $${totalSpent.toFixed(2)}`,
        action: null,
      });
    }

    // 3. Create Goal
    if (/^(add|create|set|new)\s+(a\s+|my\s+)?goal\b/.test(lower) || /\bgoal\b.*\bin\s+\d+\s*(month|week|day)/i.test(lower)) {
      const title = extractTitle(rawMsg, 'New Goal');
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + 30);
      const goal = await Goal.create({
        user: userId,
        title,
        category: 'Academic',
        startDate: new Date(),
        targetDate,
        duration: '1 month',
        priority: /high/.test(lower) ? 'High' : /low/.test(lower) ? 'Low' : 'Medium',
        status: 'Pending',
        progress: 0,
      });

      return res.json({
        reply: `Goal created! "${goal.title}" is now on your Goals page with a 1-month target.`,
        action: { type: 'goal', item: goal },
      });
    }

    // 4. Create Task
    if (/^(add|create|new)\s+(a\s+|my\s+)?task\b/.test(lower) && !/\b(am|pm)\b/i.test(lower)) {
      const title = extractTitle(rawMsg, 'New Task');
      const due = new Date(`${/tomorrow/.test(lower) ? tomorrowKey : todayKey}T12:00:00`);
      const task = await Task.create({
        user: userId,
        title,
        startDate: new Date(`${todayKey}T09:00:00`),
        dueDate: due,
        scheduledTime: parseTime(rawMsg),
        expectedDurationMinutes: parseDuration(rawMsg),
        priority: /high/.test(lower) ? 'High' : /low/.test(lower) ? 'Low' : 'Medium',
        status: 'Pending',
      });

      return res.json({
        reply: `Task added! "${task.title}" (${task.priority} priority) is due ${/tomorrow/.test(lower) ? 'tomorrow' : 'today'}.`,
        action: { type: 'task', item: task },
      });
    }

    // 5. Schedule a Routine / Timed Task (default action for schedule/remind/add with time)
    if (/(schedule|add|create|set|plan|remind|routine|habit|at\s+\d)/i.test(lower)) {
      const time = parseTime(rawMsg);
      const durationMinutes = parseDuration(rawMsg);
      const remindBeforeMinutes = parseRemindBefore(rawMsg);
      const category = detectCategory(lower);
      const priority = /high/.test(lower) ? 'High' : /low/.test(lower) ? 'Low' : 'Medium';

      let scheduleType = 'Today';
      let scheduledDate = todayKey;
      let dayOfMonth = null;

      if (/\bdaily|every day|everyday\b/.test(lower)) {
        scheduleType = 'Daily';
        scheduledDate = '';
      } else if (/\bmonthly|every month\b/.test(lower)) {
        scheduleType = 'Monthly';
        scheduledDate = '';
        const dm = rawMsg.match(/\b(?:day|on)\s+(\d{1,2})\b/i);
        dayOfMonth = dm ? Math.min(31, Math.max(1, parseInt(dm[1], 10))) : new Date().getDate();
      } else if (/\btomorrow\b/.test(lower)) {
        scheduleType = 'Tomorrow';
        scheduledDate = tomorrowKey;
      }

      const title = extractTitle(rawMsg, `${category} Session`);

      const routine = await Routine.create({
        user: userId,
        title,
        category,
        priority,
        scheduleType,
        scheduledDate,
        dayOfMonth,
        time,
        durationMinutes,
        remindBeforeMinutes,
        notificationsEnabled: true,
      });

      const whenLabel =
        scheduleType === 'Daily'
          ? 'every day'
          : scheduleType === 'Monthly'
          ? `on day ${dayOfMonth} of every month`
          : scheduleType === 'Tomorrow'
          ? `tomorrow (${tomorrowKey})`
          : `today (${todayKey})`;

      return res.json({
        reply:
          `Scheduled! "${routine.title}" is set for ${whenLabel} at ${formatTime12(time)} (${durationMinutes} min).\n` +
          `I'll send a reminder alert ${remindBeforeMinutes === 0 ? 'right at start time' : `${remindBeforeMinutes} min before`}.`,
        action: { type: 'routine', item: routine },
      });
    }

    // Friendly help fallback
    return res.json({
      reply:
        `I can schedule routines, add tasks, create goals, and summarize your day!\n\nTry asking:\n` +
        `• "Schedule DSA study today at 8 pm for 1 hour alert 15 min before"\n` +
        `• "Add daily workout at 6:30 am for 45 min notify 10 min before"\n` +
        `• "Add task submit Physics assignment tomorrow high priority"\n` +
        `• "What's my schedule today?"\n` +
        `• "Summarize my progress"`,
      action: null,
    });
  } catch (error) {
    res.status(500).json({ message: 'Assistant could not process that request.' });
  }
};

module.exports = { chatWithAssistant };

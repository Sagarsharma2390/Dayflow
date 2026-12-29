const mongoose = require('mongoose');

const routineSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    category: {
      type: String,
      enum: ['Study', 'Work', 'Health', 'Personal', 'Class', 'Other'],
      default: 'Study',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
    scheduleType: {
      type: String,
      enum: ['Today', 'Tomorrow', 'Daily', 'Monthly', 'Date'],
      default: 'Daily',
    },
    // YYYY-MM-DD for specific date (Today / Tomorrow / Date)
    scheduledDate: { type: String, default: '' },
    // 1..31 for Monthly recurring schedule
    dayOfMonth: { type: Number, min: 1, max: 31, default: null },
    // HH:MM 24-hour format
    time: { type: String, required: true },
    durationMinutes: { type: Number, default: 30, min: 5 },
    remindBeforeMinutes: { type: Number, default: 15, min: 0, max: 1440 },
    notificationsEnabled: { type: Boolean, default: true },
    // List of YYYY-MM-DD keys marked completed
    completedDates: { type: [String], default: [] },
    // Last alert key dispatched (e.g. "2026-12-29T09:30") to avoid duplicate popups
    lastNotifiedKey: { type: String, default: '' },
  },
  { timestamps: true }
);

routineSchema.index({ user: 1, time: 1 });

module.exports = mongoose.model('Routine', routineSchema);

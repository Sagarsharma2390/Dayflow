const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  goal: { type: mongoose.Schema.Types.ObjectId, ref: 'Goal' },
  title: { type: String, required: true },
  description: { type: String },
  startDate: { type: Date, required: true },
  dueDate: { type: Date, required: true },
  scheduledTime: { type: String },
  expectedDurationMinutes: { type: Number, default: 60 },
  actualDurationMinutes: { type: Number, default: 0 },
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  recurrence: { type: String, enum: ['None', 'Daily', 'Weekly', 'Monthly'], default: 'None' },
  status: { type: String, enum: ['Pending', 'In Progress', 'Completed', 'Missed'], default: 'Pending' },
  reminderTime: { type: Date }
}, { timestamps: true });

taskSchema.index({ user: 1, dueDate: 1 });
taskSchema.index({ user: 1, goal: 1 });

module.exports = mongoose.model('Task', taskSchema);

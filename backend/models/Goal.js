const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String },
  category: { type: String, required: true, enum: ['Academic', 'Personal', 'Skill', 'Health', 'Other'] },
  startDate: { type: Date, required: true },
  targetDate: { type: Date, required: true },
  duration: { type: String, enum: ['1 month', '2 months', '3 months', '6 months', '1 year', 'Custom'], default: 'Custom' },
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  status: { type: String, enum: ['Pending', 'In Progress', 'Completed', 'Abandoned'], default: 'Pending' },
  progress: { type: Number, default: 0, min: 0, max: 100 }
}, { timestamps: true });

module.exports = mongoose.model('Goal', goalSchema);

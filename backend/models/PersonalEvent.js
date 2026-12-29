const mongoose = require('mongoose');

const personalEventSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  allDay: { type: Boolean, default: false },
  category: { type: String, enum: ['Event', 'Exam', 'Holiday', 'Personal', 'Deadline'], default: 'Event' }
}, { timestamps: true });

module.exports = mongoose.model('PersonalEvent', personalEventSchema);

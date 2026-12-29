const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  category: { type: String, required: true, enum: ['Food', 'Transportation', 'Education', 'Shopping', 'Entertainment', 'Accommodation', 'Other'] },
  date: { type: Date, required: true, default: Date.now },
  paymentMethod: { type: String, enum: ['Cash', 'Credit Card', 'Debit Card', 'UPI', 'Net Banking', 'Other'], default: 'UPI' },
  description: { type: String }
}, { timestamps: true });

expenseSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('Expense', expenseSchema);

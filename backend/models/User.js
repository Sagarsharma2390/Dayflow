const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    password: { type: String, required: true, select: false },
    institution: { type: String, trim: true, maxlength: 150 },
    major: { type: String, trim: true, maxlength: 100 },
    semester: { type: String, trim: true, maxlength: 50 },
    monthlyBudget: { type: Number, default: 0, min: 0 },
    // Email verification fields
    isVerified: { type: Boolean, default: false },
    verificationCodeHash: { type: String, select: false },
    verificationCodeExpires: { type: Date, select: false },
    verificationAttempts: { type: Number, default: 0, select: false },
    // Password reset OTP fields
    resetCodeHash: { type: String, select: false },
    resetCodeExpires: { type: Date, select: false },
    resetAttempts: { type: Number, default: 0, select: false },
    // Brute-force account lockout fields
    failedLoginAttempts: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, default: null, select: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);

const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const {
  isStrongPassword,
  validateEmailAddress,
  generateVerificationCode,
  hashCode,
  sendVerificationEmail,
  sendPasswordResetEmail,
} = require('../utils/security');

const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_ATTEMPTS = 5;

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
    algorithm: 'HS256',
  });
};

const safeUserResponse = (user, token) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  institution: user.institution,
  major: user.major,
  semester: user.semester,
  monthlyBudget: user.monthlyBudget,
  isVerified: user.isVerified,
  ...(token ? { token } : {}),
});

// @desc    Register new user (validates email domain + sends 6-digit verification code)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { name, email, password, institution, major, semester } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please fill in all required fields' });
    }

    if (typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ message: 'Please enter your full name (at least 2 characters)' });
    }

    const emailCheck = await validateEmailAddress(email);
    if (!emailCheck.valid) {
      return res.status(400).json({ message: emailCheck.message });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message:
          'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.',
      });
    }

    const normalizedEmail = emailCheck.email;
    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      // Allow re-registering an unverified account by refreshing its OTP code
      if (existing.isVerified === false) {
        const code = generateVerificationCode();
        existing.name = name.trim();
        existing.password = await bcrypt.hash(password, await bcrypt.genSalt(12));
        existing.institution = institution || existing.institution;
        existing.major = major || existing.major;
        existing.semester = semester || existing.semester;
        existing.verificationCodeHash = hashCode(code);
        existing.verificationCodeExpires = new Date(Date.now() + OTP_EXPIRY_MS);
        existing.verificationAttempts = 0;
        await existing.save();

        const emailStatus = await sendVerificationEmail({
          to: normalizedEmail,
          name: existing.name,
          code,
        });

        return res.status(200).json({
          needsVerification: true,
          email: normalizedEmail,
          emailSent: emailStatus.sent,
          message: emailStatus.sent
            ? 'Verification code sent to your email. Please verify to activate your account.'
            : 'Account pending verification. Email delivery is not configured yet (set BREVO_API_KEY + EMAIL_FROM on the server).',
        });
      }

      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(12));
    const code = generateVerificationCode();

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      institution: typeof institution === 'string' ? institution.trim() : '',
      major: typeof major === 'string' ? major.trim() : '',
      semester: typeof semester === 'string' ? semester.trim() : '',
      isVerified: false,
      verificationCodeHash: hashCode(code),
      verificationCodeExpires: new Date(Date.now() + OTP_EXPIRY_MS),
      verificationAttempts: 0,
    });

    const emailStatus = await sendVerificationEmail({
      to: user.email,
      name: user.name,
      code,
    });

    return res.status(201).json({
      needsVerification: true,
      email: user.email,
      emailSent: emailStatus.sent,
      message: emailStatus.sent
        ? 'Verification code sent to your email. Please enter the 6-digit code to activate your account.'
        : 'Account created! Email delivery is not configured yet (set BREVO_API_KEY + EMAIL_FROM on the server).',
    });
  } catch (error) {
    console.error('[REGISTER ERROR]', error.message);
    res.status(500).json({ message: 'Registration failed. Please try again.' });
  }
};

// @desc    Verify email with 6-digit OTP code
// @route   POST /api/auth/verify-email
// @access  Public
const verifyEmail = async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) {
      return res.status(400).json({ message: 'Email and verification code are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+verificationCodeHash +verificationCodeExpires +verificationAttempts'
    );

    if (!user) {
      return res.status(400).json({ message: 'Invalid verification request' });
    }

    if (user.isVerified) {
      return res.json(safeUserResponse(user, generateToken(user._id)));
    }

    if ((user.verificationAttempts || 0) >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        message: 'Too many invalid attempts. Please request a new verification code.',
      });
    }

    if (!user.verificationCodeExpires || user.verificationCodeExpires < new Date()) {
      return res.status(400).json({
        message: 'Verification code has expired. Please request a new code.',
      });
    }

    if (hashCode(String(code).trim()) !== user.verificationCodeHash) {
      user.verificationAttempts = (user.verificationAttempts || 0) + 1;
      await user.save();
      const left = Math.max(0, MAX_OTP_ATTEMPTS - user.verificationAttempts);
      return res.status(400).json({
        message: `Invalid code. ${left} attempt${left === 1 ? '' : 's'} remaining.`,
      });
    }

    user.isVerified = true;
    user.verificationCodeHash = undefined;
    user.verificationCodeExpires = undefined;
    user.verificationAttempts = 0;
    await user.save();

    return res.json(safeUserResponse(user, generateToken(user._id)));
  } catch (error) {
    res.status(500).json({ message: 'Verification failed. Please try again.' });
  }
};

// @desc    Resend 6-digit verification code
// @route   POST /api/auth/resend-verification
// @access  Public
const resendVerification = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    // Generic message to prevent account enumeration
    if (!user || user.isVerified) {
      return res.json({
        message: 'If that email needs verification, a new 6-digit code has been sent.',
      });
    }

    const code = generateVerificationCode();
    user.verificationCodeHash = hashCode(code);
    user.verificationCodeExpires = new Date(Date.now() + OTP_EXPIRY_MS);
    user.verificationAttempts = 0;
    await user.save();

    const emailStatus = await sendVerificationEmail({
      to: user.email,
      name: user.name,
      code,
    });

    return res.json({
      emailSent: emailStatus.sent,
      message: emailStatus.sent
        ? 'A new 6-digit verification code has been sent to your email.'
        : 'Email delivery is not configured yet (set BREVO_API_KEY + EMAIL_FROM on the server).',
    });
  } catch (error) {
    console.error('[RESEND OTP ERROR]', error.message);
    res.status(500).json({ message: 'Could not resend verification code.' });
  }
};

// @desc    Authenticate a user (with brute-force lockout & email verification enforcement)
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+password +failedLoginAttempts +lockUntil'
    );

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.lockUntil && user.lockUntil > new Date()) {
      const minsLeft = Math.ceil((user.lockUntil - new Date()) / 60000);
      return res.status(423).json({
        message: `Account temporarily locked due to multiple failed attempts. Try again in ${minsLeft} minute${minsLeft === 1 ? '' : 's'}.`,
      });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= MAX_FAILED_LOGINS) {
        user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Require email verification for accounts registered with verification enabled (explicit false)
    if (user.isVerified === false) {
      return res.status(403).json({
        needsVerification: true,
        email: user.email,
        message: 'Please verify your email address before logging in.',
      });
    }

    if (user.failedLoginAttempts || user.lockUntil) {
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      await user.save();
    }

    return res.json(safeUserResponse(user, generateToken(user._id)));
  } catch (error) {
    res.status(500).json({ message: 'Login failed. Please try again.' });
  }
};

// @desc    Get user data
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  res.json(safeUserResponse(req.user));
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (req.body.name !== undefined) {
      const trimmed = String(req.body.name).trim();
      if (trimmed.length < 2) {
        return res.status(400).json({ message: 'Name must be at least 2 characters' });
      }
      user.name = trimmed;
    }
    if (req.body.institution !== undefined) user.institution = String(req.body.institution).trim();
    if (req.body.major !== undefined) user.major = String(req.body.major).trim();
    if (req.body.semester !== undefined) user.semester = String(req.body.semester).trim();
    if (req.body.monthlyBudget !== undefined) {
      user.monthlyBudget = Math.max(0, Number(req.body.monthlyBudget) || 0);
    }

    if (req.body.password) {
      if (!isStrongPassword(req.body.password)) {
        return res.status(400).json({
          message:
            'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.',
        });
      }
      user.password = await bcrypt.hash(req.body.password, await bcrypt.genSalt(12));
    }

    const updatedUser = await user.save();
    res.json(safeUserResponse(updatedUser, generateToken(updatedUser._id)));
  } catch (error) {
    res.status(500).json({ message: 'Could not update profile.' });
  }
};

// @desc    Request password reset 6-digit OTP
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ message: 'Email is required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    // Generic message prevents account enumeration
    if (!user) {
      return res.json({
        message: 'If an account exists for that email, a 6-digit reset code has been sent.',
      });
    }

    const code = generateVerificationCode();
    user.resetCodeHash = hashCode(code);
    user.resetCodeExpires = new Date(Date.now() + OTP_EXPIRY_MS);
    user.resetAttempts = 0;
    await user.save();

    const emailStatus = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      code,
    });

    return res.json({
      emailSent: emailStatus.sent,
      message: emailStatus.sent
        ? 'A 6-digit password reset code has been sent to your email.'
        : 'Email delivery is not configured yet (set BREVO_API_KEY + EMAIL_FROM on the server).',
    });
  } catch (error) {
    console.error('[FORGOT PASSWORD ERROR]', error.message);
    res.status(500).json({ message: 'Could not process reset request.' });
  }
};

// @desc    Reset password using 6-digit OTP code
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ message: 'Email, code, and new password are required' });
    }

    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({
        message:
          'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+resetCodeHash +resetCodeExpires +resetAttempts'
    );

    if (!user || !user.resetCodeHash) {
      return res.status(400).json({ message: 'Invalid or expired reset code' });
    }

    if ((user.resetAttempts || 0) >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        message: 'Too many invalid attempts. Please request a new reset code.',
      });
    }

    if (!user.resetCodeExpires || user.resetCodeExpires < new Date()) {
      return res.status(400).json({
        message: 'Reset code has expired. Please request a new one.',
      });
    }

    if (hashCode(String(code).trim()) !== user.resetCodeHash) {
      user.resetAttempts = (user.resetAttempts || 0) + 1;
      await user.save();
      const left = Math.max(0, MAX_OTP_ATTEMPTS - user.resetAttempts);
      return res.status(400).json({
        message: `Invalid code. ${left} attempt${left === 1 ? '' : 's'} remaining.`,
      });
    }

    user.password = await bcrypt.hash(newPassword, await bcrypt.genSalt(12));
    user.isVerified = true;
    user.resetCodeHash = undefined;
    user.resetCodeExpires = undefined;
    user.resetAttempts = 0;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    return res.json({ message: 'Password reset successfully. You can now sign in!' });
  } catch (error) {
    res.status(500).json({ message: 'Could not reset password.' });
  }
};

module.exports = {
  registerUser,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  loginUser,
  getMe,
  updateProfile,
};

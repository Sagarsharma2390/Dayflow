const dns = require('dns').promises;
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

// Common disposable / dummy email domains blocked at registration
const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  'guerrillamail.net',
  '10minutemail.com',
  'throwaway.email',
  'yopmail.com',
  'trashmail.com',
  'fakeinbox.com',
  'sharklasers.com',
  'getnada.com',
  'maildrop.cc',
  'dispostable.com',
  'example.com',
  'example.org',
  'test.com',
  'fake.com',
  'dummy.com',
]);

// Password must be 8+ chars with upper, lower, number, and symbol
const isStrongPassword = (password) => {
  if (typeof password !== 'string' || password.length < 8) return false;
  return (
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^a-zA-Z0-9]/.test(password)
  );
};

// Validate syntax, reject disposable domains, and check real DNS MX records
const validateEmailAddress = async (email) => {
  if (typeof email !== 'string') {
    return { valid: false, message: 'Email is required' };
  }

  const normalized = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalized) || normalized.length > 254) {
    return { valid: false, message: 'Please enter a valid email address' };
  }

  const domain = normalized.split('@')[1];
  if (!domain || DISPOSABLE_DOMAINS.has(domain)) {
    return { valid: false, message: 'Disposable or dummy email addresses are not allowed' };
  }

  try {
    const records = await dns.resolveMx(domain);
    if (!records || records.length === 0) {
      return { valid: false, message: `The email domain "${domain}" cannot receive emails` };
    }
  } catch (err) {
    // Only reject definitively missing domains/MX records; ignore transient DNS failures
    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA' || err.code === 'EBADNAME') {
      return { valid: false, message: `The email domain "${domain}" does not exist or has no mail server` };
    }
  }

  return { valid: true, email: normalized };
};

const generateVerificationCode = () => {
  return String(crypto.randomInt(100000, 1000000));
};

const hashCode = (code) => {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
};

const isSmtpConfigured = () => {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
};

const sendVerificationEmail = async ({ to, name, code }) => {
  if (!isSmtpConfigured()) {
    // In local dev without SMTP creds, print the code to the server terminal only
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n[DEV EMAIL VERIFICATION] To: ${to} | Code: ${code} (expires in 10 min)\n`);
    }
    return { sent: false, devFallback: true };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const from = process.env.SMTP_FROM || `"DayFlow" <${process.env.SMTP_USER}>`;

  const safeName = String(name || 'Student')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  await transporter.sendMail({
    from,
    to,
    subject: 'Verify your DayFlow email',
    text: `Hi ${name || 'Student'},\n\nYour verification code is: ${code}\n\nThis code expires in 10 minutes. If you did not create this account, you can safely ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #0f172a; margin-bottom: 8px;">Verify your email</h2>
        <p style="color: #475569; font-size: 14px;">Hi ${safeName}, enter this 6-digit code to activate your DayFlow account:</p>
        <div style="margin: 24px 0; padding: 16px; background: #eff6ff; border-radius: 10px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1d4ed8;">
          ${code}
        </div>
        <p style="color: #64748b; font-size: 12px;">This code expires in 10 minutes. Never share this code with anyone.</p>
      </div>
    `,
  });

  return { sent: true, devFallback: false };
};

const sendPasswordResetEmail = async ({ to, name, code }) => {
  if (!isSmtpConfigured()) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n[DEV PASSWORD RESET] To: ${to} | Code: ${code} (expires in 10 min)\n`);
    }
    return { sent: false, devFallback: true };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const safeName = String(name || 'there')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const from = process.env.SMTP_FROM || `"DayFlow" <${process.env.SMTP_USER}>`;

  await transporter.sendMail({
    from,
    to,
    subject: 'Reset your DayFlow password',
    text: `Hi ${name || 'there'},\n\nYour password reset code is: ${code}\n\nThis code expires in 10 minutes. If you did not request this, ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #0f172a; margin-bottom: 8px;">Reset your password</h2>
        <p style="color: #475569; font-size: 14px;">Hi ${safeName}, use this 6-digit code to set a new password for your DayFlow account:</p>
        <div style="margin: 24px 0; padding: 16px; background: #fef2f2; border-radius: 10px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #b91c1c;">
          ${code}
        </div>
        <p style="color: #64748b; font-size: 12px;">This code expires in 10 minutes. Never share this code with anyone.</p>
      </div>
    `,
  });

  return { sent: true, devFallback: false };
};

module.exports = {
  isStrongPassword,
  validateEmailAddress,
  generateVerificationCode,
  hashCode,
  isSmtpConfigured,
  sendVerificationEmail,
  sendPasswordResetEmail,
};

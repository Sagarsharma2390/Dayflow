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

const parseSender = (raw, fallbackName = 'DayFlow') => {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^(?:"?([^"<]+)"?\s*)?<([^>]+)>$/);
  if (match) {
    return {
      name: (match[1] || fallbackName).trim(),
      email: match[2].trim(),
    };
  }
  return { name: fallbackName, email: trimmed };
};

const isBrevoConfigured = () => Boolean(process.env.BREVO_API_KEY);
const isResendConfigured = () => Boolean(process.env.RESEND_API_KEY);
const isSmtpConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
const isEmailConfigured = () => isBrevoConfigured() || isResendConfigured() || isSmtpConfigured();

// Sends email over HTTPS (Brevo/Resend — works on Render Free tier where SMTP ports are blocked)
// and falls back to Nodemailer SMTP for local dev or paid hosting.
const deliverEmail = async ({ to, name, subject, text, html, devLabel, code }) => {
  // 1. Brevo HTTP API (port 443 — works on Render Free, sends to any email after verifying a single Gmail sender)
  if (isBrevoConfigured()) {
    const sender = parseSender(
      process.env.EMAIL_FROM || process.env.SMTP_FROM || process.env.SMTP_USER
    );
    if (!sender || !sender.email) {
      throw new Error('BREVO_API_KEY is set, but EMAIL_FROM is missing.');
    }

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': process.env.BREVO_API_KEY,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: to, name: name || 'there' }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error(`[EMAIL ERROR] Brevo API ${res.status}: ${errText}`);
      throw new Error(`Brevo email delivery failed (${res.status})`);
    }
    return { sent: true, provider: 'brevo', devFallback: false };
  }

  // 2. Resend HTTP API (port 443 — works on Render Free)
  if (isResendConfigured()) {
    const from =
      process.env.EMAIL_FROM || process.env.SMTP_FROM || 'DayFlow <onboarding@resend.dev>';

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error(`[EMAIL ERROR] Resend API ${res.status}: ${errText}`);
      throw new Error(`Resend email delivery failed (${res.status})`);
    }
    return { sent: true, provider: 'resend', devFallback: false };
  }

  // 3. Nodemailer SMTP fallback (local dev / paid plans allowing ports 465/587)
  if (isSmtpConfigured()) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const from = process.env.EMAIL_FROM || process.env.SMTP_FROM || `"DayFlow" <${process.env.SMTP_USER}>`;
    await transporter.sendMail({ from, to, subject, text, html });
    return { sent: true, provider: 'smtp', devFallback: false };
  }

  // 4. No email provider configured
  if (process.env.NODE_ENV !== 'production') {
    console.log(`\n[${devLabel}] To: ${to} | Code: ${code} (expires in 10 min)\n`);
  } else {
    console.warn(
      '[EMAIL WARNING] No email provider configured. Set BREVO_API_KEY + EMAIL_FROM (or RESEND_API_KEY) on your server.'
    );
  }
  return { sent: false, devFallback: true };
};

const escapeHtml = (value) =>
  String(value || 'there')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const sendVerificationEmail = async ({ to, name, code }) => {
  const safeName = escapeHtml(name);
  return deliverEmail({
    to,
    name,
    subject: 'Verify your DayFlow email',
    text: `Hi ${name || 'there'},\n\nYour verification code is: ${code}\n\nThis code expires in 10 minutes. If you did not create this account, you can safely ignore this email.`,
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
    devLabel: 'DEV EMAIL VERIFICATION',
    code,
  });
};

const sendPasswordResetEmail = async ({ to, name, code }) => {
  const safeName = escapeHtml(name);
  return deliverEmail({
    to,
    name,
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
    devLabel: 'DEV PASSWORD RESET',
    code,
  });
};

module.exports = {
  isStrongPassword,
  validateEmailAddress,
  generateVerificationCode,
  hashCode,
  isEmailConfigured,
  isSmtpConfigured,
  sendVerificationEmail,
  sendPasswordResetEmail,
};

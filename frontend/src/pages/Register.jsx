import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  MailCheck,
  Check,
  X,
  RefreshCw,
  Eye,
  EyeOff,
  Sun,
  Moon,
  User,
  Mail,
  Lock,
  Building2,
  Briefcase,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import Scene3D from '../components/Scene3D';
import TiltCard from '../components/TiltCard';

const checkPasswordRules = (pw) => [
  { label: '8+ characters', ok: pw.length >= 8 },
  { label: 'Uppercase', ok: /[A-Z]/.test(pw) },
  { label: 'Lowercase', ok: /[a-z]/.test(pw) },
  { label: 'Number', ok: /\d/.test(pw) },
  { label: 'Symbol', ok: /[^a-zA-Z0-9]/.test(pw) },
];

const perks = [
  '24-hour AM/PM routine planner with streaks',
  'Home-screen Web Push alerts before tasks start',
  'Built-in AI scheduling assistant chatbot',
  'Live budget tracker with 80% / 100% alerts',
];

const Register = () => {
  const [step, setStep] = useState('form');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    institution: '',
    major: '',
    semester: '',
  });
  const [verifyEmailAddr, setVerifyEmailAddr] = useState('');
  const [otp, setOtp] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const { register, verifyEmail, resendVerification } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const rules = checkPasswordRules(formData.password);
  const passedCount = rules.filter((r) => r.ok).length;
  const allPasswordRulesMet = passedCount === rules.length;
  const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!allPasswordRulesMet) {
      setError('Please meet all password requirements.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await register(formData);
      if (data.needsVerification) {
        setVerifyEmailAddr(data.email || formData.email);
        setInfoMessage(data.message || 'Verification code sent.');
        setCooldown(30);
        setStep('verify');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      if (!err.response) {
        setError('Cannot reach the server. Please check that the backend API is running.');
      } else {
        setError(err.response?.data?.message || 'Registration failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await verifyEmail(verifyEmailAddr, otp.trim());
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid verification code');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setError('');
    try {
      const data = await resendVerification(verifyEmailAddr);
      setInfoMessage(data.message || 'New code sent.');
      setCooldown(30);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend code');
    }
  };

  const strengthColor =
    passedCount <= 2 ? 'bg-rose-500' : passedCount <= 4 ? 'bg-amber-500' : 'bg-emerald-500';

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      <Scene3D />

      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between relative z-10">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-cyan-400 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to DayFlow
        </Link>
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl glass-card text-slate-700 dark:text-slate-200 hover:scale-105 transition"
          aria-label="Toggle theme"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Split-Screen Showcase + Form */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 pb-14 relative z-10">
        <div className="w-full max-w-5xl grid lg:grid-cols-12 rounded-3xl overflow-hidden glass-card shadow-2xl animate-fade-in">
          {/* Left Showcase Panel */}
          <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-10 bg-gradient-to-br from-blue-700 via-indigo-800 to-slate-950 text-white relative overflow-hidden">
            <div className="pointer-events-none absolute -top-16 -left-16 w-60 h-60 rounded-full bg-cyan-400/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -right-16 w-60 h-60 rounded-full bg-violet-500/25 blur-3xl" />

            <div className="relative">
              <div className="inline-flex items-center gap-2.5 mb-8">
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white font-extrabold text-xl backdrop-blur-sm">
                  D
                </div>
                <span className="font-display font-bold text-xl tracking-tight">
                  Day<span className="text-cyan-300">Flow</span>
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-cyan-200 mb-4">
                <Sparkles className="w-3 h-3" /> Free Forever Tier
              </div>
              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight">
                Build better days, one habit at a time.
              </h2>
              <p className="text-sm text-blue-100 mt-3 leading-relaxed">
                Set up your private, email-verified workspace in under a minute.
              </p>
            </div>

            <div className="relative space-y-3 mt-10">
              {perks.map((perk) => (
                <div key={perk} className="flex items-center gap-2.5 text-xs text-blue-50">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>{perk}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
            <TiltCard maxTilt={2}>
              {step === 'verify' ? (
                <div className="max-w-md mx-auto w-full">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-cyan-400 flex items-center justify-center mb-4">
                    <MailCheck className="w-6 h-6" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Verify your email
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Enter the 6-digit code sent for{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{verifyEmailAddr}</span>
                  </p>

                  {infoMessage && (
                    <div className="mt-4 p-3 rounded-xl bg-blue-500/10 border border-blue-500/25 text-blue-700 dark:text-blue-200 text-xs">
                      {infoMessage}
                    </div>
                  )}
                  {error && (
                    <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleVerify} className="mt-5 space-y-4">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="000000"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full px-4 py-3.5 border border-slate-300 dark:border-white/15 rounded-xl bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-center text-2xl font-mono font-bold tracking-[0.45em] outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={submitting || otp.length !== 6}
                      className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3.5 rounded-xl text-sm font-bold shadow-lg shadow-blue-500/25 disabled:opacity-50"
                    >
                      {submitting ? 'Verifying...' : 'Verify & Activate'}
                      {!submitting && <ShieldCheck className="w-4 h-4" />}
                    </button>
                  </form>

                  <div className="mt-5 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                    <button type="button" onClick={() => setStep('form')} className="hover:text-slate-900 dark:hover:text-white font-medium">
                      ← Change email
                    </button>
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={cooldown > 0}
                      className="inline-flex items-center gap-1 text-blue-600 dark:text-cyan-400 font-semibold disabled:text-slate-400"
                    >
                      <RefreshCw className="w-3 h-3" />
                      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="max-w-md mx-auto w-full">
                  <div className="mb-6">
                    <div className="lg:hidden w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center text-white font-extrabold text-lg mb-4 shadow-md">
                      D
                    </div>
                    <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                      Create account
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Start organizing everything in one place.
                    </p>
                  </div>

                  {error && (
                    <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Full name
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          className="w-full pl-10 pr-4 py-2.5 border border-slate-300 dark:border-white/15 rounded-xl bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                          type="text"
                          name="name"
                          placeholder="Alex Morgan"
                          value={formData.name}
                          onChange={onChange}
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Email address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          className="w-full pl-10 pr-4 py-2.5 border border-slate-300 dark:border-white/15 rounded-xl bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                          type="email"
                          name="email"
                          placeholder="you@gmail.com"
                          value={formData.email}
                          onChange={onChange}
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          className="w-full pl-10 pr-11 py-2.5 border border-slate-300 dark:border-white/15 rounded-xl bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          placeholder="Create a strong password"
                          value={formData.password}
                          onChange={onChange}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      {formData.password.length > 0 && (
                        <div className="mt-2.5 space-y-2">
                          <div className="flex gap-1">
                            {rules.map((_, idx) => (
                              <div
                                key={idx}
                                className={`h-1 flex-1 rounded-full transition-colors ${
                                  idx < passedCount ? strengthColor : 'bg-slate-200 dark:bg-slate-700'
                                }`}
                              />
                            ))}
                          </div>
                          <div className="flex flex-wrap gap-x-3 gap-y-1">
                            {rules.map((r) => (
                              <span
                                key={r.label}
                                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                  r.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'
                                }`}
                              >
                                {r.ok ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                                {r.label}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Organization <span className="text-slate-400 font-normal">(optional)</span>
                        </label>
                        <div className="relative">
                          <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            className="w-full pl-9 pr-3 py-2.5 border border-slate-300 dark:border-white/15 rounded-xl bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                            type="text"
                            name="institution"
                            placeholder="Company / school"
                            value={formData.institution}
                            onChange={onChange}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Role / Field <span className="text-slate-400 font-normal">(optional)</span>
                        </label>
                        <div className="relative">
                          <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            className="w-full pl-9 pr-3 py-2.5 border border-slate-300 dark:border-white/15 rounded-xl bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                            type="text"
                            name="major"
                            placeholder="Developer, designer..."
                            value={formData.major}
                            onChange={onChange}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:scale-[1.01] text-white py-3.5 rounded-xl text-sm font-bold shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50 mt-2"
                      type="submit"
                      disabled={submitting}
                    >
                      {submitting ? 'Creating account...' : 'Create account'}
                      {!submitting && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </form>

                  <p className="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">
                    Already have an account?{' '}
                    <Link to="/login" className="text-blue-600 dark:text-cyan-400 font-semibold hover:underline">
                      Sign in
                    </Link>
                  </p>
                </div>
              )}
            </TiltCard>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;

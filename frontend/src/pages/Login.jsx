import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Sun,
  Moon,
  ShieldCheck,
  MailCheck,
  KeyRound,
  Mail,
  Lock,
  CalendarClock,
  BellRing,
  Sparkles,
} from 'lucide-react';
import Scene3D from '../components/Scene3D';
import TiltCard from '../components/TiltCard';

const highlights = [
  { icon: CalendarClock, title: '24h AM/PM Routines', text: 'Plan daily habits and track streaks effortlessly.' },
  { icon: BellRing, title: 'Smart Push Alerts', text: 'Get timely reminders right on your home screen.' },
  { icon: ShieldCheck, title: 'Bank-Grade Auth', text: 'Verified email OTP, bcrypt hashing & lockout protection.' },
];

const Login = () => {
  const [mode, setMode] = useState('login'); // 'login' | 'verify' | 'forgot' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, verifyEmail, resendVerification, forgotPassword, resetPassword } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      if (!err.response) {
        setError('Cannot reach the server. Please check that the backend API is running.');
      } else if (err.response?.data?.needsVerification) {
        setMode('verify');
        setInfo(err.response.data.message || 'Enter your 6-digit verification code.');
      } else {
        setError(err.response?.data?.message || 'Invalid email or password');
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
      await verifyEmail(email, otp.trim());
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid verification code');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError('');
    try {
      const data = await resendVerification(email);
      setInfo(data.message || 'New code sent.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend code');
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const data = await forgotPassword(email);
      setInfo(data.message || 'Reset code sent.');
      setOtp('');
      setMode('reset');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send reset code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const data = await resetPassword(email, otp.trim(), newPassword);
      setPassword('');
      setNewPassword('');
      setOtp('');
      setInfo(data.message || 'Password updated! You can now sign in.');
      setMode('login');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reset password.');
    } finally {
      setSubmitting(false);
    }
  };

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
          <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-10 bg-gradient-to-br from-slate-950 via-indigo-950 to-blue-900 text-white relative overflow-hidden">
            <div className="pointer-events-none absolute -top-16 -right-16 w-60 h-60 rounded-full bg-cyan-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 w-60 h-60 rounded-full bg-violet-500/25 blur-3xl" />

            <div className="relative">
              <div className="inline-flex items-center gap-2.5 mb-8">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-600 flex items-center justify-center text-white font-extrabold text-xl shadow-lg">
                  D
                </div>
                <span className="font-display font-bold text-xl tracking-tight">
                  Day<span className="text-cyan-300">Flow</span>
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-cyan-200 mb-4">
                <Sparkles className="w-3 h-3" /> Welcome Back
              </div>
              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight">
                Pick up right where you left off.
              </h2>
              <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                Your routines, tasks, goals, expenses, and AI assistant are ready when you are.
              </p>
            </div>

            <div className="relative space-y-4 mt-10">
              {highlights.map((h) => (
                <div key={h.title} className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0">
                    <h.icon className="w-4 h-4 text-cyan-300" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{h.title}</p>
                    <p className="text-xs text-slate-300">{h.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-7 sm:p-11 flex flex-col justify-center">
            <TiltCard maxTilt={2}>
              {mode === 'verify' && (
                <div className="max-w-md mx-auto w-full">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-cyan-400 flex items-center justify-center mb-4">
                    <MailCheck className="w-6 h-6" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Verify your email</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{email}</p>

                  {info && <div className="mt-4 p-3 rounded-xl bg-blue-500/10 border border-blue-500/25 text-blue-700 dark:text-blue-200 text-xs">{info}</div>}
                  {error && <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs">{error}</div>}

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
                      className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-xl text-sm font-semibold shadow-lg shadow-blue-500/25 disabled:opacity-50"
                    >
                      {submitting ? 'Verifying...' : 'Verify & Sign In'}
                      {!submitting && <ShieldCheck className="w-4 h-4" />}
                    </button>
                  </form>
                  <div className="mt-5 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                    <button type="button" onClick={() => setMode('login')} className="hover:text-slate-900 dark:hover:text-white font-medium">
                      ← Back
                    </button>
                    <button type="button" onClick={handleResend} className="text-blue-600 dark:text-cyan-400 font-semibold hover:underline">
                      Resend code
                    </button>
                  </div>
                </div>
              )}

              {mode === 'forgot' && (
                <div className="max-w-md mx-auto w-full">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-cyan-400 flex items-center justify-center mb-4">
                    <KeyRound className="w-6 h-6" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Reset password</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Enter your account email and we&apos;ll send a 6-digit recovery code.
                  </p>
                  {error && <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs">{error}</div>}
                  <form onSubmit={handleForgot} className="mt-5 space-y-4">
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        className="w-full pl-10 pr-4 py-3 border border-slate-300 dark:border-white/15 rounded-xl bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-xl text-sm font-semibold shadow-lg shadow-blue-500/25 disabled:opacity-50"
                    >
                      {submitting ? 'Sending code...' : 'Send reset code'}
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setMode('login');
                    }}
                    className="mt-5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    ← Back to sign in
                  </button>
                </div>
              )}

              {mode === 'reset' && (
                <div className="max-w-md mx-auto w-full">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Set new password</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{email}</p>

                  {info && <div className="mt-4 p-3 rounded-xl bg-blue-500/10 border border-blue-500/25 text-blue-700 dark:text-blue-200 text-xs">{info}</div>}
                  {error && <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs">{error}</div>}

                  <form onSubmit={handleReset} className="mt-5 space-y-4">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="6-digit code"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full px-4 py-3 border border-slate-300 dark:border-white/15 rounded-xl bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-center text-xl font-mono font-bold tracking-[0.4em] outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                    />
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        className="w-full pl-10 pr-11 py-3 border border-slate-300 dark:border-white/15 rounded-xl bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="New strong password (8+ chars)"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Include uppercase, lowercase, a number, and a special symbol.
                    </p>
                    <button
                      type="submit"
                      disabled={submitting || otp.length !== 6}
                      className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-3 rounded-xl text-sm font-semibold shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                    >
                      {submitting ? 'Updating...' : 'Update password'}
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className="mt-5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    ← Back to sign in
                  </button>
                </div>
              )}

              {mode === 'login' && (
                <div className="max-w-md mx-auto w-full">
                  <div className="mb-7">
                    <div className="lg:hidden w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center text-white font-extrabold text-lg mb-4 shadow-md">
                      D
                    </div>
                    <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                      Sign in
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Enter your credentials to access your workspace.
                    </p>
                  </div>

                  {info && <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs">{info}</div>}
                  {error && <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs">{error}</div>}

                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Email address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          className="w-full pl-10 pr-4 py-3 border border-slate-300 dark:border-white/15 rounded-xl bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                          type="email"
                          placeholder="you@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setError('');
                            setInfo('');
                            setMode('forgot');
                          }}
                          className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          className="w-full pl-10 pr-11 py-3 border border-slate-300 dark:border-white/15 rounded-xl bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Enter your password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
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
                    </div>

                    <button
                      className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:scale-[1.01] text-white py-3.5 rounded-xl text-sm font-bold shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50 mt-2"
                      type="submit"
                      disabled={submitting}
                    >
                      {submitting ? 'Signing in...' : 'Sign in'}
                      {!submitting && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </form>

                  <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    New to DayFlow?{' '}
                    <Link to="/register" className="text-blue-600 dark:text-cyan-400 font-semibold hover:underline">
                      Create an account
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

export default Login;

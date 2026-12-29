import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Scene3D from '../components/Scene3D';
import TiltCard from '../components/TiltCard';
import {
  Target,
  CheckSquare,
  Clock,
  Wallet,
  BarChart3,
  ArrowRight,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  Bell,
  Bot,
  ShieldCheck,
  Sun,
  Moon,
} from 'lucide-react';

const features = [
  {
    icon: Target,
    title: 'Goal Tracking',
    description: 'Set milestones with automatic progress updates as you complete linked tasks.',
    glow: 'from-blue-500 to-cyan-400',
  },
  {
    icon: Clock,
    title: '24h AM/PM Routine',
    description: 'Simple daily checklist and 24-hour calendar with checkboxes and custom pre-alerts.',
    glow: 'from-violet-500 to-fuchsia-400',
  },
  {
    icon: Bot,
    title: 'AI Schedule Assistant',
    description: 'Type naturally to schedule routines, tasks, and goals right into your calendar.',
    glow: 'from-cyan-400 to-blue-500',
  },
  {
    icon: CheckSquare,
    title: 'Task Manager',
    description: 'Organize priorities, due dates, reminders, and overdue highlights effortlessly.',
    glow: 'from-indigo-500 to-blue-400',
  },
  {
    icon: Wallet,
    title: 'Expense Tracker',
    description: 'Track spending with live category breakdown charts and monthly budget goals.',
    glow: 'from-emerald-400 to-teal-400',
  },
  {
    icon: BarChart3,
    title: 'Analytics & Holidays',
    description: 'Review performance charts, scores, and monthly government holidays in one view.',
    glow: 'from-amber-400 to-orange-500',
  },
];

const Landing = () => {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen text-slate-900 dark:text-white relative overflow-hidden">
      <Scene3D />

      {/* Glass Navbar */}
      <header className="sticky top-0 z-40 glass-card rounded-none border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white font-extrabold text-lg shadow-lg shadow-blue-500/30 group-hover:scale-105 transition-transform duration-300">
              D
            </div>
            <span className="font-extrabold text-lg tracking-tight">
              Day<span className="text-blue-600 dark:text-cyan-400">Flow</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-blue-600 dark:hover:text-white transition">Features</a>
            <a href="#preview" className="hover:text-blue-600 dark:hover:text-white transition">Preview</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-white/10 transition"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-105 text-white text-sm font-bold px-4 sm:px-5 py-2 rounded-xl shadow-lg shadow-blue-500/25 transition-all"
              >
                Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-white px-3 py-2 rounded-xl transition"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-violet-600 hover:scale-105 text-white text-sm font-bold px-4 sm:px-5 py-2 rounded-xl shadow-lg shadow-violet-500/25 transition-all"
                >
                  Get Started <ArrowRight className="w-4 h-4 hidden sm:inline" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-20 lg:pt-24 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-card text-blue-700 dark:text-cyan-200 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            All-in-One Productivity Workspace
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
            Own your day with{' '}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-600 dark:from-cyan-300 dark:via-blue-400 dark:to-violet-400 bg-clip-text text-transparent">
              effortless clarity.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
            Plan 24-hour AM/PM routines, get home-screen push alerts, chat with your AI schedule
            assistant, and track goals, focus time, expenses, and analytics in one place.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:scale-105 text-white font-bold px-7 py-3.5 rounded-2xl shadow-xl shadow-blue-500/30 transition-all"
            >
              {user ? 'Open Dashboard' : 'Start Free Now'}
              <ArrowRight className="w-4 h-4" />
            </Link>
            {!user && (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 glass-card hover:scale-105 text-slate-900 dark:text-white font-semibold px-7 py-3.5 rounded-2xl transition-all"
              >
                Sign In
              </Link>
            )}
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 pt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Home-screen push alerts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Bot className="w-4 h-4 text-blue-500 dark:text-cyan-400" /> Built-in AI assistant
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-violet-500 dark:text-violet-400" /> Email-verified security
            </span>
          </div>
        </div>

        {/* Interactive 3D Floating Preview Card */}
        <div id="preview" className="lg:col-span-6 animate-fade-in">
          <TiltCard maxTilt={8} className="animate-float">
            <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-400" />
                  <span className="w-3 h-3 rounded-full bg-amber-400" />
                  <span className="w-3 h-3 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Today&apos;s Focus</span>
                </div>
                <Bell className="w-4 h-4 text-blue-600 dark:text-cyan-300" />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-blue-500/10 border border-blue-500/20 p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Routine Done</p>
                  <p className="text-xl sm:text-2xl font-extrabold text-blue-600 dark:text-cyan-300 mt-1">85%</p>
                </div>
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Streak</p>
                  <p className="text-xl sm:text-2xl font-extrabold text-emerald-600 dark:text-emerald-300 mt-1">12d</p>
                </div>
                <div className="rounded-2xl bg-violet-500/10 border border-violet-500/20 p-3.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Focus Score</p>
                  <p className="text-xl sm:text-2xl font-extrabold text-violet-600 dark:text-violet-300 mt-1">91%</p>
                </div>
              </div>

              <div className="space-y-2.5">
                {[
                  { time: '7:00 AM', title: 'Morning walk & planning', done: true },
                  { time: '10:30 AM', title: 'Deep work sprint', done: true },
                  { time: '7:00 PM', title: 'Weekly review & wrap-up', done: false },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex items-center justify-between px-4 py-3 rounded-2xl bg-slate-100/70 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/10"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                          item.done ? 'bg-emerald-500 text-white' : 'border border-slate-400'
                        }`}
                      >
                        {item.done && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </span>
                      <span
                        className={`text-xs font-semibold truncate ${
                          item.done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {item.title}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-blue-600 dark:text-cyan-200 shrink-0 ml-2">
                      {item.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </TiltCard>
        </div>
      </section>

      {/* 3D Tilt Features Grid */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-cyan-300 mb-2">
            Everything Included
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Built for people who value focus
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {features.map((f) => (
            <TiltCard key={f.title} maxTilt={7}>
              <div className="glass-card h-full rounded-3xl p-6 hover:-translate-y-1 transition-all duration-300">
                <div
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${f.glow} flex items-center justify-center text-white mb-5 shadow-lg`}
                >
                  <f.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold mb-2">{f.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{f.description}</p>
              </div>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div className="glass-card rounded-3xl p-10 sm:p-14 text-center space-y-5">
          <TrendingUp className="w-10 h-10 text-blue-600 dark:text-cyan-300 mx-auto" />
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Ready to organize every day?
          </h2>
          <p className="text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
            Create your free account in seconds and start planning with clarity.
          </p>
          <Link
            to={user ? '/dashboard' : '/register'}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-violet-600 hover:scale-105 text-white font-bold px-8 py-3.5 rounded-2xl shadow-xl shadow-violet-500/30 transition-all"
          >
            {user ? 'Go to Dashboard' : 'Create Free Account'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <footer className="glass-card rounded-none border-x-0 border-b-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-bold text-slate-900 dark:text-white">DayFlow</span>
          <div className="flex gap-6">
            <Link to="/login" className="hover:text-blue-600 dark:hover:text-white transition">Log In</Link>
            <Link to="/register" className="hover:text-blue-600 dark:hover:text-white transition">Register</Link>
            <Link to="/dashboard" className="hover:text-blue-600 dark:hover:text-white transition">Dashboard</Link>
          </div>
          <span>&copy; {new Date().getFullYear()} DayFlow</span>
        </div>
      </footer>
    </div>
  );
};

export default Landing;

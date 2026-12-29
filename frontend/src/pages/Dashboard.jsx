import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import TiltCard from '../components/TiltCard';
import {
  Target,
  CheckSquare,
  Clock,
  Wallet,
  Plus,
  ArrowRight,
  Calendar,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { API_BASE_URL as API } from '../config/api';

const DAILY_QUOTES = [
  { text: 'Small daily improvements over time lead to stunning results.', author: 'Robin Sharma' },
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { text: 'Success is the sum of small efforts, repeated day in and day out.', author: 'Robert Collier' },
  { text: 'Focus on being productive instead of busy.', author: 'Tim Ferriss' },
  { text: 'Discipline is choosing between what you want now and what you want most.', author: 'Abraham Lincoln' },
  { text: 'Your future is created by what you do today, not tomorrow.', author: 'Robert Kiyosaki' },
  { text: 'The expert in anything was once a beginner.', author: 'Helen Hayes' },
  { text: 'Action is the foundational key to all success.', author: 'Pablo Picasso' },
  { text: 'It always seems impossible until it’s done.', author: 'Nelson Mandela' },
  { text: 'Make each day your masterpiece.', author: 'John Wooden' },
  { text: 'Consistency is what transforms average into excellence.', author: 'Tony Robbins' },
  { text: 'Strive for progress, not perfection.', author: 'Unknown' },
  { text: 'Plan your work and work your plan.', author: 'Norman Vincent Peale' },
  { text: 'Energy and persistence conquer all things.', author: 'Benjamin Franklin' },
  { text: 'Learn from yesterday, live for today, hope for tomorrow.', author: 'Albert Einstein' },
  { text: 'A little progress each day adds up to big results.', author: 'Satya Nani' },
  { text: 'Every accomplishment starts with the decision to try.', author: 'John F. Kennedy' },
  { text: 'Work hard in silence, let your success make the noise.', author: 'Frank Ocean' },
  { text: 'Turn your goals into daily habits.', author: 'DayFlow' },
  { text: 'Do what you can, with what you have, where you are.', author: 'Theodore Roosevelt' },
];

const getDayIndex = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  return Math.floor((now - start) / 86400000) % DAILY_QUOTES.length;
};

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [quoteIdx, setQuoteIdx] = useState(() => getDayIndex());
  const [goals, setGoals] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setLoading(true);
        setError('');
        const headers = getAuthHeaders();
        const [gRes, tRes, sRes, eRes] = await Promise.all([
          fetch(`${API}/goals`, { headers }),
          fetch(`${API}/tasks`, { headers }),
          fetch(`${API}/study-sessions`, { headers }),
          fetch(`${API}/expenses`, { headers }),
        ]);
        if (!gRes.ok || !tRes.ok || !sRes.ok || !eRes.ok) {
          setError('Some metrics could not be loaded.');
        }
        const [gData, tData, sData, eData] = await Promise.all([
          gRes.ok ? gRes.json() : [],
          tRes.ok ? tRes.json() : [],
          sRes.ok ? sRes.json() : [],
          eRes.ok ? eRes.json() : [],
        ]);
        setGoals(gData);
        setTasks(tData);
        setSessions(sData);
        setExpenses(eData);
      } catch (err) {
        setError(err.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
    const onUpdate = () => fetchSummary();
    window.addEventListener('studyhub:data-updated', onUpdate);
    return () => window.removeEventListener('studyhub:data-updated', onUpdate);
  }, []);

  const now = new Date();
  const activeGoals = goals.filter((g) => g.status !== 'Completed' && g.status !== 'Abandoned');
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const pendingTasks = tasks.filter((t) => t.status === 'Pending' || t.status === 'In Progress').length;
  const overdueTasks = tasks.filter(
    (t) => t.status === 'Missed' || (t.status !== 'Completed' && new Date(t.dueDate) < now)
  ).length;
  const totalMinutes = sessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
  const totalSpent = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  const studyChartData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toDateString();
    const mins = sessions
      .filter((s) => new Date(s.startTime).toDateString() === key)
      .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
    return {
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      hours: Number((mins / 60).toFixed(1)),
    };
  });

  const upcomingTasks = tasks
    .filter((t) => t.status !== 'Completed')
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 5);

  const firstName = user?.name?.split(' ')[0] || 'there';
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';

  const metrics = [
    {
      label: 'Active goals',
      value: activeGoals.length,
      detail: `${goals.filter((g) => g.status === 'Completed').length} completed`,
      icon: Target,
    },
    {
      label: 'Tasks open',
      value: pendingTasks,
      detail: overdueTasks > 0 ? `${overdueTasks} overdue` : `${completedTasks} completed`,
      icon: CheckSquare,
      highlight: overdueTasks > 0,
    },
    {
      label: 'Focus time',
      value: `${(totalMinutes / 60).toFixed(1)}h`,
      detail: `${sessions.length} sessions logged`,
      icon: Clock,
    },
    {
      label: 'Expenses',
      value: `$${totalSpent.toFixed(0)}`,
      detail: user?.monthlyBudget ? `of $${user.monthlyBudget} budget` : `${expenses.length} entries`,
      icon: Wallet,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Clean Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
            {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h2 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-gray-900 dark:text-white mt-0.5">
            {greeting}, {firstName}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/routine')}
            className="px-3.5 py-2 rounded-lg text-[13px] font-medium border border-gray-200 dark:border-[#262a33] bg-white dark:bg-[#14171c] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#1f242e] transition-colors"
          >
            Daily routine
          </button>
          <button
            onClick={() => navigate('/tasks')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-medium bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            New task
          </button>
        </div>
      </div>

      {/* Subtle Daily Thought */}
      <div className="glass-card flex items-center justify-between gap-4 px-4 py-3.5 rounded-2xl">
        <p className="text-[13px] text-gray-600 dark:text-gray-300 leading-relaxed">
          <span className="text-gray-900 dark:text-white font-medium">&ldquo;{DAILY_QUOTES[quoteIdx].text}&rdquo;</span>{' '}
          <span className="text-gray-400 dark:text-gray-500">— {DAILY_QUOTES[quoteIdx].author}</span>
        </p>
        <button
          onClick={() => setQuoteIdx((i) => (i + 1) % DAILY_QUOTES.length)}
          className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#1f242e] shrink-0"
          title="Next quote"
          aria-label="Next quote"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* 4 3D Tilt Glass KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {metrics.map((m) => (
          <TiltCard key={m.label} maxTilt={6}>
            <div className="glass-card rounded-2xl p-4 sm:p-5 h-full">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-medium">{m.label}</span>
                <m.icon className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-2 tabular-nums">
                {loading ? '—' : m.value}
              </p>
              <p
                className={`text-xs mt-1 ${
                  m.highlight ? 'text-rose-600 dark:text-rose-400 font-medium' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {m.detail}
              </p>
            </div>
          </TiltCard>
        ))}
      </div>

      {/* Main 2-Column Content */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Focus Chart */}
        <div className="lg:col-span-7 glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Focus activity</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Last 7 days</p>
            </div>
            <button
              onClick={() => navigate('/study')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Open timer <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studyChartData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? '#262a33' : '#eceef2'}
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  tick={{ fill: isDark ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: isDark ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? '#1f242e' : '#f3f4f6' }}
                  contentStyle={{
                    borderRadius: '8px',
                    border: `1px solid ${isDark ? '#262a33' : '#e5e7eb'}`,
                    backgroundColor: isDark ? '#14171c' : '#ffffff',
                    color: isDark ? '#f3f4f6' : '#111827',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="hours" name="Hours" fill="#2563eb" radius={[5, 5, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Upcoming Tasks */}
        <div className="lg:col-span-5 glass-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Upcoming tasks</h3>
            <button
              onClick={() => navigate('/tasks')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingTasks.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">All caught up</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">No pending tasks on your list.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-[#262a33]">
              {upcomingTasks.map((task) => {
                const isOverdue = new Date(task.dueDate) < now;
                return (
                  <button
                    key={task._id}
                    onClick={() => navigate('/tasks')}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-80 transition-opacity"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-gray-900 dark:text-gray-100 truncate">
                        {task.title}
                      </p>
                      <p className="inline-flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        {new Date(task.dueDate).toLocaleDateString()}
                        {isOverdue && <span className="text-red-600 dark:text-red-400 font-medium ml-1">Overdue</span>}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-gray-100 dark:bg-[#232833] text-gray-600 dark:text-gray-300 shrink-0">
                      {task.priority}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Active Goals */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Goals in progress</h3>
          <button
            onClick={() => navigate('/goals')}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Manage <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {activeGoals.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-gray-400 py-4">
            No active goals yet. Create one to start tracking progress.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeGoals.slice(0, 3).map((goal) => {
              const pct = Math.min(100, Math.round(goal.progress || 0));
              return (
                <button
                  key={goal._id}
                  onClick={() => navigate('/goals')}
                  className="text-left p-4 rounded-lg border border-gray-200 dark:border-[#262a33] hover:border-gray-300 dark:hover:border-[#374151] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[13px] font-medium text-gray-900 dark:text-white truncate">
                      {goal.title}
                    </span>
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-100 dark:bg-[#232833] rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-2">
                    {goal.completedTaskCount ?? 0} of {goal.taskCount ?? 0} tasks done
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

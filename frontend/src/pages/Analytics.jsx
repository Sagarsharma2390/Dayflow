import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Target,
  Wallet,
  Clock,
  BarChart3,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

import { API_BASE_URL as API } from '../config/api';
const CHART_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#f43f5e', '#06b6d4', '#64748b'];

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const Analytics = () => {
  const [data, setData] = useState({ tasks: [], goals: [], expenses: [], study: [], results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');
        const headers = getAuthHeaders();
        const endpoints = [
          `${API}/tasks`,
          `${API}/goals`,
          `${API}/expenses`,
          `${API}/study-sessions`,
          `${API}/results`,
        ];
        const responses = await Promise.all(endpoints.map((url) => fetch(url, { headers })));
        const failed = responses.some((r) => !r.ok);
        const payloads = await Promise.all(responses.map((r) => (r.ok ? r.json() : [])));

        if (failed) setError('Some analytics data could not be loaded.');

        setData({
          tasks: payloads[0],
          goals: payloads[1],
          expenses: payloads[2],
          study: payloads[3],
          results: payloads[4],
        });
      } catch (err) {
        setError(err.message || 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const completedTasks = data.tasks.filter((t) => t.status === 'Completed').length;
  const taskCompletionPct =
    data.tasks.length > 0 ? Math.round((completedTasks / data.tasks.length) * 100) : 0;
  const completedGoals = data.goals.filter((g) => g.status === 'Completed').length;
  const totalExpenses = data.expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalStudyMinutes = data.study.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
  const totalMarksObtained = data.results.reduce((sum, r) => sum + (r.marksObtained || 0), 0);
  const totalMaxMarks = data.results.reduce((sum, r) => sum + (r.maximumMarks || 0), 0);
  const avgResultPct =
    totalMaxMarks > 0 ? ((totalMarksObtained / totalMaxMarks) * 100).toFixed(1) : '0.0';

  const taskStatusData = ['Completed', 'In Progress', 'Pending', 'Missed']
    .map((status) => ({
      name: status,
      value: data.tasks.filter((t) => t.status === status).length,
    }))
    .filter((d) => d.value > 0);

  const expenseByCategory = Object.entries(
    data.expenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + (e.amount || 0);
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }));

  const studyBySubject = Object.entries(
    data.study.reduce((acc, s) => {
      acc[s.subject] = (acc[s.subject] || 0) + (s.durationMinutes || 0);
      return acc;
    }, {})
  ).map(([subject, mins]) => ({ subject, hours: Number((mins / 60).toFixed(1)) }));

  const resultChartData = data.results.map((r) => ({
    subject: r.subjectName,
    pct: r.maximumMarks > 0 ? Number(((r.marksObtained / r.maximumMarks) * 100).toFixed(1)) : 0,
  }));

  const kpis = [
    { label: 'Task Completion', value: `${taskCompletionPct}%`, sub: `${completedTasks}/${data.tasks.length} done`, icon: CheckSquare, bg: 'bg-blue-50 text-blue-600' },
    { label: 'Goals Completed', value: completedGoals, sub: `${data.goals.length} total goals`, icon: Target, bg: 'bg-violet-50 text-violet-600' },
    { label: 'Total Study', value: `${(totalStudyMinutes / 60).toFixed(1)}h`, sub: `${data.study.length} sessions`, icon: Clock, bg: 'bg-cyan-50 text-cyan-600' },
    { label: 'Academic Avg', value: `${avgResultPct}%`, sub: `${data.results.length} subjects`, icon: BarChart3, bg: 'bg-amber-50 text-amber-600' },
    { label: 'Total Expenses', value: `$${totalExpenses.toFixed(2)}`, sub: `${data.expenses.length} entries`, icon: Wallet, bg: 'bg-emerald-50 text-emerald-600' },
    { label: 'Avg / Session', value: `${data.study.length > 0 ? Math.round(totalStudyMinutes / data.study.length) : 0}m`, sub: 'Focus length', icon: TrendingUp, bg: 'bg-rose-50 text-rose-600' },
  ];

  const renderEmptyChart = (label) => (
    <div className="h-60 flex items-center justify-center text-sm text-slate-400">
      No {label} data yet
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 p-6 sm:p-7 text-white shadow-lg shadow-blue-600/15">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Performance Analytics</h2>
        <p className="text-blue-100 text-sm mt-1">
          Visual insights across your tasks, goals, study hours, spending, and exam scores.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-2xl">{error}</div>
      )}

      {loading ? (
        <div className="text-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500 mx-auto" />
          <p className="mt-4 text-sm text-slate-500">Crunching your analytics...</p>
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {kpis.map((k) => (
              <div key={k.label} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{k.label}</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1.5">{k.value}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{k.sub}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${k.bg}`}>
                  <k.icon className="w-5 h-5" />
                </div>
              </div>
            ))}
          </div>

          {/* Charts Grid */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Task Status Pie */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-1">Task Status Breakdown</h3>
              <p className="text-xs text-slate-500 mb-4">Distribution across all recorded tasks</p>
              {taskStatusData.length === 0 ? (
                renderEmptyChart('task')
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={taskStatusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={4}>
                        {taskStatusData.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="flex flex-wrap gap-3 mt-2 justify-center">
                {taskStatusData.map((d, i) => (
                  <span key={d.name} className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                    {d.name} ({d.value})
                  </span>
                ))}
              </div>
            </div>

            {/* Expense by Category */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-1">Spending by Category</h3>
              <p className="text-xs text-slate-500 mb-4">Where your student budget goes</p>
              {expenseByCategory.length === 0 ? (
                renderEmptyChart('expense')
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={expenseByCategory} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={4}>
                        {expenseByCategory.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => `$${v}`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="flex flex-wrap gap-3 mt-2 justify-center">
                {expenseByCategory.map((d, i) => (
                  <span key={d.name} className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                    {d.name} (${d.value})
                  </span>
                ))}
              </div>
            </div>

            {/* Study Hours by Subject */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-1">Study Hours by Subject</h3>
              <p className="text-xs text-slate-500 mb-4">Total focus time logged per subject</p>
              {studyBySubject.length === 0 ? (
                renderEmptyChart('study')
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={studyBySubject} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="hours" name="Hours" fill="#06b6d4" radius={[8, 8, 0, 0]} maxBarSize={42} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Academic Results */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-1">Academic Scores (%)</h3>
              <p className="text-xs text-slate-500 mb-4">Percentage achieved per subject</p>
              {resultChartData.length === 0 ? (
                renderEmptyChart('results')
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={resultChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip formatter={(v) => `${v}%`} />
                      <Bar dataKey="pct" name="Score %" fill="#f59e0b" radius={[8, 8, 0, 0]} maxBarSize={42} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Analytics;

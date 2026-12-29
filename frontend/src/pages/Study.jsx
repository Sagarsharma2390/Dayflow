import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Clock, Trash2, Play, Pause, Square, Target, BookOpen, Flame, TrendingUp } from 'lucide-react';

import { API_BASE_URL as API } from '../config/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const formatDuration = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : '—');

const Study = () => {
  const [sessions, setSessions] = useState([]);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Timer state ('stopwatch' | 'pomodoro25' | 'deep50')
  const [timerMode, setTimerMode] = useState('stopwatch');
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const targetSeconds = timerMode === 'pomodoro25' ? 25 * 60 : timerMode === 'deep50' ? 50 * 60 : 0;
  const displaySeconds = targetSeconds > 0 ? Math.max(0, targetSeconds - timerSeconds) : timerSeconds;
  const [sessionForm, setSessionForm] = useState({
    goal: '',
    subject: '',
    notes: '',
  });
  const timerRef = useRef(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [sRes, gRes] = await Promise.all([
        fetch(`${API}/study-sessions`, { headers: getAuthHeaders() }),
        fetch(`${API}/goals`, { headers: getAuthHeaders() }),
      ]);
      if (sRes.ok) setSessions(await sRes.json());
      if (gRes.ok) setGoals(await gRes.json());
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setTimerSeconds((s) => {
          const next = s + 1;
          if (targetSeconds > 0 && next >= targetSeconds) {
            setTimerRunning(false);
            if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
              new Notification('Focus Session Complete!', { body: 'Great job — click Stop & Save to log your session.' });
            }
          }
          return next;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [timerRunning, targetSeconds]);

  const notify = (message) => {
    setSuccess(message);
    setTimeout(() => setSuccess(''), 3000);
  };

  const startTimer = () => {
    if (!sessionForm.subject.trim()) {
      setError('Please enter a subject before starting');
      return;
    }
    setTimerRunning(true);
    setError('');
  };

  const pauseTimer = () => setTimerRunning(false);

  const stopTimer = async () => {
    setTimerRunning(false);
    const durationMinutes = Math.ceil(timerSeconds / 60);
    if (durationMinutes < 1) {
      setError('Study session too short to save');
      setTimerSeconds(0);
      return;
    }
    try {
      const res = await fetch(`${API}/study-sessions`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          goal: sessionForm.goal || null,
          subject: sessionForm.subject,
          startTime: new Date(Date.now() - timerSeconds * 1000).toISOString(),
          endTime: new Date().toISOString(),
          durationMinutes,
          notes: sessionForm.notes,
        }),
      });
      if (!res.ok) throw new Error('Failed to save study session');
      setTimerSeconds(0);
      setSessionForm({ goal: '', subject: '', notes: '' });
      notify('Study session saved successfully');
      await fetchData();
    } catch (err) {
      setError(err.message || 'Failed to save session');
    }
  };

  const deleteSession = async (id) => {
    if (!window.confirm('Delete this study session?')) return;
    try {
      const res = await fetch(`${API}/study-sessions/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to delete study session');
      notify('Session deleted');
      await fetchData();
    } catch (err) {
      setError(err.message || 'Failed to delete session');
    }
  };

  const totalMinutes = sessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
  const today = new Date().toDateString();
  const todayMinutes = sessions
    .filter((s) => new Date(s.startTime).toDateString() === today)
    .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
  const avgMinutes = sessions.length > 0 ? Math.round(totalMinutes / sessions.length) : 0;

  const hrs = Math.floor(displaySeconds / 3600).toString().padStart(2, '0');
  const mins = Math.floor((displaySeconds % 3600) / 60).toString().padStart(2, '0');
  const secs = (displaySeconds % 60).toString().padStart(2, '0');

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Sessions', value: sessions.length, icon: BookOpen, bg: 'bg-cyan-50 text-cyan-600' },
          { label: 'Total Time', value: formatDuration(totalMinutes), icon: Clock, bg: 'bg-blue-50 text-blue-600' },
          { label: 'Today', value: formatDuration(todayMinutes), icon: Flame, bg: 'bg-violet-50 text-violet-600' },
          { label: 'Avg / Session', value: formatDuration(avgMinutes), icon: TrendingUp, bg: 'bg-indigo-50 text-indigo-600' },
        ].map((card) => (
          <div key={card.label} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{card.label}</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{card.value}</p>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.bg}`}>
              <card.icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Focus Timer Studio */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 p-8 sm:p-10 text-white shadow-2xl">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full blur-3xl transition-all duration-700 ${
            timerRunning ? 'bg-cyan-500/30 scale-110' : 'bg-blue-500/15 scale-100'
          }`}
        />

        <div className="relative max-w-2xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-semibold text-cyan-200">
            <span className={`w-2 h-2 rounded-full ${timerRunning ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`} />
            {timerRunning ? 'Focus Session Active' : 'Study Focus Timer'}
          </div>

          <div className="inline-flex items-center gap-1 bg-white/10 p-1 rounded-xl border border-white/10">
            {[
              { id: 'stopwatch', label: 'Stopwatch' },
              { id: 'pomodoro25', label: 'Pomodoro 25m' },
              { id: 'deep50', label: 'Deep Work 50m' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={timerRunning}
                onClick={() => {
                  setTimerMode(m.id);
                  setTimerSeconds(0);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-60 ${
                  timerMode === m.id ? 'bg-cyan-500 text-slate-950' : 'text-cyan-100 hover:bg-white/10'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="font-mono text-6xl sm:text-7xl font-extrabold tracking-wider tabular-nums drop-shadow">
            {hrs}:{mins}:{secs}
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-left max-w-xl mx-auto">
            <div>
              <label className="block text-xs font-semibold text-cyan-200 mb-1.5">Subject *</label>
              <input
                type="text"
                value={sessionForm.subject}
                onChange={(e) => setSessionForm({ ...sessionForm, subject: e.target.value })}
                placeholder="e.g. Algorithms"
                className="w-full px-4 py-2.5 rounded-xl bg-white/95 text-slate-900 text-sm placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-cyan-200 mb-1.5">Link to Goal (optional)</label>
              <select
                value={sessionForm.goal}
                onChange={(e) => setSessionForm({ ...sessionForm, goal: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/95 text-slate-900 text-sm outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <option value="">None</option>
                {goals.map((g) => (
                  <option key={g._id} value={g._id}>{g.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="max-w-xl mx-auto text-left">
            <label className="block text-xs font-semibold text-cyan-200 mb-1.5">Session Notes (optional)</label>
            <input
              type="text"
              value={sessionForm.notes}
              onChange={(e) => setSessionForm({ ...sessionForm, notes: e.target.value })}
              placeholder="What are you focusing on?"
              className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white text-sm placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-cyan-400"
            />
          </div>

          <div className="flex flex-wrap gap-3 justify-center pt-2">
            {timerRunning ? (
              <>
                <button
                  onClick={pauseTimer}
                  className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 px-6 py-3 rounded-xl font-bold text-sm shadow-lg transition"
                >
                  <Pause className="w-4 h-4" /> Pause
                </button>
                <button
                  onClick={stopTimer}
                  className="inline-flex items-center gap-2 bg-rose-500 hover:bg-rose-400 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-lg transition"
                >
                  <Square className="w-4 h-4" /> Stop &amp; Save
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={startTimer}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white px-8 py-3.5 rounded-xl font-bold text-sm shadow-xl shadow-cyan-500/25 transition"
                >
                  <Play className="w-4 h-4" /> {timerSeconds > 0 ? 'Resume Timer' : 'Start Timer'}
                </button>
                {timerSeconds > 0 && (
                  <button
                    onClick={stopTimer}
                    className="inline-flex items-center gap-2 bg-rose-500 hover:bg-rose-400 text-white px-6 py-3.5 rounded-xl font-bold text-sm shadow-lg transition"
                  >
                    <Square className="w-4 h-4" /> Stop &amp; Save
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-2xl">{error}</div>
      )}
      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-2xl">{success}</div>
      )}

      {/* Sessions History */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Study Sessions</h2>
            <p className="text-xs text-slate-500 mt-0.5">{sessions.length} total recorded</p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-14">
            <div className="animate-spin rounded-full h-9 w-9 border-t-2 border-b-2 border-cyan-500 mx-auto" />
            <p className="mt-3 text-sm text-slate-500">Loading sessions...</p>
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-14 text-center">
            <div className="w-16 h-16 rounded-2xl bg-cyan-50 text-cyan-500 flex items-center justify-center mx-auto mb-4">
              <Target className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">No sessions yet</h3>
            <p className="text-sm text-slate-500">Enter a subject above and start the timer to record your first session.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {sessions.map((session) => (
              <div key={session._id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 text-sm truncate">{session.subject}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDate(session.startTime)}
                      {session.notes && ` · ${session.notes}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {session.goal?.title && (
                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
                      <Target className="w-3 h-3" /> {session.goal.title}
                    </span>
                  )}
                  <span className="text-xs font-bold text-cyan-700 bg-cyan-50 px-3 py-1 rounded-full">
                    {formatDuration(session.durationMinutes)}
                  </span>
                  <button
                    onClick={() => deleteSession(session._id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Delete session"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Study;

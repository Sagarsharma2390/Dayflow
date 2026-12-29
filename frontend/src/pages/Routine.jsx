import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Bell,
  BellOff,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  LayoutGrid,
  List,
  Repeat,
  Clock,
} from 'lucide-react';
import { API_BASE_URL, getAuthHeaders } from '../config/api';
import { useNotifications } from '../context/NotificationContext';

const CATEGORIES = ['Focus', 'Work', 'Study', 'Health', 'Personal', 'Other'];
const REMIND_PRESETS = [
  { label: 'At time', value: 0 },
  { label: '5 min', value: 5 },
  { label: '10 min', value: 10 },
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '1 hr', value: 60 },
];

const formatDateKey = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatDisplayDate = (dateObj) => {
  const d = String(dateObj.getDate()).padStart(2, '0');
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  return `${d}-${m}-${dateObj.getFullYear()}`;
};

const formatHourAMPM = (h) => {
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:00 ${suffix}`;
};

const formatTime12 = (hhmm) => {
  if (!hhmm) return '—';
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
};

const formatTimeRange12 = (startHHMM, durationMinutes) => {
  if (!startHHMM) return '';
  const [h, m] = startHHMM.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return startHHMM;
  const endTotal = h * 60 + m + (Number(durationMinutes) || 30);
  const eh = Math.floor(endTotal / 60) % 24;
  const em = endTotal % 60;
  return `${formatTime12(startHHMM)} – ${formatTime12(`${eh}:${em}`)}`;
};

const to12HrParts = (hhmm = '09:00') => {
  const [h, m] = hhmm.split(':').map(Number);
  const safeH = Number.isNaN(h) ? 9 : h;
  const safeM = Number.isNaN(m) ? 0 : m;
  return {
    hour12: safeH % 12 || 12,
    minute: String(safeM).padStart(2, '0'),
    period: safeH >= 12 ? 'PM' : 'AM',
  };
};

const to24HrString = (hour12, minute, period) => {
  let h = Number(hour12) || 12;
  if (period === 'PM' && h < 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  const m = Math.min(59, Math.max(0, Number(minute) || 0));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const formatRemindLabel = (mins) => {
  if (mins === 0) return 'At start';
  if (mins === 60) return '1h before';
  if (mins > 60 && mins % 60 === 0) return `${mins / 60}h before`;
  return `${mins}m before`;
};

const getDailyStreak = (completedDates = []) => {
  const set = new Set(completedDates);
  const d = new Date();
  let streak = 0;
  // Count consecutive days ending today (or yesterday if today isn't done yet)
  if (!set.has(formatDateKey(d))) {
    d.setDate(d.getDate() - 1);
  }
  while (set.has(formatDateKey(d))) {
    streak += 1;
    d.setDate(d.getDate() - 1);
  }
  return streak;
};

const toMinutes = (hhmm) => {
  const [h, m] = (hhmm || '00:00').split(':').map(Number);
  return (Number.isNaN(h) ? 0 : h) * 60 + (Number.isNaN(m) ? 0 : m);
};

const createEmptyForm = (defaultSchedule = 'Today', defaultDate = formatDateKey(new Date()), defaultTime = '09:00') => {
  const parts = to12HrParts(defaultTime);
  return {
    title: '',
    description: '',
    category: 'Work',
    priority: 'Medium',
    scheduleType: defaultSchedule,
    scheduledDate: defaultDate,
    dayOfMonth: Number(defaultDate.split('-')[2]) || new Date().getDate(),
    hour12: parts.hour12,
    minute: parts.minute,
    period: parts.period,
    durationMinutes: 60,
    remindBeforeMinutes: 15,
    notificationsEnabled: true,
  };
};

const Routine = () => {
  const { permission, requestPermission, checkRoutineAlerts } = useNotifications();
  const [routines, setRoutines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [viewMode, setViewMode] = useState('list');
  const [filterTab, setFilterTab] = useState('all');
  const [rangeMode, setRangeMode] = useState('week');
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(() => createEmptyForm());
  const [saving, setSaving] = useState(false);

  const todayObj = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => formatDateKey(todayObj), [todayObj]);
  const tomorrowKey = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return formatDateKey(d);
  }, []);
  const nowMinutes = todayObj.getHours() * 60 + todayObj.getMinutes();

  const fetchRoutines = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch(`${API_BASE_URL}/routines`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to load routines');
      setRoutines(await res.json());
    } catch (err) {
      setError(err.message || 'Could not load routines');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoutines();
    const onUpdate = () => fetchRoutines();
    window.addEventListener('studyhub:data-updated', onUpdate);
    return () => window.removeEventListener('studyhub:data-updated', onUpdate);
  }, [fetchRoutines]);

  const notify = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 3000);
  };

  const hours = useMemo(() => Array.from({ length: 24 }, (_, h) => h), []);

  const visibleDates = useMemo(() => {
    const dates = [];
    if (rangeMode === 'week') {
      const start = new Date(anchorDate);
      const day = start.getDay();
      const diff = day === 0 ? -6 : 1 - day;
      start.setDate(start.getDate() + diff);
      for (let i = 0; i < 7; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        dates.push(d);
      }
    } else {
      const year = anchorDate.getFullYear();
      const month = anchorDate.getMonth();
      const count = new Date(year, month + 1, 0).getDate();
      for (let i = 1; i <= count; i++) dates.push(new Date(year, month, i));
    }
    return dates;
  }, [anchorDate, rangeMode]);

  const appliesToDate = useCallback((r, dateObj, dateKey) => {
    if (r.scheduleType === 'Daily') return true;
    if (r.scheduleType === 'Monthly') return Number(r.dayOfMonth) === dateObj.getDate();
    return r.scheduledDate === dateKey;
  }, []);

  const getSlotStatus = useCallback(
    (r, dateKey) => {
      if (r.completedDates?.includes(dateKey)) return 'completed';
      if (dateKey < todayKey) return 'missed';
      if (dateKey === todayKey && toMinutes(r.time) + (r.durationMinutes || 30) < nowMinutes) return 'missed';
      return 'upcoming';
    },
    [todayKey, nowMinutes]
  );

  const filteredList = useMemo(() => {
    const sorted = [...routines].sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
    if (filterTab === 'today') return sorted.filter((r) => appliesToDate(r, todayObj, todayKey));
    if (filterTab === 'tomorrow') {
      const tmr = new Date();
      tmr.setDate(tmr.getDate() + 1);
      return sorted.filter((r) => appliesToDate(r, tmr, tomorrowKey));
    }
    if (filterTab === 'daily') return sorted.filter((r) => r.scheduleType === 'Daily');
    if (filterTab === 'monthly') return sorted.filter((r) => r.scheduleType === 'Monthly' || r.scheduleType === 'Date');
    return sorted;
  }, [routines, filterTab, appliesToDate, todayObj, todayKey, tomorrowKey]);

  const todayRoutines = useMemo(
    () => routines.filter((r) => appliesToDate(r, todayObj, todayKey)),
    [routines, appliesToDate, todayObj, todayKey]
  );
  const doneToday = todayRoutines.filter((r) => r.completedDates?.includes(todayKey)).length;
  const pctToday = todayRoutines.length > 0 ? Math.round((doneToday / todayRoutines.length) * 100) : 0;

  const shiftRange = (dir) => {
    const next = new Date(anchorDate);
    if (rangeMode === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setMonth(next.getMonth() + dir);
    setAnchorDate(next);
  };

  const openCreateModal = (dateKey = todayKey, time24 = '09:00', scheduleType = 'Today') => {
    setEditing(null);
    setForm(createEmptyForm(scheduleType, dateKey, time24));
    setError('');
    setShowModal(true);
  };

  const openEditModal = (r) => {
    const parts = to12HrParts(r.time || '09:00');
    setEditing(r);
    setForm({
      title: r.title,
      description: r.description || '',
      category: r.category || 'Work',
      priority: r.priority || 'Medium',
      scheduleType: r.scheduleType || 'Daily',
      scheduledDate: r.scheduledDate || todayKey,
      dayOfMonth: r.dayOfMonth || todayObj.getDate(),
      hour12: parts.hour12,
      minute: parts.minute,
      period: parts.period,
      durationMinutes: r.durationMinutes || 60,
      remindBeforeMinutes: r.remindBeforeMinutes ?? 15,
      notificationsEnabled: r.notificationsEnabled ?? true,
    });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (form.notificationsEnabled && permission === 'default') {
        await requestPermission();
      }
      const time24 = to24HrString(form.hour12, form.minute, form.period);
      const payload = {
        title: form.title,
        description: form.description,
        category: form.category === 'Focus' ? 'Study' : form.category,
        priority: form.priority,
        scheduleType: form.scheduleType,
        scheduledDate:
          form.scheduleType === 'Today'
            ? todayKey
            : form.scheduleType === 'Tomorrow'
            ? tomorrowKey
            : form.scheduleType === 'Date'
            ? form.scheduledDate
            : '',
        dayOfMonth: form.scheduleType === 'Monthly' ? Number(form.dayOfMonth) || 1 : null,
        time: time24,
        durationMinutes: Number(form.durationMinutes) || 60,
        remindBeforeMinutes: Math.max(0, Number(form.remindBeforeMinutes) || 0),
        notificationsEnabled: form.notificationsEnabled,
      };

      const url = editing ? `${API_BASE_URL}/routines/${editing._id}` : `${API_BASE_URL}/routines`;
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Failed to save routine');
      }

      setShowModal(false);
      setEditing(null);
      notify(editing ? 'Routine updated' : 'Routine added');
      await fetchRoutines();
      checkRoutineAlerts();
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (routine, dateKey = todayKey) => {
    try {
      const res = await fetch(`${API_BASE_URL}/routines/${routine._id}/toggle`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ date: dateKey }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      await fetchRoutines();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`${API_BASE_URL}/routines/${deleteTarget._id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to delete routine');
      setDeleteTarget(null);
      notify('Routine deleted');
      await fetchRoutines();
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    }
  };

  const rangeLabel =
    rangeMode === 'week'
      ? `${formatDisplayDate(visibleDates[0])} – ${formatDisplayDate(visibleDates[visibleDates.length - 1])}`
      : anchorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const refDateKey = filterTab === 'tomorrow' ? tomorrowKey : todayKey;

  return (
    <div className="space-y-6">
      {/* Calm Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
            Daily routine
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {doneToday} of {todayRoutines.length} completed today ({pctToday}%)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-gray-200 dark:border-[#262a33] bg-white dark:bg-[#14171c] p-0.5">
            <button
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'list'
                  ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'grid'
                  ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              24h Grid
            </button>
          </div>

          <button
            onClick={() => openCreateModal(todayKey, '09:00', 'Today')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25 hover:scale-[1.02] transition-all"
          >
            <Plus className="w-4 h-4" />
            Add routine
          </button>
        </div>
      </div>

      {/* Subtle Progress Bar */}
      {todayRoutines.length > 0 && (
        <div className="w-full h-1.5 rounded-full bg-gray-200 dark:bg-[#232833] overflow-hidden">
          <div
            className="h-full bg-blue-600 rounded-full transition-all duration-300"
            style={{ width: `${pctToday}%` }}
          />
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-sm">
          {success}
        </div>
      )}

      {loading ? (
        <div className="bg-white dark:bg-[#14171c] rounded-xl border border-gray-200 dark:border-[#262a33] py-16 text-center">
          <div className="animate-spin rounded-full h-7 w-7 border-2 border-gray-300 border-t-gray-900 dark:border-gray-700 dark:border-t-white mx-auto" />
        </div>
      ) : viewMode === 'list' ? (
        <div className="space-y-4">
          {/* Simple Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {[
              { key: 'all', label: 'All' },
              { key: 'today', label: 'Today' },
              { key: 'tomorrow', label: 'Tomorrow' },
              { key: 'daily', label: 'Daily' },
              { key: 'monthly', label: 'Monthly' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilterTab(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-colors ${
                  filterTab === tab.key
                    ? 'bg-gray-200/80 text-gray-900 dark:bg-[#232833] dark:text-white'
                    : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredList.length === 0 ? (
            <div className="bg-white dark:bg-[#14171c] rounded-xl border border-gray-200 dark:border-[#262a33] py-14 px-6 text-center">
              <Clock className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-gray-900 dark:text-white">No routines scheduled</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 mb-4">
                Add one manually or ask the assistant in the bottom-right corner.
              </p>
              <button
                onClick={() => openCreateModal(todayKey, '09:00', filterTab === 'tomorrow' ? 'Tomorrow' : 'Today')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-gray-900 dark:bg-white text-white dark:text-gray-900"
              >
                <Plus className="w-3.5 h-3.5" /> Add routine
              </button>
            </div>
          ) : (
            <div className="glass-card rounded-2xl divide-y divide-gray-100 dark:divide-white/10 overflow-hidden">
              {filteredList.map((r) => {
                const isDone = r.completedDates?.includes(refDateKey);
                const streak = r.scheduleType === 'Daily' ? getDailyStreak(r.completedDates) : 0;
                return (
                  <div
                    key={r._id}
                    className="px-4 sm:px-5 py-3.5 flex items-center gap-3.5 hover:bg-gray-50/70 dark:hover:bg-[#1a1e26] transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(isDone)}
                      onChange={() => handleToggle(r, refDateKey)}
                      className="w-4 h-4 rounded accent-blue-600 cursor-pointer shrink-0"
                      aria-label={`Mark ${r.title} completed`}
                    />

                    <div className="w-20 sm:w-24 shrink-0">
                      <p className="text-[13px] font-medium text-gray-900 dark:text-white tabular-nums">
                        {formatTime12(r.time)}
                      </p>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500">{r.durationMinutes} min</p>
                    </div>

                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-[14px] font-medium truncate ${
                          isDone ? 'line-through text-gray-400 dark:text-gray-500' : 'text-gray-900 dark:text-gray-100'
                        }`}
                      >
                        {r.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Repeat className="w-3 h-3" />
                          {r.scheduleType === 'Monthly'
                            ? `Day ${r.dayOfMonth} monthly`
                            : r.scheduleType === 'Date'
                            ? r.scheduledDate
                            : r.scheduleType}
                        </span>
                        {r.notificationsEnabled ? (
                          <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                            <Bell className="w-3 h-3" />
                            {formatRemindLabel(r.remindBeforeMinutes)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <BellOff className="w-3 h-3" /> Muted
                          </span>
                        )}
                        {streak > 0 && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 font-semibold">
                            {streak}d streak
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        onClick={() => openEditModal(r)}
                        className="p-2 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#232833]"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(r)}
                        className="p-2 rounded-md text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Clean 24-Hour AM/PM Matrix Grid */
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-[#262a33] flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                onClick={() => shiftRange(-1)}
                className="p-1.5 rounded-md border border-gray-200 dark:border-[#262a33] hover:bg-gray-50 dark:hover:bg-[#1f242e]"
              >
                <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-300" />
              </button>
              <span className="px-2.5 text-xs font-medium text-gray-700 dark:text-gray-200 tabular-nums">
                {rangeLabel}
              </span>
              <button
                onClick={() => shiftRange(1)}
                className="p-1.5 rounded-md border border-gray-200 dark:border-[#262a33] hover:bg-gray-50 dark:hover:bg-[#1f242e]"
              >
                <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-300" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setAnchorDate(new Date())}
                className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-gray-200 dark:border-[#262a33] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#1f242e]"
              >
                Today
              </button>
              <div className="inline-flex rounded-md border border-gray-200 dark:border-[#262a33] p-0.5 text-xs">
                <button
                  onClick={() => setRangeMode('week')}
                  className={`px-2.5 py-1 rounded ${
                    rangeMode === 'week'
                      ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900 font-medium'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  Week
                </button>
                <button
                  onClick={() => setRangeMode('month')}
                  className={`px-2.5 py-1 rounded ${
                    rangeMode === 'month'
                      ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900 font-medium'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  Month
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-[#262a33] bg-gray-50 dark:bg-[#111419]">
                  <th className="sticky left-0 z-10 bg-gray-50 dark:bg-[#111419] text-left text-[11px] font-medium text-gray-500 dark:text-gray-400 px-3.5 py-3 min-w-[120px] border-r border-gray-200 dark:border-[#262a33]">
                    Date
                  </th>
                  {hours.map((h) => (
                    <th
                      key={h}
                      className="text-center text-[11px] font-medium text-gray-500 dark:text-gray-400 px-2 py-3 min-w-[124px] whitespace-nowrap tabular-nums"
                    >
                      {formatHourAMPM(h)}
                    </th>
                  ))}
                  <th className="sticky right-0 z-10 bg-gray-50 dark:bg-[#111419] text-center text-[11px] font-medium text-gray-500 dark:text-gray-400 px-3 py-3 min-w-[74px] border-l border-gray-200 dark:border-[#262a33]">
                    Done
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#262a33]">
                {visibleDates.map((dateObj) => {
                  const dateKey = formatDateKey(dateObj);
                  const isToday = dateKey === todayKey;
                  const dayRoutines = routines.filter((r) => appliesToDate(r, dateObj, dateKey));
                  const doneCount = dayRoutines.filter((r) => r.completedDates?.includes(dateKey)).length;

                  return (
                    <tr key={dateKey} className={isToday ? 'bg-blue-50/40 dark:bg-blue-950/10' : ''}>
                      <td
                        className={`sticky left-0 z-10 px-3.5 py-3 border-r border-gray-200 dark:border-[#262a33] ${
                          isToday ? 'bg-blue-50 dark:bg-[#161e2e]' : 'bg-white dark:bg-[#14171c]'
                        }`}
                      >
                        <p className="text-xs font-medium text-gray-900 dark:text-white tabular-nums whitespace-nowrap">
                          {formatDisplayDate(dateObj)}
                        </p>
                        <p className="text-[11px] text-gray-400 dark:text-gray-500">
                          {dateObj.toLocaleDateString('en-US', { weekday: 'short' })}
                          {isToday && <span className="ml-1 text-blue-600 dark:text-blue-400 font-medium">Today</span>}
                        </p>
                      </td>

                      {hours.map((h) => {
                        const slotItems = dayRoutines.filter(
                          (r) => parseInt((r.time || '09:00').split(':')[0], 10) === h
                        );
                        return (
                          <td key={h} className="px-1.5 py-2 align-top group">
                            {slotItems.length === 0 ? (
                              <button
                                onClick={() =>
                                  openCreateModal(
                                    dateKey,
                                    `${String(h).padStart(2, '0')}:00`,
                                    dateKey === todayKey ? 'Today' : 'Date'
                                  )
                                }
                                className="w-full h-12 rounded-lg border border-dashed border-transparent group-hover:border-gray-300 dark:group-hover:border-[#374151] flex items-center justify-center text-gray-400 transition-colors"
                                title={`Add at ${formatHourAMPM(h)}`}
                              >
                                <Plus className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100" />
                              </button>
                            ) : (
                              <div className="space-y-1.5">
                                {slotItems.map((r) => {
                                  const st = getSlotStatus(r, dateKey);
                                  const isDone = st === 'completed';
                                  return (
                                    <div
                                      key={r._id}
                                      className={`rounded-lg border p-2 transition-colors ${
                                        isDone
                                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-900 dark:text-emerald-300'
                                          : st === 'missed'
                                          ? 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/30 dark:border-red-900 dark:text-red-300'
                                          : 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/30 dark:border-blue-900 dark:text-blue-300'
                                      }`}
                                    >
                                      <div className="flex items-start gap-1.5">
                                        <input
                                          type="checkbox"
                                          checked={isDone}
                                          onChange={() => handleToggle(r, dateKey)}
                                          className="mt-0.5 w-3.5 h-3.5 accent-emerald-600 cursor-pointer shrink-0"
                                          aria-label={`Mark ${r.title} done`}
                                        />
                                        <button
                                          onClick={() => openEditModal(r)}
                                          className="flex-1 min-w-0 text-left"
                                        >
                                          <p className={`text-[11px] font-medium truncate ${isDone ? 'line-through opacity-75' : ''}`}>
                                            {r.title}
                                          </p>
                                          <p className="text-[9px] opacity-75 whitespace-nowrap tabular-nums">
                                            {formatTimeRange12(r.time, r.durationMinutes)}
                                          </p>
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                        );
                      })}

                      <td
                        className={`sticky right-0 z-10 px-3 py-3 text-center border-l border-gray-200 dark:border-[#262a33] text-xs font-medium tabular-nums ${
                          isToday ? 'bg-blue-50 dark:bg-[#161e2e]' : 'bg-white dark:bg-[#14171c]'
                        }`}
                      >
                        {dayRoutines.length > 0 ? `${doneCount}/${dayRoutines.length}` : <span className="text-gray-300 dark:text-gray-600">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Clean Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/45 backdrop-blur-[1px]" onClick={() => setShowModal(false)} />
          <div className="relative bg-white dark:bg-[#14171c] rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-[#262a33]">
            <div className="flex justify-between items-center px-5 py-4 border-b border-gray-200 dark:border-[#262a33]">
              <h2 className="text-[15px] font-semibold text-gray-900 dark:text-white">
                {editing ? 'Edit routine' : 'New routine'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-md text-gray-400 hover:bg-gray-100 dark:hover:bg-[#1f242e]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">{error}</div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Morning run or team standup"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-[#303642] rounded-lg text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Schedule</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {['Today', 'Tomorrow', 'Daily', 'Monthly', 'Date'].map((type) => (
                    <button
                      type="button"
                      key={type}
                      onClick={() => setForm({ ...form, scheduleType: type })}
                      className={`py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                        form.scheduleType === type
                          ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900 dark:border-white'
                          : 'border-gray-200 dark:border-[#262a33] text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#1f242e]'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {form.scheduleType === 'Date' && (
                <input
                  type="date"
                  required
                  value={form.scheduledDate}
                  onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-[#303642] rounded-lg text-sm outline-none"
                />
              )}

              {form.scheduleType === 'Monthly' && (
                <input
                  type="number"
                  min="1"
                  max="31"
                  required
                  placeholder="Day of month (1-31)"
                  value={form.dayOfMonth}
                  onChange={(e) => setForm({ ...form, dayOfMonth: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-[#303642] rounded-lg text-sm outline-none"
                />
              )}

              {/* Time AM/PM */}
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Time (AM / PM)</label>
                <div className="grid grid-cols-4 gap-2">
                  <select
                    value={form.hour12}
                    onChange={(e) => setForm({ ...form, hour12: Number(e.target.value) })}
                    className="px-2.5 py-2 border border-gray-300 dark:border-[#303642] rounded-lg text-sm bg-white dark:bg-[#1a1e26] outline-none"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                  <select
                    value={form.minute}
                    onChange={(e) => setForm({ ...form, minute: e.target.value })}
                    className="px-2.5 py-2 border border-gray-300 dark:border-[#303642] rounded-lg text-sm bg-white dark:bg-[#1a1e26] outline-none"
                  >
                    {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map((m) => (
                      <option key={m} value={m}>:{m}</option>
                    ))}
                  </select>
                  <div className="col-span-2 grid grid-cols-2 rounded-lg border border-gray-300 dark:border-[#303642] overflow-hidden">
                    {['AM', 'PM'].map((p) => (
                      <button
                        type="button"
                        key={p}
                        onClick={() => setForm({ ...form, period: p })}
                        className={`text-xs font-semibold transition-colors ${
                          form.period === p
                            ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900'
                            : 'bg-white dark:bg-[#1a1e26] text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Duration (min)</label>
                  <input
                    type="number"
                    min="5"
                    max="720"
                    value={form.durationMinutes}
                    onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-[#303642] rounded-lg text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-[#303642] rounded-lg text-sm bg-white dark:bg-[#1a1e26] outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-gray-50 dark:bg-[#1a1e26] border border-gray-200 dark:border-[#262a33] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-200 inline-flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5" /> Reminder alert
                  </span>
                  <input
                    type="checkbox"
                    checked={form.notificationsEnabled}
                    onChange={(e) => setForm({ ...form, notificationsEnabled: e.target.checked })}
                    className="w-4 h-4 accent-blue-600"
                  />
                </div>
                {form.notificationsEnabled && (
                  <div className="flex flex-wrap gap-1.5">
                    {REMIND_PRESETS.map((p) => (
                      <button
                        type="button"
                        key={p.value}
                        onClick={() => setForm({ ...form, remindBeforeMinutes: p.value })}
                        className={`px-2 py-1 rounded text-[11px] font-medium border ${
                          Number(form.remindBeforeMinutes) === p.value
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white dark:bg-[#14171c] text-gray-600 dark:text-gray-300 border-gray-200 dark:border-[#262a33]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                {editing && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setDeleteTarget(editing);
                    }}
                    className="mr-auto text-xs font-medium text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-2 rounded-lg border border-gray-200 dark:border-[#262a33] text-xs font-medium text-gray-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-medium disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Save changes' : 'Add routine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/45" onClick={() => setDeleteTarget(null)} />
          <div className="relative bg-white dark:bg-[#14171c] rounded-xl shadow-xl w-full max-w-sm p-5 border border-gray-200 dark:border-[#262a33]">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Delete &ldquo;{deleteTarget.title}&rdquo;?
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 mb-4">
                  This will remove it from your schedule.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setDeleteTarget(null)}
                    className="px-3 py-1.5 text-xs font-medium border border-gray-200 dark:border-[#262a33] rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    className="px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded-lg"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Routine;

import React, { useState, useEffect } from 'react';
import { Bell, BellRing, CheckCircle2, Clock, Target, Wallet, Info, ShieldAlert } from 'lucide-react';
import { API_BASE_URL, getAuthHeaders } from '../config/api';
import { useNotifications } from '../context/NotificationContext';

const typeMeta = {
  'Task Due': { icon: Clock, style: 'bg-violet-50 text-violet-600' },
  'Goal Deadline': { icon: Target, style: 'bg-blue-50 text-blue-600' },
  'Expense Alert': { icon: Wallet, style: 'bg-emerald-50 text-emerald-600' },
  System: { icon: Info, style: 'bg-slate-100 text-slate-600' },
};

const Notifications = () => {
  const { isSupported, permission, requestPermission, sendTestNotification, refreshUnreadCount } =
    useNotifications();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await fetch(`${API_BASE_URL}/notifications`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error('Failed to load notifications');
        setNotifications(await res.json());
      } catch (err) {
        setError(err.message || 'Failed to load notifications');
      } finally {
        setLoading(false);
      }
    };
    fetchNotifications();
  }, []);

  const markAsRead = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/notifications/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to mark notification as read');
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
      refreshUnreadCount();
    } catch (err) {
      setError(err.message || 'Failed to update notification');
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    if (filter === 'read') return n.read;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-900 p-6 sm:p-7 text-white shadow-lg">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Notifications</h2>
          <p className="text-slate-300 text-sm mt-1">
            Stay up to date with due routines, deadlines, and account alerts.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 px-4 py-2 rounded-xl text-sm font-semibold w-fit">
          <Bell className="w-4 h-4 text-blue-300" />
          {unreadCount} Unread
        </div>
      </div>

      {/* Browser Push Alerts Setting Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              permission === 'granted'
                ? 'bg-emerald-50 text-emerald-600'
                : permission === 'denied'
                ? 'bg-rose-50 text-rose-600'
                : 'bg-blue-50 text-blue-600'
            }`}
          >
            {permission === 'denied' ? <ShieldAlert className="w-5 h-5" /> : <BellRing className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Browser Popup Alerts:{' '}
              <span
                className={
                  permission === 'granted'
                    ? 'text-emerald-600'
                    : permission === 'denied'
                    ? 'text-rose-600'
                    : 'text-amber-600'
                }
              >
                {!isSupported
                  ? 'Not Supported'
                  : permission === 'granted'
                  ? 'Enabled'
                  : permission === 'denied'
                  ? 'Blocked in Browser'
                  : 'Not Enabled Yet'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {permission === 'granted'
                ? 'You will receive desktop/mobile alerts before your scheduled routines start.'
                : permission === 'denied'
                ? 'Allow notifications in your browser site settings (click the lock icon in the address bar).'
                : 'Allow permission to receive real popup alerts just like other web apps — 100% free.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          {isSupported && permission !== 'granted' && permission !== 'denied' && (
            <button
              onClick={requestPermission}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm transition"
            >
              Enable Alerts
            </button>
          )}
          <button
            onClick={sendTestNotification}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-4 py-2.5 rounded-xl transition"
          >
            Send Test Alert
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200/80 w-fit shadow-sm">
        {[
          { key: 'all', label: `All (${notifications.length})` },
          { key: 'unread', label: `Unread (${unreadCount})` },
          { key: 'read', label: `Read (${notifications.length - unreadCount})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
              filter === tab.key ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-2xl">{error}</div>
      )}

      {loading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200/80">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500 mx-auto" />
          <p className="mt-4 text-sm text-slate-500">Loading notifications...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white p-14 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">You&apos;re all caught up!</h3>
          <p className="text-sm text-slate-500">No notifications in this view right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => {
            const meta = typeMeta[n.type] || typeMeta.System;
            const Icon = meta.icon;
            return (
              <div
                key={n._id}
                onClick={() => !n.read && markAsRead(n._id)}
                className={`p-5 rounded-2xl border transition flex items-start gap-4 ${
                  n.read
                    ? 'bg-white border-slate-200/70'
                    : 'bg-blue-50/40 border-blue-200 shadow-sm cursor-pointer hover:bg-blue-50/70'
                }`}
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${meta.style}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {!n.read && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />}
                      <h3 className="font-bold text-slate-900 text-sm">{n.title}</h3>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
                        n.read ? 'bg-slate-100 text-slate-500' : 'bg-blue-600 text-white'
                      }`}
                    >
                      {n.read ? 'Read' : 'New'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                  <p className="text-[11px] text-slate-400 mt-2">
                    {n.type || 'System'}
                    {n.createdAt && ` · ${new Date(n.createdAt).toLocaleString()}`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notifications;

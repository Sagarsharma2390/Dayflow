import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  LayoutDashboard,
  CalendarClock,
  Target,
  CheckSquare,
  Calendar,
  Clock,
  Wallet,
  BarChart3,
  Activity,
  Bell,
  User,
  Sun,
  Moon,
  LogOut,
  CornerDownLeft,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';

const CommandPalette = ({ open, onClose }) => {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { logout } = useAuth();
  const { sendTestNotification } = useNotifications();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  const commands = useMemo(
    () => [
      { label: 'Dashboard', group: 'Navigate', icon: LayoutDashboard, run: () => navigate('/dashboard') },
      { label: 'Daily Routine', group: 'Navigate', icon: CalendarClock, run: () => navigate('/routine') },
      { label: 'Goals', group: 'Navigate', icon: Target, run: () => navigate('/goals') },
      { label: 'Tasks', group: 'Navigate', icon: CheckSquare, run: () => navigate('/tasks') },
      { label: 'Calendar & Holidays', group: 'Navigate', icon: Calendar, run: () => navigate('/calendar') },
      { label: 'Focus Timer', group: 'Navigate', icon: Clock, run: () => navigate('/study') },
      { label: 'Expenses', group: 'Navigate', icon: Wallet, run: () => navigate('/expenses') },
      { label: 'Results', group: 'Navigate', icon: BarChart3, run: () => navigate('/results') },
      { label: 'Analytics', group: 'Navigate', icon: Activity, run: () => navigate('/analytics') },
      { label: 'Notifications', group: 'Navigate', icon: Bell, run: () => navigate('/notifications') },
      { label: 'Profile Settings', group: 'Navigate', icon: User, run: () => navigate('/profile') },
      {
        label: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        group: 'Actions',
        icon: isDark ? Sun : Moon,
        run: () => toggleTheme(),
      },
      {
        label: 'Send Test Push Notification',
        group: 'Actions',
        icon: Bell,
        run: () => sendTestNotification(),
      },
      {
        label: 'Sign Out',
        group: 'Actions',
        icon: LogOut,
        run: () => {
          logout();
          navigate('/login');
        },
      },
    ],
    [isDark, navigate, toggleTheme, sendTestNotification, logout]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault();
        filtered[activeIdx].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIdx, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg glass-card rounded-2xl overflow-hidden shadow-2xl animate-fade-in">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200/70 dark:border-white/10">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to page or run an action..."
            className="flex-1 bg-transparent border-0 outline-none text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
          />
          <kbd className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-8">No matching commands</p>
          ) : (
            filtered.map((cmd, idx) => (
              <button
                key={cmd.label}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  cmd.run();
                  onClose();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                  idx === activeIdx
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <cmd.icon className="w-4 h-4 shrink-0" />
                <span className="flex-1 text-left font-medium">{cmd.label}</span>
                <span
                  className={`text-[10px] uppercase tracking-wider font-semibold ${
                    idx === activeIdx ? 'text-blue-100' : 'text-slate-400'
                  }`}
                >
                  {cmd.group}
                </span>
                {idx === activeIdx && <CornerDownLeft className="w-3.5 h-3.5 opacity-80" />}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;

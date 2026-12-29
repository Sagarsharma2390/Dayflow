import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';
import Scene3D from '../components/Scene3D';
import AIAssistant from '../components/AIAssistant';
import CommandPalette from '../components/CommandPalette';
import {
  LayoutDashboard,
  Target,
  CheckSquare,
  Calendar,
  CalendarClock,
  Clock,
  Wallet,
  BarChart3,
  Activity,
  Bell,
  User,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  Search,
} from 'lucide-react';

const navGroups = [
  {
    label: 'Overview',
    items: [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { name: 'Analytics', path: '/analytics', icon: Activity },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { name: 'Daily Routine', path: '/routine', icon: CalendarClock },
      { name: 'Goals', path: '/goals', icon: Target },
      { name: 'Tasks', path: '/tasks', icon: CheckSquare },
      { name: 'Calendar', path: '/calendar', icon: Calendar },
      { name: 'Focus Timer', path: '/study', icon: Clock },
      { name: 'Expenses', path: '/expenses', icon: Wallet },
      { name: 'Results', path: '/results', icon: BarChart3 },
    ],
  },
  {
    label: 'Account',
    items: [
      { name: 'Notifications', path: '/notifications', icon: Bell },
      { name: 'Profile', path: '/profile', icon: User },
    ],
  },
];

const allItems = navGroups.flatMap((g) => g.items);

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentItem = allItems.find((i) => location.pathname.startsWith(i.path));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-200/70 dark:border-white/10 shrink-0">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white font-extrabold text-lg shadow-lg shadow-blue-500/30 group-hover:scale-105 transition-transform duration-300">
            D
          </div>
          <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
            Day<span className="text-blue-600 dark:text-cyan-400">Flow</span>
          </span>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = location.pathname.startsWith(item.path);
                return (
                  <button
                    key={item.name}
                    onClick={() => {
                      navigate(item.path);
                      setMobileOpen(false);
                    }}
                    className={`flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25 translate-x-0.5'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.07]'
                    }`}
                  >
                    <item.icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-white' : ''}`} />
                    <span className="truncate flex-1 text-left">{item.name}</span>
                    {item.path === '/notifications' && unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white min-w-[20px] text-center">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom User Card + Sign Out */}
      <div className="p-3 border-t border-slate-200/70 dark:border-white/10 shrink-0 space-y-2">
        <button
          onClick={() => {
            navigate('/profile');
            setMobileOpen(false);
          }}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl bg-slate-100/70 hover:bg-slate-200/60 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] transition text-left"
        >
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{user?.name || 'Account'}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user?.email || ''}</p>
          </div>
        </button>
        <button
          onClick={handleLogout}
          className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/20 transition"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex relative">
      {/* Interactive 3D Ambient Environment (Light & Dark!) */}
      <Scene3D />

      {/* Desktop Glass Sidebar */}
      <aside className="hidden lg:block w-64 fixed inset-y-0 left-0 z-30 glass-card border-r border-slate-200/70 dark:border-white/10">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 max-w-[82vw] glass-card shadow-2xl z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Sticky Frosted Glass Topbar */}
        <header className="sticky top-0 z-20 h-16 glass-card rounded-none border-x-0 border-t-0 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              {currentItem && (
                <div className="hidden sm:flex w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-cyan-400 items-center justify-center shrink-0">
                  <currentItem.icon className="w-4 h-4" />
                </div>
              )}
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {currentItem?.name || 'DayFlow'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setCmdOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-white/10 hover:bg-slate-200/70 dark:hover:bg-white/15 text-xs text-slate-500 dark:text-slate-300 transition"
              title="Quick jump (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Quick jump</span>
              <kbd className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400">
                Ctrl K
              </kbd>
            </button>
            <button
              onClick={() => setCmdOpen(true)}
              className="sm:hidden p-2 rounded-xl text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition"
              aria-label="Search commands"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-all duration-200"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-[18px] h-[18px] text-amber-400" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            <button
              onClick={() => navigate('/notifications')}
              className="relative p-2 rounded-xl text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition"
              title="Notifications"
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Smooth Page Transition Wrapper */}
        <main key={location.pathname} className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-7 animate-fade-in">
          {children}
        </main>
      </div>

      {/* Floating 3D AI Assistant */}
      <AIAssistant />

      {/* Ctrl+K Command Palette */}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
};

export default Layout;

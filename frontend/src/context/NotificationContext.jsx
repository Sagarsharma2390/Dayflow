import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Bell, X, Check } from 'lucide-react';
import { API_BASE_URL, getAuthHeaders } from '../config/api';
import { useAuth } from './AuthContext';

const NotificationContext = createContext();

const getLocalDateKey = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const urlBase64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const isSupported = typeof window !== 'undefined' && 'Notification' in window;
  const [permission, setPermission] = useState(isSupported ? Notification.permission : 'unsupported');
  const [unreadCount, setUnreadCount] = useState(0);
  const [bannerDismissed, setBannerDismissed] = useState(() => {
    try {
      return localStorage.getItem('notif_banner_dismissed') === 'true';
    } catch {
      return false;
    }
  });
  const [toast, setToast] = useState(null);
  const swRegRef = useRef(null);

  // Register Service Worker once (works on localhost and Vercel HTTPS)
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          swRegRef.current = reg;
        })
        .catch(() => {
          // Silently fall back to standard Notification API
        });
    }
  }, []);

  const showToast = useCallback((title, message) => {
    setToast({ title, message });
    setTimeout(() => setToast(null), 6000);
  }, []);

  const showBrowserNotification = useCallback(
    async (title, body, url = '/routine') => {
      // Always show in-app toast so user gets feedback even if OS banner is hidden
      showToast(title, body);

      if (!isSupported || Notification.permission !== 'granted') return;

      const options = {
        body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: `${title}-${Date.now()}`,
        data: { url },
      };

      try {
        const reg = swRegRef.current || (await navigator.serviceWorker?.getRegistration?.());
        if (reg && reg.showNotification) {
          await reg.showNotification(title, options);
        } else {
          const n = new Notification(title, options);
          n.onclick = () => {
            window.focus();
            window.location.href = url;
          };
        }
      } catch {
        // Ignore browser restriction errors
      }
    },
    [isSupported, showToast]
  );

  const subscribeToPush = useCallback(async () => {
    if (!user || !isSupported || Notification.permission !== 'granted') return false;
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return false;

    try {
      const reg = swRegRef.current || (await navigator.serviceWorker.ready);
      const keyRes = await fetch(`${API_BASE_URL}/notifications/vapid-public-key`, {
        headers: getAuthHeaders(),
      });
      if (!keyRes.ok) return false;
      const { publicKey } = await keyRes.json();
      if (!publicKey) return false;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      await fetch(`${API_BASE_URL}/notifications/subscribe`, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({
          subscription: sub.toJSON(),
          timezoneOffsetMinutes: new Date().getTimezoneOffset(),
        }),
      });
      return true;
    } catch {
      return false;
    }
  }, [user, isSupported]);

  // Automatically sync push subscription when logged in with granted permission
  useEffect(() => {
    if (user && permission === 'granted') {
      subscribeToPush();
    }
  }, [user, permission, subscribeToPush]);

  const requestPermission = useCallback(async () => {
    if (!isSupported) return 'unsupported';
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        setBannerDismissed(true);
        try {
          localStorage.setItem('notif_banner_dismissed', 'true');
        } catch {
          // ignore
        }
        await subscribeToPush();
        await showBrowserNotification(
          'Notifications Enabled!',
          'You will now receive home-screen alerts before your scheduled routines and tasks.',
          '/routine'
        );
      }
      return result;
    } catch {
      return permission;
    }
  }, [isSupported, permission, showBrowserNotification, subscribeToPush]);

  const dismissBanner = useCallback(() => {
    setBannerDismissed(true);
    try {
      localStorage.setItem('notif_banner_dismissed', 'true');
    } catch {
      // ignore
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/notifications`, { headers: getAuthHeaders() });
      if (res.ok) {
        const list = await res.json();
        setUnreadCount(list.filter((n) => !n.read).length);
      }
    } catch {
      // ignore offline
    }
  }, [user]);

  const checkRoutineAlerts = useCallback(async () => {
    if (!user) return;
    try {
      const now = new Date();
      const dateKey = getLocalDateKey(now);
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      const res = await fetch(`${API_BASE_URL}/routines/check-alerts`, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ dateKey, currentMinutes }),
      });

      if (!res.ok) return;
      const { triggered = [] } = await res.json();

      if (triggered.length > 0) {
        for (const alert of triggered) {
          await showBrowserNotification(`Reminder: ${alert.title}`, alert.message, '/routine');
        }
        await refreshUnreadCount();
      }
    } catch {
      // ignore network errors
    }
  }, [user, showBrowserNotification, refreshUnreadCount]);

  // Poll unread count & due routine alerts every 30 seconds while signed in
  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return undefined;
    }
    refreshUnreadCount();
    checkRoutineAlerts();

    const interval = setInterval(() => {
      checkRoutineAlerts();
    }, 30000);

    return () => clearInterval(interval);
  }, [user, refreshUnreadCount, checkRoutineAlerts]);

  const sendTestNotification = useCallback(async () => {
    if (!isSupported) {
      showToast('Browser Alerts Unsupported', 'Your browser does not support desktop notifications.');
      return;
    }
    if (Notification.permission !== 'granted') {
      const res = await requestPermission();
      if (res !== 'granted') return;
    }
    const subscribed = await subscribeToPush();
    if (subscribed) {
      try {
        const pushRes = await fetch(`${API_BASE_URL}/notifications/test-push`, {
          method: 'POST',
          headers: getAuthHeaders(),
        });
        if (pushRes.ok) {
          const result = await pushRes.json();
          if (result.sent > 0) {
            showToast('Push Alert Sent!', 'Check your device notification bar / home screen.');
            return;
          }
        }
      } catch {
        // Fall back to direct local notification
      }
    }
    await showBrowserNotification(
      'Routine Reminder (Test)',
      'This is how your scheduled routine alerts will pop up before start time!',
      '/routine'
    );
  }, [isSupported, requestPermission, subscribeToPush, showBrowserNotification, showToast]);

  const showPromptBanner = user && isSupported && permission === 'default' && !bannerDismissed;

  return (
    <NotificationContext.Provider
      value={{
        isSupported,
        permission,
        unreadCount,
        requestPermission,
        refreshUnreadCount,
        showBrowserNotification,
        sendTestNotification,
        checkRoutineAlerts,
      }}
    >
      {children}

      {/* Website-style Notification Permission Prompt */}
      {showPromptBanner && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 animate-fade-in">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <Bell className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900">Enable Notifications?</h4>
                <button
                  onClick={dismissBanner}
                  className="text-slate-400 hover:text-slate-600 p-0.5 rounded"
                  aria-label="Dismiss"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Get timely popup alerts before your daily routines, classes, and study tasks start.
              </p>
              <div className="flex items-center gap-2 mt-3">
                <button
                  onClick={requestPermission}
                  className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition shadow-sm"
                >
                  <Check className="w-3.5 h-3.5" /> Allow
                </button>
                <button
                  onClick={dismissBanner}
                  className="text-xs font-semibold text-slate-600 hover:bg-slate-100 px-3 py-2 rounded-lg transition"
                >
                  Not now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* In-app Alert Toast */}
      {toast && (
        <div className="fixed top-20 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 p-4 animate-fade-in">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-300 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{toast.title}</p>
              <p className="text-xs text-slate-300 mt-0.5">{toast.message}</p>
            </div>
            <button
              onClick={() => setToast(null)}
              className="text-slate-400 hover:text-white p-0.5"
              aria-label="Close alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);

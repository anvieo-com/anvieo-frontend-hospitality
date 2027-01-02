'use client';

import React, { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { dataApi as api } from '@/lib/dataApi';
import { cookieHelper } from '@/lib/cookieHelper';
import { openBackendWs } from '@/lib/wsUrl';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  module_id?: string;
  module_name?: string;
  type?: string;
  link?: string;
  is_read: boolean;
  created_at: string;
  source?: string;
  action?: string;
  status?: string;
  menu_name?: string;
}

interface PendingCount {
  leave: number;
  permission: number;
  overtime: number;
  dinas: number;
  mutasi: number;
  total: number;
}

interface ServicePendingCount {
  pendingPayment: number;
  pendingMR: number;
  pendingRetur: number;
  pendingRollback: number;
  pendingRO: number;
  pendingTeknisiRO: number;
  total: number;
}

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  pendingCount: PendingCount;
  servicePendingCount: ServicePendingCount;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refreshPendingCount: () => Promise<void>;
  refreshServicePendingCount: () => Promise<void>;
  /** Angka badge semua menu, {path menu: jumlah}; berubah lewat satu push `menu_badges`. */
  menuBadges: Record<string, number>;
  refreshMenuBadges: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingCount, setPendingCount] = useState<PendingCount>({
    leave: 0, permission: 0, overtime: 0, dinas: 0, mutasi: 0, total: 0
  });
  const [servicePendingCount, setServicePendingCount] = useState<ServicePendingCount>({
    pendingPayment: 0, pendingMR: 0, pendingRetur: 0, pendingRollback: 0, pendingRO: 0, pendingTeknisiRO: 0, total: 0
  });

  const [menuBadges, setMenuBadges] = useState<Record<string, number>>({});
  const [token, setToken] = useState<string | null>(null);

  const pathname = usePathname();

  // Token muncul setelah login dan hilang setelah logout, keduanya disertai pindah halaman.
  useEffect(() => setToken(cookieHelper.get('auth_token') || null), [pathname]);

  const refreshMenuBadges = useCallback(async () => {
    if (!cookieHelper.get('auth_token')) return;
    try {
      setMenuBadges(await api.get<Record<string, number>>('/notifications/menu-badges') || {});
    } catch {
      // Angka terakhir dipertahankan; push atau pemeriksaan berikutnya memperbaikinya.
    }
  }, []);

  useEffect(() => {
    const token = cookieHelper.get('auth_token');
    if (!token) return;

    fetchNotifications();
    refreshPendingCount();
    refreshServicePendingCount();

    // Polling setiap 60 detik (hanya saat tab aktif)
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshServicePendingCount();
        fetchNotifications();
      }
    }, 60000);

    // Refresh saat user kembali ke tab
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshServicePendingCount();
        fetchNotifications();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [pathname]);

  const fetchNotifications = useCallback(async () => {
    try {
      const data = await api.get<AppNotification[]>('/workspace/notifications');
      setNotifications(data || []);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  }, []);

  const refreshPendingCount = async () => {
    setPendingCount({ leave: 0, permission: 0, overtime: 0, dinas: 0, mutasi: 0, total: 0 });
  };

  const refreshServicePendingCount = async () => {
    setServicePendingCount({
      pendingPayment: 0,
      pendingMR: 0,
      pendingRetur: 0,
      pendingRollback: 0,
      pendingRO: 0,
      pendingTeknisiRO: 0,
      total: 0
    });
  };

  // Calculate total unread including service pending counts
  const totalUnread = unreadCount + servicePendingCount.total;

  // Satu koneksi untuk seluruh portal, dipertahankan saat pindah halaman.
  useEffect(() => {
    if (!token) {
      setMenuBadges({});
      return;
    }
    let ws: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let closed = false;

    const connect = () => {
      const current = cookieHelper.get('auth_token');
      if (closed || !current) return;
      // Proxy HTTP tidak bisa meneruskan WebSocket, jadi koneksinya langsung ke backend.
      try {
        ws = openBackendWs('/api/v1/notifications/ws', current);
      } catch {
        retry = setTimeout(connect, 10000);
        return;
      }
      ws.onopen = () => {
        refreshMenuBadges();
        fetchNotifications();
      };
      ws.onmessage = (event) => {
        if (event.data === 'pong') return;
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'menu_badges') {
            refreshMenuBadges();
            fetchNotifications();
          } else if (data.title) {
            // Notifikasi pribadi, mis. penugasan prospek CRM.
            setNotifications(prev => [data, ...prev]);
            setUnreadCount(prev => prev + 1);
            if ('Notification' in window && window.Notification.permission === 'granted') {
              new window.Notification(data.title, { body: data.message, icon: '/anvieo.png' });
            }
          }
        } catch (e) {
          console.warn('Failed to parse WebSocket message', e);
        }
      };
      ws.onclose = () => {
        if (!closed) retry = setTimeout(connect, 10000);
      };
    };

    refreshMenuBadges();
    connect();
    const interval = setInterval(() => {
      if (ws?.readyState === WebSocket.OPEN) ws.send('ping'); // Nginx memutus koneksi yang diam
      else if (document.visibilityState === 'visible') refreshMenuBadges();
    }, 30000);

    return () => {
      closed = true;
      clearInterval(interval);
      clearTimeout(retry);
      ws?.close();
    };
  }, [token, refreshMenuBadges, fetchNotifications]);

  const markAsRead = async (id: string) => {
    try {
      // Validate UUID format to avoid 422 error from FastAPI
      if (id.length < 32) return;
      
      await api.post(`/workspace/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.post('/workspace/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <NotificationContext.Provider value={{ 
      notifications, 
      unreadCount: totalUnread, 
      pendingCount, 
      servicePendingCount,
      markAsRead, 
      markAllAsRead, 
      refreshPendingCount,
      refreshServicePendingCount,
      menuBadges,
      refreshMenuBadges
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be used within a NotificationProvider');
  return context;
};

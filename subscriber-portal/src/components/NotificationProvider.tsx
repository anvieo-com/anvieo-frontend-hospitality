'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { dataApi as api } from '@/lib/dataApi';
import { cookieHelper } from '@/lib/cookieHelper';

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

  const pathname = usePathname();

  useEffect(() => {
    const token = cookieHelper.get('auth_token');
    if (!token) return;

    fetchNotifications();
    refreshPendingCount();
    refreshServicePendingCount();
    const cleanupWs = setupWebSocket();

    // Polling setiap 60 detik (hanya saat tab aktif)
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshServicePendingCount();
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
      if (cleanupWs) cleanupWs();
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [pathname]);

  const fetchNotifications = async () => {
    try {
      const data = await api.get('/workspace/notifications');
      setNotifications(data || []);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  };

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

  const setupWebSocket = () => {
    const token = cookieHelper.get('auth_token');
    if (!token) return;
    if (typeof window === 'undefined') return;

    // Construct WebSocket URL dynamically based on current page
    // WebSocket needs direct connection to backend (can't proxy through HTTP)
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname;
    const backendPort = '8000'; // Backend port
    const wsUrl = `${protocol}//${host}:${backendPort}/api/v1/notifications/ws?token=${token}`;
    
    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
    } catch (e) {
      console.warn('WebSocket connection failed, will retry in 10s', e);
      setTimeout(setupWebSocket, 10000);
      return;
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        // Handle notification
        if (data.title) {
          setNotifications(prev => [data, ...prev]);
          setUnreadCount(prev => prev + 1);
          
          // Browser Notification
          if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
            new window.Notification(data.title, {
              body: data.message,
              icon: '/anvieo.png'
            });
          }
        }
        
        // Handle real-time events yang mempengaruhi pending counts
        const eventsTriggerRefresh = [
          'ro_created', 'ro_completed', 'ro_cancelled',
          'mr_shipped', 'mr_rejected', 'shipment_received',
          'retur_created', 'retur_sent', 'retur_received',
          'rollback_requested', 'rollback_approved', 'rollback_rejected',
          'payment_created', 'payment_completed'
        ];
        
        if (data.type && eventsTriggerRefresh.includes(data.type)) {
          refreshServicePendingCount();
        }
      } catch (e) {
        console.warn('Failed to parse WebSocket message', e);
      }
    };

    ws.onerror = () => {
      // Suppress error — onclose will handle reconnect
    };

    ws.onclose = () => {
      // Reconnect after 10 seconds (increased to reduce noise)
      setTimeout(setupWebSocket, 10000);
    };

    return () => ws.close();
  };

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
      refreshServicePendingCount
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

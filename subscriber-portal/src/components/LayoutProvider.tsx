'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { dataApi as api } from '@/lib/dataApi';
import { removeAuthCookie } from '@/lib/cookieHelper';
import { cookieHelper } from '@/lib/cookieHelper';

interface LayoutContextType {
  sidebarCollapsed: boolean;
  isFullscreen: boolean;
  isServerOffline: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleFullscreen: () => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  confirm: (options: { title: string; message: string; onConfirm: () => void; onCancel?: () => void }) => void;
}

const LayoutContext = createContext<LayoutContextType>({
  sidebarCollapsed: false,
  isFullscreen: false,
  isServerOffline: false,
  toggleSidebar: () => {},
  setSidebarCollapsed: () => {},
  toggleFullscreen: () => {},
  showToast: () => {},
  confirm: () => {},
});

export const useLayout = () => useContext(LayoutContext);

export default function LayoutProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isServerOffline, setIsServerOffline] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [toasts, setToasts] = useState<{ id: string; message: string; type: string }[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<{ 
    isOpen: boolean; title: string; message: string; onConfirm: () => void; onCancel?: () => void 
  } | null>(null);
  const [loginRequest, setLoginRequest] = useState<any | null>(null);
  const [loginResponding, setLoginResponding] = useState(false);
  
  const isLoginPage = 
    pathname === '/login' || 
    pathname === '/auth/login' || 
    pathname === '/register' || 
    pathname?.startsWith('/register') || 
    pathname === '/forgot-password';

  useEffect(() => {
    const handleOffline = () => setIsServerOffline(true);
    const handleOnline = () => setIsServerOffline(false);
    const handleCollapseSidebar = () => setSidebarCollapsed(true);

    window.addEventListener('server-offline', handleOffline);
    window.addEventListener('server-online', handleOnline);
    window.addEventListener('collapse-sidebar', handleCollapseSidebar);

    return () => {
      window.removeEventListener('server-offline', handleOffline);
      window.removeEventListener('server-online', handleOnline);
      window.removeEventListener('collapse-sidebar', handleCollapseSidebar);
    };
  }, []);

  // Heartbeat to check if server is back
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isServerOffline) {
      interval = setInterval(async () => {
        try {
          // Use proxy route - backend URL is server-side only
          const res = await fetch('/api/proxy/', { method: 'GET', cache: 'no-store' });
          if (res.ok || res.status === 404) {
            setIsServerOffline(false);
          }
        } catch (e) {
          // Still offline
        }
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isServerOffline]);

  useEffect(() => {
    const sync = () => setAuthToken(cookieHelper.get('auth_token'));
    sync();
    const interval = setInterval(sync, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const token = authToken;
    if (!token) return;

    // Construct WebSocket URL dynamically - direct connection to backend
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname;
    const backendPort = '8001';
    const wsUrl = `${protocol}//${host}:${backendPort}/api/v1/auth/ws/login-requests?token=${encodeURIComponent(token)}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => setWsConnected(true);
    ws.onclose = () => setWsConnected(false);
    ws.onerror = () => setWsConnected(false);

    ws.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (data?.type === 'login_request' && data?.request_id) {
          setLoginRequest((prev: any) => prev || {
            id: data.request_id,
            requester_ip_address: data.requester_ip_address,
            requester_device_os: data.requester_device_os,
            requester_device_browser: data.requester_device_browser,
            requester_device_type: data.requester_device_type
          });
        }
        if (data?.type === 'session_revoked') {
          removeAuthCookie();
          window.location.href = "/login";
        }
        if (data?.type === 'sessions_changed') {
          window.dispatchEvent(new Event('active-sessions-changed'));
        }
      } catch (e) {
      }
    };

    return () => {
      setWsConnected(false);
      try { ws.close(); } catch (e) {}
    };
  }, [authToken]);

  useEffect(() => {
    if (!authToken || isLoginPage) {
      setLoginRequest(null);
      return;
    }
    // pending-login-requests endpoint removed - no polling needed
  }, [authToken, wsConnected]);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed(prev => !prev);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const confirm = useCallback((options: { title: string; message: string; onConfirm: () => void; onCancel?: () => void }) => {
    setConfirmDialog({ ...options, isOpen: true });
  }, []);

  const handleConfirm = () => {
    if (confirmDialog) {
      confirmDialog.onConfirm();
      setConfirmDialog(null);
    }
  };

  const handleCancel = () => {
    if (confirmDialog?.onCancel) confirmDialog.onCancel();
    setConfirmDialog(null);
  };

  const denyLogin = async () => {
    if (!loginRequest?.id || loginResponding) return;
    setLoginResponding(true);
    try {
      await api.post(`/auth/login-requests/${loginRequest.id}/respond`, { allow: false });
      showToast('Permintaan login ditolak', 'info');
      setLoginRequest(null);
    } catch (e: any) {
      showToast(e.message || 'Gagal menolak permintaan login', 'error');
    } finally {
      setLoginResponding(false);
    }
  };

  const allowLogin = async () => {
    if (!loginRequest?.id || loginResponding) return;
    setLoginResponding(true);
    try {
      await api.post(`/auth/login-requests/${loginRequest.id}/respond`, { allow: true });
      showToast('Sesi login baru berhasil diizinkan.', 'success');
      setLoginRequest(null);
    } catch (e: any) {
      showToast(e.message || 'Gagal mengizinkan permintaan login', 'error');
    } finally {
      setLoginResponding(false);
    }
  };

  return (
    <LayoutContext.Provider value={{ 
      sidebarCollapsed, isFullscreen, isServerOffline, 
      toggleSidebar, setSidebarCollapsed, toggleFullscreen, showToast, confirm 
    }}>
      {children}
      
      {/* ── GLOBAL TOASTS (Bottom Right) ── */}
      <div className="erp-toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`erp-toast erp-toast-${t.type}`}>
            <div className="erp-toast-icon">
              {t.type === 'success' && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
              {t.type === 'error' && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>}
              {t.type === 'info' && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>}
            </div>
            <div className="erp-toast-message">{t.message}</div>
          </div>
        ))}
      </div>

      {/* ── GLOBAL CONFIRM MODAL ── */}
      {confirmDialog?.isOpen && (
        <div className="erp-overlay" style={{ zIndex: 99999 }}>
          <div className="erp-modal" style={{ maxWidth: 400 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{confirmDialog.title}</span>
            </div>
            <div className="erp-modal-body">
              <p style={{ margin: 0, fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.5 }}>
                {confirmDialog.message}
              </p>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={handleCancel}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleConfirm} style={{ background: confirmDialog.title.toLowerCase().includes('hapus') ? 'var(--danger)' : 'var(--brand)' }}>
                Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}

      {authToken && !isLoginPage && loginRequest?.id && (
        <div 
          className="login-alert-container"
          style={{
            position: 'fixed',
            bottom: 60,
            right: 24,
            zIndex: 100000,
            width: '100%',
            maxWidth: 380,
            animation: 'login-alert-slide-in 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(226, 232, 240, 0.8)',
              borderRadius: 16,
              boxShadow: '0 20px 25px -5px rgba(15, 23, 42, 0.12), 0 8px 10px -6px rgba(15, 23, 42, 0.06)',
              padding: 20,
              fontFamily: '"Inter", system-ui, sans-serif'
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div 
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#ef4444',
                  animation: 'login-alert-pulse 1.5s infinite'
                }}
              />
              <span style={{ fontSize: 13, fontWeight: 750, color: '#0f172a', letterSpacing: '-0.015em' }}>
                Permintaan Login Baru
              </span>
            </div>

            {/* Description */}
            <p style={{ margin: '0 0 14px 0', fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>
              Ada perangkat lain mencoba mengakses akun Anda. Apakah Anda mengenali akses ini?
            </p>

            {/* Details Card */}
            <div 
              style={{
                background: '#f8fafc',
                border: '1px solid #f1f5f9',
                borderRadius: 10,
                padding: '10px 14px',
                marginBottom: 14
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', rowGap: 6, fontSize: 11.5 }}>
                <div style={{ color: '#64748b', fontWeight: 500 }}>IP Alamat</div>
                <div style={{ color: '#1e293b', fontWeight: 650 }}>{loginRequest.requester_ip_address || '-'}</div>
                
                <div style={{ color: '#64748b', fontWeight: 500 }}>Browser</div>
                <div style={{ color: '#1e293b', fontWeight: 650 }}>{loginRequest.requester_device_browser || '-'}</div>
                
                <div style={{ color: '#64748b', fontWeight: 500 }}>OS / Device</div>
                <div style={{ color: '#1e293b', fontWeight: 650 }}>
                  {loginRequest.requester_device_os || '-'} ({loginRequest.requester_device_type || '-'})
                </div>
              </div>
            </div>

            {/* Warning Note */}
            <div style={{ fontSize: 10.5, color: '#94a3b8', lineHeight: 1.4, marginBottom: 16 }}>
              * Jika dibiarkan 30 detik, akses otomatis disetujui dan sesi aktif saat ini akan dikeluarkan.
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                onClick={denyLogin}
                disabled={loginResponding}
                style={{
                  background: '#f1f5f9',
                  color: '#475569',
                  border: 'none',
                  borderRadius: 8,
                  padding: '7px 16px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                }}
                className="login-alert-btn-secondary"
              >
                Tolak Akses
              </button>
              <button
                onClick={allowLogin}
                disabled={loginResponding}
                style={{
                  background: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '7px 16px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'background 0.2s, transform 0.1s',
                  boxShadow: '0 4px 6px -1px rgba(37, 99, 235, 0.2)'
                }}
                className="login-alert-btn-primary"
              >
                Izinkan
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .erp-toast-container {
          position: fixed;
          bottom: 24px;
          right: 24px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          z-index: 10000;
        }
        .erp-toast {
          min-width: 280px;
          padding: 12px 16px;
          border-radius: 8px;
          background: white;
          box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05);
          display: flex;
          align-items: center;
          gap: 12px;
          animation: erp-toast-in 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          border-left: 4px solid var(--brand);
        }
        @keyframes erp-toast-in {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .erp-toast-success { border-left-color: #10b981; }
        .erp-toast-error { border-left-color: #ef4444; }
        .erp-toast-info { border-left-color: #3b82f6; }
        .erp-toast-warning { border-left-color: #f59e0b; }
        .erp-toast-icon { flex-shrink: 0; }
        .erp-toast-success .erp-toast-icon { color: #10b981; }
        .erp-toast-error .erp-toast-icon { color: #ef4444; }
        .erp-toast-info .erp-toast-icon { color: #3b82f6; }
        .erp-toast-message { font-size: 12px; font-weight: 600; color: #1e293b; }

        .erp-page .erp-toast {
          position: fixed !important;
          right: 24px !important;
          bottom: 24px !important;
          top: auto !important;
          left: auto !important;
          z-index: 10000 !important;
        }
        .erp-page .erp-toast span { font-size: 12px !important; font-weight: 600 !important; color: #1e293b; }

        @keyframes login-alert-slide-in {
          from {
            transform: translateY(30px) scale(0.95);
            opacity: 0;
          }
          to {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
        }
        
        @keyframes login-alert-pulse {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.35);
            opacity: 0.45;
          }
        }

        .login-alert-btn-secondary:hover:not(:disabled) {
          background: #e2e8f0 !important;
          color: #1e293b !important;
        }

        .login-alert-btn-primary:hover:not(:disabled) {
          background: #1d4ed8 !important;
          box-shadow: 0 4px 12px -1px rgba(37, 99, 235, 0.3) !important;
        }
        
        .login-alert-btn-primary:active:not(:disabled) {
          transform: scale(0.97) !important;
        }
      `}</style>
    </LayoutContext.Provider>
  );
}

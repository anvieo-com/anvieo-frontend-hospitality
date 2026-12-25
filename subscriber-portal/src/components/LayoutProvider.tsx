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
  const [loginRequestSeconds, setLoginRequestSeconds] = useState<number>(60);
  const [loginRequestFading, setLoginRequestFading] = useState<boolean>(false);
  const [loginResponding, setLoginResponding] = useState(false);
  const [concurrentAlert, setConcurrentAlert] = useState<{
    ip_address: string;
    device_browser: string;
    device_os?: string;
    device_type?: string;
    login_time: string;
    message?: string;
  } | null>(null);
  const [alertCountdown, setAlertCountdown] = useState<number>(15);
  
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
    if (!token || isLoginPage) return;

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

        // Explicit voluntary logout initiated by the user
        const isExplicitVoluntaryLogout = typeof window !== 'undefined' && sessionStorage.getItem('is_logging_out') === 'true';

        // Check if event is actually a logout event
        const isLogoutMsg = 
          data?.type === 'logout' || 
          data?.reason?.toLowerCase().includes('logout') || 
          data?.message?.toLowerCase().includes('logout');

        if (isLogoutMsg) {
          removeAuthCookie();
          if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
          return;
        }

        if (
          data?.type === 'concurrent_session_revoked' || 
          data?.type === 'concurrent_login_detected' || 
          data?.type === 'concurrent_session_alert'
        ) {
          removeAuthCookie();
          if (isExplicitVoluntaryLogout) {
            if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
              window.location.href = '/login';
            }
            return;
          }
          setConcurrentAlert({
            ip_address: data.ip_address || '127.0.0.1',
            device_browser: data.device_browser || 'Peramban Web',
            device_os: data.device_os || 'Sistem Operasi',
            device_type: data.device_type || 'desktop',
            login_time: data.login_time || new Date().toLocaleTimeString('id-ID'),
            message: data.message
          });
          setAlertCountdown(15);
          return;
        }

        if (data?.type === 'session_revoked') {
          const reason = data?.reason || '';
          const isLogoutReason = reason.toLowerCase().includes('logout');
          removeAuthCookie();
          if (isExplicitVoluntaryLogout || isLogoutReason) {
            if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
              window.location.href = '/login';
            }
            return;
          }
          const ipMatch = reason.match(/IP:\s*([^,\)]+)/i);
          const browserMatch = reason.match(/Browser:\s*([^,\)]+)/i);
          const osMatch = reason.match(/OS:\s*([^,\)]+)/i);
          setConcurrentAlert({
            ip_address: ipMatch ? ipMatch[1].trim() : 'Perangkat Lain',
            device_browser: browserMatch ? browserMatch[1].trim() : 'Peramban Web',
            device_os: osMatch ? osMatch[1].trim() : 'Sistem Operasi',
            login_time: new Date().toLocaleTimeString('id-ID'),
            message: reason || 'Akun Anda baru saja diakses dari perangkat lain.'
          });
          setAlertCountdown(15);
          return;
        }

        if (data?.type === 'login_request' && data?.request_id) {
          const ttl = typeof data.expires_in === 'number' ? data.expires_in : 60;
          setLoginRequest({
            id: data.request_id,
            requester_ip_address: data.requester_ip_address,
            requester_device_os: data.requester_device_os,
            requester_device_browser: data.requester_device_browser,
            requester_device_type: data.requester_device_type,
            expires_in: ttl
          });
          setLoginRequestSeconds(ttl);
          setLoginRequestFading(false);
          return;
        }

        if (
          data?.type === 'login_request_expired' || 
          data?.type === 'login_request_cancelled'
        ) {
          setLoginRequestFading(true);
          setTimeout(() => {
            setLoginRequest(null);
            setLoginRequestFading(false);
          }, 400);
          return;
        }

        if (data?.type === 'sessions_changed') {
          window.dispatchEvent(new Event('active-sessions-changed'));
          return;
        }
      } catch (e) {
      }
    };

    return () => {
      setWsConnected(false);
      try { ws.close(); } catch (e) {}
    };
  }, [authToken, isLoginPage]);

  // Listener event khusus jika API me-return 401 Session Revoked
  useEffect(() => {
    const handleRevoked = (e: any) => {
      const isLoggingOut = typeof window !== 'undefined' && sessionStorage.getItem('is_logging_out') === 'true';
      if (isLoggingOut) {
        removeAuthCookie();
        return;
      }
      const detailMsg = String(e.detail?.message || e.detail?.reason || '');
      if (detailMsg.toLowerCase().includes('logout')) {
        removeAuthCookie();
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return;
      }

      removeAuthCookie();
      const ipMatch = detailMsg.match(/IP:\s*([^,\)]+)/i);
      const browserMatch = detailMsg.match(/Browser:\s*([^,\)]+)/i);
      const osMatch = detailMsg.match(/OS:\s*([^,\)]+)/i);

      setConcurrentAlert(prev => prev || {
        ip_address: ipMatch ? ipMatch[1].trim() : 'Perangkat Lain',
        device_browser: browserMatch ? browserMatch[1].trim() : 'Peramban Web',
        device_os: osMatch ? osMatch[1].trim() : 'Sistem Operasi Lain',
        login_time: new Date().toLocaleTimeString('id-ID'),
        message: detailMsg.replace(/^Session revoked:\s*/i, '') || 'Akun Anda baru saja diakses dari komputer/browser lain.'
      });
      setAlertCountdown(15);
    };

    window.addEventListener('concurrent-session-revoked', handleRevoked);
    return () => window.removeEventListener('concurrent-session-revoked', handleRevoked);
  }, []);

  // Heartbeat berkala mengecek status keabsahan sesi (setiap 10s)
  useEffect(() => {
    if (!authToken || isLoginPage) return;

    const checkInterval = setInterval(async () => {
      const token = cookieHelper.get('auth_token');
      if (!token) return;
      try {
        await api.get('/auth/session-status');
      } catch (err: any) {
        // api.ts otomatis melempar 'concurrent-session-revoked' jika status sesi di-revoke
      }
    }, 10000);

    return () => clearInterval(checkInterval);
  }, [authToken, isLoginPage]);

  // Countdown otomatis kembali ke halaman login saat sesi ganda terdeteksi
  useEffect(() => {
    if (!concurrentAlert) return;
    const timer = setInterval(() => {
      setAlertCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          removeAuthCookie();
          window.location.href = '/login';
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [concurrentAlert]);

  useEffect(() => {
    if (!authToken || isLoginPage) {
      setLoginRequest(null);
      setLoginRequestFading(false);
      return;
    }
  }, [authToken, wsConnected, isLoginPage]);

  // Countdown otomatis menghilang/fadeout saat waktu permintaan login habis (TTL expired)
  useEffect(() => {
    if (!loginRequest?.id) {
      setLoginRequestFading(false);
      return;
    }
    const initialTtl = typeof loginRequest.expires_in === 'number' ? loginRequest.expires_in : 60;
    setLoginRequestSeconds(initialTtl);
    setLoginRequestFading(false);

    const timer = setInterval(() => {
      setLoginRequestSeconds(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setLoginRequestFading(true);
          setTimeout(() => {
            setLoginRequest(null);
            setLoginRequestFading(false);
          }, 400);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loginRequest?.id]);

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
      setLoginRequestFading(true);
      setTimeout(() => {
        setLoginRequest(null);
        setLoginRequestFading(false);
      }, 400);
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
      setLoginRequestFading(true);
      setTimeout(() => {
        setLoginRequest(null);
        setLoginRequestFading(false);
      }, 400);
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

      {/* ── NOTIFIKASI KANAN BAWAH: 1 ORANG HANYA 1 SESI (AKUN DIAKSES DI PERANGKAT/BROWSER LAIN) ── */}
      {concurrentAlert && (
        <div 
          className="concurrent-alert-container"
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 100005,
            width: '100%',
            maxWidth: 420,
            animation: 'login-alert-slide-in 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              border: '1.5px solid #60a5fa',
              borderTop: 'none',
              borderRadius: 16,
              boxShadow: '0 20px 35px -5px rgba(37, 99, 235, 0.28), 0 10px 15px -5px rgba(37, 99, 235, 0.1)',
              padding: '18px 20px',
              fontFamily: '"Inter", -apple-system, sans-serif',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div 
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: '#2563eb',
                    animation: 'login-alert-pulse 1.2s infinite'
                  }}
                />
                <span style={{ fontSize: 13, fontWeight: 800, color: '#1d4ed8', letterSpacing: '-0.01em', textTransform: 'uppercase' }}>
                  Akses Sesi Baru Terdeteksi
                </span>
              </div>
              <span style={{
                fontSize: 10.5,
                fontWeight: 750,
                background: '#eff6ff',
                color: '#1d4ed8',
                padding: '2px 8px',
                borderRadius: 12,
                border: '1px solid #bfdbfe'
              }}>
                1 Orang : 1 Sesi
              </span>
            </div>

            {/* Description */}
            <p style={{ margin: '0 0 12px 0', fontSize: 12.5, color: '#334155', lineHeight: 1.45 }}>
              Akun Anda baru saja dibuka pada peramban/komputer lain. Demi keamanan, sesi pada halaman ini telah dinonaktifkan:
            </p>

            {/* Details Box */}
            <div 
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '10px 14px',
                marginBottom: 14
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '95px 1fr', rowGap: 6, fontSize: 12 }}>
                <div style={{ color: '#64748b', fontWeight: 600 }}>IP Alamat:</div>
                <div style={{ color: '#1d4ed8', fontWeight: 750, fontFamily: 'monospace' }}>
                  {concurrentAlert.ip_address || '127.0.0.1'}
                </div>
                
                <div style={{ color: '#64748b', fontWeight: 600 }}>Browser:</div>
                <div style={{ color: '#0f172a', fontWeight: 700 }}>
                  {concurrentAlert.device_browser || 'Peramban Web'}
                </div>
                
                <div style={{ color: '#64748b', fontWeight: 600 }}>OS / Device:</div>
                <div style={{ color: '#0f172a', fontWeight: 600 }}>
                  {concurrentAlert.device_os || '-'} {concurrentAlert.device_type ? `(${concurrentAlert.device_type})` : ''}
                </div>

                <div style={{ color: '#64748b', fontWeight: 600 }}>Waktu Akses:</div>
                <div style={{ color: '#0f172a', fontWeight: 600 }}>
                  {concurrentAlert.login_time || '-'}
                </div>
              </div>
            </div>

            {/* Footer / Actions */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ fontSize: 11, color: '#64748b' }}>
                Otomatis ke login dalam <strong>{alertCountdown}s</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  removeAuthCookie();
                  window.location.href = '/login';
                }}
                style={{
                  background: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '7px 16px',
                  fontSize: 12,
                  fontWeight: 750,
                  cursor: 'pointer',
                  boxShadow: '0 4px 6px -1px rgba(37, 99, 235, 0.3)',
                  transition: 'background 0.2s',
                }}
              >
                Login Ulang Sekarang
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
            bottom: 24,
            right: 24,
            zIndex: 100000,
            width: '100%',
            maxWidth: 390,
            animation: loginRequestFading 
              ? 'login-alert-fade-out 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards' 
              : 'login-alert-slide-in 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            pointerEvents: loginRequestFading ? 'none' : 'auto'
          }}
        >
          <div
            style={{
              background: '#ffffff',
              border: '1.5px solid #93c5fd',
              borderRadius: 16,
              boxShadow: '0 20px 35px -5px rgba(37, 99, 235, 0.22), 0 10px 15px -5px rgba(37, 99, 235, 0.08)',
              padding: 20,
              fontFamily: '"Inter", system-ui, sans-serif',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div 
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    background: '#2563eb',
                    animation: 'login-alert-pulse 1.4s infinite'
                  }}
                />
                <span style={{ fontSize: 13, fontWeight: 750, color: '#1e3a8a', letterSpacing: '-0.015em' }}>
                  Permintaan Login Baru
                </span>
              </div>
              <span style={{
                fontSize: 10.5,
                fontWeight: 700,
                background: '#eff6ff',
                color: '#1d4ed8',
                padding: '2px 8px',
                borderRadius: 10,
                border: '1px solid #bfdbfe'
              }}>
                Perlu Konfirmasi ({loginRequestSeconds}s)
              </span>
            </div>

            {/* Description */}
            <p style={{ margin: '0 0 12px 0', fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>
              Ada perangkat lain mencoba masuk menggunakan akun Anda. Apakah Anda mengizinkan akses ini?
            </p>

            {/* Details Card */}
            <div 
              style={{
                background: '#f8faff',
                border: '1px solid #dbeafe',
                borderRadius: 10,
                padding: '10px 14px',
                marginBottom: 14
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '85px 1fr', rowGap: 6, fontSize: 11.5 }}>
                <div style={{ color: '#64748b', fontWeight: 500 }}>IP Alamat:</div>
                <div style={{ color: '#1d4ed8', fontWeight: 700, fontFamily: 'monospace' }}>
                  {loginRequest.requester_ip_address || '-'}
                </div>
                
                <div style={{ color: '#64748b', fontWeight: 500 }}>Browser:</div>
                <div style={{ color: '#1e293b', fontWeight: 650 }}>
                  {loginRequest.requester_device_browser || '-'}
                </div>
                
                <div style={{ color: '#64748b', fontWeight: 500 }}>OS / Device:</div>
                <div style={{ color: '#1e293b', fontWeight: 650 }}>
                  {loginRequest.requester_device_os || '-'} ({loginRequest.requester_device_type || '-'})
                </div>
              </div>
            </div>

            {/* Info Note */}
            <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.45, marginBottom: 16 }}>
              * Sesi Anda saat ini tetap aktif. Silakan pilih <strong>Izinkan</strong> jika Anda mengenali akses ini, atau <strong>Tolak Akses</strong> untuk memblokirnya.
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                onClick={denyLogin}
                disabled={loginResponding}
                style={{
                  background: '#f1f5f9',
                  color: '#475569',
                  border: '1px solid #cbd5e1',
                  borderRadius: 8,
                  padding: '8px 16px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: loginResponding ? 'not-allowed' : 'pointer',
                  transition: 'background 0.2s',
                }}
                className="login-alert-btn-secondary"
              >
                {loginResponding ? 'Memproses...' : 'Tolak Akses'}
              </button>
              <button
                onClick={allowLogin}
                disabled={loginResponding}
                style={{
                  background: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 18px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: loginResponding ? 'not-allowed' : 'pointer',
                  transition: 'background 0.2s, transform 0.1s',
                  boxShadow: '0 4px 10px -1px rgba(37, 99, 235, 0.35)'
                }}
                className="login-alert-btn-primary"
              >
                {loginResponding ? 'Memproses...' : 'Izinkan'}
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

        @keyframes login-alert-fade-out {
          from {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
          to {
            transform: translateY(20px) scale(0.95);
            opacity: 0;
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

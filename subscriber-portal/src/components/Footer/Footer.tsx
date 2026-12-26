'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Users, LogOut, LayoutGrid, LogOutIcon, Calendar
} from 'lucide-react';
import styles from './Footer.module.css';
import { api } from '@/lib/api';
import { cookieHelper } from '@/lib/cookieHelper';
import { useLayout } from '@/components/LayoutProvider';

interface ActiveSession {
  id: string;
  device_os?: string;
  device_browser?: string;
  ip_address?: string;
  is_current?: boolean;
}

interface UserData {
  full_name?: string;
  email?: string;
  is_primary_contact?: boolean;
  is_admin?: boolean;
  group?: {
    id: string;
    name: string;
    access_scope?: string;
  };
  groups?: Array<{
    id: string;
    name: string;
  }>;
}

interface ModuleMenuItem {
  title: string;
  icon: string;
  path?: string;
  subItems?: string[];
}

const hariIndo = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const bulanIndo = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

function formatWaktu(d: Date) {
  const hari = hariIndo[d.getDay()];
  const tanggal = d.getDate();
  const bulan = bulanIndo[d.getMonth()];
  const tahun = d.getFullYear();
  const jam = String(d.getHours()).padStart(2, '0');
  const menit = String(d.getMinutes()).padStart(2, '0');
  const detik = String(d.getSeconds()).padStart(2, '0');
  return { tanggal: `${hari}, ${tanggal} ${bulan} ${tahun}`, waktu: `${jam}:${menit}:${detik}` };
}

export default function Footer({
  tenantName,
  branchSelector,
  backendOnline = true,
}: {
  tenantName?: string;
  branchSelector?: React.ReactNode;
  backendOnline?: boolean;
}) {
  const { isServerOffline } = useLayout();
  const [showSessions, setShowSessions] = useState(false);
  const [showModules, setShowModules] = useState(false);
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [modules, setModules] = useState<ModuleMenuItem[]>([]);
  const [mounted, setMounted] = useState(false);
  const [isBrowserOnline, setIsBrowserOnline] = useState(true);
  const [stayViewWsConnected, setStayViewWsConnected] = useState<boolean | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [clock, setClock] = useState(() => formatWaktu(new Date()));
  const [auditInfo, setAuditInfo] = useState<{
    dateStr: string;
    formattedDate: string;
    isOverdue: boolean;
    isLoaded: boolean;
  }>(() => {
    const today = new Date();
    const formatted = today.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return {
      dateStr: today.toISOString().split('T')[0],
      formattedDate: formatted,
      isOverdue: false,
      isLoaded: false,
    };
  });

  useEffect(() => {
    setTimeout(() => {
      setMounted(true);
    }, 0);

    const clockInterval = setInterval(() => {
      setClock(formatWaktu(new Date()));
    }, 1000);

    // Fetch hotel audit / business date info
    const fetchAuditInfo = async () => {
      if (!cookieHelper.get('auth_token')) return;
      try {
        const res = await api.get('/hotel/business-date');
        if (res?.current_business_date) {
          const bdate = res.current_business_date;
          const systemDate = res.system_date || new Date().toISOString().split('T')[0];
          const isOverdue = Boolean(res.is_audit_needed || bdate < systemDate);

          const d = new Date(bdate + 'T00:00:00');
          const formatted = d.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });

          setAuditInfo({
            dateStr: bdate,
            formattedDate: formatted,
            isOverdue,
            isLoaded: true,
          });
        }
      } catch {
        // Silently ignore if hotel module not available
      }
    };
    fetchAuditInfo();
    const auditInterval = setInterval(fetchAuditInfo, 30000);

    const handleBDateChange = () => {
      fetchAuditInfo();
    };
    window.addEventListener('business-date-changed', handleBDateChange);

    // Load user data from cookie
    const loadUserFromCookie = () => {
      try {
        const userStr = cookieHelper.get('user');
        if (userStr) {
          setUserData(JSON.parse(userStr));
        }
      } catch {
        // ignore
      }
    };
    loadUserFromCookie();

    // Fetch modules
    const fetchModules = async () => {
      if (!cookieHelper.get('auth_token')) return;
      try {
        const data = await api.get('/workspace/config');
        setModules(data.menu || []);
      } catch (err: any) {
        if (!err?.message?.includes("Unauthorized") && !err?.message?.includes("Could not validate credentials")) {
          console.error("Failed to fetch modules:", err);
        }
      }
    };
    fetchModules();

    // Listen for user data updates
    const handleUserUpdate = (e: CustomEvent) => {
      setUserData(e.detail);
    };
    window.addEventListener('user-data-updated', handleUserUpdate as EventListener);
    
    // Check if token exists in cookie before fetching sessions
    const checkToken = () => {
      if (typeof document !== 'undefined') {
        const matches = document.cookie.match(/(^| )auth_token=([^;]+)/);
        return matches ? matches[2] : null;
      }
      return null;
    };
    
    const fetchSessions = async () => {
      const token = checkToken();
      if (!token) return;
      try {
        const data = await api.get('/auth/active-sessions');
        if (Array.isArray(data)) {
          setSessions(data);
        }
      } catch {
        // Silently ignore - endpoint may not be available
      }
    };

    fetchSessions();
    const interval = setInterval(fetchSessions, 10000);
    
    const handleChanged = () => {
      fetchSessions();
    };
    window.addEventListener('active-sessions-changed', handleChanged);

    if (typeof navigator !== 'undefined') {
      setIsBrowserOnline(navigator.onLine);
    }
    const handleBrowserOnline = () => setIsBrowserOnline(true);
    const handleBrowserOffline = () => setIsBrowserOnline(false);
    const handleStayViewWs = (e: Event) => {
      const detail = (e as CustomEvent<boolean | null>).detail;
      setStayViewWsConnected(detail === undefined ? null : detail);
    };
    window.addEventListener('online', handleBrowserOnline);
    window.addEventListener('offline', handleBrowserOffline);
    window.addEventListener('stay-view-ws-status', handleStayViewWs);

    return () => {
      clearInterval(clockInterval);
      clearInterval(interval);
      clearInterval(auditInterval);
      window.removeEventListener('active-sessions-changed', handleChanged);
      window.removeEventListener('user-data-updated', handleUserUpdate as EventListener);
      window.removeEventListener('business-date-changed', handleBDateChange);
      window.removeEventListener('online', handleBrowserOnline);
      window.removeEventListener('offline', handleBrowserOffline);
      window.removeEventListener('stay-view-ws-status', handleStayViewWs);
    };
  }, []);

  // Handle outside click to close dropdown
  useEffect(() => {
    if (!showSessions && !showModules) return;
    let active = true;
    const handler = () => {
      if (active) {
        setShowSessions(false);
        setShowModules(false);
      }
    };
    
    const timer = setTimeout(() => {
      if (active) window.addEventListener('click', handler);
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener('click', handler);
    };
  }, [showSessions, showModules]);

  const handleRevokeSession = async (sessionDbId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.post(`/auth/active-sessions/${sessionDbId}/revoke`);
      setSessions(prev => prev.filter(s => s.id !== sessionDbId));
    } catch (err: unknown) {
      console.error('Failed to revoke session:', err);
      const errMsg = err instanceof Error ? err.message : (err && typeof err === 'object' && 'message' in err ? (err as { message?: string }).message : String(err));
      alert(errMsg || 'Gagal menonaktifkan sesi.');
    }
  };

  const handleRevokeAllAndLogout = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.post('/auth/active-sessions/revoke-all');
    } catch {
      // ignore errors, still clear local session
    }
    cookieHelper.remove('auth_token');
    cookieHelper.remove('user');
    cookieHelper.remove('login_time');
    cookieHelper.remove('active_branch_id');
    window.location.href = '/login';
  };

  // Determine role display
  const getRoleDisplay = () => {
    if (!userData) return null;
    
    if (userData.is_primary_contact || userData.is_admin) {
      return { label: 'Administrator' };
    }
    
    if (userData.group) {
      return { label: userData.group.name };
    }
    
    if (userData.groups && userData.groups.length > 0) {
      return { label: userData.groups[0].name };
    }
    
    return { label: 'User' };
  };

  const role = getRoleDisplay();
  const isSystemOnline = isBrowserOnline && backendOnline && !isServerOffline;
  const isWsSyncing = isSystemOnline && stayViewWsConnected === false;
  const onlineTitle = !isSystemOnline
    ? 'Koneksi ke server terputus / offline'
    : stayViewWsConnected === true
    ? 'Server Online • Live WebSocket Terhubung (Sinkronisasi Real-time Aktif)'
    : stayViewWsConnected === false
    ? 'Server Online • WebSocket sedang menyambungkan ke server real-time...'
    : 'Server Online & Terhubung';

  return (
    <footer className={styles.footer}>
      {/* Left: System Status + Role + Modules */}
      <div className={styles.statusSection} style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
        {/* Tanggal Audit Terakhir (Hijau jika Hari H, Merah jika Melewati Hari H) */}
        <Link
          href="/hotel/night-audit"
          className={`${styles.auditBadge} ${auditInfo.isOverdue ? styles.auditBadgeOverdue : styles.auditBadgeCurrent}`}
          title={
            auditInfo.isOverdue
              ? `Tanggal Audit Terakhir: ${auditInfo.formattedDate} (Melewati Hari H - Segera lakukan Night Audit)`
              : `Tanggal Audit Terakhir: ${auditInfo.formattedDate} (Hari H - Sesuai Jadwal / Up to Date)`
          }
        >
          <span className={`${styles.auditDot} ${auditInfo.isOverdue ? styles.auditDotOverdue : styles.auditDotCurrent}`} />
          <Calendar size={11} style={{ flexShrink: 0 }} />
          <span>Audit: <strong>{auditInfo.formattedDate}</strong></span>
        </Link>
        
        {/* Modules Button */}
        <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', marginLeft: 8, flexShrink: 0 }}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowModules(!showModules);
              setShowSessions(false);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              background: 'transparent',
              border: 'none',
              borderRadius: 4,
              cursor: 'pointer',
              fontSize: 11,
              color: '#64748b',
              transition: 'all 0.15s',
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}
            onMouseEnter={e => { e.currentTarget.style.color = '#3b82f6'; }}
            onMouseLeave={e => { e.currentTarget.style.color = '#64748b'; }}
            title="Modul Aktif"
          >
            <LayoutGrid size={12} />
            <span>Modul</span>
          </button>

          {showModules && (
            <div 
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                bottom: '100%',
                left: 0,
                marginBottom: 8,
                background: 'var(--surface)',
                borderRadius: 8,
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-md)',
                padding: 12,
                minWidth: 180,
                zIndex: 1000
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 8 }}>Modul Aktif</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {modules.map((mod) => (
                  <div 
                    key={mod.title} 
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 8px',
                      borderRadius: 6,
                      fontSize: 12,
                      color: 'var(--text-main)',
                      cursor: 'default'
                    }}
                  >
                    <span style={{ 
                      width: 6, 
                      height: 6, 
                      borderRadius: '50%', 
                      background: 'var(--brand)',
                      flexShrink: 0
                    }} />
                    <span>{mod.title}</span>
                  </div>
                ))}
              </div>
              {modules.length === 0 && (
                <div style={{ fontSize: 11, color: 'var(--text-faint)', textAlign: 'center', padding: 8 }}>
                  Belum ada modul aktif
                </div>
              )}
            </div>
          )}
        </div>

        {role && (
          <div style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0, whiteSpace: 'nowrap' }}>
            <span style={{ 
              display: 'inline-block',
              width: 1,
              height: 14,
              background: 'var(--border)',
              marginLeft: 8,
              marginRight: 8,
              verticalAlign: 'middle',
              flexShrink: 0
            }} />
            <span style={{ fontSize: 11, color: 'var(--text-faint)', whiteSpace: 'nowrap', flexShrink: 0 }}>
              Role : <span style={{ fontWeight: 700, color: 'var(--text-sub)' }}>{role.label}</span>
            </span>
          </div>
        )}
      </div>

      <div className={styles.centerSection}>
        {branchSelector || (
          <p>© {new Date().getFullYear()} {tenantName || 'ERP Workspace'}</p>
        )}
      </div>

      {/* Right: Actions */}
      <div className={styles.actionSection} style={{ position: 'relative' }}>
        {mounted && <span style={{ fontSize: 11, color: 'var(--text-faint)', marginRight: 8, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontWeight: 600 }}>{clock.tanggal}</span>
          <span style={{ display: 'inline-block', width: 1, height: 12, background: 'var(--border)' }} />
          <span style={{ fontWeight: 400 }}>{clock.waktu}</span>
        </span>}
        <span style={{ display: 'inline-block', width: 1, height: 14, background: 'var(--border)', marginRight: 8 }} />
        {mounted && (
          <>
            <span
              className={`${styles.onlineBadge} ${
                !isSystemOnline
                  ? styles.onlineBadgeOffline
                  : isWsSyncing
                  ? styles.onlineBadgeSyncing
                  : styles.onlineBadgeOnline
              }`}
              title={onlineTitle}
            >
              <span
                className={`${styles.onlineDotBase} ${
                  !isSystemOnline
                    ? styles.onlineDotOffline
                    : isWsSyncing
                    ? styles.onlineDotSyncing
                    : styles.onlineDot
                }`}
              />
              <span>{!isSystemOnline ? 'Offline' : isWsSyncing ? 'Sync...' : 'Online'}</span>
            </span>
            {sessions.length > 0 && (
              <span style={{ display: 'inline-block', width: 1, height: 14, background: 'var(--border)', marginLeft: 8, marginRight: 6 }} />
            )}
          </>
        )}
        {mounted && sessions.length > 0 && (
          <div 
            className={`${styles.actionItem} ${styles.sessionsToggle}`}
            onClick={(e) => {
              e.stopPropagation();
              setShowSessions(!showSessions);
              setShowModules(false);
            }}
            title="Klik untuk melihat sesi aktif"
            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <Users size={13} className={styles.usersIcon} />
            <span>{sessions.length} Sesi Aktif</span>
            
            {/* Dropdown for active sessions */}
            {showSessions && (
              <div className={styles.sessionsDropdown} onClick={(e) => e.stopPropagation()}>
                <div className={styles.sessionsHeader}>Sesi Login Aktif</div>
                <div className={styles.sessionsList}>
                  {sessions.map(sess => (
                    <div key={sess.id} className={styles.sessionItem}>
                      <div className={styles.sessionInfo}>
                        <div className={styles.sessionMeta}>
                          <span className={styles.sessionDevice}>
                            {sess.device_os || 'Unknown OS'} - {sess.device_browser || 'Unknown Browser'}
                          </span>
                          {sess.is_current && <span className={styles.currentBadge}>Ini Anda</span>}
                        </div>
                        <span className={styles.sessionIp}>IP: {sess.ip_address || '-'}</span>
                      </div>
                      {!sess.is_current && (
                        <button 
                          className={styles.sessionRevokeBtn} 
                          onClick={(e) => handleRevokeSession(sess.id, e)}
                          title="Log out perangkat ini"
                        >
                          <LogOut size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {sessions.length > 1 && (
                  <div style={{ borderTop: '1px solid var(--border)', padding: '8px 12px' }}>
                    <button
                      onClick={handleRevokeAllAndLogout}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        width: '100%',
                        padding: '6px 8px',
                        background: 'var(--danger-light)',
                        border: 'none',
                        borderRadius: 6,
                        color: 'var(--danger)',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.opacity = '0.8'; }}
                      onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}
                      title="Keluar dari semua perangkat dan logout"
                    >
                      <LogOutIcon size={12} />
                      <span>Keluar Semua Sesi & Logout</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}

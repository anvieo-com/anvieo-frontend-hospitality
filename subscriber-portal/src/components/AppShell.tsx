'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Sidebar from '@/components/Sidebar/Sidebar';
import Footer from '@/components/Footer/Footer';
import RouteGuard from '@/components/RouteGuard';
import { useLayout } from '@/components/LayoutProvider';
import { Maximize2, Minimize2, ChevronLeft, ChevronDown, Menu, MoreVertical, User, Key, LogOut, Search, Building2, Sun, Moon, Flower2, Utensils, Flame, ChefHat, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import GardaAISphere from '@/components/GardaAISphere';
import NotificationCenter from '@/components/NotificationCenter/NotificationCenter';
import AIChat from '@/components/AIChat/AIChat';
import styles from './AppShell.module.css';

import { usePathname, useRouter } from 'next/navigation';
import { usePermission } from '@/components/PermissionProvider';
import { usePerm } from '@/components/PermissionGate';
import { dataApi as api } from '@/lib/dataApi';
import { cookieHelper, setAuthCookie, removeAuthCookie } from '@/lib/cookieHelper';
import { useBackendHealth } from '@/hooks/useBackendHealth';
import { useTheme } from '@/components/ThemeProvider';
import Select, { StylesConfig } from 'react-select';
import LocationTreeDropdown from '@/components/LocationTreeDropdown';
import { resolveWilayah, resolveCabang, BranchLike } from '@/lib/branchHierarchy';
import UserProfileModal from '@/components/UserProfileModal';
import ProfileImage from '@/components/ProfileImage';
import ChangePasswordModal from '@/components/ChangePasswordModal';
import TwoFactorModal from '@/components/TwoFactorModal';
import { CloseCashierShiftDialog, fetchLogoutShift, type ShiftSnapshot } from '@/components/hotel/CashierShift';
import { apiErrorMessage } from '@/lib/api';

type Branch = BranchLike;

interface BranchOption {
  value: string;
  label: string;
  jenis_bisnis?: string;
}

const JENIS_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  UJAS: { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
  'UB-IND': { bg: '#f5f3ff', color: '#7c3aed', border: '#ddd6fe' },
  CSAL: { bg: '#ecfeff', color: '#0891b2', border: '#a5f3fc' },
  PROG: { bg: '#eef2ff', color: '#4f46e5', border: '#c7d2fe' },
  KBM: { bg: '#fffbeb', color: '#d97706', border: '#fde68a' },
  CBJ: { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  DU: { bg: '#f0fdfa', color: '#0d9488', border: '#99f6e4' },
  TS: { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
  TKUB: { bg: '#fdf2f8', color: '#db2777', border: '#fbcfe8' },
  CSC: { bg: '#faf5ff', color: '#9333ea', border: '#d8b4fe' },
};

const formatOptionLabel = ({ label, jenis_bisnis }: BranchOption) => {
  const colors = JENIS_COLORS[jenis_bisnis || ''] || { bg: '#f1f5f9', color: '#64748b', border: '#e2e8f0' };
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '8px' }}>
      <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{label}</span>
      {jenis_bisnis && (
        <span style={{
          backgroundColor: colors.bg,
          color: colors.color,
          border: `1px solid ${colors.border}`,
          borderRadius: '4px',
          padding: '2px 6px',
          fontSize: '10px',
          fontWeight: '700',
          textTransform: 'uppercase',
          lineHeight: '1.2',
          flexShrink: 0
        }}>
          {jenis_bisnis}
        </span>
      )}
    </div>
  );
};

const customSelectStyles: StylesConfig<BranchOption, false> = {
  control: (provided, state) => ({
    ...provided,
    minHeight: '38px',
    width: '400px',
    backgroundColor: '#ffffff',
    borderColor: state.isFocused ? '#3b82f6' : '#e2e8f0',
    borderRadius: '8px',
    fontSize: '13.5px',
    fontWeight: '600',
    color: '#1e293b',
    boxShadow: state.isFocused ? '0 0 0 2px rgba(59, 130, 246, 0.1)' : 'none',
    '&:hover': {
      borderColor: '#cbd5e1',
    },
    cursor: 'pointer',
    transition: 'all 0.2s',
  }),
  valueContainer: (provided) => ({
    ...provided,
    padding: '2px 12px',
    display: 'flex',
    alignItems: 'center',
  }),
  input: (provided) => ({
    ...provided,
    margin: '0px',
    padding: '0px',
    color: '#1e293b',
  }),
  indicatorsContainer: (provided) => ({
    ...provided,
    height: '36px',
  }),
  singleValue: (provided) => ({
    ...provided,
    color: '#1e293b',
    margin: '0',
  }),
  placeholder: (provided) => ({
    ...provided,
    color: '#94a3b8',
  }),
  option: (provided, state) => ({
    ...provided,
    fontSize: '13px',
    fontWeight: state.isSelected ? '600' : '500',
    backgroundColor: state.isSelected 
      ? '#3b82f6' 
      : state.isFocused 
        ? '#f1f5f9' 
        : 'white',
    color: state.isSelected ? 'white' : '#1e293b',
    padding: '8px 12px',
    cursor: 'pointer',
    '&:active': {
      backgroundColor: '#3b82f6',
      color: 'white',
    }
  }),
  menu: (provided) => ({
    ...provided,
    width: 'max-content',
    minWidth: '100%',
    borderRadius: '8px',
    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
    border: '1px solid #e2e8f0',
    zIndex: 9999,
  })
};

const getInitial = (name?: string) => {
  return name ? name.charAt(0).toUpperCase() : 'U';
};

function cacheUser<T extends { employee_avatar?: string; avatar_url?: string; profile_pic?: string }>(user: T) {
  const cached = { ...user };
  delete cached.employee_avatar;
  if (cached.avatar_url?.startsWith('data:')) delete cached.avatar_url;
  if (cached.profile_pic?.startsWith('data:')) delete cached.profile_pic;
  cookieHelper.set('user', JSON.stringify(cached), 7);
}

function GlobalSearch() {
  return null;
}

const NotificationBell = NotificationCenter;

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isPublicStandalonePage = 
    pathname === '/login' || 
    pathname === '/forgot-password' || 
    pathname === '/register' || 
    pathname?.startsWith('/register') ||
    pathname === '/restaurant/customer-display' ||
    pathname?.startsWith('/restaurant/customer-display') ||
    pathname === '/restaurant/pos/customer-display' ||
    pathname?.startsWith('/restaurant/pos/customer-display');
  const isPeoplePage = ['/hcm/talent/', '/hcm/experience/'].some(prefix => pathname?.startsWith(prefix));
  const { sidebarCollapsed, setSidebarCollapsed, isFullscreen, toggleSidebar, toggleFullscreen, showToast } = useLayout();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showTwoFactor, setShowTwoFactor] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const [user, setUser] = useState<{
    id?: string;
    full_name?: string;
    email?: string;
    phone?: string;
    profile_pic?: string;
    avatar_url?: string;
    employee_avatar?: string;
    allowed_branches?: Branch[];
    active_branch_id?: string;
    is_ho?: boolean;
    roles?: string[];
    is_super_admin?: boolean;
    is_admin?: boolean;
    is_primary_contact?: boolean;
  }>({});
  const [tenant, setTenant] = useState<{name: string, active_modules?: string[], logo_url?: string, logo_base64?: string} | null>(null);
  const [mounted, setMounted] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const sidebarWasCollapsed = useRef<boolean | null>(null);
  const lastAutoCollapsedPath = useRef<string>('');
  const backendOnline = useBackendHealth();
  const { theme, setTheme } = useTheme();
  const { isAdmin, permissions } = usePermission();
  const spaCounter = usePerm('/spa-wellness/cashier');

  // Role permission check for Hotel Front Desk module:
  // - Admin or Primary Contact has full access to all modules including Front Desk
  // - If permissions loaded, verify if user has any Front Desk / Hotel module permission
  // - Notification Hub stays visible across other modules if user has permission
  // - Hidden if user's role permission DOES NOT have Front Desk
  // - Always visible if user opens Front Desk module (/hotel)
  const hasFrontDeskPermission = useMemo(() => {
    if (isAdmin || (typeof window !== 'undefined' && (window as any).__erp_is_admin)) {
      return true;
    }
    if (permissions && permissions.length > 0) {
      return permissions.some(p => {
        const code = (p.menu_code || p.route || '').toLowerCase();
        const isGranted = p.is_visible || p.actions?.read || p.actions?.create || p.actions?.update;
        return isGranted && (
          code === 'hotel' ||
          code === 'front-desk' ||
          code === 'frontdesk' ||
          code.startsWith('/hotel')
        );
      });
    }
    return pathname.startsWith('/hotel');
  }, [isAdmin, permissions, pathname]);

  // Role permission check for Chatbot Garda AI:
  // - Admin or Primary Contact has full access
  // - Other roles require 'read' permission on '/features/garda-ai'
  // - Default is NO ACCESS (false) for all roles/groups
  const canUseGardaAi = useMemo(() => {
    if (isAdmin || (typeof window !== 'undefined' && (window as any).__erp_is_admin)) {
      return true;
    }
    if (user?.is_primary_contact) {
      return true;
    }
    if (!permissions || permissions.length === 0) {
      return false;
    }
    const gardaPerm = permissions.find(p => {
      const code = (p.menu_code || p.route || '').toLowerCase();
      return code === '/features/garda-ai' || code === 'garda-ai' || code === '/settings/garda-ai';
    });
    return Boolean(gardaPerm?.actions?.read || gardaPerm?.is_visible);
  }, [isAdmin, user?.is_primary_contact, permissions]);

  const showHotelNotificationHub = hasFrontDeskPermission || pathname.startsWith('/hotel');

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    if (showProfileMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showProfileMenu]);

  const handleUserUpdated = (updatedUser: any) => {
    setUser(prev => {
      const next = { ...prev, ...updatedUser };
      cacheUser(next);
      return next;
    });
    window.dispatchEvent(new CustomEvent('user-data-updated', { detail: updatedUser }));
  };

  const handleBranchChange = (branchId: string) => {
    cookieHelper.set('active_branch_id', branchId, 7);
    showToast(`Mengalihkan wilayah...`, 'info');
    setTimeout(() => {
      window.location.reload();
    }, 400);
  };

  const toggleAI = () => {
    if (!canUseGardaAi) return;
    const willOpen = !aiOpen;
    if (willOpen) {
      sidebarWasCollapsed.current = sidebarCollapsed;
      setAiOpen(true);
      if (!sidebarCollapsed) {
        toggleSidebar();
      }
    } else {
      setAiOpen(false);
      if (sidebarWasCollapsed.current === false && sidebarCollapsed) {
        toggleSidebar();
      }
      sidebarWasCollapsed.current = null;
    }
  };
  
  const [closeShift, setCloseShift] = useState<ShiftSnapshot | null>(null);
  const logoutPending = useRef(false);

  const finishLogout = async () => {
    try { sessionStorage.setItem('is_logging_out', 'true'); } catch {}
    try { await api.post('/auth/logout'); }
    catch (e) {
      try { sessionStorage.removeItem('is_logging_out'); } catch {}
      throw e;
    }
    removeAuthCookie();
    cookieHelper.remove('user');
    cookieHelper.remove('login_time');
    cookieHelper.remove('active_branch_id');
    window.location.href = '/login';
  };

  const handleLogout = async () => {
    if (logoutPending.current || closeShift?.shift) return;
    const ev = new CustomEvent('anvieo:intercept-logout', { cancelable: true });
    if (!window.dispatchEvent(ev)) { setShowProfileMenu(false); return; }
    logoutPending.current = true;
    setShowProfileMenu(false);
    try {
      const snapshot = await fetchLogoutShift();
      if (snapshot.shift) { setCloseShift(snapshot); return; }
      await finishLogout();
    } catch (e) {
      showToast(apiErrorMessage(e, 'Gagal logout. Silakan coba lagi.'), 'error');
    } finally { logoutPending.current = false; }
  };

  useEffect(() => {
    const listener = () => { void handleLogout(); };
    window.addEventListener('anvieo:request-logout', listener);
    return () => window.removeEventListener('anvieo:request-logout', listener);
  });

  // 1. Initial client-side mount: restore cached tenant/user from local storage safely
  useEffect(() => {
    try {
      const cached = localStorage.getItem('anvieo_cached_tenant');
      if (cached) setTenant(JSON.parse(cached));
    } catch {}
    try {
      const cachedUser = cookieHelper.get('user');
      if (cachedUser) setUser(JSON.parse(cachedUser));
    } catch {}
    setMounted(true);
  }, []);

  // Auto collapse sidebar when navigating into wide visual workspace pages (Room Operation & Stay View)
  useEffect(() => {
    const isWidePage =
      pathname === '/hotel/configuration/room-operation' ||
      pathname.startsWith('/hotel/configuration/room-operation') ||
      pathname === '/hotel/stay-view' ||
      (isPeoplePage && window.matchMedia('(max-width: 700px)').matches);

    if (isWidePage) {
      if (lastAutoCollapsedPath.current !== pathname) {
        lastAutoCollapsedPath.current = pathname;
        setSidebarCollapsed(true);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('collapse-sidebar'));
        }
      }
    } else {
      lastAutoCollapsedPath.current = '';
    }
  }, [isPeoplePage, pathname, setSidebarCollapsed]);

  // 2. Navigation sync: check session & sync workspace config when pathname changes
  useEffect(() => {
    if (isPublicStandalonePage) return;
    if (!cookieHelper.get('auth_token')) return;

    const checkSession = () => {
      const loginTime = cookieHelper.get('login_time');
      if (loginTime) {
        const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
        const now = Date.now();
        if (now - parseInt(loginTime) > sevenDaysMs) {
          handleLogout();
          return false;
        }
      }
      return true;
    };

    if (!checkSession()) return;
    
    const fetchData = async () => {
      try {
        const config = await api.get('/workspace/config');
        if (!config) return;

        if (config.tenant) {
          setTenant(prev => {
            if (
              prev &&
              prev.name === config.tenant.name &&
              JSON.stringify(prev.active_modules) === JSON.stringify(config.tenant.active_modules) &&
              prev.logo_url === config.tenant.logo_url &&
              prev.logo_base64 === config.tenant.logo_base64
            ) {
              return prev;
            }
            return config.tenant;
          });
          try {
            localStorage.setItem('anvieo_cached_tenant', JSON.stringify(config.tenant));
          } catch {}
        }

        if (config.user) {
          setUser(prev => {
            if (JSON.stringify(prev) === JSON.stringify(config.user)) {
              return prev;
            }
            return config.user;
          });
          cacheUser(config.user);
          window.dispatchEvent(new CustomEvent('user-data-updated', { detail: config.user }));
        }

        // --- Rolling Session (Sliding Expiration) ---
        const loginTime = cookieHelper.get('login_time');
        if (loginTime) {
          const now = Date.now();
          const diff = now - parseInt(loginTime);
          const fifteenMinutesMs = 15 * 60 * 1000;
          
          if (diff > fifteenMinutesMs) {
            try {
              const refreshData = await api.post('/auth/refresh');
              if (refreshData?.access_token) {
                setAuthCookie(refreshData.access_token, 7);
              }
              if (refreshData?.user) cacheUser(refreshData.user);
              cookieHelper.set('login_time', Date.now().toString(), 7);
            } catch (refreshErr) {
              console.error("Gagal melakukan pembaruan sesi otomatis:", refreshErr);
            }
          }
        }
      } catch (err: any) {
        if (!err?.message?.includes("Unauthorized") && !err?.message?.includes("Could not validate credentials")) {
          console.error("Failed to sync workspace data", err);
        }
      }
    };

    fetchData();
  }, [pathname]);

  // Route Guard: Block access if module is inactive
  useEffect(() => {
    // Override window.alert to use our custom Toast notification
    if (typeof window !== 'undefined') {
      window.alert = (message: unknown) => {
        showToast(String(message), 'info');
      };
    }

    if (tenant && tenant.active_modules) {
      const activeMods = tenant.active_modules;
      let requiredModule = '';
      if (pathname.startsWith('/dms')) requiredModule = 'dms';
      else if (pathname.startsWith('/payroll')) requiredModule = 'payroll';
      
      if (requiredModule && !activeMods.includes(requiredModule)) {
         showToast('Akses Ditolak: Modul ini dinonaktifkan oleh Administrator.', 'error');
         router.replace('/dashboard');
      }
    }
  }, [pathname, tenant, showToast]);

  const activeBranch = user.allowed_branches?.find(b => b.id === user.active_branch_id) || user.allowed_branches?.[0];
  const activeWilayah = activeBranch ? resolveWilayah(activeBranch as any).name : '';
  const activeCabang = activeBranch ? resolveCabang(activeBranch as any).name : '';

  if (isPublicStandalonePage) return <>{children}</>;

  return (
    <>
    <div className={`${styles.root} ${isFullscreen ? styles.fullscreen : ''} ${sidebarCollapsed ? styles.collapsedSidebar : ''} ${aiOpen ? styles.aiShifted : ''} ${isPeoplePage ? styles.peopleShell : ''}`}>

      {/* ══════════════ GLOBAL HEADER ══════════════ */}
      <header className={styles.header}>

        {/* LEFT: Toggle + Tenant Branding / Branch Selector */}
        <div className={styles.headerLeft}>
          <button
            className={styles.iconBtn}
            onClick={toggleSidebar}
            title={sidebarCollapsed ? 'Buka menu' : 'Tutup menu'}
            aria-controls="app-sidebar"
            aria-expanded={!sidebarCollapsed}
            style={{ marginLeft: '10px' }}
          >
            {sidebarCollapsed ? <Menu size={18} /> : <ChevronLeft size={18} />}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Organization / Brand Logo */}
            {tenant?.logo_base64 ? (
              <img src={tenant.logo_base64} alt="Logo" style={{ width: 32, height: 32, objectFit: 'contain', flexShrink: 0 }} />
            ) : tenant?.logo_url ? (
              <img src={tenant.logo_url} alt="Logo" style={{ width: 32, height: 32, objectFit: 'contain', flexShrink: 0 }} />
            ) : (
              <img 
                src={theme === 'dark' ? '/anvieo-dark.png' : '/anvieo-light.png'} 
                alt="Anvieo" 
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/anvieo.png'; }}
                style={{ width: 32, height: 32, objectFit: 'contain', flexShrink: 0 }} 
              />
            )}
            
            <div className={styles.tenantBranding}>
              <span className={styles.tenantName} suppressHydrationWarning>
                {mounted ? (tenant?.name || 'Memuat Properti...') : 'Memuat Properti...'}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 1 }}>
                <span className={styles.brandSubText} style={{ fontWeight: 700, color: 'var(--text-sub)' }} suppressHydrationWarning>
                  {mounted ? (activeWilayah || 'Menyiapkan unit...') : 'Menyiapkan unit...'}
                </span>
                {mounted && activeCabang ? (
                  <>
                    <span style={{ fontSize: 9, color: 'var(--text-faint)' }}>•</span>
                    <span className={styles.brandSubText} style={{ fontWeight: 500 }} suppressHydrationWarning>
                      {activeCabang}
                    </span>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Search + Notif + Fullscreen */}
        <div className={styles.headerRight}>
          {pathname.startsWith('/dms') && (
            <div className="hidden md:block mr-4">
              <GlobalSearch />
            </div>
          )}

          {spaCounter.canRead && (
            <Link href="/spa-wellness/cashier" className={styles.iconBtn} title="POS Spa & Salon"
              aria-label="POS Spa & Salon" data-header-icon="true" data-keep-color="true"
              style={{display:'inline-flex', alignItems:'center', justifyContent:'center',
                color: pathname.startsWith('/spa-wellness/cashier') ? 'var(--brand)' : undefined}}>
              <Flower2 size={19} strokeWidth={1.9} />
            </Link>
          )}
          {/* Quick Access: POS Resto & KDS Kitchen Display */}
          <Link
            href="/restaurant/pos"
            className={styles.iconBtn}
            title="POS Resto"
            aria-label="POS Resto"
            data-keep-color="true"
            data-header-icon="true"
            style={{
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: pathname.startsWith('/restaurant/pos') ? '#f97316' : undefined,
            }}
          >
            <Utensils size={18} strokeWidth={1.9} />
          </Link>

          <Link
            href="/restaurant/kds"
            className={styles.iconBtn}
            title="Kitchen Display System (KDS)"
            aria-label="Kitchen Display System (KDS)"
            data-keep-color="true"
            data-header-icon="true"
            style={{
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: pathname.startsWith('/restaurant/kds') ? '#ef4444' : undefined,
            }}
          >
            <ChefHat size={18} strokeWidth={1.9} />
          </Link>

          <div className={styles.headerSep} />

          {pathname.startsWith('/dms') ? <NotificationBell /> : <NotificationCenter />}

          {canUseGardaAi && (
            <>
              <div className={styles.headerSep} />
              <GardaAISphere
                size={32}
                enableCursorFollow={true}
                enableFloating={false}
                enableHoverSmile={true}
                onClick={toggleAI}
                title="Garda AI Assistant"
              />
            </>
          )}

          <div className={styles.headerSep} />

          {/* Theme Toggle */}
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            suppressHydrationWarning
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            data-keep-color="true"
            data-header-icon="true"
            style={{
              background: 'transparent',
              border: 'none',
              color: theme === 'dark' ? '#f59e0b' : '#64748b',
            }}
          >
            {theme === 'light' ? <Moon size={20} strokeWidth={1.9} /> : <Sun size={20} strokeWidth={1.9} />}
          </button>

          <button
            type="button"
            className={styles.iconBtn}
            onClick={toggleFullscreen}
            title="Fullscreen"
            data-keep-color="true"
            data-header-icon="true"
            style={{ background: 'transparent', border: 'none' }}
          >
            {isFullscreen ? <Minimize2 size={20} strokeWidth={1.9} /> : <Maximize2 size={20} strokeWidth={1.9} />}
          </button>

          <div className={styles.headerSep} />

          {/* User Profile */}
          <div className={styles.relativeBlock} ref={profileMenuRef}>
            <div
              className={styles.userProfile}
              onClick={() => setShowProfileMenu(v => !v)}
            >
              <div className={styles.avatar}>
                <ProfileImage sources={[user.avatar_url, user.profile_pic, user.employee_avatar]}
                  fallback={<div className={styles.avatarInitial}>{getInitial(user.full_name)}</div>} />
              </div>
              <div className={styles.userMeta}>
                <span className={styles.userName}>{mounted ? (user.full_name || 'Administrator') : '...'}</span>
                <span className={styles.userSub}>{mounted ? (user.email || 'System Account') : 'Loading...'}</span>
              </div>
              <MoreVertical size={15} className={styles.dotIcon} />
            </div>

            {showProfileMenu && (
              <div className={styles.dropdown}>
                <div 
                  className={styles.ddItem}
                  onClick={() => {
                    setShowProfileModal(true);
                    setShowProfileMenu(false);
                  }}
                >
                  <User size={14}/><span>My Profile</span>
                </div>
                <div 
                  className={styles.ddItem}
                  onClick={() => {
                    setShowPasswordModal(true);
                    setShowProfileMenu(false);
                  }}
                >
                  <Key size={14}/><span>Change Password</span>
                </div>
                <div
                  className={styles.ddItem}
                  onClick={() => {
                    setShowTwoFactor(true);
                    setShowProfileMenu(false);
                  }}
                >
                  <ShieldCheck size={14}/><span>Verifikasi Dua Langkah</span>
                </div>
                <hr className={styles.ddSep}/>
                <div 
                  className={`${styles.ddItem} ${styles.ddLogout}`}
                  onClick={handleLogout}
                >
                  <LogOut size={14}/><span>Logout</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ══════════════ BODY ══════════════ */}
      <div className={styles.body}>
        <div id="app-sidebar" className={styles.sidebarContainer}>
          <Sidebar />
        </div>
        <div className={styles.content}>
          <main className={styles.main}>
            <RouteGuard>
              {children}
            </RouteGuard>
          </main>
        </div>
      </div>

      <Footer
        tenantName={tenant?.name}
        backendOnline={backendOnline}
        branchSelector={
          mounted && user.allowed_branches && user.allowed_branches.length > 0 ? (
            <LocationTreeDropdown
              branches={user.allowed_branches || []}
              value={user.active_branch_id || user.allowed_branches?.[0]?.id || ''}
              onChange={(branchId) => {
                if (branchId) handleBranchChange(branchId);
              }}
              loading={!mounted}
              placeholder="Pilih Properti..."
              dropUp={true}
              compact={true}
              style={{ width: 380, maxWidth: '100%' }}
            />
          ) : (
            <LocationTreeDropdown
              branches={[]}
              value={undefined}
              onChange={() => {}}
              loading={true}
              placeholder="Memuat Properti..."
              dropUp={true}
              compact={true}
              style={{ width: 380, maxWidth: '100%' }}
            />
          )
        }
      />
    </div>

    {/* AI Chat Panel — fixed on right, shifts main layout left */}
    {canUseGardaAi && (
      <AIChat
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        user={user}
        tenant={tenant}
        pathname={pathname}
      />
    )}

    {/* Profile & Password Modals */}
    <UserProfileModal
      isOpen={showProfileModal}
      onClose={() => setShowProfileModal(false)}
      user={user}
      tenant={tenant}
      activeBranchName={user.allowed_branches?.find(b => b.id === user.active_branch_id)?.name || (user.is_ho ? 'Kantor Pusat' : undefined)}
      onUserUpdated={handleUserUpdated}
    />

    <ChangePasswordModal
      isOpen={showPasswordModal}
      onClose={() => setShowPasswordModal(false)}
      userEmail={user.email}
    />
    {showTwoFactor && <TwoFactorModal onClose={() => setShowTwoFactor(false)} />}
    {closeShift?.shift && <CloseCashierShiftDialog snapshot={closeShift}
      onCancel={() => setCloseShift(null)} onRefresh={setCloseShift}
      onClosed={async () => {
        setCloseShift(null);
        window.dispatchEvent(new Event('anvieo:cashier-shift-refresh'));
        try { await finishLogout(); }
        catch (e) { showToast(apiErrorMessage(e, 'Shift ditutup, tetapi logout gagal. Silakan logout kembali.'), 'error'); }
      }} />}
    </>
  );
}

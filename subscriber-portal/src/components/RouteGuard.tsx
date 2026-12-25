'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { usePermission } from '@/components/PermissionProvider';
import { cookieHelper } from '@/lib/cookieHelper';
import { ShieldAlert } from 'lucide-react';

interface RouteGuardProps {
  children: React.ReactNode;
}

// Public routes that don't need permission checks
const PUBLIC_ROUTES = ['/login', '/auth/login', '/', '/dashboard', '/register', '/forgot-password'];

// Route aliases to reconcile legacy routes with modular hubs
const ROUTE_ALIASES: Record<string, string[]> = {
  '/finance/purchases': ['/finance/hutang', '/finance/pengeluaran', '/finance/pembelian', '/finance'],
  '/finance/sales': ['/finance/piutang', '/finance/penjualan', '/finance'],
  '/finance/hutang': ['/finance/purchases', '/finance/pembelian', '/finance'],
  '/finance/pengeluaran': ['/finance/purchases', '/finance'],
  '/finance/piutang': ['/finance/sales', '/finance/penjualan', '/finance'],
  '/finance/penjualan': ['/finance/sales', '/finance/piutang', '/finance'],
};

export default function RouteGuard({ children }: RouteGuardProps) {
  const { permissions, loading, isAdmin } = usePermission();
  const pathname = usePathname();
  const router = useRouter();
  const [isAllowed, setIsAllowed] = useState(true);
  const [checking, setChecking] = useState(true);
  const [takingLonger, setTakingLonger] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (loading || checking) {
      timer = setTimeout(() => {
        setTakingLonger(true);
      }, 7000);
    } else {
      setTakingLonger(false);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [loading, checking]);

  useEffect(() => {
    // 1. Skip check for public routes
    if (
      PUBLIC_ROUTES.includes(pathname) || 
      pathname.startsWith('/login') || 
      pathname.startsWith('/register') || 
      pathname.startsWith('/forgot-password')
    ) {
      setIsAllowed(true);
      setChecking(false);
      return;
    }

    // 2. Check if auth token is present
    const token = cookieHelper.get('auth_token');
    if (!token) {
      setIsAllowed(false);
      setChecking(false);
      const target = `/login?redirect=${encodeURIComponent(pathname)}`;
      router.replace(target);
      return;
    }

    // 3. Wait for permissions to load
    if (loading) {
      setChecking(true);
      return;
    }

    // 4. Admin bypass: super admin or admin-role users have full access to all routes
    if (isAdmin || (typeof window !== 'undefined' && (window as any).__erp_is_admin)) {
      setIsAllowed(true);
      setChecking(false);
      return;
    }

    // 5. If permissions loaded, check route access
    if (permissions && permissions.length > 0) {
      const cleanPathname = (pathname || '').split('?')[0].replace(/\/+$/, '');
      const pathAliases = ROUTE_ALIASES[cleanPathname] || [];

      const hasAccess = permissions.some(p => {
        if (!p.route && !p.menu_code) return false;
        const pRoute = p.route || p.menu_code || '';
        const cleanRoute = pRoute.split('?')[0].replace(/\/+$/, '');
        const routeAliases = ROUTE_ALIASES[cleanRoute] || [];

        // Exact match, sub-route prefix match, parent hub match, or alias match
        const isMatch = (
          cleanPathname === cleanRoute ||
          cleanPathname.startsWith(cleanRoute + '/') ||
          cleanRoute.startsWith(cleanPathname + '/') ||
          pathname === pRoute ||
          pathAliases.some(a => cleanRoute === a || cleanRoute.startsWith(a + '/') || a.startsWith(cleanRoute + '/')) ||
          routeAliases.some(a => cleanPathname === a || cleanPathname.startsWith(a + '/') || a.startsWith(cleanPathname + '/'))
        );
        return isMatch && (p.actions?.read ?? true);
      });

      if (hasAccess) {
        setIsAllowed(true);
        setChecking(false);
        return;
      }
    }

    // 6. Access denied: do NOT clear auth token to avoid involuntary logout!
    // Simply mark not allowed to render the 403 screen safely.
    setIsAllowed(false);
    setChecking(false);
  }, [pathname, permissions, loading, isAdmin, router]);

  // Show loading indicator while checking or permissions are loading
  if (loading || checking) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        minHeight: '60vh',
        height: '100%',
        flexDirection: 'column',
        gap: 16,
        padding: '24px',
        textAlign: 'center',
        color: '#64748b'
      }}>
        <div style={{ 
          width: 36, 
          height: 36, 
          border: '3px solid #e2e8f0', 
          borderTopColor: '#2563eb', 
          borderRadius: '50%', 
          animation: 'spin 0.8s linear infinite' 
        }} />
        <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-main, #334155)' }}>
          Memeriksa akses & memuat data...
        </span>
        {takingLonger && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, marginTop: 4 }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub, #64748b)', maxWidth: 360, lineHeight: 1.5 }}>
              Koneksi server membutuhkan waktu lebih lama (backend mungkin sedang bangun dari mode cold-start).
            </span>
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button 
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  padding: '7px 16px',
                  fontSize: 12,
                  fontWeight: 600,
                  borderRadius: 6,
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Muat Ulang Halaman
              </button>
              <button 
                type="button"
                onClick={() => {
                  cookieHelper.remove('auth_token');
                  window.location.href = '/login';
                }}
                style={{
                  padding: '7px 16px',
                  fontSize: 12,
                  fontWeight: 500,
                  borderRadius: 6,
                  backgroundColor: 'transparent',
                  color: 'var(--text-sub, #64748b)',
                  border: '1px solid #cbd5e1',
                  cursor: 'pointer'
                }}
              >
                Login Ulang
              </button>
            </div>
          </div>
        )}
        <style jsx>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // 403 Forbidden screen when user is authenticated but not authorized for this specific route
  if (!isAllowed) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '65vh',
        height: '100%',
        flexDirection: 'column',
        gap: 16,
        padding: '32px 24px',
        textAlign: 'center',
      }}>
        <div style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: '#fee2e2',
          color: '#ef4444',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4
        }}>
          <ShieldAlert size={28} />
        </div>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main, #1e293b)', margin: 0 }}>
          Akses Halaman Dibatasi (403 Forbidden)
        </h2>
        <p style={{ fontSize: 13, color: 'var(--text-sub, #64748b)', maxWidth: 440, margin: 0, lineHeight: 1.6 }}>
          Akun Anda tidak memiliki hak akses untuk membuka halaman <code style={{ backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: 4, color: '#0f172a', fontWeight: 600 }}>{pathname}</code>.
          Silakan hubungi Administrator sistem jika Anda memerlukan akses modul ini.
        </p>
        <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            style={{
              padding: '8px 18px',
              fontSize: 13,
              fontWeight: 600,
              borderRadius: 7,
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            Kembali ke Dashboard
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            style={{
              padding: '8px 18px',
              fontSize: 13,
              fontWeight: 500,
              borderRadius: 7,
              backgroundColor: 'transparent',
              color: 'var(--text-sub, #64748b)',
              border: '1px solid #cbd5e1',
              cursor: 'pointer'
            }}
          >
            Halaman Sebelumnya
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

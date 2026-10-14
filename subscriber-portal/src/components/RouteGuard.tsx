'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { usePermission } from '@/components/PermissionProvider';
import { cookieHelper } from '@/lib/cookieHelper';

interface RouteGuardProps {
  children: React.ReactNode;
}

// Public routes that don't need permission checks
const PUBLIC_ROUTES = ['/login', '/auth/login', '/', '/dashboard', '/register', '/forgot-password'];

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
      if (typeof window !== 'undefined') {
        window.location.href = target;
      } else {
        router.replace(target);
      }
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
      const hasAccess = permissions.some(p => {
        if (!p.route) return false;
        // Exact match or prefix match (for sub-routes)
        return (pathname === p.route || pathname.startsWith(p.route + '/')) && (p.actions?.read ?? true);
      });

      if (hasAccess) {
        setIsAllowed(true);
        setChecking(false);
        return;
      }
    }

    // 6. Access denied / No permissions: clear stale token and redirect to login
    setIsAllowed(false);
    setChecking(false);
    cookieHelper.remove('auth_token');
    const target = `/login?redirect=${encodeURIComponent(pathname)}`;
    if (typeof window !== 'undefined') {
      window.location.href = target;
    } else {
      router.replace(target);
    }
  }, [pathname, permissions, loading, isAdmin, router]);

  // Show loading/redirect indicator while checking or redirecting
  if (loading || checking || !isAllowed) {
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
          {!isAllowed ? 'Mengarahkan ke halaman login...' : 'Memeriksa akses & memuat data...'}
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

  return <>{children}</>;
}

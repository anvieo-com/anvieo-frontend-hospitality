'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { usePermission } from '@/components/PermissionProvider';
import { Shield, AlertTriangle } from 'lucide-react';

interface RouteGuardProps {
  children: React.ReactNode;
}

// Public routes that don't need permission checks
const PUBLIC_ROUTES = ['/login', '/auth/login', '/', '/dashboard', '/register', '/forgot-password'];

export default function RouteGuard({ children }: RouteGuardProps) {
  const { permissions, hasPermission, loading } = usePermission();
  const pathname = usePathname();
  const router = useRouter();
  const [isAllowed, setIsAllowed] = useState(true);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Skip check for public routes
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

    // Wait for permissions to load
    if (loading) {
      setChecking(true);
      return;
    }

    // If permissions loaded, check route access
    if (permissions.length > 0) {
      // Find matching permission for current route
      const hasAccess = permissions.some(p => {
        if (!p.route) return false;
        // Exact match or prefix match (for sub-routes)
        return pathname === p.route || pathname.startsWith(p.route + '/');
      });
      setIsAllowed(hasAccess);
    } else if ((window as any).__erp_is_admin) {
      // Admin without explicit permissions - allow access
      setIsAllowed(true);
    } else {
      // No permissions loaded — deny access
      setIsAllowed(false);
    }
    setChecking(false);
  }, [pathname, permissions, loading]);

  // Show loading while checking or waiting for permissions
  if (loading || checking) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '100%',
        flexDirection: 'column',
        gap: 16,
        color: 'var(--text-faint)'
      }}>
        <div style={{ 
          width: 32, 
          height: 32, 
          border: '3px solid var(--border)', 
          borderTopColor: 'var(--brand)', 
          borderRadius: '50%', 
          animation: 'spin 0.8s linear infinite' 
        }} />
        <span style={{ fontSize: 13 }}>Memeriksa akses...</span>
      </div>
    );
  }

  // Show access denied if not allowed
  if (!isAllowed) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '100%',
        flexDirection: 'column',
        gap: 20,
        padding: 40,
        textAlign: 'center'
      }}>
        <div style={{ 
          width: 80, 
          height: 80, 
          borderRadius: '50%', 
          background: '#fef2f2', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center' 
        }}>
          <Shield size={40} color="#ef4444" />
        </div>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1e293b', margin: '0 0 8px' }}>
            Akses Ditolak
          </h2>
          <p style={{ fontSize: 14, color: '#64748b', margin: 0, maxWidth: 400 }}>
            Anda tidak memiliki izin untuk mengakses halaman ini. Silakan hubungi administrator untuk mendapatkan akses.
          </p>
        </div>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 8, 
          padding: '10px 16px', 
          background: '#fef2f2', 
          borderRadius: 8,
          border: '1px solid #fecaca',
          fontSize: 12,
          color: '#991b1b'
        }}>
          <AlertTriangle size={14} />
          <span>Route: <code style={{ fontFamily: 'monospace', background: '#fee2e2', padding: '2px 6px', borderRadius: 4 }}>{pathname}</code></span>
        </div>
        <button 
          onClick={() => router.push('/')}
          style={{
            padding: '10px 20px',
            background: '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            marginTop: 8
          }}
        >
          Kembali ke Beranda
        </button>
      </div>
    );
  }

  return <>{children}</>;
}

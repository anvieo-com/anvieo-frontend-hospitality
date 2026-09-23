'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import AppShell from './AppShell';
import { cookieHelper, getAuthCookie, removeAuthCookie } from '@/lib/cookieHelper';

export default function ContentWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const token = getAuthCookie();
    const isLoginPage = pathname === '/login';

    if (!token && !isLoginPage) {
      router.push('/login');
      return;
    }

    if (token && isLoginPage) {
      router.push('/dashboard');
      return;
    }

    // Validate token with backend
    if (token) {
      fetch('/api/proxy/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(async res => {
          if (res.ok) {
            setIsReady(true);
          } else {
            // Token may be expired - try refreshing before giving up
            if (res.status === 401) {
              try {
                const refreshRes = await fetch('/api/proxy/auth/refresh', {
                  method: "POST",
                  credentials: "include",
                  headers: { "Content-Type": "application/json" },
                });
                
                if (refreshRes.ok) {
                  const data = await refreshRes.json();
                  const newToken = data.access_token;
                  if (newToken) {
                    cookieHelper.set('auth_token', newToken, 7);
                    const retryRes = await fetch('/api/proxy/auth/me', {
                      headers: { 'Authorization': `Bearer ${newToken}` }
                    });
                    if (retryRes.ok) {
                      setIsReady(true);
                      return;
                    }
                  }
                }
              } catch {
                // Refresh failed, proceed to logout below
              }
            }
            
            // Token invalid - clear and redirect to login
            removeAuthCookie();
            if (!isLoginPage) router.push('/login');
          }
        })
        .catch(() => {
          // Network error - allow access (offline mode)
          setIsReady(true);
        });
    } else {
      setIsReady(true);
    }
  }, [pathname, router]);

  if (!isReady) {
    return (
      <div style={{ 
        height: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: '#f8fafc',
        color: '#64748b',
        fontFamily: 'sans-serif',
        fontSize: '14px'
      }}>
        Initializing Session...
      </div>
    );
  }

  // No AppShell on login page
  if (pathname === '/login') {
    return <>{children}</>;
  }

  return <AppShell>{children}</AppShell>;
}

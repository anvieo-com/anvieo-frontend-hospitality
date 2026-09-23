'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { cookieHelper } from '@/lib/cookieHelper';

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    const token = cookieHelper.get('auth_token');
    if (!token) {
      router.replace('/login');
    } else {
      router.replace('/dashboard');
    }
  }, [router]);

  return (
    <div style={{
      height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#f8fafc', color: '#64748b', fontFamily: 'sans-serif', fontSize: 13
    }}>
      <div style={{
        width: 28, height: 28, border: '3px solid #e2e8f0', borderTopColor: '#3b82f6',
        borderRadius: '50%', animation: 'spin 0.8s linear infinite', marginRight: 12
      }} />
      Mengarahkan...
    </div>
  );
}

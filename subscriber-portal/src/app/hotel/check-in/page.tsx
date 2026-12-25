'use client';

import React, { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { LogIn, ArrowRight } from 'lucide-react';
import Link from 'next/link';

function CheckInRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'in_house') {
      router.replace('/hotel/stay-view?tab=in_house');
    } else if (tab === 'departures') {
      router.replace('/hotel/stay-view?tab=departures');
    } else {
      router.replace('/hotel/stay-view');
    }
  }, [router, searchParams]);

  return (
    <div className="erp-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
      <div className="erp-card" style={{ maxWidth: 460, textAlign: 'center', padding: 32 }}>
        <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(37,99,235,0.1)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <LogIn size={24} />
        </div>
        <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 8px' }}>Mengalihkan ke Stay View...</h2>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 20px' }}>
          Operasional Kedatangan, Tamu Menginap, dan Keberangkatan kini terpusat langsung di <strong>Stay View (Tape Chart)</strong>.
        </p>
        <Link
          href="/hotel/stay-view"
          className="erp-btn erp-btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <span>Buka Stay View</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

export default function CheckInPage() {
  return (
    <Suspense fallback={null}>
      <CheckInRedirectContent />
    </Suspense>
  );
}

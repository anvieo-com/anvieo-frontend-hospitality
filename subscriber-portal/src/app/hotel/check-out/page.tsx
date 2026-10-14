'use client';

import React, { useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, ArrowRight } from 'lucide-react';
import Link from 'next/link';

function CheckOutRedirectContent() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/hotel/check-in?tab=departures');
  }, [router]);

  return (
    <div className="erp-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
      <div className="erp-card" style={{ maxWidth: 460, textAlign: 'center', padding: 32 }}>
        <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(244,63,94,0.1)', color: '#f43f5e', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <LogOut size={24} />
        </div>
        <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 8px' }}>Mengalihkan ke Antrean Keberangkatan...</h2>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 20px' }}>
          Operasional Check-Out kini disatukan ke dalam hub <strong>Kedatangan & Keberangkatan</strong> dan visual <strong>Stay View</strong>.
        </p>
        <Link
          href="/hotel/check-in?tab=departures"
          className="erp-btn erp-btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#f43f5e', borderColor: '#f43f5e' }}
        >
          <span>Buka Antrean Check-Out</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

export default function CheckOutPage() {
  return (
    <Suspense fallback={null}>
      <CheckOutRedirectContent />
    </Suspense>
  );
}

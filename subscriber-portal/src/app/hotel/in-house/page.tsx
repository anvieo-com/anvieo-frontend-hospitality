'use client';

import React, { useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { BedDouble, ArrowRight } from 'lucide-react';
import Link from 'next/link';

function InHouseRedirectContent() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/hotel/check-in?tab=in_house');
  }, [router]);

  return (
    <div className="erp-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
      <div className="erp-card" style={{ maxWidth: 460, textAlign: 'center', padding: 32 }}>
        <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(37,99,235,0.1)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <BedDouble size={24} />
        </div>
        <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 8px' }}>Mengalihkan ke Tab Tamu Menginap...</h2>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 20px' }}>
          Operasional tamu in-house kini disatukan ke dalam hub <strong>Kedatangan & Keberangkatan</strong> dan visual <strong>Stay View</strong>.
        </p>
        <Link
          href="/hotel/check-in?tab=in_house"
          className="erp-btn erp-btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <span>Buka Tamu Menginap</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

export default function InHousePage() {
  return (
    <Suspense fallback={null}>
      <InHouseRedirectContent />
    </Suspense>
  );
}

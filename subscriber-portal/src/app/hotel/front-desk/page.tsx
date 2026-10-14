'use client';

import React, { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Building2, ArrowRight } from 'lucide-react';
import Link from 'next/link';

function FrontDeskRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'floor_plan' || tab === 'floorplan') {
      router.replace('/hotel/stay-view?mode=floorplan');
    } else {
      router.replace('/hotel/check-in');
    }
  }, [router, searchParams]);

  return (
    <div className="erp-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
      <div className="erp-card" style={{ maxWidth: 460, textAlign: 'center', padding: 32 }}>
        <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(37,99,235,0.1)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <Building2 size={24} />
        </div>
        <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 8px' }}>Mengalihkan Operasional Front Desk...</h2>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 20px' }}>
          Denah Lantai kini terintegrasi langsung di <strong>Stay View</strong>, dan antrean operasional berada di <strong>Kedatangan & Keberangkatan</strong>.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <Link
            href="/hotel/stay-view"
            className="erp-btn erp-btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <span>Buka Stay View</span>
            <ArrowRight size={14} />
          </Link>
          <Link
            href="/hotel/check-in"
            className="erp-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <span>Antrean Tamu</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function FrontDeskPage() {
  return (
    <Suspense fallback={null}>
      <FrontDeskRedirectContent />
    </Suspense>
  );
}

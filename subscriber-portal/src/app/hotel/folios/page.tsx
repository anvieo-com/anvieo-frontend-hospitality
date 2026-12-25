'use client';

import React, { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CreditCard, ArrowRight } from 'lucide-react';
import Link from 'next/link';

function FoliosRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const folioId = searchParams.get('folio_id') || searchParams.get('id');
    const search = searchParams.get('search');
    if (folioId) {
      router.replace(`/hotel/stay-view?folio_id=${encodeURIComponent(folioId)}`);
    } else if (search) {
      router.replace(`/hotel/stay-view?search=${encodeURIComponent(search)}`);
    } else {
      router.replace('/hotel/stay-view?action=folio');
    }
  }, [router, searchParams]);

  return (
    <div className="erp-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
      <div className="erp-card" style={{ maxWidth: 460, textAlign: 'center', padding: 32 }}>
        <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(37,99,235,0.1)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <CreditCard size={24} />
        </div>
        <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 8px' }}>Mengalihkan ke Kasir & Folio Stay View...</h2>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 20px' }}>
          Manajemen Folio, Split Bill, dan Penagihan Tamu kini terintegrasi langsung di kartu kamar <strong>Stay View (Tape Chart)</strong>.
        </p>
        <Link
          href="/hotel/stay-view?action=folio"
          className="erp-btn erp-btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <span>Buka Stay View (Folio)</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

export default function GuestFoliosPage() {
  return (
    <Suspense fallback={null}>
      <FoliosRedirectContent />
    </Suspense>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

interface AnalyticsAccessDeniedProps {
  pageTitle: string;
}

export default function AnalyticsAccessDenied({ pageTitle }: AnalyticsAccessDeniedProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '65vh', padding: 24 }}>
      <div style={{
        background: 'var(--surface, #ffffff)',
        border: '1px solid var(--border, #e2e8f0)',
        borderRadius: 14,
        padding: '40px 36px',
        textAlign: 'center',
        maxWidth: 460,
        boxShadow: '0 4px 16px rgba(0,0,0,0.06)'
      }}>
        <div style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          background: '#fee2e2',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 18px',
          color: '#ef4444'
        }}>
          <AlertTriangle size={32} />
        </div>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-dark, #0f172a)', marginBottom: 8 }}>
          Hak Akses Terbatas
        </h2>
        <p style={{ fontSize: 13, color: 'var(--text-muted, #64748b)', lineHeight: 1.6, marginBottom: 24 }}>
          Anda belum memiliki izin akses untuk modul <strong>{pageTitle}</strong>. Hubungi Administrator untuk menambahkan hak akses pada menu Master Group & Role.
        </p>
        <Link
          href="/dashboard"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 22px',
            borderRadius: 8,
            background: 'var(--primary, #2563eb)',
            color: '#ffffff',
            fontSize: 13,
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          <ArrowLeft size={16} />
          Kembali ke Overview Dashboard
        </Link>
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface AgingPiutangLine {
  ar_number: string;
  customer_name: string;
  due_date: string;
  total: number;
  paid: number;
  outstanding: number;
  days_overdue: number;
  bucket: string;
}

interface AgingPiutangData {
  lines: AgingPiutangLine[];
  summary: {
    belum_jatuh_tempo: number;
    bucket_1_30: number;
    bucket_31_60: number;
    bucket_61_90: number;
    bucket_gt_90: number;
  };
  total_outstanding: number;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function AgingPiutangPage() {
  const { canRead } = usePerm('/finance/laporan/aging-piutang');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AgingPiutangData | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await api.get('/finance/reports/aging-piutang');
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); } finally { setLoading(false); }
  };

  const bucketColor = (bucket: string) => {
    if (bucket === 'Belum Jatuh Tempo') return '#16a34a';
    if (bucket === '1-30') return '#ca8a04';
    if (bucket === '31-60') return '#ea580c';
    if (bucket === '61-90') return '#dc2626';
    return '#7f1d1d';
  };

  const summaryCards = data ? [
    { label: 'Belum Jatuh Tempo', value: data.summary.belum_jatuh_tempo, color: '#16a34a', bg: '#f0fdf4' },
    { label: '1-30 Hari', value: data.summary.bucket_1_30, color: '#ca8a04', bg: '#fefce8' },
    { label: '31-60 Hari', value: data.summary.bucket_31_60, color: '#ea580c', bg: '#fff7ed' },
    { label: '61-90 Hari', value: data.summary.bucket_61_90, color: '#dc2626', bg: '#fef2f2' },
    { label: '>90 Hari', value: data.summary.bucket_gt_90, color: '#7f1d1d', bg: '#fdf2f8' },
  ] : [];

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat aging piutang..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Aging Piutang</div>
          <div className="erp-topbar-sub">Laporan umur piutang usaha</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <button className="erp-btn erp-btn-primary" onClick={fetchReport} disabled={loading} style={{ height: 34 }}>
              {loading ? <Loader2 size={14} className="erp-spin" /> : <Search size={14} />} Tampilkan
            </button>
          </div>
        </div>

        {data && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {summaryCards.map((card, idx) => (
                <div key={idx} className="erp-card" style={{ flex: '1 1 160px', padding: 14, background: card.bg }}>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>{card.label}</div>
                  <div style={{ fontSize: 18, fontWeight: 800, fontFamily: 'monospace', color: card.color }}>{fmt(card.value)}</div>
                </div>
              ))}
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={16} color="#2563eb" />
                <span style={{ fontSize: 14, fontWeight: 700 }}>Total Outstanding</span>
                <span style={{ fontSize: 18, fontWeight: 900, fontFamily: 'monospace', color: '#2563eb', marginLeft: 'auto' }}>{fmt(data.total_outstanding)}</span>
              </div>
            </div>

            <div className="erp-card">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 120 }}>No. AR</th>
                    <th>Customer</th>
                    <th style={{ width: 100 }}>Jatuh Tempo</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                    <th style={{ textAlign: 'right' }}>Dibayar</th>
                    <th style={{ textAlign: 'right' }}>Outstanding</th>
                    <th style={{ textAlign: 'right' }}>Hari Lewat</th>
                    <th style={{ width: 120 }}>Bucket</th>
                  </tr>
                </thead>
                <tbody>
                  {(!data.lines || data.lines.length === 0) ? (
                    <tr><td colSpan={8} style={{ textAlign: 'center', padding: 30, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data piutang</td></tr>
                  ) : (data.lines || []).map((line, idx) => (
                    <tr key={idx}>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#2563eb' }}>{line.ar_number}</td>
                      <td style={{ fontSize: 12 }}>{line.customer_name}</td>
                      <td style={{ fontSize: 12 }}>{line.due_date}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(line.total)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{fmt(line.paid)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{fmt(line.outstanding)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: line.days_overdue > 0 ? '#dc2626' : 'var(--text-faint)' }}>{line.days_overdue}</td>
                      <td>
                        <span style={{
                          fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 10,
                          background: bucketColor(line.bucket) + '18',
                          color: bucketColor(line.bucket),
                        }}>{line.bucket}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!data && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <Clock size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Klik &quot;Tampilkan&quot; untuk melihat laporan aging piutang.</p>
          </div>
        )}
      </div>
    </div>
  );
}

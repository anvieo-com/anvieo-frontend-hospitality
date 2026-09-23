'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft, FileText, BarChart3, PieChart, TrendingUp, RefreshCw, AlertTriangle,
  Medal, Clock,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

interface Quotation {
  id: string;
  quotation_number: string;
  status: string;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  valid_until?: string;
  created_at?: string;
  updated_at?: string;
  contact_id?: string;
  company_id?: string;
}

const CHART_COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#db2777', '#65a30d', '#ea580c', '#4f46e5'];
const MEDAL_COLORS = ['#d97706', '#94a3b8', '#b45309'];

const fmtMonth = (d: Date) => d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });

function histBucket(discount: number) {
  if (discount <= 0) return '0%';
  if (discount <= 5) return '1-5%';
  if (discount <= 10) return '6-10%';
  if (discount <= 15) return '11-15%';
  if (discount <= 20) return '16-20%';
  if (discount <= 30) return '21-30%';
  return '30%+';
}

const HIST_LABELS = ['0%', '1-5%', '6-10%', '11-15%', '16-20%', '21-30%', '30%+'];

export default function QuotationReportsPage() {
  const { canRead } = usePerm('/crm/quotations');

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const pages = await Promise.all([
        api.get('/crm/quotations?page=1&limit=100'),
        api.get('/crm/quotations?page=2&limit=100').catch(() => ({ data: [] })),
        api.get('/crm/quotations?page=3&limit=100').catch(() => ({ data: [] })),
      ]);
      setQuotations(pages.flatMap((p: any) => p.data || []));
    } catch (e: any) { notify(e?.message || 'Gagal memuat data laporan', false); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (canRead) fetchData(); }, [canRead, fetchData]);

  // 1) ACCEPT RATE TREND (per month)
  const acceptRateTrend = useMemo(() => {
    const map = new Map<string, { total: number; accepted: number }>();
    quotations.forEach((q) => {
      if (!q.created_at) return;
      const d = new Date(q.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const cur = map.get(key) || { total: 0, accepted: 0 };
      cur.total += 1;
      if (q.status === 'accepted') cur.accepted += 1;
      map.set(key, cur);
    });
    const months: { key: string; label: string; rate: number; total: number; accepted: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const cur = map.get(key) || { total: 0, accepted: 0 };
      months.push({ key, label: fmtMonth(d), rate: cur.total ? +(cur.accepted / cur.total * 100).toFixed(1) : 0, total: cur.total, accepted: cur.accepted });
    }
    return months;
  }, [quotations]);
  const maxRate = Math.max(1, ...acceptRateTrend.map((m) => m.rate));

  // 2) BY STATUS (pie)
  const byStatus = useMemo(() => {
    const map = new Map<string, number>();
    quotations.forEach((q) => map.set(q.status, (map.get(q.status) || 0) + 1));
    return [...map.entries()].map(([status, count]) => ({ status, count })).sort((a, b) => b.count - a.count);
  }, [quotations]);
  const statusTotal = byStatus.reduce((s, x) => s + x.count, 0) || 1;
  const statusPie = useMemo(() => {
    let acc = 0;
    const stops = byStatus.map((s, i) => {
      const from = (acc / statusTotal) * 100;
      acc += s.count;
      const to = (acc / statusTotal) * 100;
      return `${CHART_COLORS[i % CHART_COLORS.length]} ${from}% ${to}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  }, [byStatus, statusTotal]);

  // 3) VALUE QUOTED VS ACCEPTED per month
  const valueByMonth = useMemo(() => {
    const months: { key: string; label: string; quoted: number; accepted: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({ key, label: fmtMonth(d), quoted: 0, accepted: 0 });
    }
    quotations.forEach((q) => {
      if (!q.created_at) return;
      const d = new Date(q.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const m = months.find((x) => x.key === key);
      if (!m) return;
      m.quoted += Number(q.total_amount || 0);
      if (q.status === 'accepted') m.accepted += Number(q.total_amount || 0);
    });
    return months;
  }, [quotations]);
  const maxValue = Math.max(1, ...valueByMonth.map((m) => Math.max(m.quoted, m.accepted)));

  // 4) DISCOUNT DISTRIBUTION (histogram)
  const discountHist = useMemo(() => {
    const buckets = new Map<string, number>();
    HIST_LABELS.forEach((l) => buckets.set(l, 0));
    quotations.forEach((q) => {
      const bucket = histBucket(Number(q.discount_amount || 0));
      buckets.set(bucket, (buckets.get(bucket) || 0) + 1);
    });
    return HIST_LABELS.map((label) => ({ label, count: buckets.get(label) || 0 }));
  }, [quotations]);
  const maxHist = Math.max(1, ...discountHist.map((h) => h.count));

  // 5) AVG TIME TO ACCEPT per month (updated_at - created_at for accepted)
  const avgTimeToAccept = useMemo(() => {
    const months: { key: string; label: string; hours: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({ key, label: fmtMonth(d), hours: 0 });
    }
    const byMonth = new Map<string, number[]>();
    quotations.forEach((q) => {
      if (q.status !== 'accepted' || !q.created_at || !q.updated_at) return;
      const d = new Date(q.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const hours = (new Date(q.updated_at).getTime() - d.getTime()) / (1000 * 60 * 60);
      const arr = byMonth.get(key) || [];
      arr.push(hours);
      byMonth.set(key, arr);
    });
    months.forEach((m) => {
      const arr = byMonth.get(m.key);
      if (arr && arr.length) m.hours = +(arr.reduce((s, v) => s + v, 0) / arr.length).toFixed(1);
    });
    return months;
  }, [quotations]);
  const maxAvgHours = Math.max(1, ...avgTimeToAccept.map((m) => m.hours));

  // 6) EXPIRED
  const expired = useMemo(() => quotations.filter((q) => q.status === 'expired').sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).slice(0, 20), [quotations]);

  // 7) TOP QUOTATIONS
  const topQuotations = useMemo(() => [...quotations].sort((a, b) => Number(b.total_amount || 0) - Number(a.total_amount || 0)).slice(0, 10), [quotations]);

  if (!canRead) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat laporan.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Menyusun laporan..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/crm/quotations" className="erp-btn-icon" style={{ textDecoration: 'none' }}><ArrowLeft size={15} /></Link>
          <div>
            <div className="erp-topbar-title">Laporan Quotation</div>
            <div className="erp-topbar-sub">Analisis performa penawaran harga (maks. 300 data terbaru)</div>
          </div>
        </div>
        <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Refresh</button>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          {/* 1) ACCEPT RATE TREND (line-style bars) */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <TrendingUp size={15} style={{ color: '#059669' }} />
              <span>Tingkat Penerimaan (6 Bulan)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 150 }}>
              {acceptRateTrend.map((m, i) => (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-main)' }}>{m.rate}%</span>
                  <div className="dark-keep-bg" style={{ width: '100%', maxWidth: 48, height: `${(m.rate / maxRate) * 100}%`, minHeight: m.rate > 0 ? 6 : 2, background: '#059669', borderRadius: '6px 6px 0 0', opacity: 0.85 }} />
                  <span style={{ fontSize: 10.5, color: '#94a3b8' }}>{m.label}</span>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 10 }}>
              {acceptRateTrend.reduce((s, m) => s + m.accepted, 0)} diterima dari {acceptRateTrend.reduce((s, m) => s + m.total, 0)} quotation
            </div>
          </div>

          {/* 2) STATUS PIE */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <PieChart size={15} style={{ color: '#7c3aed' }} />
              <span>Distribusi Status</span>
            </div>
            <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="dark-keep-bg" style={{ width: 150, height: 150, borderRadius: '50%', flexShrink: 0, background: statusPie }}>
                <div style={{ width: 90, height: 90, borderRadius: '50%', margin: '30px auto', background: 'var(--surface, #fff)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                  <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main)' }}>{fmt(statusTotal)}</span>
                  <span style={{ fontSize: 9.5, color: '#94a3b8', textTransform: 'uppercase' }}>Total</span>
                </div>
              </div>
              <div style={{ flex: 1, minWidth: 160 }}>
                {byStatus.length === 0 && <div style={{ color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>}
                {byStatus.map((s, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
                    <span className="dark-keep-bg" style={{ width: 10, height: 10, borderRadius: 3, background: CHART_COLORS[i % CHART_COLORS.length], flexShrink: 0 }} />
                    <span style={{ fontSize: 11.5, flex: 1, color: 'var(--text-main)', textTransform: 'capitalize' }}>{s.status.replace('_', ' ')}</span>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>{s.count}</span>
                    <span style={{ fontSize: 10.5, color: '#94a3b8', width: 38, textAlign: 'right' }}>{Math.round(s.count / statusTotal * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          {/* 3) VALUE QUOTED VS ACCEPTED */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <BarChart3 size={15} style={{ color: '#2563eb' }} />
              <span>Nilai Quoted vs Accepted (per bulan)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 150 }}>
              {valueByMonth.map((m, i) => (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
                  <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: '100%', width: '100%', justifyContent: 'center' }}>
                    <div className="dark-keep-bg" style={{ width: 14, height: `${(m.quoted / maxValue) * 100}%`, minHeight: m.quoted > 0 ? 4 : 2, background: '#2563eb', borderRadius: '3px 3px 0 0', opacity: 0.8 }} />
                    <div className="dark-keep-bg" style={{ width: 14, height: `${(m.accepted / maxValue) * 100}%`, minHeight: m.accepted > 0 ? 4 : 2, background: '#059669', borderRadius: '3px 3px 0 0', opacity: 0.9 }} />
                  </div>
                  <span style={{ fontSize: 10.5, color: '#94a3b8' }}>{m.label.split(' ')[0]}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 16, marginTop: 10, justifyContent: 'center', fontSize: 10.5 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="dark-keep-bg" style={{ width: 10, height: 10, borderRadius: 3, background: '#2563eb' }} /> Quoted</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="dark-keep-bg" style={{ width: 10, height: 10, borderRadius: 3, background: '#059669' }} /> Accepted</span>
            </div>
          </div>

          {/* 4) DISCOUNT DISTRIBUTION */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <BarChart3 size={15} style={{ color: '#d97706' }} />
              <span>Distribusi Diskon</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 150 }}>
              {discountHist.map((h, i) => (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-main)' }}>{h.count}</span>
                  <div className="dark-keep-bg" style={{ width: '100%', maxWidth: 40, height: `${(h.count / maxHist) * 100}%`, minHeight: h.count > 0 ? 4 : 2, background: '#d97706', borderRadius: '4px 4px 0 0', opacity: 0.85 }} />
                  <span style={{ fontSize: 9, color: '#94a3b8', textAlign: 'center' }}>{h.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          {/* 5) AVG TIME TO ACCEPT */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <Clock size={15} style={{ color: '#7c3aed' }} />
              <span>Rata-rata Waktu Hingga Diterima (jam)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 150 }}>
              {avgTimeToAccept.map((m, i) => (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-main)' }}>{m.hours}h</span>
                  <div className="dark-keep-bg" style={{ width: '100%', maxWidth: 48, height: `${(m.hours / maxAvgHours) * 100}%`, minHeight: m.hours > 0 ? 6 : 2, background: '#7c3aed', borderRadius: '6px 6px 0 0', opacity: 0.85 }} />
                  <span style={{ fontSize: 10.5, color: '#94a3b8' }}>{m.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 6) EXPIRED LIST */}
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={15} style={{ color: '#dc2626' }} />
              <span style={{ fontSize: 13, fontWeight: 700 }}>Quotation Kedaluwarsa ({expired.length})</span>
            </div>
            <table className="erp-table">
              <thead><tr><th>Nomor</th><th>Total</th><th>Berlaku S/D</th><th>Dibuat</th></tr></thead>
              <tbody>
                {expired.length === 0 && (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Tidak ada quotation kedaluwarsa</td></tr>
                )}
                {expired.map((q) => (
                  <tr key={q.id}>
                    <td>
                      <Link href={`/crm/quotations/${q.id}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>{q.quotation_number}</Link>
                    </td>
                    <td>{formatIDR(Number(q.total_amount || 0))}</td>
                    <td>{fmtDate(q.valid_until)}</td>
                    <td>{fmtDate(q.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 7) TOP QUOTATIONS */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Medal size={15} style={{ color: '#d97706' }} />
            <span style={{ fontSize: 13, fontWeight: 700 }}>Top Quotations (by Total)</span>
          </div>
          <table className="erp-table">
            <thead><tr><th>#</th><th>Nomor</th><th>Status</th><th>Total</th><th>Diskon</th><th>Dibuat</th></tr></thead>
            <tbody>
              {topQuotations.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada data</td></tr>
              )}
              {topQuotations.map((q, i) => (
                <tr key={q.id}>
                  <td style={{ width: 40 }}>
                    <span className="dark-keep-bg" style={{ width: 28, height: 28, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12, background: i < 3 ? MEDAL_COLORS[i] : 'var(--border, #e2e8f0)', color: i < 3 ? '#fff' : '#94a3b8' }}>
                      {i + 1}
                    </span>
                  </td>
                  <td>
                    <Link href={`/crm/quotations/${q.id}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>{q.quotation_number}</Link>
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{q.status.replace('_', ' ')}</td>
                  <td style={{ fontWeight: 700 }}>{formatIDR(Number(q.total_amount || 0))}</td>
                  <td>{formatIDR(Number(q.discount_amount || 0))}</td>
                  <td>{fmtDate(q.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 12, fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 6 }}>
          <FileText size={12} /> Total data dianalisis: {fmt(quotations.length)} quotation
        </div>
      </div>
</div>
  );
}

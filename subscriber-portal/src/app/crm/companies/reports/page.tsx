'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft, Building2, BarChart3, PieChart, Trophy, TrendingUp, RefreshCw, Medal,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);
const fmtCompact = (num: number) => {
  if (num >= 1_000_000_000) return `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(num / 1_000_000_000)} M`;
  if (num >= 1_000_000) return `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(num / 1_000_000)} Jt`;
  return formatIDR(num);
};

interface Company {
  id: string;
  name: string;
  industry_name?: string;
  segment_name?: string;
  annual_revenue?: number;
  created_at?: string;
}

const CHART_COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#db2777', '#65a30d', '#ea580c', '#4f46e5'];
const MEDAL_COLORS = ['#d97706', '#94a3b8', '#b45309'];

export default function CompanyReportsPage() {
  const { canRead } = usePerm('/crm/companies');

  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const pages = await Promise.all([
        api.get('/crm/companies?page=1&limit=100'),
        api.get('/crm/companies?page=2&limit=100').catch(() => ({ data: [] })),
        api.get('/crm/companies?page=3&limit=100').catch(() => ({ data: [] })),
      ]);
      setCompanies(pages.flatMap((p: any) => p.data || []));
    } catch (e: any) { notify(e?.message || 'Gagal memuat data laporan', false); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (canRead) fetchData(); }, [canRead, fetchData]);

  // 1) PERUSAHAAN PER INDUSTRI (BAR)
  const byIndustry = useMemo(() => {
    const map = new Map<string, number>();
    companies.forEach((c) => {
      const key = c.industry_name || 'Tanpa Industri';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [companies]);
  const maxIndustry = Math.max(1, ...byIndustry.map((i) => i.count));

  // 2) PERUSAHAAN PER SEGMEN (PIE)
  const bySegment = useMemo(() => {
    const map = new Map<string, number>();
    companies.forEach((c) => {
      const key = c.segment_name || 'Tanpa Segmen';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [companies]);
  const segmentTotal = bySegment.reduce((s, x) => s + x.count, 0) || 1;
  const segmentPie = useMemo(() => {
    let acc = 0;
    const stops = bySegment.map((s, i) => {
      const from = (acc / segmentTotal) * 100;
      acc += s.count;
      const to = (acc / segmentTotal) * 100;
      return `${CHART_COLORS[i % CHART_COLORS.length]} ${from}% ${to}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  }, [bySegment, segmentTotal]);

  // 3) TOP CUSTOMERS LEADERBOARD (berdasarkan annual revenue)
  const topCustomers = useMemo(
    () => [...companies]
      .filter((c) => Number(c.annual_revenue || 0) > 0)
      .sort((a, b) => Number(b.annual_revenue) - Number(a.annual_revenue))
      .slice(0, 10),
    [companies]
  );

  // 4) REVENUE PER PERUSAHAAN (TOP 10 BAR)
  const revenueByCompany = useMemo(
    () => [...companies]
      .filter((c) => Number(c.annual_revenue || 0) > 0)
      .sort((a, b) => Number(b.annual_revenue) - Number(a.annual_revenue))
      .slice(0, 10),
    [companies]
  );
  const maxRevenue = Math.max(1, ...revenueByCompany.map((c) => Number(c.annual_revenue || 0)));

  // 5) PERTUMBUHAN PERUSAHAAN BARU (6 bulan)
  const growthTrend = useMemo(() => {
    const months: { key: string; label: string; count: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString('id-ID', { month: 'short' }), count: 0 });
    }
    companies.forEach((c) => {
      if (!c.created_at) return;
      const d = new Date(c.created_at);
      const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (m) m.count++;
    });
    return months;
  }, [companies]);
  const maxGrowth = Math.max(1, ...growthTrend.map((m) => m.count));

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
          <Link href="/crm/companies" className="erp-btn-icon" style={{ textDecoration: 'none' }}><ArrowLeft size={15} /></Link>
          <div>
            <div className="erp-topbar-title">Laporan Perusahaan</div>
            <div className="erp-topbar-sub">Analisis industri, segmen & revenue (maks. 300 data terbaru)</div>
          </div>
        </div>
        <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Refresh</button>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          {/* 1) PER INDUSTRI (BAR) */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <BarChart3 size={15} style={{ color: '#2563eb' }} />
              <span>Perusahaan per Industri</span>
            </div>
            {byIndustry.length === 0 && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>}
            {byIndustry.map((item, i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.name}</span>
                  <span style={{ fontWeight: 700, color: '#2563eb' }}>{item.count}</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${(item.count / maxIndustry) * 100}%`, background: CHART_COLORS[i % CHART_COLORS.length], borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>

          {/* 2) PER SEGMEN (PIE) */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <PieChart size={15} style={{ color: '#7c3aed' }} />
              <span>Perusahaan per Segmen</span>
            </div>
            <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="dark-keep-bg" style={{ width: 150, height: 150, borderRadius: '50%', flexShrink: 0, background: segmentPie }}>
                <div style={{ width: 90, height: 90, borderRadius: '50%', margin: '30px auto', background: 'var(--surface, #fff)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                  <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main)' }}>{fmt(segmentTotal)}</span>
                  <span style={{ fontSize: 9.5, color: '#94a3b8', textTransform: 'uppercase' }}>Perusahaan</span>
                </div>
              </div>
              <div style={{ flex: 1, minWidth: 160 }}>
                {bySegment.length === 0 && <div style={{ color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>}
                {bySegment.map((s, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
                    <span className="dark-keep-bg" style={{ width: 10, height: 10, borderRadius: 3, background: CHART_COLORS[i % CHART_COLORS.length], flexShrink: 0 }} />
                    <span style={{ fontSize: 11.5, flex: 1, color: 'var(--text-main)' }}>{s.name}</span>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>{s.count}</span>
                    <span style={{ fontSize: 10.5, color: '#94a3b8', width: 38, textAlign: 'right' }}>{Math.round((s.count / segmentTotal) * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 3) TOP CUSTOMERS LEADERBOARD */}
        <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
          <div className="erp-card-label" style={{ marginBottom: 16 }}>
            <Trophy size={15} style={{ color: '#d97706' }} />
            <span>Top Customers Leaderboard (Annual Revenue)</span>
          </div>
          {topCustomers.length === 0 && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data revenue</div>}
          {topCustomers.map((c, i) => (
            <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < topCustomers.length - 1 ? '1px solid var(--border)' : 'none' }}>
              <div
                className="dark-keep-bg"
                style={{
                  width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                  background: i < 3 ? MEDAL_COLORS[i] : 'var(--border, #e2e8f0)',
                  color: i < 3 ? '#fff' : '#94a3b8',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13,
                }}
              >
                {i < 3 ? <Medal size={15} /> : i + 1}
              </div>
              <Link href={`/crm/companies/${c.id}`} style={{ flex: 1, fontWeight: 600, fontSize: 13, color: 'var(--text-main)', textDecoration: 'none' }}>
                {c.name}
                {c.industry_name && <span style={{ fontSize: 10.5, color: '#94a3b8', marginLeft: 8 }}>{c.industry_name}</span>}
              </Link>
              <span style={{ fontWeight: 700, fontSize: 13, color: '#059669' }}>{fmtCompact(Number(c.annual_revenue || 0))}</span>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          {/* 4) REVENUE PER PERUSAHAAN */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <TrendingUp size={15} style={{ color: '#059669' }} />
              <span>Revenue per Perusahaan (Top 10)</span>
            </div>
            {revenueByCompany.length === 0 && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>}
            {revenueByCompany.map((c, i) => (
              <div key={c.id} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                  <Link href={`/crm/companies/${c.id}`} style={{ fontWeight: 600, color: 'var(--text-main)', textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '60%' }}>
                    {c.name}
                  </Link>
                  <span style={{ fontWeight: 700, color: '#059669' }}>{fmtCompact(Number(c.annual_revenue || 0))}</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${(Number(c.annual_revenue || 0) / maxRevenue) * 100}%`, background: '#059669', borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>

          {/* 5) PERTUMBUHAN PERUSAHAAN BARU */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <BarChart3 size={15} style={{ color: '#7c3aed' }} />
              <span>Pertumbuhan Perusahaan Baru (6 Bulan)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 170 }}>
              {growthTrend.map((m, i) => (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>{m.count}</span>
                  <div
                    className="dark-keep-bg"
                    style={{ width: '100%', maxWidth: 48, height: `${(m.count / maxGrowth) * 100}%`, minHeight: m.count > 0 ? 6 : 2, background: '#7c3aed', borderRadius: '6px 6px 0 0', opacity: 0.85 }}
                  />
                  <span style={{ fontSize: 10.5, color: '#94a3b8' }}>{m.label}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 12, fontSize: 11, color: '#94a3b8' }}>
              Total: {fmt(companies.length)} perusahaan dianalisis
            </div>
          </div>
        </div>
      </div>
</div>
  );
}

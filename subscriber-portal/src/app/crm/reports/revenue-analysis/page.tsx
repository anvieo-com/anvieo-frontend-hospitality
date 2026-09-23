'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  DollarSign, RefreshCw, Download, Printer, PieChart, BarChart3,
  TrendingUp, Globe, Package, AlertTriangle, MapPin, ShoppingCart,
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const formatIDR = (num: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(num) || 0);

const SEGMENT_COLORS: Record<string, string> = {
  product: '#2563eb', service: '#059669', hybrid: '#d97706', subscription: '#7c3aed', other: '#64748b',
};

const DEAL_TYPE_LABELS: Record<string, string> = {
  product: 'Produk', service: 'Jasa', hybrid: 'Hybrid', subscription: 'Langganan', other: 'Lainnya',
};

export default function RevenueAnalysisPage() {
  const { canRead } = usePerm('/crm/reports');
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('year');

  const [analyticsRes, setAnalyticsRes] = useState<any>({});
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);

  const fetchData = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const [analyticsRes, oppRes, companyRes] = await Promise.all([
        api.get(`/crm/analytics/revenue?period=${period}&group_by=month`).catch(() => ({ data: {} })),
        api.get(`/crm/opportunities?limit=1000`).catch(() => ({ data: [] })),
        api.get(`/crm/companies?limit=200`).catch(() => ({ data: [] })),
        api.get(`/crm/pipeline-stages`).catch(() => ({ data: [] })),
      ]);
      setAnalyticsRes(analyticsRes.data || {});
      const oppData = Array.isArray(oppRes.data) ? oppRes.data : (oppRes.data?.items || oppRes.data?.data || []);
      const companyData = Array.isArray(companyRes.data) ? companyRes.data : (companyRes.data?.items || companyRes.data?.data || []);
      setOpportunities(oppData);
      setCompanies(companyData);
    } catch (e: any) { console.error(e); }
    finally { setLoading(false); }
  }, [canRead, period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const wonOpps = useMemo(() => opportunities.filter((o) => o.won === true || o.stage_name === 'won' || o.status === 'won'), [opportunities]);
  const companyMap = useMemo(() => new Map(companies.map((c) => [String(c.id), c])), [companies]);

  const revenueBySegment = useMemo(() => {
    const items = analyticsRes.items || [];
     if (items.length > 0 && false) return items.map((i: any) => ({ name: i.name, value: Number(i.revenue), deals: i.deals }));
    const map = new Map<string, { revenue: number; deals: number }>();
    wonOpps.forEach((o) => {
      const key = o.deal_type || 'other';
      const cur = map.get(key) || { revenue: 0, deals: 0 };
      cur.revenue += Number(o.expected_revenue || 0);
      cur.deals += 1;
      map.set(key, cur);
    });
    return [...map.entries()].map(([key, v]) => ({ name: DEAL_TYPE_LABELS[key] || key, key, value: v.revenue, deals: v.deals })).sort((a, b) => b.value - a.value);
  }, [analyticsRes, wonOpps]);

  const revenueByTerritory = useMemo(() => {
    const items = analyticsRes.items || [];
    if (items.length > 0 && false) return items.map((i: any) => ({ name: i.name, value: Number(i.revenue), deals: i.deals }));
    const map = new Map<string, { revenue: number; deals: number }>();
    wonOpps.forEach((o) => {
      const company = companyMap.get(String(o.company_id));
      const key = company?.territory_name || company?.territory_id || 'Tidak ditentukan';
      const cur = map.get(key) || { revenue: 0, deals: 0 };
      cur.revenue += Number(o.expected_revenue || 0);
      cur.deals += 1;
      map.set(key, cur);
    });
    return [...map.entries()].map(([key, v]) => ({ name: key, value: v.revenue, deals: v.deals })).sort((a, b) => b.value - a.value);
  }, [analyticsRes, wonOpps, companyMap]);

  const revenueByDealType = useMemo(() => {
    const map = new Map<string, { revenue: number; deals: number }>();
    wonOpps.forEach((o) => {
      const key = o.deal_type || 'other';
      const cur = map.get(key) || { revenue: 0, deals: 0 };
      cur.revenue += Number(o.expected_revenue || 0);
      cur.deals += 1;
      map.set(key, cur);
    });
    return [...map.entries()].map(([key, v]) => ({ name: DEAL_TYPE_LABELS[key] || key, key, value: v.revenue, deals: v.deals, color: SEGMENT_COLORS[key] || '#64748b' })).sort((a, b) => b.value - a.value);
  }, [wonOpps]);

  const revenueTrend = useMemo(() => {
    const items = analyticsRes.items || [];
     if (items.length > 0 && false) return items.map((i: any) => ({ label: i.name, value: Number(i.revenue), deals: i.deals }));
    const months: { [key: string]: { revenue: number; deals: number } } = {};
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months[key] = { revenue: 0, deals: 0 };
    }
    wonOpps.forEach((o) => {
      if (o.actual_close_date) {
        const d = new Date(o.actual_close_date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (months[key]) months[key].revenue += Number(o.expected_revenue || 0);
        if (months[key]) months[key].deals += 1;
      }
    });
    return Object.entries(months).map(([key, v]) => ({
      label: new Date(parseInt(key.split('-')[0]), parseInt(key.split('-')[1]) - 1).toLocaleDateString('id-ID', { month: 'short' }),
      value: v.revenue, deals: v.deals,
    }));
  }, [analyticsRes, wonOpps, period]);

  const top10Customers = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; deals: number }>();
    wonOpps.forEach((o) => {
      const company = companyMap.get(String(o.company_id));
      const key = company?.name || o.company_name || 'Tidak diketahui';
      const cur = map.get(key) || { name: key, revenue: 0, deals: 0 };
      cur.revenue += Number(o.expected_revenue || 0);
      cur.deals += 1;
      map.set(key, cur);
    });
    return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  }, [wonOpps, companyMap]);

  const totalRevenue = useMemo(() => wonOpps.reduce((s, o) => s + Number(o.expected_revenue || 0), 0), [wonOpps]);

  const concentrationRisk = useMemo(() => {
    if (totalRevenue === 0) return { pct: 0, label: 'N/A', color: '#94a3b8' };
    const topRevenue = top10Customers.length > 0 ? top10Customers.reduce((s, c, i) => i < 3 ? s + c.revenue : s, 0) : 0;
    const pct = (topRevenue / totalRevenue) * 100;
    const color = pct > 50 ? '#dc2626' : pct > 30 ? '#d97706' : '#059669';
    return { pct, label: pct > 50 ? 'Tinggi' : pct > 30 ? 'Sedang' : 'Rendah', color };
  }, [totalRevenue, top10Customers]);

  const maxTrendVal = Math.max(1, ...revenueTrend.map((m: any) => m.value));
  const maxSegmentVal = Math.max(1, ...revenueBySegment.map((s: any) => s.value));
  const maxTerritoryVal = Math.max(1, ...revenueByTerritory.map((t: any) => t.value));

  const handleExport = () => {
    const headers = ['Customer', 'Revenue', 'Deals'];
    const rows = top10Customers.map((c) => [c.name, c.revenue, c.deals]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv));
    link.setAttribute('download', 'revenue-analysis.csv');
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  if (!canRead) return <div className="erp-page erp-scroll"><div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat laporan ini.</div></div>;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat analisis revenue..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(132,94,246,0.1)', color: '#8350d1', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><DollarSign size={20} /></div>
          <div>
            <div className="erp-topbar-title">Revenue Analysis</div>
            <div className="erp-topbar-sub">Deep dive revenue by segment, territory, product, deal type, tren, dan concentration risk</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 140 }} value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="month">Bulan Ini</option>
            <option value="quarter">Kuartal</option>
            <option value="year">Tahun Ini</option>
            <option value="all">All Time</option>
          </select>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Refresh</button>
          <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export</button>
          <button className="erp-btn" onClick={() => window.print()}><Printer size={14} /> Cetak</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Total Revenue (Won)', value: formatIDR(totalRevenue), color: '#059669', icon: DollarSign },
            { label: 'Total Deals (Won)', value: String(wonOpps.length), color: '#2563eb', icon: ShoppingCart },
            { label: 'Avg Deal Size', value: formatIDR(wonOpps.length > 0 ? totalRevenue / wonOpps.length : 0), color: '#d97706', icon: PieChart },
            { label: 'Top 3 Concentration', value: `${concentrationRisk.pct.toFixed(1)}%`, color: concentrationRisk.color, icon: BarChart3 },
            { label: 'Segmen Produk', value: String(revenueByDealType.length), color: '#7c3aed', icon: Package },
            { label: 'Wilayah Aktif', value: String(revenueByTerritory.length), color: '#0891b2', icon: MapPin },
          ].map((kpi, i) => (
            <div key={i} className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 4 }}><kpi.icon size={14} style={{ color: kpi.color }} /><span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8' }}>{kpi.label}</span></div>
              <div style={{ fontSize: 16, fontWeight: 700, color: kpi.color }}>{kpi.value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label">
              <PieChart size={15} style={{ color: '#2563eb' }} />
              <span>Revenue per Segment / Deal Type</span>
            </div>
            {revenueBySegment.length === 0 && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>}
            {revenueBySegment.map((s: any, i: number) => (
              <div key={s.key || i} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{s.name}</span>
                  <span style={{ fontFamily: 'monospace', fontSize: 10 }}>{formatIDR(s.value)} · {s.deals} deal</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${(s.value / maxSegmentVal) * 100}%`, background: SEGMENT_COLORS[s.key] || '#64748b', borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label">
              <MapPin size={15} style={{ color: '#7c3aed' }} />
              <span>Revenue per Wilayah</span>
            </div>
            {revenueByTerritory.length === 0 && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>}
            {revenueByTerritory.map((t: any, i: number) => (
              <div key={t.name || i} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{t.name}</span>
                  <span style={{ fontFamily: 'monospace', fontSize: 10 }}>{formatIDR(t.value)} · {t.deals} deal</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${(t.value / maxTerritoryVal) * 100}%`, background: '#2563eb', borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="erp-card" style={{ padding: 20, marginBottom: 24 }}>
          <div className="erp-card-label">
            <TrendingUp size={15} style={{ color: '#059669' }} />
            <span>Revenue Trend (12 Bulan Terakhir)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 150, paddingTop: 20 }}>
            {revenueTrend.map((m: any, i: number) => {
              const barH = (m.value / maxTrendVal) * 100;
              return (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-main)' }}>{m.value > 0 ? fmt(m.value / 1000000) + 'M' : '-'}</span>
                  <div className="dark-keep-bg" style={{ width: '70%', height: `${Math.min(100, barH)}%`, minHeight: 2, background: '#2563eb', borderRadius: '4px 4px 0 0' }} />
                  <span style={{ fontSize: 8, color: '#94a3b8', marginTop: 2, textAlign: 'center' }}>{m.label}</span>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 16, marginTop: 10, justifyContent: 'center', fontSize: 10.5 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span className="dark-keep-bg" style={{ width: 8, height: 8, borderRadius: 2, background: '#2563eb' }} /> Revenue (Won)</span>
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div className="erp-card-label" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <Globe size={15} style={{ color: '#0891b2' }} />
            <span>Revenue by Deal Type (Pie)</span>
          </div>
          <div style={{ padding: 20 }}>
            {revenueByDealType.length === 0 && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>}
            {revenueByDealType.map((d) => {
              const pct = totalRevenue > 0 ? (d.value / totalRevenue) * 100 : 0;
              return (
                <div key={d.key} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                  <div style={{ width: 12, height: 12, borderRadius: 3, background: d.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 11, minWidth: 80 }}>{d.name}</span>
                  <div style={{ flex: 1, height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                    <div className="dark-keep-bg" style={{ height: '100%', width: `${pct}%`, background: d.color, borderRadius: 4 }} />
                  </div>
                  <span style={{ fontFamily: 'monospace', fontSize: 10, minWidth: 80, textAlign: 'right' }}>{pct.toFixed(1)}% · {formatIDR(d.value)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden', marginTop: 16 }}>
          <div className="erp-card-label" style={{ padding: '16px 20px' }}>
            <AlertTriangle size={15} style={{ color: concentrationRisk.color }} />
            <span>Revenue Concentration Risk — Top 3 customers: {concentrationRisk.pct.toFixed(1)}% ({concentrationRisk.label})</span>
          </div>
          <table className="erp-table">
            <thead>
              <tr><th>#</th><th>Customer</th><th style={{ textAlign: 'right' }}>Revenue</th><th style={{ textAlign: 'right' }}>Deals</th><th style={{ textAlign: 'right' }}>% of Total</th></tr>
            </thead>
            <tbody>
              {top10Customers.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada data</td></tr>}
              {top10Customers.map((c, i) => {
                const pct = totalRevenue > 0 ? (c.revenue / totalRevenue) * 100 : 0;
                return (
                  <tr key={i}>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{i + 1}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{c.name}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatIDR(c.revenue)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{c.deals}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11, color: pct > 20 ? '#dc2626' : '#059669' }}>{pct.toFixed(1)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

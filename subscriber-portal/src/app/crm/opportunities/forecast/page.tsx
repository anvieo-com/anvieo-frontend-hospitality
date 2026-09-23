'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { ArrowLeft, RefreshCw, Download, TrendingUp } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface ForecastDeal {
  id: string;
  name: string;
  company_name?: string | null;
  forecast_category: string; // committed | best_case | worst_case | pipeline
  expected_revenue: number | string;
  probability: number | null;
  expected_close_date: string | null;
  owner_name?: string | null;
}

interface MonthBucket {
  month: string; // YYYY-MM
  committed: number;
  best_case: number;
  worst_case: number;
}

const CAT_LABELS: Record<string, string> = {
  committed: 'Committed',
  best_case: 'Best Case',
  worst_case: 'Worst Case',
  pipeline: 'Pipeline',
};

const CAT_COLORS: Record<string, string> = {
  committed: '#059669',
  best_case: '#2563eb',
  worst_case: '#d97706',
  pipeline: '#94a3b8',
};

const fmt = (n: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtRp = (n: number | string | null | undefined) => `Rp ${fmt(n)}`;
const fmtCompact = (n: number | string | null | undefined) => {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 1_000_000_000) return `${(v / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`;
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  return fmt(v);
};
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function GroupedBarChart({ data }: { data: MonthBucket[] }) {
  if (data.length === 0) return <div style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>Tidak ada data</div>;
  const max = Math.max(1, ...data.flatMap(d => [d.best_case, d.committed, d.worst_case]));
  const W = 720, H = 220, P = 36;
  const bw = (W - P * 2) / data.length;
  const barW = Math.min(16, (bw - 10) / 3);
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }} data-keep-color>
        {[0, 0.5, 1].map(f => (
          <line key={f} x1={P} x2={W - P / 2} y1={H - P - f * (H - P * 1.6)} y2={H - P - f * (H - P * 1.6)} stroke="#e2e8f0" strokeWidth="1" />
        ))}
        {data.map((d, i) => {
          const cx = P + i * bw + bw / 2;
          const bars = [
            { v: d.worst_case, c: CAT_COLORS.worst_case },
            { v: d.committed, c: CAT_COLORS.committed },
            { v: d.best_case, c: CAT_COLORS.best_case },
          ];
          return (
            <g key={d.month}>
              {bars.map((b, bi) => {
                const h = (b.v / max) * (H - P * 1.6);
                const x = cx - (barW * 3 + 6) / 2 + bi * (barW + 3);
                return (
                  <rect key={bi} x={x} y={H - P - h} width={barW} height={Math.max(0, h)} rx="3" fill={b.c}>
                    <title>{`${d.month} — ${CAT_LABELS[['worst_case', 'committed', 'best_case'][bi]]}: Rp ${fmt(b.v)}`}</title>
                  </rect>
                );
              })}
              <text x={cx} y={H - 12} textAnchor="middle" fontSize="9.5" fill="#94a3b8">
                {MONTH_LABELS[Number(d.month.slice(5, 7)) - 1] || d.month}
              </text>
            </g>
          );
        })}
        <text x={P} y={14} fontSize="10" fill="#94a3b8">Maks: {fmtCompact(max)}</text>
      </svg>
      <div style={{ display: 'flex', gap: 14, justifyContent: 'center', marginTop: 8, flexWrap: 'wrap' }}>
        {['committed', 'best_case', 'worst_case'].map(k => (
          <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700 }}>
            <span className="dark-keep-bg" style={{ width: 10, height: 10, borderRadius: 3, background: CAT_COLORS[k] }} />
            {CAT_LABELS[k]}
          </span>
        ))}
      </div>
    </>
  );
}

export default function ForecastPage() {
  const router = useRouter();
  const { can } = useCrmPerm('opportunities');
  const canExport = can('export');

  const yearNow = new Date().getFullYear();
  const [year, setYear] = useState(String(yearNow));
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [buckets, setBuckets] = useState<MonthBucket[]>([]);
  const [deals, setDeals] = useState<ForecastDeal[]>([]);
  const [annualTarget, setAnnualTarget] = useState<number | null>(null);
  const [targetInput, setTargetInput] = useState('');

  const fetchForecast = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/opportunities/forecast?year=${year}`);
      const d = res.data || {};
      setBuckets(d.monthly || []);
      setDeals(d.deals || []);
      if (d.annual_target != null) { setAnnualTarget(Number(d.annual_target)); setTargetInput(String(d.annual_target)); }
    } catch (e: any) { notify(e?.message || 'Gagal memuat forecast', false); }
    finally { setLoading(false); }
  }, [year]);

  useEffect(() => { fetchForecast(); }, [fetchForecast]);

  const totals = useMemo(() => {
    const t = { committed: 0, best_case: 0, worst_case: 0 };
    buckets.forEach(b => { t.committed += b.committed; t.best_case += b.best_case; t.worst_case += b.worst_case; });
    return t;
  }, [buckets]);

  const projection = useMemo(() => {
    const target = targetInput.trim() ? Number(targetInput) : null;
    // year-end projection: committed + 50% of best-case delta (realistic mid-case)
    const midCase = totals.committed + (totals.best_case - totals.committed) * 0.5;
    const projection = midCase;
    return {
      committed: totals.committed,
      bestCase: totals.best_case,
      worstCase: totals.worst_case,
      midCase: projection,
      target,
      gap: target != null ? projection - target : null,
      gapPct: target != null && target > 0 ? ((projection - target) / target) * 100 : null,
    };
  }, [totals, targetInput]);

  const dealsByCategory = useMemo(() => {
    const map: Record<string, ForecastDeal[]> = { committed: [], best_case: [], worst_case: [], pipeline: [] };
    deals.forEach(d => {
      const k = map[d.forecast_category] ? d.forecast_category : 'pipeline';
      map[k].push(d);
    });
    return map;
  }, [deals]);

  const handleExport = () => {
    const lines: string[] = [];
    lines.push(`FORECAST ${year}`);
    lines.push('Bulan,Committed,Best Case,Worst Case');
    buckets.forEach(b => lines.push([b.month, b.committed, b.best_case, b.worst_case].join(',')));
    lines.push('');
    lines.push('Kategori,Deal,Perusahaan,Nilai,Probabilitas,Target Close,Owner');
    Object.entries(dealsByCategory).forEach(([cat, list]) => {
      list.forEach(d => lines.push(
        [CAT_LABELS[cat], d.name, d.company_name || '', d.expected_revenue, d.probability ?? '', d.expected_close_date || '', d.owner_name || ''].join(',')
      ));
    });
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Forecast_${year}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/opportunities')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Forecast</div>
            <div className="erp-topbar-sub">Proyeksi pendapatan {year}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select className="erp-select" style={{ width: 110 }} value={year} onChange={e => setYear(e.target.value)}>
            {[yearNow + 1, yearNow, yearNow - 1, yearNow - 2].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button className="erp-btn erp-btn-icon" onClick={fetchForecast}><RefreshCw size={14} /></button>
          {canExport && <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loading} />

        {/* Summary + projection */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
          {[
            { label: 'Committed', value: fmtCompact(totals.committed), color: '#059669' },
            { label: 'Best Case', value: fmtCompact(totals.best_case), color: '#2563eb' },
            { label: 'Worst Case', value: fmtCompact(totals.worst_case), color: '#d97706' },
          ].map(c => (
            <div key={c.label} className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>{c.label}</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: c.color }} className="dark-keep-color">{c.value}</div>
            </div>
          ))}
          <div className="erp-card" style={{ padding: 16, borderColor: projection.gap != null ? (projection.gap >= 0 ? '#86efac' : '#fecaca') : undefined }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>Proyeksi Akhir Tahun (mid-case)</div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{fmtCompact(projection.midCase)}</div>
            <div style={{ fontSize: 11, marginTop: 4, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <input className="erp-input" style={{ width: 110, height: 24, fontSize: 11 }} type="number" placeholder="Target tahunan"
                value={targetInput} onChange={e => setTargetInput(e.target.value)} />
              {projection.gap != null && (
                <span style={{ fontWeight: 800, color: projection.gap >= 0 ? '#059669' : '#dc2626' }} data-keep-color>
                  {projection.gap >= 0 ? 'Surplus ' : 'Gap '}
                  {fmtCompact(Math.abs(projection.gap))} ({projection.gapPct?.toFixed(1)}%)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <TrendingUp size={15} />
            <span style={{ fontSize: 13, fontWeight: 800 }}>Committed vs Best Case vs Worst Case per Bulan</span>
          </div>
          <GroupedBarChart data={buckets} />
        </div>

        {/* Deal tables per category */}
        {['committed', 'best_case', 'worst_case', 'pipeline'].map(cat => (
          <div key={cat} className="erp-card" style={{ marginBottom: 16, overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px 6px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="dark-keep-bg" style={{ width: 10, height: 10, borderRadius: 5, background: CAT_COLORS[cat] }} />
              <span style={{ fontSize: 13, fontWeight: 800 }}>{CAT_LABELS[cat]}</span>
              <span style={{ fontSize: 11, color: '#64748b' }}>
                ({dealsByCategory[cat].length} deal · {fmtCompact(dealsByCategory[cat].reduce((a, d) => a + (Number(d.expected_revenue) || 0), 0))})
              </span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Deal</th>
                    <th>Perusahaan</th>
                    <th style={{ textAlign: 'right' }}>Nilai</th>
                    <th style={{ textAlign: 'right' }}>Probabilitas</th>
                    <th>Target Close</th>
                    <th>Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {dealsByCategory[cat].length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 18, color: '#94a3b8', fontSize: 12 }}>Tidak ada deal</td></tr>
                  ) : dealsByCategory[cat].map(d => (
                    <tr key={d.id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/crm/opportunities/${d.id}`)}>
                      <td style={{ fontWeight: 700 }}>{d.name}</td>
                      <td>{d.company_name || '-'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmtRp(d.expected_revenue)}</td>
                      <td style={{ textAlign: 'right' }}>{Number(d.probability) || 0}%</td>
                      <td style={{ fontSize: 12 }}>{fmtDate(d.expected_close_date)}</td>
                      <td style={{ fontSize: 12 }}>{d.owner_name || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
</div>
  );
}

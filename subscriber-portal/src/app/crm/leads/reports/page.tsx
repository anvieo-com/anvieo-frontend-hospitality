'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { ArrowLeft, Download, RefreshCw, BarChart3, TrendingUp, Filter } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface BySource { source: string; leads: number }
interface TrendPoint { period: string; leads: number }
interface FunnelStage { stage: string; label: string; count: number }
interface SourcePerf {
  source: string; leads: number; qualified: number; converted: number;
  conversion_rate: number; avg_time_to_qualify_days: number | null;
}
interface RepPerf {
  rep: string; assigned: number; qualified: number; converted: number; conversion_rate: number;
}

const REPORT_COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#65a30d', '#db2777'];

const PERIODS = [
  { value: '30d', label: '30 Hari' },
  { value: '90d', label: '90 Hari' },
  { value: '6m', label: '6 Bulan' },
  { value: '12m', label: '12 Bulan' },
  { value: 'ytd', label: 'Tahun Ini' },
  { value: 'all', label: 'Semua' },
];

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const fmtPct = (n: number) => `${(Number(n) || 0).toFixed(1)}%`;

function BarChart({ data }: { data: BySource[] }) {
  const max = Math.max(1, ...data.map(d => d.leads));
  if (data.length === 0) return <div style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>Tidak ada data</div>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {data.map((d, i) => (
        <div key={d.source} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 48px', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={d.source}>
            {d.source}
          </span>
          <div style={{ height: 18, background: 'var(--erp-border, #e2e8f0)', borderRadius: 9, overflow: 'hidden' }}>
            <div className="dark-keep-bg" style={{
              height: '100%', width: `${(d.leads / max) * 100}%`,
              background: REPORT_COLORS[i % REPORT_COLORS.length], borderRadius: 9,
            }} />
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, textAlign: 'right' }}>{fmt(d.leads)}</span>
        </div>
      ))}
    </div>
  );
}

function LineChart({ data }: { data: TrendPoint[] }) {
  if (data.length === 0) return <div style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>Tidak ada data</div>;
  const W = 640, H = 180, P = 28;
  const max = Math.max(1, ...data.map(d => d.leads));
  const stepX = data.length > 1 ? (W - P * 2) / (data.length - 1) : 0;
  const pts = data.map((d, i) => ({
    x: P + i * stepX,
    y: H - P - (d.leads / max) * (H - P * 2),
    ...d,
  }));
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${path} L${pts[pts.length - 1].x.toFixed(1)},${H - P} L${pts[0].x.toFixed(1)},${H - P} Z`;
  const labelEvery = Math.ceil(data.length / 8);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }} data-keep-color>
      <defs>
        <linearGradient id="leadTrendFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563eb" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#2563eb" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map(f => (
        <line key={f} x1={P} x2={W - P} y1={H - P - f * (H - P * 2)} y2={H - P - f * (H - P * 2)}
          stroke="#e2e8f0" strokeWidth="1" />
      ))}
      <path d={area} fill="url(#leadTrendFill)" />
      <path d={path} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="3.5" fill="#2563eb" />
          {i % labelEvery === 0 && (
            <text x={p.x} y={H - 8} textAnchor="middle" fontSize="9" fill="#94a3b8">{p.period}</text>
          )}
          <title>{`${p.period}: ${p.leads} leads`}</title>
        </g>
      ))}
      <text x={P} y={16} fontSize="10" fill="#94a3b8">Maks: {max}</text>
    </svg>
  );
}

function FunnelChart({ stages }: { stages: FunnelStage[] }) {
  const max = Math.max(1, ...stages.map(s => s.count));
  if (stages.length === 0) return <div style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>Tidak ada data</div>;
  const colors = ['#2563eb', '#d97706', '#059669'];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      {stages.map((s, i) => {
        const w = 30 + (s.count / max) * 70;
        const dropoff = i > 0 && stages[i - 1].count > 0
          ? Math.round(((stages[i - 1].count - s.count) / stages[i - 1].count) * 100)
          : null;
        return (
          <React.Fragment key={s.stage}>
            {i > 0 && dropoff !== null && (
              <span style={{ fontSize: 10.5, color: '#dc2626', fontWeight: 700 }}>-{dropoff}% drop-off</span>
            )}
            <div style={{
              width: `${w}%`, minWidth: 140, padding: '10px 14px', borderRadius: 10,
              background: colors[i % colors.length], color: '#fff', textAlign: 'center',
            }} className="dark-keep-bg">
              <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.85 }}>{s.label}</div>
              <div style={{ fontSize: 17, fontWeight: 800 }}>{fmt(s.count)}</div>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function LeadReportsPage() {
  const router = useRouter();
  const { can } = useCrmPerm('leads');
  const canExport = can('export');

  const [period, setPeriod] = useState('90d');
  const [sourceId, setSourceId] = useState('');
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [bySource, setBySource] = useState<BySource[]>([]);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [funnel, setFunnel] = useState<FunnelStage[]>([]);
  const [sourcePerf, setSourcePerf] = useState<SourcePerf[]>([]);
  const [repPerf, setRepPerf] = useState<RepPerf[]>([]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      p.set('period', period);
      if (sourceId) p.set('source_id', sourceId);
      const res = await api.get(`/crm/leads/reports?${p}`);
      const d = res.data || {};
      setBySource(d.by_source || []);
      setTrend(d.trend_weekly || d.trend || []);
      setFunnel(d.funnel || [
        { stage: 'lead', label: 'Leads', count: d.total_leads ?? 0 },
        { stage: 'qualified', label: 'Qualified', count: d.total_qualified ?? 0 },
        { stage: 'converted', label: 'Terconversi', count: d.total_converted ?? 0 },
      ]);
      setSourcePerf(d.source_performance || []);
      setRepPerf(d.rep_performance || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan leads', false); }
    finally { setLoading(false); }
  }, [period, sourceId]);

  useEffect(() => { fetchReport(); }, [fetchReport]);
  useEffect(() => { api.get('/crm/masters/lead-sources').then(r => setSources(r.data || [])).catch(() => setSources([])); }, []);

  const handleExport = () => {
    const lines: string[] = [];
    lines.push('LAPORAN LEADS');
    lines.push(`Periode,${period}`);
    lines.push('');
    lines.push('PERFORMA SUMBER');
    lines.push('Sumber,Leads,Qualified,Terconversi,Conversion Rate,Rata-rata Waktu Qualify (hari)');
    sourcePerf.forEach(s => lines.push(
      [s.source, s.leads, s.qualified, s.converted, `${s.conversion_rate}%`, s.avg_time_to_qualify_days ?? '-'].join(',')
    ));
    lines.push('');
    lines.push('PERFORMA SALES');
    lines.push('Sales,Assigned,Qualified,Terconversi,Conversion Rate');
    repPerf.forEach(r => lines.push([r.rep, r.assigned, r.qualified, r.converted, `${r.conversion_rate}%`].join(',')));
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Laporan_Leads_${period}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const totalLeads = useMemo(() => funnel[0]?.count ?? 0, [funnel]);

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/leads')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Laporan Leads</div>
            <div className="erp-topbar-sub">Analitik performa prospek penjualan</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn erp-btn-icon" onClick={fetchReport} title="Muat ulang"><RefreshCw size={14} /></button>
          {canExport && (
            <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export CSV</button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loading} />

        {/* Filters */}
        <div className="erp-card" style={{ padding: 16, marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Filter size={16} style={{ color: '#94a3b8', marginBottom: 8 }} />
          <div className="erp-field" style={{ minWidth: 150 }}>
            <label className="erp-label">Periode</label>
            <select className="erp-select" value={period} onChange={e => setPeriod(e.target.value)}>
              {PERIODS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div className="erp-field" style={{ minWidth: 180 }}>
            <label className="erp-label">Sumber</label>
            <select className="erp-select" value={sourceId} onChange={e => setSourceId(e.target.value)}>
              <option value="">Semua Sumber</option>
              {sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div style={{ marginLeft: 'auto', fontSize: 12, color: '#64748b' }}>
            Total leads periode ini: <b>{fmt(totalLeads)}</b>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          {/* Leads by source */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <BarChart3 size={15} />
              <span style={{ fontSize: 13, fontWeight: 800 }}>Leads per Sumber</span>
            </div>
            <BarChart data={bySource} />
          </div>

          {/* Funnel */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Filter size={15} />
              <span style={{ fontSize: 13, fontWeight: 800 }}>Funnel Konversi</span>
            </div>
            <FunnelChart stages={funnel} />
          </div>
        </div>

        {/* Trend */}
        <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <TrendingUp size={15} />
            <span style={{ fontSize: 13, fontWeight: 800 }}>Tren Lead per Minggu</span>
          </div>
          <LineChart data={trend} />
        </div>

        {/* Source performance table */}
        <div className="erp-card" style={{ marginBottom: 16, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px 8px', fontSize: 13, fontWeight: 800 }}>Performa per Sumber</div>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Sumber</th>
                  <th style={{ textAlign: 'right' }}>Leads</th>
                  <th style={{ textAlign: 'right' }}>Qualified</th>
                  <th style={{ textAlign: 'right' }}>Terconversi</th>
                  <th style={{ textAlign: 'right' }}>Conversion Rate</th>
                  <th style={{ textAlign: 'right' }}>Rata-rata Waktu Qualify</th>
                </tr>
              </thead>
              <tbody>
                {sourcePerf.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24, color: '#94a3b8' }}>Tidak ada data</td></tr>
                ) : sourcePerf.map((s, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 700 }}>{s.source}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(s.leads)}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(s.qualified)}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(s.converted)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: 10, fontSize: 10.5, fontWeight: 700,
                        background: s.conversion_rate >= 20 ? '#d1fae5' : s.conversion_rate >= 10 ? '#fef3c7' : '#fee2e2',
                        color: s.conversion_rate >= 20 ? '#059669' : s.conversion_rate >= 10 ? '#b45309' : '#dc2626',
                      }}>
                        {fmtPct(s.conversion_rate)}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {s.avg_time_to_qualify_days != null ? `${fmt(s.avg_time_to_qualify_days)} hari` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Rep performance table */}
        <div className="erp-card" style={{ marginBottom: 16, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px 8px', fontSize: 13, fontWeight: 800 }}>Performa per Sales</div>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Sales</th>
                  <th style={{ textAlign: 'right' }}>Assigned</th>
                  <th style={{ textAlign: 'right' }}>Qualified</th>
                  <th style={{ textAlign: 'right' }}>Terconversi</th>
                  <th style={{ textAlign: 'right' }}>Conversion Rate</th>
                </tr>
              </thead>
              <tbody>
                {repPerf.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 24, color: '#94a3b8' }}>Tidak ada data</td></tr>
                ) : repPerf.map((r, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 700 }}>{r.rep}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(r.assigned)}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(r.qualified)}</td>
                    <td style={{ textAlign: 'right' }}>{fmt(r.converted)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: 10, fontSize: 10.5, fontWeight: 700,
                        background: r.conversion_rate >= 20 ? '#d1fae5' : r.conversion_rate >= 10 ? '#fef3c7' : '#fee2e2',
                        color: r.conversion_rate >= 20 ? '#059669' : r.conversion_rate >= 10 ? '#b45309' : '#dc2626',
                      }}>
                        {fmtPct(r.conversion_rate)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
</div>
  );
}

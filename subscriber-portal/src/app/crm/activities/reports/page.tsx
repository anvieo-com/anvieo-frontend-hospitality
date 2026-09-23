'use client';

/**
 * CRM Activities — Activity Reports.
 * Charts (hand-rolled SVG, no chart lib): by type, by rep, monthly trend,
 * activity-vs-revenue scatter, response-time histogram, completion rate,
 * plus a per-rep performance table.
 *
 * Data: prefers GET /crm/analytics/activities; falls back to client-side
 * computation from /crm/activities + /crm/opportunities.
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { ArrowLeft, Download, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Activity {
  id: string;
  type: string;
  subject: string;
  status: string;
  priority: string;
  due_date: string | null;
  opportunity_id?: string | null;
  assigned_to?: string | null;
  assigned_to_name?: string | null;
  created_at?: string | null;
  completed_at?: string | null;
}

const REPORT_COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#65a30d', '#db2777'];

const TYPE_LABELS: Record<string, string> = {
  call: 'Telepon', meeting: 'Meeting', email: 'Email', task: 'Tugas',
  note: 'Catatan', demo: 'Demo', follow_up: 'Follow Up',
};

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

// ── generic charts (same style as leads/reports) ──────────────

function HBarChart({ data, color = '#2563eb' }: { data: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(1, ...data.map(d => d.value));
  if (data.length === 0) return <div style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>Tidak ada data</div>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {data.map((d, i) => (
        <div key={d.label} style={{ display: 'grid', gridTemplateColumns: '110px 1fr 44px', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={d.label}>
            {d.label}
          </span>
          <div style={{ height: 18, background: 'var(--erp-border, #e2e8f0)', borderRadius: 9, overflow: 'hidden' }}>
            <div className="dark-keep-bg" style={{
              height: '100%', width: `${(d.value / max) * 100}%`,
              background: REPORT_COLORS[i % REPORT_COLORS.length] || color, borderRadius: 9,
            }} />
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, textAlign: 'right' }}>{fmt(d.value)}</span>
        </div>
      ))}
    </div>
  );
}

function LineChart({ data }: { data: { label: string; value: number }[] }) {
  if (data.length === 0) return <div style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>Tidak ada data</div>;
  const W = 640, H = 180, P = 28;
  const max = Math.max(1, ...data.map(d => d.value));
  const stepX = data.length > 1 ? (W - P * 2) / (data.length - 1) : 0;
  const pts = data.map((d, i) => ({
    x: P + i * stepX,
    y: H - P - (d.value / max) * (H - P * 2),
    ...d,
  }));
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${path} L${pts[pts.length - 1].x.toFixed(1)},${H - P} L${pts[0].x.toFixed(1)},${H - P} Z`;
  const labelEvery = Math.ceil(data.length / 8);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }} data-keep-color>
      <defs>
        <linearGradient id="actTrendFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0891b2" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#0891b2" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map(f => (
        <line key={f} x1={P} x2={W - P} y1={H - P - f * (H - P * 2)} y2={H - P - f * (H - P * 2)} stroke="#e2e8f0" strokeWidth="1" />
      ))}
      <path d={area} fill="url(#actTrendFill)" />
      <path d={path} fill="none" stroke="#0891b2" strokeWidth="2.5" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="3.5" fill="#0891b2" />
          {i % labelEvery === 0 && <text x={p.x} y={H - 8} textAnchor="middle" fontSize="9" fill="#94a3b8">{p.label}</text>}
          <title>{`${p.label}: ${p.value} aktivitas`}</title>
        </g>
      ))}
      <text x={P} y={16} fontSize="10" fill="#94a3b8">Maks: {max}</text>
    </svg>
  );
}

function ScatterChart({ points }: { points: { x: number; y: number; label: string }[] }) {
  if (points.length === 0) return <div style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>Tidak ada data</div>;
  const W = 640, H = 220, P = 40;
  const maxX = Math.max(1, ...points.map(p => p.x));
  const maxY = Math.max(1, ...points.map(p => p.y));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }} data-keep-color>
      {[0, 0.25, 0.5, 0.75, 1].map(f => (
        <g key={f}>
          <line x1={P} x2={W - P} y1={H - P - f * (H - P * 2)} y2={H - P - f * (H - P * 2)} stroke="#e2e8f0" strokeWidth="1" />
          <text x={P - 6} y={H - P - f * (H - P * 2) + 3} textAnchor="end" fontSize="8.5" fill="#94a3b8">
            {f === 0 ? '0' : `${Math.round(maxY * f / 1_000_000)}jt`}
          </text>
        </g>
      ))}
      {points.map((p, i) => (
        <circle key={i} cx={P + (p.x / maxX) * (W - P * 2)} cy={H - P - (p.y / maxY) * (H - P * 2)}
          r="4.5" fill="#2563eb" fillOpacity="0.6">
          <title>{`${p.label}: ${p.x} aktivitas, Rp ${fmt(p.y)}`}</title>
        </circle>
      ))}
      <text x={W / 2} y={H - 6} textAnchor="middle" fontSize="9" fill="#94a3b8">Jumlah Aktivitas per Opportunity</text>
      <text x={10} y={14} fontSize="9" fill="#94a3b8">Expected Revenue</text>
    </svg>
  );
}

function Histogram({ buckets }: { buckets: { label: string; value: number }[] }) {
  const max = Math.max(1, ...buckets.map(b => b.value));
  if (buckets.every(b => b.value === 0)) return <div style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>Tidak ada data</div>;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 160, padding: '0 8px' }}>
      {buckets.map((b, i) => (
        <div key={b.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
          <span style={{ fontSize: 10, fontWeight: 700 }}>{b.value || ''}</span>
          <div className="dark-keep-bg" style={{
            width: '100%', maxWidth: 56, height: `${(b.value / max) * 100}%`, minHeight: b.value ? 4 : 0,
            background: REPORT_COLORS[i % REPORT_COLORS.length], borderRadius: '6px 6px 0 0',
          }} />
          <span style={{ fontSize: 9.5, color: '#94a3b8', whiteSpace: 'nowrap' }}>{b.label}</span>
        </div>
      ))}
    </div>
  );
}

// ── page ──────────────────────────────────────────────────────

export default function CrmActivityReportsPage() {
  const router = useRouter();
  const { canExport } = useCrmPerm('activities');

  const [period, setPeriod] = useState('90d');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [activities, setActivities] = useState<Activity[]>([]);
  const [oppRevenue, setOppRevenue] = useState<Record<string, number>>({});

  const periodRange = useCallback((): { from?: string; to?: string } => {
    const now = new Date();
    if (period === 'all') return {};
    if (period === 'ytd') return { from: new Date(now.getFullYear(), 0, 1).toISOString().slice(0, 10) };
    const days = period === '30d' ? 30 : period === '90d' ? 90 : period === '6m' ? 182 : 365;
    return {
      from: new Date(now.getTime() - days * 86400000).toISOString().slice(0, 10),
      to: now.toISOString().slice(0, 10),
    };
  }, [period]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const range = periodRange();
      const p = new URLSearchParams();
      p.set('limit', '200');
      if (range.from) p.set('date_from', range.from);
      if (range.to) p.set('date_to', range.to);

      // activities in period
      let rows: Activity[] = [];
      try {
        const res = await api.get(`/crm/analytics/activities?period=${period}`);
        rows = res?.data?.activities || res?.data || [];
      } catch {
        const res = await api.get(`/crm/activities?${p}`);
        rows = res.data || [];
      }
      setActivities(rows);

      // opportunity revenue for the correlation scatter
      try {
        const res = await api.get('/crm/opportunities?limit=100');
        const map: Record<string, number> = {};
        for (const o of res.data || []) map[o.id] = Number(o.expected_revenue) || 0;
        setOppRevenue(map);
      } catch { setOppRevenue({}); }
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan aktivitas', false); }
    finally { setLoading(false); }
  }, [period, periodRange]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── derived report data ──
  const report = useMemo(() => {
    const acts = activities;
    const repName = (a: Activity) => a.assigned_to_name || 'Tidak ditugaskan';

    const countBy = <T extends string>(keyFn: (a: Activity) => T) => {
      const m: Record<string, number> = {};
      for (const a of acts) { const k = keyFn(a); m[k] = (m[k] || 0) + 1; }
      return m;
    };

    // 1. by type
    const typeMap = countBy(a => a.type);
    const byType = Object.entries(typeMap)
      .map(([k, v]) => ({ label: TYPE_LABELS[k] || k, value: v }))
      .sort((a, b) => b.value - a.value);

    // 2. by rep
    const repMap = countBy(a => repName(a));
    const byRep = Object.entries(repMap)
      .map(([k, v]) => ({ label: k, value: v }))
      .sort((a, b) => b.value - a.value);

    // 3. trend per month (by due date)
    const monthMap: Record<string, number> = {};
    for (const a of acts) {
      const d = a.due_date ? new Date(a.due_date) : null;
      if (!d) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthMap[key] = (monthMap[key] || 0) + 1;
    }
    const trend = Object.entries(monthMap).sort()
      .map(([k, v]) => ({ label: k.slice(2), value: v }));

    // 4. scatter: activity count vs opportunity revenue
    const oppActs: Record<string, number> = {};
    for (const a of acts) {
      if (!a.opportunity_id) continue;
      oppActs[a.opportunity_id] = (oppActs[a.opportunity_id] || 0) + 1;
    }
    const scatter = Object.entries(oppActs)
      .filter(([id]) => oppRevenue[id] !== undefined)
      .map(([id, count]) => ({ x: count, y: oppRevenue[id], label: id.slice(0, 8) }));

    // 5. response time histogram (created -> completed, hours)
    const rb = [
      { label: '<1j', min: 0, max: 1, value: 0 },
      { label: '1-4j', min: 1, max: 4, value: 0 },
      { label: '4-24j', min: 4, max: 24, value: 0 },
      { label: '1-3hr', min: 24, max: 72, value: 0 },
      { label: '>3hr', min: 72, max: Infinity, value: 0 },
    ];
    for (const a of acts) {
      if (a.status !== 'completed' || !a.created_at || !a.completed_at) continue;
      const hrs = (new Date(a.completed_at).getTime() - new Date(a.created_at).getTime()) / 3600000;
      if (hrs < 0) continue;
      const b = rb.find(b => hrs >= b.min && hrs < b.max);
      if (b) b.value++;
    }

    // 6. completion rate by rep + performance table
    interface RepRow { rep: string; total: number; completed: number; calls: number; meetings: number; proposals: number; score: number }
    const repRows: Record<string, RepRow> = {};
    for (const a of acts) {
      const r = (repRows[repName(a)] ||= { rep: repName(a), total: 0, completed: 0, calls: 0, meetings: 0, proposals: 0, score: 0 });
      r.total++;
      if (a.status === 'completed') r.completed++;
      if (a.type === 'call') r.calls++;
      if (a.type === 'meeting') r.meetings++;
      if (a.type === 'demo' || a.type === 'follow_up') r.proposals++;
    }
    const perfRows = Object.values(repRows)
      .map(r => ({
        ...r,
        completion_rate: r.total ? (r.completed / r.total) * 100 : 0,
        // activity score: weighted by effort (call 3, meeting 5, proposal/demo 8, other completed 2)
        score: r.calls * 3 + r.meetings * 5 + r.proposals * 8 + Math.max(0, r.completed - r.calls - r.meetings - r.proposals) * 2,
      }))
      .sort((a, b) => b.score - a.score);

    const completionByRep = perfRows.map(r => ({ label: r.rep, value: Math.round(r.completion_rate * 10) / 10 }));

    return { byType, byRep, trend, scatter, respBuckets: rb, perfRows, completionByRep };
  }, [activities, oppRevenue]);

  const handleExport = () => {
    try {
      const header = 'Rep,Total,Call,Meeting,Proposal/Demo,Skor,Tingkat Penyelesaian (%)\n';
      const csv = report.perfRows.map(r =>
        [r.rep, r.total, r.calls, r.meetings, r.proposals, r.score, r.completion_rate.toFixed(1)]
          .map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')
      ).join('\n');
      const blob = new Blob(['\ufeff' + header + csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Laporan_Aktivitas_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e: any) { notify(e?.message || 'Gagal mengekspor', false); }
  };

  const ChartCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="erp-card" style={{ padding: 16 }}>
      <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>{title}</div>
      {children}
    </div>
  );

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/activities')} title="Kembali">
            <ArrowLeft size={14} />
          </button>
          <div>
            <div className="erp-topbar-title">Laporan Aktivitas</div>
            <div className="erp-topbar-sub">Produktivitas tim & korelasi aktivitas terhadap revenue</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 130 }} value={period} onChange={e => setPeriod(e.target.value)}>
            {PERIODS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /></button>
          {canExport && (
            <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export</button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loading} />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
          <ChartCard title="Aktivitas per Tipe">
            <HBarChart data={report.byType} />
          </ChartCard>

          <ChartCard title="Aktivitas per Sales Rep">
            <HBarChart data={report.byRep} color="#059669" />
          </ChartCard>

          <ChartCard title="Tren Aktivitas (per Bulan)">
            <LineChart data={report.trend} />
          </ChartCard>

          <ChartCard title="Korelasi Aktivitas vs Revenue">
            <ScatterChart points={report.scatter} />
          </ChartCard>

          <ChartCard title="Distribusi Waktu Respons (dibuat → selesai)">
            <Histogram buckets={report.respBuckets} />
          </ChartCard>

          <ChartCard title="Tingkat Penyelesaian per Rep (%)">
            <HBarChart data={report.completionByRep} color="#d97706" />
          </ChartCard>
        </div>

        {/* performance table */}
        <div className="erp-card" style={{ marginTop: 16, overflow: 'hidden' }}>
          <div style={{ padding: '14px 16px', fontSize: 13, fontWeight: 800, borderBottom: '1px solid var(--erp-border, #e2e8f0)' }}>
            Performa Tim
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Rep</th>
                  <th style={{ textAlign: 'center' }}>Total</th>
                  <th style={{ textAlign: 'center' }}>Call</th>
                  <th style={{ textAlign: 'center' }}>Meeting</th>
                  <th style={{ textAlign: 'center' }}>Proposal/Demo</th>
                  <th style={{ textAlign: 'center' }}>Skor</th>
                  <th style={{ textAlign: 'center' }}>Tingkat Penyelesaian</th>
                </tr>
              </thead>
              <tbody>
                {report.perfRows.length === 0 && !loading ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Tidak ada data aktivitas</td></tr>
                ) : report.perfRows.map(r => (
                  <tr key={r.rep}>
                    <td style={{ fontWeight: 700 }}>{r.rep}</td>
                    <td style={{ textAlign: 'center' }}>{fmt(r.total)}</td>
                    <td style={{ textAlign: 'center' }}>{fmt(r.calls)}</td>
                    <td style={{ textAlign: 'center' }}>{fmt(r.meetings)}</td>
                    <td style={{ textAlign: 'center' }}>{fmt(r.proposals)}</td>
                    <td style={{ textAlign: 'center', fontWeight: 800, color: '#2563eb' }}>{fmt(r.score)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className="dark-keep-bg" style={{
                        display: 'inline-block', padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700,
                        background: r.completion_rate >= 80 ? '#d1fae5' : r.completion_rate >= 50 ? '#fef3c7' : '#fee2e2',
                        color: r.completion_rate >= 80 ? '#059669' : r.completion_rate >= 50 ? '#b45309' : '#dc2626',
                      }}>
                        {fmtPct(r.completion_rate)}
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

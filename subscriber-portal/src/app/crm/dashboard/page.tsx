'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { ArrowDown, ArrowUp, Target, RefreshCw } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line, Pie, Doughnut } from 'react-chartjs-2';
import { useToast } from '@/components/ToastProvider';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler);

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtRp = (n: number | string | null | undefined) => `Rp ${fmt(Number(n) || 0)}`;
const fmtPct = (n: number | null | undefined) => `${(Number(n) || 0).toFixed(1)}%`;

const PERIODS = [
  { value: 'MTD', label: 'MTD' },
  { value: 'QTD', label: 'QTD' },
  { value: 'YTD', label: 'YTD' },
  { value: 'custom', label: 'Custom' },
];

const CHART_DEFAULTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#94a3b8', boxWidth: 10, font: { size: 11 } } } },
  scales: {
    x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
    y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
  },
} as const;

export default function CrmDashboardPage() {
  const router = useRouter();
  const { can } = useCrmPerm('dashboard');
  const [period, setPeriod] = useState('MTD');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [team, setTeam] = useState('');
  const [territory, setTerritory] = useState('');
  const [rep, setRep] = useState('');
  const [teams, setTeams] = useState<any[]>([]);
  const [territories, setTerritories] = useState<any[]>([]);
  const [reps, setReps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [data, setData] = useState<any>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      p.set('period', period);
      if (period === 'custom') {
        if (customFrom) p.set('date_from', customFrom);
        if (customTo) p.set('date_to', customTo);
      }
      if (team) p.set('team_id', team);
      if (territory) p.set('territory_id', territory);
      if (rep) p.set('rep_id', rep);
      const res = await api.get(`/crm/dashboard/main?${p}`);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat dashboard', false); }
    finally { setLoading(false); }
  }, [period, customFrom, customTo, team, territory, rep]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    api.get('/crm/masters/sales-teams').then(r => setTeams(r.data || [])).catch(() => setTeams([]));
    api.get('/crm/masters/territories').then(r => setTerritories(r.data || [])).catch(() => setTerritories([]));
    api.get('/crm/masters/sales-reps').then(r => setReps(r.data || [])).catch(() => setReps([]));
  }, []);

  const kpi = (label: string, value: string, change?: number, target?: number, color = '#2563eb') => (
    <div className="erp-card" style={{ padding: 18 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 800, color }} className="dark-keep-color">{value}</div>
      {change != null && (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 700, color: change >= 0 ? '#059669' : '#dc2626', marginTop: 4 }}>
          {change >= 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />} {Math.abs(change)}% vs periode lalu
        </div>
      )}
      {target != null && (
        <div style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: '#94a3b8', marginBottom: 4 }}>
            <span>Target</span><span>{fmtRp(target)}</span>
          </div>
          <div style={{ height: 6, background: 'var(--erp-border, #e2e8f0)', borderRadius: 3, overflow: 'hidden' }}>
            <div className="dark-keep-bg" style={{ height: '100%', width: `${Math.min(100, Math.max(0, (Number(value.replace(/[^0-9]/g,'')) / Number(target || 1)) * 100))}%`, background: color, borderRadius: 3 }} />
          </div>
        </div>
      )}
    </div>
  );

  const d = data || {};
  const row1 = [
    { label: 'Pendapatan', value: fmtRp(d.revenue), change: d.revenue_change, target: d.revenue_target, color: '#2563eb' },
    { label: 'Pipeline', value: fmtRp(d.pipeline_value), change: d.pipeline_change, target: d.pipeline_target, color: '#7c3aed' },
    { label: 'Win Rate', value: fmtPct(d.win_rate), change: d.win_rate_change, target: undefined, color: '#059669' },
    { label: 'Avg Deal Size', value: fmtRp(d.avg_deal_size), change: d.avg_deal_size_change, target: undefined, color: '#d97706' },
  ];
  const row2 = [
    { label: 'Pelanggan Baru', value: fmt(d.new_customers), change: d.new_customers_change, target: undefined, color: '#0891b2' },
    { label: 'Cycle Days', value: fmt(d.cycle_days), change: d.cycle_days_change, target: d.cycle_days_target, color: '#db2777' },
    { label: 'Activity Score', value: fmt(d.activity_score), change: d.activity_score_change, target: d.activity_score_target, color: '#65a30d' },
    { label: 'CAC', value: fmtRp(d.cac), change: d.cac_change, target: undefined, color: '#dc2626' },
  ];

  const revenueTrendData = {
    labels: d.revenue_trend?.labels || [],
    datasets: [
      { label: 'Actual', data: d.revenue_trend?.actual || [], borderColor: '#2563eb', backgroundColor: '#2563eb22', fill: true, tension: 0.3 },
      { label: 'Target', data: d.revenue_trend?.target || [], borderColor: '#94a3b8', borderDash: [4, 4], fill: false, tension: 0.3 },
    ],
  };
  const funnelData = {
    labels: d.funnel?.labels || ['Leads', 'Qualified', 'Proposal', 'Negotiation', 'Won'],
    datasets: [{ data: d.funnel?.values || [], backgroundColor: ['#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#059669'] }],
  };

  const actualVsTargetData = {
    labels: d.actual_vs_target?.labels || [],
    datasets: [
      { label: 'Actual', data: d.actual_vs_target?.actual || [], backgroundColor: '#2563eb' },
      { label: 'Target', data: d.actual_vs_target?.target || [], backgroundColor: '#e2e8f0' },
    ],
  };

  const leaderboardData = {
    labels: d.leaderboard?.labels || [],
    datasets: [{ label: 'Revenue', data: d.leaderboard?.values || [], backgroundColor: '#7c3aed' }],
  };

  const pipelineByStageData = {
    labels: d.pipeline_by_stage?.labels || [],
    datasets: [{ label: 'Value', data: d.pipeline_by_stage?.values || [], backgroundColor: '#2563eb' }],
  };

  const activityMetricsData = {
    labels: d.activity_metrics?.labels || ['Call', 'Email', 'Meeting', 'Task'],
    datasets: [{ label: 'Count', data: d.activity_metrics?.values || [], backgroundColor: '#0891b2' }],
  };

  const winLossData = {
    labels: ['Won', 'Lost'],
    datasets: [{ data: d.win_loss?.values || [0, 0], backgroundColor: ['#059669', '#dc2626'] }],
  };

  const forecastData = {
    labels: d.forecast?.labels || [],
    datasets: [
      { label: 'Committed', data: d.forecast?.committed || [], backgroundColor: '#059669' },
      { label: 'Best Case', data: d.forecast?.best_case || [], backgroundColor: '#2563eb' },
      { label: 'Pipeline', data: d.forecast?.pipeline || [], backgroundColor: '#94a3b8' },
    ],
  };

  const revenueBySegmentData = {
    labels: d.revenue_by_segment?.labels || [],
    datasets: [{ data: d.revenue_by_segment?.values || [], backgroundColor: ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#65a30d', '#db2777'] }],
  };

  const revenueByTerritoryData = {
    labels: d.revenue_by_territory?.labels || [],
    datasets: [{ label: 'Revenue', data: d.revenue_by_territory?.values || [], backgroundColor: '#7c3aed' }],
  };

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Dashboard CRM</div>
          <div className="erp-topbar-sub">Ringkasan performa penjualan</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {PERIODS.map(p => (
              <button key={p.value} className={`erp-btn ${period === p.value ? 'erp-btn-primary' : ''}`}
                onClick={() => setPeriod(p.value)} style={{ minWidth: 70 }}>
                {p.label}
              </button>
            ))}
          </div>
          {period === 'custom' && (
            <>
              <input className="erp-input" type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} />
              <input className="erp-input" type="date" value={customTo} onChange={e => setCustomTo(e.target.value)} />
            </>
          )}
          <select className="erp-select" value={team} onChange={e => setTeam(e.target.value)}>
            <option value="">Semua Tim</option>
            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select className="erp-select" value={territory} onChange={e => setTerritory(e.target.value)}>
            <option value="">Semua Territori</option>
            {territories.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select className="erp-select" value={rep} onChange={e => setRep(e.target.value)}>
            <option value="">Semua Sales</option>
            {reps.map(r => <option key={r.id} value={r.id}>{r.name || r.full_name}</option>)}
          </select>
          <button className="erp-btn erp-btn-icon" onClick={fetchData}><RefreshCw size={14} /></button>
        </div>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loading} />
        {!loading && !data && (
          <div className="erp-card" style={{ padding: 32, textAlign: 'center', color: '#dc2626' }}>Gagal memuat data dashboard.</div>
        )}

        {/* Row 1 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 16 }}>
          {row1.map(k => kpi(k.label, k.value, k.change, k.target, k.color))}
        </div>

        {/* Row 2 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 16 }}>
          {row2.map(k => kpi(k.label, k.value, k.change, k.target, k.color))}
        </div>

        {/* Row 3 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 20, height: 320 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Revenue Trend</div>
            <div style={{ height: 240 }}><Line data={revenueTrendData} options={{ ...CHART_DEFAULTS, plugins: { ...CHART_DEFAULTS.plugins, title: { display: false } } }} /></div>
          </div>
          <div className="erp-card" style={{ padding: 20, height: 320 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Sales Funnel</div>
            <div style={{ height: 240 }}><Bar data={funnelData} options={{ ...CHART_DEFAULTS, plugins: { ...CHART_DEFAULTS.plugins, legend: { display: false } } }} /></div>
          </div>
        </div>

        {/* Row 4 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Actual vs Target</div>
            <div style={{ height: 260 }}><Bar data={actualVsTargetData} options={CHART_DEFAULTS} /></div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Leaderboard</div>
            <div style={{ height: 260 }}><Bar data={leaderboardData} options={CHART_DEFAULTS} /></div>
          </div>
        </div>

        {/* Row 5 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Pipeline by Stage</div>
            <div style={{ height: 260 }}><Bar data={pipelineByStageData} options={CHART_DEFAULTS} /></div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Activity Metrics</div>
            <div style={{ height: 260 }}><Bar data={activityMetricsData} options={CHART_DEFAULTS} /></div>
          </div>
        </div>

        {/* Row 6 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Win / Loss Analysis</div>
            <div style={{ height: 260 }}><Doughnut data={winLossData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#94a3b8' } } } }} /></div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Forecast</div>
            <div style={{ height: 260 }}><Bar data={forecastData} options={CHART_DEFAULTS} /></div>
          </div>
        </div>

        {/* Row 7 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Revenue by Segment</div>
            <div style={{ height: 260 }}><Pie data={revenueBySegmentData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#94a3b8', boxWidth: 10, font: { size: 11 } } } } }} /></div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Revenue by Territory</div>
            <div style={{ height: 260 }}><Bar data={revenueByTerritoryData} options={CHART_DEFAULTS} /></div>
          </div>
        </div>
      </div>
</div>
  );
}

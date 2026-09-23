'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { RefreshCw, ArrowLeft } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { useToast } from '@/components/ToastProvider';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, Filler);

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtRp = (n: number | string | null | undefined) => `Rp ${fmt(Number(n) || 0)}`;

const CHART_DEFAULTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#94a3b8', boxWidth: 10, font: { size: 11 } } } },
  scales: {
    x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
    y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
  },
} as const;

export default function PipelineDashboardPage() {
  const router = useRouter();
  const { can } = useCrmPerm('opportunities');
  const [period, setPeriod] = useState('90d');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [data, setData] = useState<any>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/dashboard/pipeline?period=${period}`);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat pipeline dashboard', false); }
    finally { setLoading(false); }
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const stageChart = useMemo(() => ({
    labels: data?.stage_values?.labels || [],
    datasets: [{ label: 'Pipeline Value', data: data?.stage_values?.values || [], backgroundColor: '#2563eb' }],
  }), [data]);

  const trendChart = useMemo(() => ({
    labels: data?.trend?.labels || [],
    datasets: [{ label: 'Pipeline', data: data?.trend?.values || [], borderColor: '#7c3aed', backgroundColor: '#7c3aed22', fill: true, tension: 0.3 }],
  }), [data]);

  const ownerChart = useMemo(() => ({
    labels: data?.by_owner?.labels || [],
    datasets: [{ label: 'Value', data: data?.by_owner?.values || [], backgroundColor: '#0891b2' }],
  }), [data]);

  const territoryChart = useMemo(() => ({
    labels: data?.by_territory?.labels || [],
    datasets: [{ label: 'Value', data: data?.by_territory?.values || [], backgroundColor: '#65a30d' }],
  }), [data]);

  const agingChart = useMemo(() => ({
    labels: data?.aging?.labels || ['0-30', '31-60', '61-90', '90+'],
    datasets: [
      { label: '0-30', data: data?.aging?.a30 || [], backgroundColor: '#059669' },
      { label: '31-60', data: data?.aging?.a60 || [], backgroundColor: '#d97706' },
      { label: '61-90', data: data?.aging?.a90 || [], backgroundColor: '#dc2626' },
      { label: '90+', data: data?.aging?.a120 || [], backgroundColor: '#7c3aed' },
    ],
  }), [data]);

  const stale = data?.stale_deals || [];

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/dashboard')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Pipeline Dashboard</div>
            <div className="erp-topbar-sub">Visualisasi pipeline penjualan</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select className="erp-select" style={{ width: 140 }} value={period} onChange={e => setPeriod(e.target.value)}>
            {['30d', '90d', '6m', '12m', 'ytd', 'all'].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <button className="erp-btn erp-btn-icon" onClick={fetchData}><RefreshCw size={14} /></button>
        </div>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loading} />

        {/* Coverage ratio + summary */}
        {data && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
            <div className="erp-card" style={{ padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>Total Pipeline</div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{fmtRp(data.total_pipeline)}</div>
            </div>
            <div className="erp-card" style={{ padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>Weighted Pipeline</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#7c3aed' }} className="dark-keep-color">{fmtRp(data.weighted_pipeline)}</div>
            </div>
            <div className="erp-card" style={{ padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>Coverage Ratio</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#059669' }} className="dark-keep-color">{data.coverage_ratio?.toFixed(1) ?? '-'}x</div>
            </div>
            <div className="erp-card" style={{ padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>Open Deals</div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{fmt(data.open_deals)}</div>
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 20, height: 320 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Pipeline by Stage</div>
            <div style={{ height: 240 }}><Bar data={stageChart} options={CHART_DEFAULTS} /></div>
          </div>
          <div className="erp-card" style={{ padding: 20, height: 320 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Pipeline Trend</div>
            <div style={{ height: 240 }}><Line data={trendChart} options={CHART_DEFAULTS} /></div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 20, height: 320 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Pipeline by Owner</div>
            <div style={{ height: 240 }}><Bar data={ownerChart} options={CHART_DEFAULTS} /></div>
          </div>
          <div className="erp-card" style={{ padding: 20, height: 320 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Pipeline by Territory</div>
            <div style={{ height: 240 }}><Bar data={territoryChart} options={CHART_DEFAULTS} /></div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 20, height: 360 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Aging Analysis</div>
            <div style={{ height: 300 }}><Bar data={agingChart} options={CHART_DEFAULTS} /></div>
          </div>
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px 8px', fontSize: 13, fontWeight: 800 }}>Stale Deals (no activity &gt; 14 days)</div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr><th>Deal</th><th>Stage</th><th style={{ textAlign: 'right' }}>Value</th><th style={{ textAlign: 'right' }}>Age</th><th>Owner</th></tr>
                </thead>
                <tbody>
                  {stale.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>Tidak ada deal stale</td></tr>
                  ) : stale.map((s: any) => (
                    <tr key={s.id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/crm/opportunities/${s.id}`)}>
                      <td style={{ fontWeight: 700 }}>{s.name}</td>
                      <td>{s.stage_name || '-'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmtRp(s.expected_revenue)}</td>
                      <td style={{ textAlign: 'right' }}>{s.age_days ?? '-'} hr</td>
                      <td style={{ fontSize: 12 }}>{s.owner_name || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
</div>
  );
}

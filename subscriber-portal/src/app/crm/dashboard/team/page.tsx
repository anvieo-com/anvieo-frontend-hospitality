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
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { useToast } from '@/components/ToastProvider';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler);

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtRp = (n: number | string | null | undefined) => `Rp ${fmt(Number(n) || 0)}`;
const fmtPct = (n: number | null | undefined) => `${(Number(n) || 0).toFixed(1)}%`;

const CHART_DEFAULTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#94a3b8', boxWidth: 10, font: { size: 11 } } } },
  scales: {
    x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
    y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
  },
} as const;

export default function TeamDashboardPage() {
  const router = useRouter();
  const { can } = useCrmPerm('dashboard');
  const [period, setPeriod] = useState('MTD');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [data, setData] = useState<any>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/dashboard/team?period=${period}`);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat team dashboard', false); }
    finally { setLoading(false); }
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const revenueChart = useMemo(() => ({
    labels: data?.revenue_by_team?.labels || [],
    datasets: [{ label: 'Revenue', data: data?.revenue_by_team?.values || [], backgroundColor: '#2563eb' }],
  }), [data]);

  const winRateChart = useMemo(() => ({
    labels: data?.win_rate_by_team?.labels || [],
    datasets: [{ label: 'Win Rate %', data: data?.win_rate_by_team?.values || [], borderColor: '#059669', backgroundColor: '#05966933', fill: true, tension: 0.3 }],
  }), [data]);

  const leaderboard = data?.leaderboard || [];
  const teams = data?.teams || [];

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/dashboard')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Team Dashboard</div>
            <div className="erp-topbar-sub">Performa per tim penjualan</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 140 }} value={period} onChange={e => setPeriod(e.target.value)}>
            {['MTD', 'QTD', 'YTD'].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <button className="erp-btn erp-btn-icon" onClick={fetchData}><RefreshCw size={14} /></button>
        </div>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loading} />

        {!loading && !data && (
          <div className="erp-card" style={{ padding: 32, textAlign: 'center', color: '#dc2626' }}>Gagal memuat data team.</div>
        )}

        {/* Team comparison */}
        <div className="erp-card" style={{ padding: 20, marginBottom: 16, height: 340 }}>
          <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Revenue per Team</div>
          <div style={{ height: 280 }}><Bar data={revenueChart} options={CHART_DEFAULTS} /></div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 20, height: 340 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Win Rate per Team</div>
            <div style={{ height: 280 }}><Line data={winRateChart} options={CHART_DEFAULTS} /></div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Leaderboard</div>
            <div style={{ overflowX: 'auto', maxHeight: 300 }}>
              <table className="erp-table">
                <thead>
                  <tr><th>#</th><th>Sales</th><th style={{ textAlign: 'right' }}>Revenue</th><th style={{ textAlign: 'right' }}>Win Rate</th><th style={{ textAlign: 'right' }}>Deals</th></tr>
                </thead>
                <tbody>
                  {leaderboard.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>Tidak ada data</td></tr>
                  ) : leaderboard.map((r: any, i: number) => (
                    <tr key={r.id || i}>
                      <td style={{ fontWeight: 800 }}>{i + 1}</td>
                      <td style={{ fontWeight: 700 }}>{r.name || r.owner_name || '-'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmtRp(r.revenue)}</td>
                      <td style={{ textAlign: 'right' }}>{fmtPct(r.win_rate)}</td>
                      <td style={{ textAlign: 'right' }}>{fmt(r.deals)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Target achievement + activity metrics */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Target Achievement per Team</div>
            {teams.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Tidak ada data</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {teams.map((t: any) => {
                  const pct = t.target ? Math.min(100, (t.revenue / t.target) * 100) : 0;
                  return (
                    <div key={t.id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                        <span style={{ fontWeight: 700 }}>{t.name}</span>
                        <span style={{ color: '#64748b' }}>{fmtRp(t.revenue)} / {fmtRp(t.target)}</span>
                      </div>
                      <div style={{ height: 8, background: 'var(--erp-border, #e2e8f0)', borderRadius: 4, overflow: 'hidden' }}>
                        <div className="dark-keep-bg" style={{ height: '100%', width: `${pct}%`, background: '#2563eb', borderRadius: 4 }} />
                      </div>
                      <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>{pct.toFixed(1)}% · {fmt(t.new_customers ?? 0)} new customers</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="erp-card" style={{ padding: 20, height: 340 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Activity Metrics per Team</div>
            <div style={{ height: 280 }}>
              <Bar
                data={{
                  labels: data?.activity_by_team?.labels || [],
                  datasets: [
                    { label: 'Calls', data: data?.activity_by_team?.calls || [], backgroundColor: '#2563eb' },
                    { label: 'Meetings', data: data?.activity_by_team?.meetings || [], backgroundColor: '#059669' },
                    { label: 'Emails', data: data?.activity_by_team?.emails || [], backgroundColor: '#d97706' },
                  ],
                }}
                options={CHART_DEFAULTS}
              />
            </div>
          </div>
        </div>
      </div>
</div>
  );
}

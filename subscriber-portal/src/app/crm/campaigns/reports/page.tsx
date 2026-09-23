'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { ArrowLeft, RefreshCw, Download } from 'lucide-react';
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
import { Bar } from 'react-chartjs-2';
import { useToast } from '@/components/ToastProvider';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler);

const fmt = (n: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtRp = (n: number | string | null | undefined) => `Rp ${fmt(n)}`;

const CHART_DEFAULTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#94a3b8', boxWidth: 10, font: { size: 11 } } } },
  scales: {
    x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
    y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
  },
} as const;

export default function CampaignReportsPage() {
  const router = useRouter();
  const { can } = useCrmPerm('campaigns');
  const canExport = can('export');

  const [period, setPeriod] = useState('90d');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [report, setReport] = useState<any>(null);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/campaigns/reports?period=${period}`);
      setReport(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan campaign', false); }
    finally { setLoading(false); }
  }, [period]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const handleExport = () => {
    if (!report) return;
    const lines: string[] = [];
    lines.push('CAMPAIGN REPORT');
    lines.push(`Period,${period}`);
    lines.push('');
    lines.push('PERFORMANCE COMPARISON');
    lines.push('Campaign,Type,Status,Cost,Leads,Opportunities,Revenue,CPL,CPA,ROI');
    (report.performance_comparison || []).forEach((p: any) => {
      lines.push(`${p.campaign_name},${p.type},${p.status},${p.cost},${p.leads},${p.opportunities},${p.revenue},${p.cpl},${p.cpa},${p.roi}`);
    });
    lines.push('');
    lines.push('LEAD GENERATION');
    lines.push('Campaign,Leads,Cost,CPL');
    (report.lead_generation || []).forEach((l: any) => lines.push(`${l.campaign_name},${l.leads},${l.cost},${l.cpl}`));
    lines.push('');
    lines.push('REVENUE ATTRIBUTION');
    lines.push('Campaign,Revenue,Opportunities,ROI');
    (report.revenue_attribution || []).forEach((r: any) => lines.push(`${r.campaign_name},${r.revenue},${r.opportunities},${r.roi}`));
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Campaign_Report_${period}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const byTypeChart = {
    labels: (report?.by_type || []).map((t: any) => t.type),
    datasets: [
      { label: 'Count', data: (report?.by_type || []).map((t: any) => t.count), backgroundColor: '#2563eb' },
      { label: 'Avg ROI %', data: (report?.by_type || []).map((t: any) => t.avg_roi), backgroundColor: '#7c3aed' },
    ],
  };

  const performanceChart = {
    labels: (report?.best_performing || []).map((p: any) => p.campaign_name),
    datasets: [
      { label: 'ROI %', data: (report?.best_performing || []).map((p: any) => p.roi), backgroundColor: '#059669' },
    ],
  };

  const costChart = {
    labels: (report?.best_performing || []).map((p: any) => p.campaign_name),
    datasets: [{ label: 'Cost', data: (report?.best_performing || []).map((p: any) => p.cost), backgroundColor: '#dc2626' }],
  };

  const leadGenChart = {
    labels: (report?.lead_generation || []).map((l: any) => l.campaign_name),
    datasets: [{ label: 'Leads', data: (report?.lead_generation || []).map((l: any) => l.leads), backgroundColor: '#0891b2' }],
  };

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/campaigns')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Campaign Reports</div>
            <div className="erp-topbar-sub">Analitik performa campaign</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 140 }} value={period} onChange={e => setPeriod(e.target.value)}>
            {['30d', '90d', '6m', '12m', 'ytd', 'all'].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <button className="erp-btn erp-btn-icon" onClick={fetchReport}><RefreshCw size={14} /></button>
          {canExport && <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loading} />

        {!loading && !report && (
          <div className="erp-card" style={{ padding: 32, textAlign: 'center', color: '#dc2626' }}>Gagal memuat laporan.</div>
        )}

        {report && (
          <>
            {/* Summary */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
              {[
                { label: 'Total Spend', value: fmtRp(report.cost_analysis?.total_spend), color: '#dc2626' },
                { label: 'Total Leads', value: fmt(report.cost_analysis?.total_leads), color: '#0891b2' },
                { label: 'Total Opportunities', value: fmt(report.cost_analysis?.total_opportunities), color: '#7c3aed' },
                { label: 'Total Revenue', value: fmtRp(report.cost_analysis?.total_revenue), color: '#059669' },
                { label: 'Avg CPL', value: fmtRp(report.cost_analysis?.avg_cpl), color: '#d97706' },
                { label: 'Avg CPA', value: fmtRp(report.cost_analysis?.avg_cpa), color: '#db2777' },
              ].map(c => (
                <div key={c.label} className="erp-card" style={{ padding: 16 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>{c.label}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: c.color }} className="dark-keep-color">{c.value}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
              <div className="erp-card" style={{ padding: 20, height: 320 }}>
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Campaigns by Type</div>
                <div style={{ height: 240 }}><Bar data={byTypeChart} options={CHART_DEFAULTS} /></div>
              </div>
              <div className="erp-card" style={{ padding: 20, height: 320 }}>
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Performance Comparison (ROI)</div>
                <div style={{ height: 240 }}><Bar data={performanceChart} options={CHART_DEFAULTS} /></div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
              <div className="erp-card" style={{ padding: 20, height: 320 }}>
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Cost Analysis</div>
                <div style={{ height: 240 }}><Bar data={costChart} options={CHART_DEFAULTS} /></div>
              </div>
              <div className="erp-card" style={{ padding: 20, height: 320 }}>
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12 }}>Lead Generation</div>
                <div style={{ height: 240 }}><Bar data={leadGenChart} options={CHART_DEFAULTS} /></div>
              </div>
            </div>

            {/* Best performing table */}
            <div className="erp-card" style={{ overflow: 'hidden', marginBottom: 16 }}>
              <div style={{ padding: '14px 20px 8px', fontSize: 13, fontWeight: 800 }}>Best Performing Campaigns</div>
              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr><th>Campaign</th><th>Type</th><th style={{ textAlign: 'right' }}>Cost</th><th style={{ textAlign: 'right' }}>Leads</th><th style={{ textAlign: 'right' }}>Opportunities</th><th style={{ textAlign: 'right' }}>Revenue</th><th style={{ textAlign: 'right' }}>ROI %</th></tr>
                  </thead>
                  <tbody>
                    {(report.best_performing || []).length === 0 ? (
                      <tr><td colSpan={7} style={{ textAlign: 'center', padding: 20, color: '#94a3b8' }}>Tidak ada data</td></tr>
                    ) : (report.best_performing || []).map((p: any, i: number) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 700 }}>{p.campaign_name}</td>
                        <td>{p.type}</td>
                        <td style={{ textAlign: 'right' }}>{fmtRp(p.cost)}</td>
                        <td style={{ textAlign: 'right' }}>{fmt(p.leads)}</td>
                        <td style={{ textAlign: 'right' }}>{fmt(p.opportunities)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmtRp(p.revenue)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10.5, fontWeight: 700, background: p.roi >= 0 ? '#d1fae5' : '#fee2e2', color: p.roi >= 0 ? '#059669' : '#dc2626' }}>
                            {p.roi.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
</div>
  );
}

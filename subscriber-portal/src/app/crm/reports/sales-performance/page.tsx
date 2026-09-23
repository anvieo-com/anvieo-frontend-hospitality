'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Users, RefreshCw, Download, Printer, BarChart3, Trophy, Target,
  Clock, Activity, TrendingUp, ChevronDown, ChevronUp,
} from 'lucide-react';

const formatIDR = (num: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(num) || 0);

export default function SalesPerformancePage() {
  const { canRead } = usePerm('/crm/reports');
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('year');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const [leaderboardRes, setLeaderboardRes] = useState<any>({});
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [targets, setTargets] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);

  const fetchData = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const [leaderboardRes, oppRes, targetRes, actRes] = await Promise.all([
        api.get(`/crm/analytics/leaderboard?period=${period}`).catch(() => ({ data: {} })),
        api.get(`/crm/opportunities?limit=1000`).catch(() => ({ data: [] })),
        api.get(`/crm/sales-targets?limit=100`).catch(() => ({ data: [] })),
        api.get(`/crm/activities?limit=500`).catch(() => ({ data: [] })),
      ]);
      setLeaderboardRes(leaderboardRes.data || {});
      const oppData = Array.isArray(oppRes.data) ? oppRes.data : (oppRes.data?.items || oppRes.data?.data || []);
      const targetData = Array.isArray(targetRes.data) ? targetRes.data : (targetRes.data?.items || targetRes.data?.data || []);
      const actData = Array.isArray(actRes.data) ? actRes.data : (actRes.data?.items || actRes.data?.data || []);
      setOpportunities(oppData);
      setTargets(targetData);
      setActivities(actData);
    } catch (e: any) { console.error(e); }
    finally { setLoading(false); }
  }, [canRead, period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const leaderboardRows = useMemo(() => leaderboardRes?.rows || [], [leaderboardRes]);
  const targetItems = useMemo(() => {
    return targets.reduce((acc: any[], t) => {
      if (t.items && Array.isArray(t.items)) acc.push(...t.items);
      return acc;
    }, []);
  }, [targets]);

  const repKpis = useMemo(() => {
    const byOwner: Record<string, any> = {};
    leaderboardRows.forEach((r: any) => {
      const key = r.owner_id || r.owner_name || 'unknown';
      byOwner[key] = {
        id: r.owner_id,
        name: r.owner_name || r.name || key,
        team: r.team_name || '-',
        revenue: r.revenue || 0,
        deals_won: r.deals_won || 0,
        deals_open: r.deals_open || 0,
        win_rate: r.win_rate || 0,
        activity_score: r.activity_score || 0,
        achievement_percent: r.achievement_percent || (r.score || 0),
        target: r.target || 0,
      };
    });

    if (Object.keys(byOwner).length === 0) {
      const oppByOwner: Record<string, any> = {};
      opportunities.forEach((o) => {
        if (!o.owner_id) return;
        const key = String(o.owner_id);
        if (!oppByOwner[key]) oppByOwner[key] = { name: o.owner_name || key, revenue: 0, deals_won: 0, deals_open: 0, won: 0, open: 0, activities: 0 };
        if (o.won === true) { oppByOwner[key].revenue += Number(o.expected_revenue || 0); oppByOwner[key].deals_won += 1; oppByOwner[key].won += 1; }
        else if (!o.won || o.won === null) oppByOwner[key].deals_open += 1; oppByOwner[key].open += 1;
      });
      activities.forEach((a) => {
        const key = String(a.assigned_to || a.owner_id || a.created_by || '');
        if (key && oppByOwner[key]) oppByOwner[key].activities += 1;
      });
      targetItems.forEach((ti) => {
        const key = String(ti.employee_id || '');
        if (key && oppByOwner[key]) { oppByOwner[key].target = Number(ti.revenue_target || 0); }
      });
      Object.entries(oppByOwner).forEach(([key, v]) => {
        byOwner[key] = {
          id: key, name: v.name, team: '-',
          revenue: v.revenue, deals_won: v.deals_won, deals_open: v.deals_open,
          win_rate: v.open > 0 ? (v.won / (v.won + v.open)) * 100 : 0,
          activity_score: Math.min(100, v.activities * 5),
          achievement_percent: v.target > 0 ? (v.revenue / v.target) * 100 : 0,
          target: v.target,
        };
      });
    }

    const result = Object.values(byOwner).sort((a: any, b: any) => b.revenue - a.revenue);
    return result as any[];
  }, [leaderboardRows, opportunities, targetItems, activities]);

  const maxRevenue = Math.max(1, ...repKpis.map((r: any) => r.revenue));
  const maxActivities = Math.max(1, ...repKpis.map((r: any) => r.activity_score));
  const maxWinRate = 100;
  const maxCycle = Math.max(1, ...repKpis.map((r: any) => r.deals_won > 0 ? r.revenue / r.deals_won : 0));

  const handleExport = () => {
    const headers = ['Rep', 'Team', 'Revenue', 'Won', 'Open', 'Win Rate (%)', 'Activity Score', 'Target Achievement'];
    const rows = repKpis.map((r: any) => [r.name, r.team, r.revenue, r.deals_won, r.deals_open, r.win_rate.toFixed(1), r.activity_score, r.achievement_percent.toFixed(1)]);
    const csv = [headers.join(','), ...rows.map((r: any[]) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv));
    link.setAttribute('download', 'sales-performance.csv');
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  const BarRow = ({ label, value, max, color = '#2563eb', unit = 'currency' }: { label: string; value: number; max: number; color?: string; unit?: string }) => (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
        <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{label}</span>
        <span style={{ fontFamily: 'monospace', fontSize: 10 }}>{unit === 'currency' ? formatIDR(value) : `${value.toFixed(1)}%`}</span>
      </div>
      <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
        <div className="dark-keep-bg" style={{ height: '100%', width: `${Math.min(100, (value / max) * 100)}%`, background: color, borderRadius: 4 }} />
      </div>
    </div>
  );

  if (!canRead) return <div className="erp-page erp-scroll"><div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat laporan ini.</div></div>;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat performa sales..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(5,150,105,0.1)', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Users size={20} /></div>
          <div>
            <div className="erp-topbar-title">Sales Performance</div>
            <div className="erp-topbar-sub">KPI per rep: win rate, cycle time, activity score, target achievement, revenue</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 140 }} value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="month">Bulan Ini</option>
            <option value="quarter">Kuartal</option>
            <option value="year">Tahun Ini</option>
          </select>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Refresh</button>
          <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export</button>
          <button className="erp-btn" onClick={() => window.print()}><Printer size={14} /> Cetak</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Total Reps', value: String(repKpis.length), color: '#2563eb', icon: Users },
            { label: 'Total Revenue', value: formatIDR(repKpis.reduce((s: number, r: any) => s + r.revenue, 0)), color: '#059669', icon: Activity },
            { label: 'Avg Win Rate', value: `${repKpis.length > 0 ? (repKpis.reduce((s: number, r: any) => s + r.win_rate, 0) / repKpis.length).toFixed(1) : 0}%`, color: '#0891b2', icon: Target },
            { label: 'Avg Activity Score', value: `${repKpis.length > 0 ? (repKpis.reduce((s: number, r: any) => s + r.activity_score, 0) / repKpis.length).toFixed(0) : 0}`, color: '#d97706', icon: BarChart3 },
            { label: 'Avg Target Achiev.', value: `${repKpis.length > 0 ? (repKpis.reduce((s: number, r: any) => s + r.achievement_percent, 0) / repKpis.length).toFixed(1) : 0}%`, color: '#7c3aed', icon: Trophy },
          ].map((kpi, i) => (
            <div key={i} className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 4 }}><kpi.icon size={14} style={{ color: kpi.color }} /><span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8' }}>{kpi.label}</span></div>
              <div style={{ fontSize: 16, fontWeight: 700, color: kpi.color }}>{kpi.value}</div>
            </div>
          ))}
        </div>

        <div className="erp-card" style={{ overflow: 'hidden', marginBottom: 24 }}>
          <div className="erp-card-label" style={{ padding: '16px 20px', cursor: 'pointer' }} onClick={() => setExpanded({ repKpi: !expanded.repKpi })}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Individual KPI Comparison Table</span>
              {expanded.repKpi ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </div>
          </div>
          {expanded.repKpi !== false && (
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Rep</th><th>Team</th>
                  <th style={{ textAlign: 'right' }}>Revenue</th>
                  <th style={{ textAlign: 'right' }}>Won</th>
                  <th style={{ textAlign: 'right' }}>Open</th>
                  <th style={{ textAlign: 'right' }}>Win Rate</th>
                  <th style={{ textAlign: 'right' }}>Activity Score</th>
                  <th style={{ textAlign: 'right' }}>Target Ach.</th>
                  <th style={{ textAlign: 'right' }}>Avg Deal Size</th>
                </tr>
              </thead>
              <tbody>
                {repKpis.length === 0 && !loading && (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada data</td></tr>
                )}
                {repKpis.map((r: any, i) => (
                  <tr key={r.id || i}>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{r.name}</td>
                    <td style={{ fontSize: 11, color: '#94a3b8' }}>{r.team}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatIDR(r.revenue)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{r.deals_won}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{r.deals_open}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11, color: r.win_rate >= 50 ? '#059669' : r.win_rate >= 25 ? '#d97706' : '#dc2626' }}>{r.win_rate.toFixed(1)}%</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11, color: r.activity_score >= 80 ? '#059669' : r.activity_score >= 40 ? '#d97706' : '#dc2626' }}>{r.activity_score.toFixed(0)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-block', width: 80, height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                        <div className="dark-keep-bg" style={{ height: '100%', width: `${Math.min(100, r.achievement_percent)}%`, background: r.achievement_percent >= 100 ? '#059669' : r.achievement_percent >= 80 ? '#d97706' : '#dc2626', borderRadius: 4 }} />
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatIDR(r.deals_won > 0 ? r.revenue / r.deals_won : 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 24 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <BarChart3 size={15} style={{ color: '#2563eb' }} />
              <span>Win Rate by Rep</span>
            </div>
            {repKpis.map((r: any) => (
              <BarRow key={'wr-' + (r.id || r.name)} label={r.name} value={r.win_rate} max={maxWinRate} color="#2563eb" unit="percent" />
            ))}
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Clock size={15} style={{ color: '#0891b2' }} />
              <span>Cycle Time Proxy by Rep</span>
            </div>
            <div style={{ fontSize: 10.5, color: '#94a3b8', marginBottom: 12 }}>Avg deal value per rep (proxy untuk cycle time)</div>
            {repKpis.map((r: any) => (
              <BarRow key={'ct-' + (r.id || r.name)} label={r.name} value={r.deals_won > 0 ? r.revenue / r.deals_won : 0} max={maxCycle} color="#0891b2" unit="currency" />
            ))}
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Activity size={15} style={{ color: '#d97706' }} />
              <span>Activity Score by Rep</span>
            </div>
            {repKpis.map((r: any) => (
              <BarRow key={'as-' + (r.id || r.name)} label={r.name} value={r.activity_score} max={maxActivities} color="#d97706" unit="percent" />
            ))}
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Trophy size={15} style={{ color: '#7c3aed' }} />
              <span>Target Achievement by Rep</span>
            </div>
            {repKpis.map((r: any) => (
              <BarRow key={'ta-' + (r.id || r.name)} label={r.name} value={r.achievement_percent} max={100} color={r.achievement_percent >= 100 ? '#059669' : r.achievement_percent >= 80 ? '#d97706' : '#dc2626'} unit="percent" />
            ))}
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <TrendingUp size={15} style={{ color: '#059669' }} />
              <span>Revenue per Rep</span>
            </div>
            {repKpis.map((r: any) => (
              <BarRow key={'rev-' + (r.id || r.name)} label={r.name} value={r.revenue} max={maxRevenue} color="#059669" unit="currency" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

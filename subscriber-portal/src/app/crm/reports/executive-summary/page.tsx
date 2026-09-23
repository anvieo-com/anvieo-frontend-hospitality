'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  DollarSign, TrendingUp, Target, Users, BarChart3, AlertTriangle,
  Download, RefreshCw, CheckCircle, Clock, FileText,
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const formatIDR = (num: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(num) || 0);

const STAGE_LABELS: Record<string, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negosiasi',
  won: 'Won',
  lost: 'Lost',
};

export default function ExecutiveSummaryPage() {
  const { canRead } = usePerm('/crm/reports');
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('year');

  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [targets, setTargets] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [pipelineStages, setPipelineStages] = useState<any[]>([  ]);

  const now = useMemo(() => new Date().getTime(), []);

  const fetchData = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const [
        , oppRes,
        targetRes,
        teamRes,
        actRes,
        stageRes,
      ] = await Promise.all([
        api.get(`/crm/analytics/executive-summary?period=${period}`).catch(() => ({ data: {} })),
        api.get(`/crm/opportunities?limit=500`).catch(() => ({ data: [] })),
        api.get(`/crm/sales-targets?limit=100`).catch(() => ({ data: [] })),
        api.get(`/crm/sales-teams?limit=50`).catch(() => ({ data: [] })),
        api.get(`/crm/activities?limit=500`).catch(() => ({ data: [] })),
        api.get(`/crm/pipeline-stages`).catch(() => ({ data: [] })),
      ]);
      const oppData = Array.isArray(oppRes.data) ? oppRes.data : (oppRes.data?.items || oppRes.data?.data || []);
      const targetData = Array.isArray(targetRes.data) ? targetRes.data : (targetRes.data?.items || targetRes.data?.data || []);
      const teamData = Array.isArray(teamRes.data) ? teamRes.data : (teamRes.data?.items || teamRes.data?.data || []);
      const actData = Array.isArray(actRes.data) ? actRes.data : (actRes.data?.items || actRes.data?.data || []);
      const stageData = Array.isArray(stageRes.data) ? stageRes.data : (stageRes.data?.items || stageRes.data?.data || []);
      setOpportunities(oppData);
      setTargets(targetData);
      setTeams(teamData);
      setActivities(actData);
      setPipelineStages(stageData);
    } catch (e: any) { console.error(e); }
    finally { setLoading(false); }
  }, [canRead, period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const wonOpps = useMemo(() => opportunities.filter((o) => o.won === true), [opportunities]);
  const openOpps = useMemo(() => opportunities.filter((o) => o.won === null || o.won === undefined), [opportunities]);

  const totalActualRevenue = useMemo(() => wonOpps.reduce((s, o) => s + Number(o.expected_revenue || 0), 0), [wonOpps]);
  const totalTargetRevenue = useMemo(() => targets.reduce((s, t) => s + Number(t.total_revenue_target || 0), 0), [targets]);
  const totalPipeline = useMemo(() => openOpps.reduce((s, o) => s + Number(o.expected_revenue || 0), 0), [openOpps]);

  const achievementPct = useMemo(() => totalTargetRevenue > 0 ? (totalActualRevenue / totalTargetRevenue) * 100 : 0, [totalActualRevenue, totalTargetRevenue]);

  const pipelineByStage = useMemo(() => {
    const map = new Map<string, { total: number; count: number; color?: string }>();
    openOpps.forEach((o) => {
      const key = o.stage_name || STAGE_LABELS[o.stage_id] || o.stage_id || 'unknown';
      const cur = map.get(key) || { total: 0, count: 0 };
      cur.total += Number(o.expected_revenue || 0);
      cur.count += 1;
      map.set(key, cur);
    });
    const stageColorMap = new Map(pipelineStages.map((s) => [String(s.id), s.color || s.color]));
    return [...map.entries()].map(([stage, data]) => ({
      stage, total: data.total, count: data.count, color: stageColorMap.get(stage) || '#64748b',
    })).sort((a, b) => b.total - a.total);
  }, [openOpps, pipelineStages]);

  const teamPerformance = useMemo(() => {
    return teams.map((t) => {
      const teamOpps = wonOpps.filter((o) => o.team_id === t.id || t.members?.some((m: any) => m.employee_id === o.owner_id));
      const revenue = teamOpps.reduce((s, o) => s + Number(o.expected_revenue || 0), 0);
      const deals = teamOpps.length;
      const teamTarget = Number(t.monthly_revenue_target || 0);
      const pct = teamTarget > 0 ? (revenue / teamTarget) * 100 : 0;
      return { name: t.name, code: t.code, revenue, deals, pct, target: teamTarget };
    }).sort((a, b) => b.revenue - a.revenue);
  }, [teams, wonOpps]);

  const topWins = useMemo(() => {
    return [...wonOpps].sort((a, b) => Number(b.expected_revenue || 0) - Number(a.expected_revenue || 0)).slice(0, 5);
  }, [wonOpps]);

  const risks = useMemo(() => {
    const list: any[] = [];
    if (achievementPct < 100) list.push({ type: 'target_gap', severity: achievementPct < 50 ? 'high' : 'medium', msg: `Pencapaian target hanya ${achievementPct.toFixed(1)}%` });
    if (openOpps.length > 0) {
      const stale = openOpps.filter((o) => (now - new Date(o.created_at || 0).getTime()) / (1000*60*60*24) > 14);
      if (stale.length > 0) list.push({ type: 'stale_deals', severity: stale.length > 5 ? 'high' : 'medium', msg: `${stale.length} deal stale (>14 hari)` });
    }
    const overdue = activities.filter((a) => a.status === 'planned' && a.due_date && new Date(a.due_date) < new Date(now));
    if (overdue.length > 10) list.push({ type: 'overdue', severity: 'medium', msg: `${overdue.length} aktivitas overdue` });
    return list;
  }, [achievementPct, openOpps, activities, now]);

  const revenueTrend = useMemo(() => {
    const months: { [key: string]: { target: number; actual: number } } = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months[key] = { target: 0, actual: 0 };
    }
    wonOpps.forEach((o) => {
      if (o.actual_close_date) {
        const d = new Date(o.actual_close_date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (months[key]) months[key].actual += Number(o.expected_revenue || 0);
      }
    });
    targets.forEach((t) => {
      const year = t.year || now.getFullYear();
      const monthKey = String(now.getMonth() + 1).padStart(2, '0');
      const key = `${year}-${monthKey}`;
      if (months[key]) months[key].target += Number(t.total_revenue_target || 0) / 12;
    });
    return Object.entries(months).map(([key, v]) => ({
      label: new Date(parseInt(key.split('-')[0]), parseInt(key.split('-')[1]) - 1).toLocaleDateString('id-ID', { month: 'short' }),
      target: v.target, actual: v.actual,
    }));
  }, [wonOpps, targets]);

  const maxTrendVal = Math.max(1, ...revenueTrend.map((m) => Math.max(m.target, m.actual)));

  const RISK_COLORS: Record<string, string> = { high: '#dc2626', medium: '#d97706', low: '#059669' };

  if (!canRead) return <div className="erp-page erp-scroll"><div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat laporan ini.</div></div>;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Menyusun executive summary..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><BarChart3 size={20} /></div>
          <div>
            <div className="erp-topbar-title">Executive Summary</div>
            <div className="erp-topbar-sub">Ringkasan tingkat manajemen — revenue vs target, pipeline health, performa tim</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 140 }} value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="month">Bulan Ini</option>
            <option value="quarter">Kuartal Ini</option>
            <option value="year">Tahun Ini</option>
          </select>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Refresh</button>
          <button className="erp-btn" onClick={() => window.print()}><Download size={14} /> Export PDF</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Revenue Aktual', value: formatIDR(totalActualRevenue), color: '#059669', icon: DollarSign },
            { label: 'Revenue Target', value: formatIDR(totalTargetRevenue), color: '#2563eb', icon: Target },
            { label: 'Pencapaian', value: `${achievementPct.toFixed(1)}%`, color: achievementPct >= 100 ? '#059669' : achievementPct >= 80 ? '#d97706' : '#dc2626', icon: TrendingUp },
            { label: 'Gap', value: formatIDR(totalActualRevenue - totalTargetRevenue), color: (totalActualRevenue - totalTargetRevenue) >= 0 ? '#059669' : '#dc2626', icon: BarChart3 },
            { label: 'Pipeline Value', value: formatIDR(totalPipeline), color: '#7c3aed', icon: BarChart3 },
            { label: 'Open Deals', value: String(openOpps.length), color: '#0891b2', icon: Users },
            { label: 'Top Wins', value: String(topWins.length), color: '#d97706', icon: CheckCircle },
            { label: 'Risks', value: String(risks.length), color: '#dc2626', icon: AlertTriangle },
          ].map((kpi, i) => (
            <div key={i} className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 4 }}><kpi.icon size={14} style={{ color: kpi.color }} /><span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8' }}>{kpi.label}</span></div>
              <div style={{ fontSize: 16, fontWeight: 700, color: kpi.color }}>{kpi.value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label">Revenue vs Target (6 Bulan Terakhir)</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height: 160, paddingTop: 20 }}>
              {revenueTrend.map((m, i) => {
                const barH = (m.actual / maxTrendVal) * 100;
                const tgtH = (m.target / maxTrendVal) * 100;
                return (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
                    <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: '100%', width: '100%', justifyContent: 'center' }}>
                      <div className="dark-keep-bg" style={{ width: 10, height: `${Math.min(100, tgtH)}%`, minHeight: 2, background: '#94a3b8', borderRadius: '3px 3px 0 0', opacity: 0.5 }} />
                      <div className="dark-keep-bg" style={{ width: 10, height: `${Math.min(100, barH)}%`, minHeight: 2, background: '#2563eb', borderRadius: '3px 3px 0 0', opacity: 0.85 }} />
                    </div>
                    <span style={{ fontSize: 9, color: '#94a3b8', marginTop: 2 }}>{m.label}</span>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 10, justifyContent: 'center', fontSize: 10.5 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span className="dark-keep-bg" style={{ width: 8, height: 8, borderRadius: 2, background: '#94a3b8' }} /> Target</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span className="dark-keep-bg" style={{ width: 8, height: 8, borderRadius: 2, background: '#2563eb' }} /> Actual</span>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <Clock size={15} style={{ color: '#d97706' }} />
              <span>Pipeline Health — Umur Deal</span>
            </div>
            {pipelineByStage.map((s, i) => (
              <div key={i} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{s.stage}</span>
                  <span style={{ fontFamily: 'monospace', fontSize: 10 }}>{fmt(s.count)} deal · {formatIDR(s.total)}</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${Math.min(100, s.count * 5)}%`, background: s.color, borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label">
              <Users size={15} style={{ color: '#2563eb' }} />
              <span>Performa Tim</span>
            </div>
            {teamPerformance.length === 0 && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>}
            {teamPerformance.map((t, i) => (
              <div key={t.code || i} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{t.name}</span>
                  <span style={{ fontWeight: 700, color: '#059669' }}>{t.pct.toFixed(1)}%</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${Math.min(100, t.pct)}%`, background: '#2563eb', borderRadius: 4 }} />
                </div>
                <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{fmt(t.deals)} deal · {formatIDR(t.revenue)}</div>
              </div>
            ))}
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label">
              <AlertTriangle size={15} style={{ color: '#dc2626' }} />
              <span>Key Risks &amp; Alerts ({risks.length})</span>
            </div>
            {risks.length === 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12, background: 'rgba(5,150,105,0.08)', borderRadius: 6, fontSize: 12 }}>
                <CheckCircle size={16} style={{ color: '#059669' }} />
                <span>Tidak ada risiko kritis terdeteksi</span>
              </div>
            )}
            {risks.map((r, i) => (
              <div key={i} style={{ padding: 10, marginBottom: 6, borderRadius: 6, background: r.severity === 'high' ? 'rgba(220,38,38,0.08)' : r.severity === 'medium' ? 'rgba(217,119,6,0.08)' : 'rgba(5,150,105,0.08)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertTriangle size={12} style={{ color: RISK_COLORS[r.severity] }} />
                  <span style={{ fontSize: 11, fontWeight: 600, color: RISK_COLORS[r.severity], textTransform: 'uppercase' }}>{r.severity}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-main)' }}>{r.msg}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden', marginBottom: 16 }}>
          <div className="erp-card-label" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <FileText size={15} style={{ color: '#059669' }} />
            <span>Top Wins (6 Bulan Terakhir)</span>
          </div>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Opportunity</th>
                <th>Company</th>
                <th style={{ textAlign: 'right' }}>Value</th>
                <th>Closed At</th>
                <th>Owner</th>
              </tr>
            </thead>
            <tbody>
              {topWins.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada data</td></tr>
              )}
              {topWins.map((o) => (
                <tr key={o.id}>
                  <td style={{ fontWeight: 600, fontSize: 12 }}>{o.name}</td>
                  <td style={{ fontSize: 12 }}>{o.company_name || o.company?.name || '-'}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{formatIDR(o.expected_revenue)}</td>
                  <td style={{ fontSize: 11, color: '#94a3b8' }}>{o.actual_close_date ? new Date(o.actual_close_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}</td>
                  <td style={{ fontSize: 11 }}>{o.owner_name || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

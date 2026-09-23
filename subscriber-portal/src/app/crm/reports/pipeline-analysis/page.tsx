'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  BarChart3, RefreshCw, Printer, Clock, AlertTriangle,
  TrendingUp, Users, ChevronDown, ChevronUp,
  Activity, Target,
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const formatIDR = (num: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(num) || 0);

export default function PipelineAnalysisPage() {
  const { canRead } = usePerm('/crm/reports');
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('quarter');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const [pipelineRes, setPipelineRes] = useState<any>({});
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [stages, setStages] = useState<any[]>([]);

  const fetchData = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const [pipelineRes, oppRes, stageRes] = await Promise.all([
        api.get(`/crm/analytics/pipeline?period=${period}`).catch(() => ({ data: {} })),
        api.get(`/crm/opportunities?limit=1000`).catch(() => ({ data: [] })),
        api.get(`/crm/pipeline-stages`).catch(() => ({ data: [] })),
      ]);
      setPipelineRes(pipelineRes.data || {});
      const oppData = Array.isArray(oppRes.data) ? oppRes.data : (oppRes.data?.items || oppRes.data?.data || []);
      const stageData = Array.isArray(stageRes.data) ? stageRes.data : (stageRes.data?.items || stageRes.data?.data || []);
      setOpportunities(oppData);
      setStages(stageData);
    } catch (e: any) { console.error(e); }
    finally { setLoading(false); }
  }, [canRead, period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openOpps = useMemo(() => opportunities.filter((o) => !o.won || o.won === null || o.won === undefined), [opportunities]);

  const stageOrder = useMemo(() => {
    const sorted = [...stages].sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
    return sorted.length > 0 ? sorted : [{ id: null, name: 'Lead', sequence: 0 }, { id: null, name: 'Qualified', sequence: 1 }, { id: null, name: 'Proposal', sequence: 2 }, { id: null, name: 'Negotiation', sequence: 3 }];
  }, [stages]);

  const pipelineByStage = useMemo(() => {
    const stageList = pipelineRes?.by_stage || [];
    if (stageList.length > 0) return stageList;

    const map = new Map<string, { name: string; total_value: number; weighted_value: number; deal_count: number; color: string; sequence: number }>();
    stageOrder.forEach((s) => {
      const key = String(s.id || s.name);
      map.set(key, { name: s.name || 'Unknown', total_value: 0, weighted_value: 0, deal_count: 0, color: s.color || '#64748b', sequence: s.sequence || 0 });
    });
    openOpps.forEach((o) => {
      const key = String(o.stage_id || o.stage_name || 'none');
      const cur = map.get(key) || { name: o.stage_name || 'Unknown', total_value: 0, weighted_value: 0, deal_count: 0, color: '#64748b', sequence: 0 };
      cur.total_value += Number(o.expected_revenue || 0);
      cur.weighted_value += Number(o.expected_revenue || 0) * (Number(o.probability || 0) / 100);
      cur.deal_count += 1;
      map.set(key, cur);
    });
    return [...map.values()].sort((a, b) => a.sequence - b.sequence);
  }, [pipelineRes, openOpps, stageOrder]);

  const now = useMemo(() => new Date().getTime(), []);

  const pipelineAging = useMemo(() => {
    const ageBuckets = [
      { bucket: '0-30', deal_count: 0, total_value: 0, color: '#059669' },
      { bucket: '31-60', deal_count: 0, total_value: 0, color: '#d97706' },
      { bucket: '61-90', deal_count: 0, total_value: 0, color: '#dc2626' },
      { bucket: '90+', deal_count: 0, total_value: 0, color: '#7c3aed' },
    ];
    openOpps.forEach((o) => {
      const created = new Date(o.created_at || 0).getTime();
      const days = Math.max(0, Math.floor((now - created) / (1000 * 60 * 60 * 24)));
      const bucket = days <= 30 ? 0 : days <= 60 ? 1 : days <= 90 ? 2 : 3;
      ageBuckets[bucket].deal_count += 1;
      ageBuckets[bucket].total_value += Number(o.expected_revenue || 0);
    });
    return ageBuckets;
  }, [openOpps, now]);

  const staleDeals = useMemo(() => {
    return openOpps
      .filter((o) => (now - new Date(o.created_at || 0).getTime()) / (1000 * 60 * 60 * 24) > 14)
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .slice(0, 30);
  }, [openOpps, now]);

  const velocityTrend = useMemo(() => {
    const months: { label: string; days: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ label: d.toLocaleDateString('id-ID', { month: 'short' }), days: 0 });
    }
    const wonOpps = opportunities.filter((o) => o.won === true);
    const byMonth: Record<string, number[]> = {};
    wonOpps.forEach((o) => {
      if (!o.actual_close_date) return;
      const d = new Date(o.actual_close_date);
      const key = d.toLocaleDateString('id-ID', { month: 'short' });
      const created = new Date(o.created_at || 0).getTime();
      const closed = d.getTime();
      const days = (closed - created) / (1000 * 60 * 60 * 24);
      if (!byMonth[key]) byMonth[key] = [];
      byMonth[key].push(days);
    });
    return months.map((m) => {
      const days = byMonth[m.label] || [];
      const avg = days.length > 0 ? days.reduce((a, b) => a + b, 0) / days.length : 0;
      return { ...m, days: avg };
    });
  }, [opportunities]);

  const maxPipeline = Math.max(1, ...pipelineByStage.map((s: any) => s.total_value));
  const maxAging = Math.max(1, ...pipelineAging.map((a: any) => a.total_value));
  const maxVelocity = Math.max(1, ...velocityTrend.map((v) => v.days));
  const coverageRatio = useMemo(() => pipelineRes.coverage_ratio || null, [pipelineRes]);
  const pipelineVelocity = useMemo(() => pipelineRes.velocity_days || (velocityTrend.length > 0 ? velocityTrend.reduce((s, v) => s + v.days, 0) / velocityTrend.length : 0), [pipelineRes, velocityTrend]);

  if (!canRead) return <div className="erp-page erp-scroll"><div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat laporan ini.</div></div>;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat pipeline..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><BarChart3 size={20} /></div>
          <div>
            <div className="erp-topbar-title">Pipeline Analysis</div>
            <div className="erp-topbar-sub">Pipeline by stage, aging, stale deals, velocity trend, coverage ratio</div>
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
          <button className="erp-btn" onClick={() => window.print()}><Printer size={14} /> Cetak</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Pipeline Value', value: formatIDR(pipelineRes?.totals?.pipeline_value || openOpps.reduce((s, o) => s + Number(o.expected_revenue || 0), 0)), color: '#2563eb', icon: BarChart3 },
            { label: 'Weighted Value', value: formatIDR(pipelineRes?.totals?.weighted_value || 0), color: '#0891b2', icon: Target },
            { label: 'Coverage Ratio', value: coverageRatio ? `${coverageRatio.toFixed(2)}x` : '-', color: '#7c3aed', icon: Activity },
            { label: 'Velocity (days)', value: pipelineVelocity ? `${pipelineVelocity.toFixed(0)}` : '-', color: '#d97706', icon: Clock },
            { label: 'Open Deals', value: String(pipelineRes?.totals?.deal_count || openOpps.length), color: '#059669', icon: Users },
            { label: 'Stale Deals', value: String(staleDeals.length), color: '#dc2626', icon: AlertTriangle },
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
              <TrendingUp size={15} style={{ color: '#2563eb' }} />
              <span>Pipeline by Stage</span>
            </div>
            {pipelineByStage.length === 0 && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>}
            {pipelineByStage.map((s: any, i: number) => (
              <div key={i} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{s.name || s.stage_name}</span>
                  <span style={{ fontFamily: 'monospace', fontSize: 10 }}>{fmt(s.deal_count)} deal · {formatIDR(s.total_value)}</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${(s.total_value / maxPipeline) * 100}%`, background: s.color || s.stage_color || '#64748b', borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label">
              <Clock size={15} style={{ color: '#d97706' }} />
              <span>Pipeline Aging</span>
            </div>
            {pipelineAging.map((a: any) => (
              <div key={a.bucket} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{a.bucket} hari</span>
                  <span style={{ fontFamily: 'monospace', fontSize: 10 }}>{a.deal_count} deal · {formatIDR(a.total_value)}</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${(a.total_value / maxAging) * 100}%`, background: a.color, borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="erp-card" style={{ padding: 20, marginBottom: 24 }}>
          <div className="erp-card-label">
            <Activity size={15} style={{ color: '#7c3aed' }} />
            <span>Pipeline Velocity Trend (6 Bulan)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 150, paddingTop: 20 }}>
            {velocityTrend.map((m, i) => {
              const barH = (m.days / maxVelocity) * 100;
              return (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-main)' }}>{m.days > 0 ? `${m.days.toFixed(0)}h` : '-'}</span>
                  <div className="dark-keep-bg" style={{ width: '70%', height: `${Math.min(100, barH)}%`, minHeight: 2, background: '#7c3aed', borderRadius: '4px 4px 0 0' }} />
                  <span style={{ fontSize: 8, color: '#94a3b8', marginTop: 2 }}>{m.label}</span>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 16, marginTop: 10, justifyContent: 'center', fontSize: 10.5 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span className="dark-keep-bg" style={{ width: 8, height: 8, borderRadius: 2, background: '#7c3aed' }} /> Avg Days to Win</span>
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div className="erp-card-label" style={{ padding: '16px 20px', cursor: 'pointer' }} onClick={() => setExpanded({ stale: !expanded.stale })}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span><AlertTriangle size={14} style={{ color: '#dc2626' }} /> Stale Deals ({staleDeals.length})</span>
              {expanded.stale ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </div>
          </div>
          {expanded.stale !== false && (
            <table className="erp-table">
              <thead>
                <tr><th>Opportunity</th><th>Company</th><th>Owner</th><th style={{ textAlign: 'right' }}>Value</th><th>Created</th><th>Age (days)</th></tr>
              </thead>
              <tbody>
                {staleDeals.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Tidak ada stale deals</td></tr>}
                {staleDeals.map((o) => {
                  const days = Math.floor((now - new Date(o.created_at || 0).getTime()) / (1000 * 60 * 60 * 24));
                  return (
                    <tr key={o.id}>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{o.name}</td>
                      <td style={{ fontSize: 11 }}>{o.company_name || o.company?.name || '-'}</td>
                      <td style={{ fontSize: 11 }}>{o.owner_name || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatIDR(o.expected_revenue)}</td>
                      <td style={{ fontSize: 11 }}>{o.created_at ? new Date(o.created_at).toLocaleDateString('id-ID') : '-'}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: days > 60 ? '#dc2626' : days > 30 ? '#d97706' : '#059669' }}>{days}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

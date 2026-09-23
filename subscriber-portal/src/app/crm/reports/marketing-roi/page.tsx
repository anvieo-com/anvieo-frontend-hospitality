'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  BarChart3, RefreshCw, Download, Printer, Target, TrendingUp,
  PieChart, DollarSign, Users, ShoppingCart, Gauge,
  ChevronDown, ChevronUp, Award,
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const formatIDR = (num: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(num) || 0);

const CHANNEL_COLORS: Record<string, string> = {
  email: '#2563eb', event: '#059669', ads: '#d97706', social: '#7c3aed',
  referral: '#dc2626', content: '#0891b2', other: '#64748b',
};

const CAMPAIGN_STATUS_LABELS: Record<string, { bg: string; color: string; label: string }> = {
  planned: { bg: '#e0e7ff', color: '#2563eb', label: 'Rencana' },
  active: { bg: '#d1fae5', color: '#059669', label: 'Aktif' },
  completed: { bg: '#e2e8f0', color: '#374151', label: 'Selesai' },
  cancelled: { bg: '#fee2e2', color: '#dc2626', label: 'Dibatalkan' },
};

export default function MarketingROIPage() {
  const { canRead } = usePerm('/crm/reports');
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [opportunities, setOpportunities] = useState<any[]>([]);

  const fetchData = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const [campRes, leadRes, oppRes] = await Promise.all([
        api.get(`/crm/campaigns?limit=100`).catch(() => ({ data: [] })),
        api.get(`/crm/leads?limit=1000`).catch(() => ({ data: [] })),
        api.get(`/crm/opportunities?limit=1000`).catch(() => ({ data: [] })),
      ]);
      const campData = Array.isArray(campRes.data) ? campRes.data : (campRes.data?.items || campRes.data?.data || []);
      const leadData = Array.isArray(leadRes.data) ? leadRes.data : (leadRes.data?.items || leadRes.data?.data || []);
      const oppData = Array.isArray(oppRes.data) ? oppRes.data : (oppRes.data?.items || oppRes.data?.data || []);
      setCampaigns(campData);
      setLeads(leadData);
      setOpportunities(oppData);
    } catch (e: any) { console.error(e); }
    finally { setLoading(false); }
  }, [canRead]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const wonOpps = useMemo(() => opportunities.filter((o) => o.won === true), [opportunities]);

  const campaignMetrics = useMemo(() => {
    return campaigns.map((c) => {
      const budget = Number(c.budget || 0);
      const actualCost = Number(c.actual_cost || 0);
      const leadsGenerated = Number(c.leads_generated || 0);
      const convertedLeads = Number(c.converted_leads || 0);
      const revenue = Number(c.revenue || c.actual_revenue || 0);
      const roi = budget > 0 ? ((revenue - actualCost) / actualCost) * 100 : 0;
      const cpl = leadsGenerated > 0 ? actualCost / leadsGenerated : 0;
      const conversionRate = leadsGenerated > 0 ? (convertedLeads / leadsGenerated) * 100 : 0;
      const status = c.status || 'planned';
      return {
        id: c.id, name: c.name, type: c.type || 'other', status,
        budget, actualCost, revenue, roi, cpl, conversionRate,
        leadsGenerated, convertedLeads, startDate: c.start_date, endDate: c.end_date,
      };
    });
  }, [campaigns]);

  const leadSourceEffectiveness = useMemo(() => {
    const map = new Map<string, { leads: number; converted: number; opportunities: number; won: number; revenue: number }>();
    leads.forEach((l) => {
      const key = l.source_id || l.source || 'unknown';
      const cur = map.get(key) || { leads: 0, converted: 0, opportunities: 0, won: 0, revenue: 0 };
      cur.leads += 1;
      if (l.status === 'converted') cur.converted += 1;
      map.set(key, cur);
    });
    opportunities.forEach((o) => {
      const key = o.source_id || o.lead_source || 'unknown';
      const cur = map.get(key) || { leads: 0, converted: 0, opportunities: 0, won: 0, revenue: 0 };
      cur.opportunities += 1;
      if (o.won === true) { cur.won += 1; cur.revenue += Number(o.expected_revenue || 0); }
      map.set(key, cur);
    });
    const totalBudget = campaignMetrics.reduce((s, c) => s + c.actualCost, 0);
    return [...map.entries()].map(([key, v]) => ({
      source: key,
      leads: v.leads,
      opportunities: v.opportunities,
      won: v.won,
      revenue: v.revenue,
      conversionRate: v.leads > 0 ? (v.opportunities / v.leads) * 100 : 0,
      roi: totalBudget > 0 ? ((v.revenue - totalBudget) / totalBudget) * 100 : 0,
    })).sort((a, b) => b.revenue - a.revenue);
  }, [leads, opportunities, campaignMetrics]);

  const channelAttribution = useMemo(() => {
    const map = new Map<string, { leads: number; revenue: number }>();
    campaigns.forEach((c) => {
      const key = c.type || 'other';
      const cur = map.get(key) || { leads: 0, revenue: 0 };
      cur.leads += Number(c.leads_generated || 0);
      cur.revenue += Number(c.revenue || 0);
      map.set(key, cur);
    });
    return [...map.entries()].map(([key, v]) => ({
      channel: key,
      ...v,
      color: CHANNEL_COLORS[key] || '#64748b',
    })).sort((a, b) => b.revenue - a.revenue);
  }, [campaigns]);

  const totalBudget = useMemo(() => campaignMetrics.reduce((s, c) => s + c.actualCost, 0), [campaignMetrics]);
  const totalRevenueFromCampaigns = useMemo(() => campaignMetrics.reduce((s, c) => s + c.revenue, 0), [campaignMetrics]);
  const totalRoi = useMemo(() => totalBudget > 0 ? ((totalRevenueFromCampaigns - totalBudget) / totalBudget) * 100 : 0, [totalBudget, totalRevenueFromCampaigns]);
  const totalLeads = useMemo(() => campaignMetrics.reduce((s, c) => s + c.leadsGenerated, 0), [campaignMetrics]);
  const avgCpl = useMemo(() => totalLeads > 0 ? totalBudget / totalLeads : 0, [totalBudget, totalLeads]);
  const totalOpportunities = useMemo(() => campaignMetrics.reduce((s, c) => s + (c.convertedLeads || 0), 0), [campaignMetrics]);

  const maxRevenue = Math.max(1, ...channelAttribution.map((c) => c.revenue));

  const handleExport = () => {
    const headers = ['Campaign', 'Type', 'Budget', 'Actual Cost', 'Revenue', 'ROI (%)', 'CPL', 'Leads', 'Conversion'];
    const rows = campaignMetrics.map((c) => [c.name, c.type, c.budget, c.actualCost, c.revenue, c.roi.toFixed(1), c.cpl.toFixed(0), c.leadsGenerated, c.conversionRate.toFixed(1)]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv));
    link.setAttribute('download', 'marketing-roi.csv');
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
      <LoadingOverlay loading={loading} text="Memuat laporan marketing ROI..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(217,119,6,0.1)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><BarChart3 size={20} /></div>
          <div>
            <div className="erp-topbar-title">Marketing ROI</div>
            <div className="erp-topbar-sub">Campaign performance, lead source effectiveness, CPL/CPA, channel attribution, budget utilization</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Refresh</button>
          <button className="erp-btn" onClick={handleExport}><Download size={14} /> Export</button>
          <button className="erp-btn" onClick={() => window.print()}><Printer size={14} /> Cetak</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Total Budget', value: formatIDR(totalBudget), color: '#2563eb', icon: DollarSign },
            { label: 'Total Revenue', value: formatIDR(totalRevenueFromCampaigns), color: '#059669', icon: TrendingUp },
            { label: 'Total ROI', value: `${totalRoi.toFixed(1)}%`, color: totalRoi >= 0 ? '#059669' : '#dc2626', icon: Gauge },
            { label: 'Total Leads', value: fmt(totalLeads), color: '#7c3aed', icon: Users },
            { label: 'CPL Avg', value: formatIDR(avgCpl), color: '#d97706', icon: Target },
            { label: 'Opportunities', value: fmt(totalOpportunities), color: '#0891b2', icon: ShoppingCart },
            { label: 'Total Campaigns', value: String(campaignMetrics.length), color: '#4f46e5', icon: Award },
            { label: 'Win from Campaigns', value: fmt(wonOpps.length), color: '#dc2626', icon: PieChart },
          ].map((kpi, i) => (
            <div key={i} className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 4 }}><kpi.icon size={14} style={{ color: kpi.color }} /><span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8' }}>{kpi.label}</span></div>
              <div style={{ fontSize: 16, fontWeight: 700, color: kpi.color }}>{kpi.value}</div>
            </div>
          ))}
        </div>

        <div className="erp-card" style={{ overflow: 'hidden', marginBottom: 24 }}>
          <div className="erp-card-label" style={{ padding: '16px 20px', cursor: 'pointer' }} onClick={() => setExpanded({ campaign: !expanded.campaign })}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Campaign Performance</span>
              {expanded.campaign ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </div>
          </div>
          {expanded.campaign !== false && (
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Campaign</th><th>Type</th><th>Status</th>
                  <th style={{ textAlign: 'right' }}>Budget</th>
                  <th style={{ textAlign: 'right' }}>Cost</th>
                  <th style={{ textAlign: 'right' }}>Revenue</th>
                  <th style={{ textAlign: 'right' }}>ROI</th>
                  <th style={{ textAlign: 'right' }}>CPL</th>
                  <th style={{ textAlign: 'right' }}>Leads</th>
                  <th style={{ textAlign: 'right' }}>Conv</th>
                </tr>
              </thead>
              <tbody>
                {campaignMetrics.length === 0 && (
                  <tr><td colSpan={10} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada data campaign</td></tr>
                )}
                {campaignMetrics.map((c) => {
                  const stInfo = CAMPAIGN_STATUS_LABELS[c.status] || CAMPAIGN_STATUS_LABELS.other || { bg: '#e2e8f0', color: '#64748b', label: c.status };
                  return (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{c.name}</td>
                      <td style={{ fontSize: 11 }}>{c.type}</td>
                      <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 9, fontWeight: 700, background: stInfo.bg, color: stInfo.color }}>{stInfo.label}</span></td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatIDR(c.budget)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatIDR(c.actualCost)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatIDR(c.revenue)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11, color: c.roi >= 0 ? '#059669' : '#dc2626' }}>{c.roi.toFixed(1)}%</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatIDR(c.cpl)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{c.leadsGenerated}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{c.conversionRate.toFixed(1)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label">
              <Users size={15} style={{ color: '#2563eb' }} />
              <span>Lead Source Effectiveness</span>
            </div>
            {leadSourceEffectiveness.length === 0 && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>}
            {leadSourceEffectiveness.map((s) => (
              <BarRow key={s.source} label={s.source} value={s.revenue} max={maxRevenue} color="#2563eb" unit="currency" />
            ))}
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label">
              <PieChart size={15} style={{ color: '#d97706' }} />
              <span>Channel Attribution (Revenue)</span>
            </div>
            {channelAttribution.length === 0 && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>}
            {channelAttribution.map((c) => (
              <div key={c.channel} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-main)' }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: c.color }} />
                    {c.channel}
                  </span>
                  <span style={{ fontFamily: 'monospace', fontSize: 10 }}>{c.leads} leads · {formatIDR(c.revenue)}</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${(c.revenue / totalRevenueFromCampaigns) * 100}%`, background: c.color, borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div className="erp-card-label" style={{ padding: '16px 20px', cursor: 'pointer' }} onClick={() => setExpanded({ budget: !expanded.budget })}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span><DollarSign size={14} /> Budget Utilization per Campaign</span>
              {expanded.budget ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </div>
          </div>
          {expanded.budget !== false && (
            <table className="erp-table">
              <thead>
                <tr><th>Campaign</th><th style={{ textAlign: 'right' }}>Budget</th><th style={{ textAlign: 'right' }}>Actual Cost</th><th style={{ textAlign: 'right' }}>Utilization</th><th style={{ textAlign: 'right' }}>Variance</th></tr>
              </thead>
              <tbody>
                {campaignMetrics.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada data</td></tr>}
                {campaignMetrics.map((c) => {
                  const utilPct = c.budget > 0 ? (c.actualCost / c.budget) * 100 : 0;
                  const variance = c.actualCost - c.budget;
                  return (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{c.name}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatIDR(c.budget)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatIDR(c.actualCost)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 9, fontWeight: 700, background: utilPct <= 100 ? 'rgba(5,150,105,0.1)' : 'rgba(220,38,38,0.1)', color: utilPct <= 100 ? '#059669' : '#dc2626' }}>{utilPct.toFixed(1)}%</span>
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11, color: variance >= 0 ? '#dc2626' : '#059669' }}>{formatIDR(Math.abs(variance))}</td>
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

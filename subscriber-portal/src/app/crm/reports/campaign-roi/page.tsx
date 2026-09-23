'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Target, RefreshCw, Download, Printer, TrendingUp, BarChart3, DollarSign,
} from 'lucide-react';

const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface CampaignROI {
  id: string;
  name: string;
  budget: number;
  revenue: number;
  roi: number;
  leads: number;
  conversion_rate: number;
  status: string;
}

export default function CampaignROIPage() {
  const { canRead } = usePerm('/crm/budgets');

  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<CampaignROI[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [campRes, metricsRes] = await Promise.all([
        api.get('/crm/campaigns').catch(() => ({ data: [] })),
        api.get('/crm/analytics/funnel').catch(() => ({ data: [] })),
      ]);
      const list: any[] = campRes.data || [];
      const mapped: CampaignROI[] = list.map((c) => {
        const budget = Number(c.budget || c.budget_amount || 0);
        const revenue = Number(c.revenue || c.actual_revenue || 0);
        const leads = Number(c.leads_generated || c.leads || 0);
        const conversion = leads > 0 ? ((c.converted_leads || 0) / leads) * 100 : 0;
        const roi = budget > 0 ? ((revenue - budget) / budget) * 100 : 0;
        return {
          id: c.id,
          name: c.name || c.campaign_name,
          budget,
          revenue,
          roi,
          leads,
          conversion_rate: conversion,
          status: c.status || 'active',
        };
      });
      setCampaigns(mapped);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const totalBudget = campaigns.reduce((s, c) => s + c.budget, 0);
  const totalRevenue = campaigns.reduce((s, c) => s + c.revenue, 0);
  const avgROI = campaigns.length > 0 ? campaigns.reduce((s, c) => s + c.roi, 0) / campaigns.length : 0;

  const handleExport = () => {
    const headers = ['Campaign', 'Budget', 'Revenue', 'ROI (%)', 'Leads', 'Conv (%)'];
    const rows = campaigns.map(c => [c.name, c.budget, c.revenue, c.roi.toFixed(1), c.leads, c.conversion_rate.toFixed(1)].join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv));
    link.setAttribute('download', 'campaign-roi.csv');
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(217,119,6,0.1)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Target size={20} /></div>
          <div>
            <div className="erp-topbar-title">Campaign ROI</div>
            <div className="erp-topbar-sub">Return on Investment per campaign penjualan</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handleExport} className="erp-btn"><Download size={14} /> Export</button>
          <button onClick={() => window.print()} className="erp-btn"><Printer size={14} /> Cetak</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Total Budget', value: formatIDR(totalBudget), color: '#2563eb' },
            { label: 'Total Revenue', value: formatIDR(totalRevenue), color: '#059669' },
            { label: 'Avg ROI', value: `${avgROI.toFixed(1)}%`, color: avgROI >= 0 ? '#059669' : '#dc2626' },
            { label: 'Total Campaigns', value: String(campaigns.length), color: '#7c3aed' },
          ].map((kpi, i) => (
            <div key={i} className="erp-card" style={{ padding: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 4 }}>{kpi.label}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: kpi.color }}>{kpi.value}</div>
            </div>
          ))}
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Budget</th>
                <th style={{ textAlign: 'right' }}>Revenue</th>
                <th style={{ textAlign: 'right' }}>ROI</th>
                <th style={{ textAlign: 'right' }}>Leads</th>
                <th style={{ textAlign: 'right' }}>Conv. Rate</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.length === 0 && !loading && (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Belum ada campaign</td></tr>
              )}
              {campaigns.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 600, fontSize: 12 }}>{c.name}</td>
                  <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#f1f5f9', color: '#475569', textTransform: 'capitalize' }}>{c.status}</span></td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{formatIDR(c.budget)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{formatIDR(c.revenue)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: c.roi >= 0 ? '#059669' : '#dc2626', fontSize: 12 }}>{c.roi.toFixed(1)}%</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{c.leads}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{c.conversion_rate.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

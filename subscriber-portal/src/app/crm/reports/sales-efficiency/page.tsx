'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  TrendingUp, RefreshCw, Download, Printer, AlertTriangle, ChevronDown, ChevronUp, Users, Target,
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface EfficiencyRow {
  id: string;
  name: string;
  leads: number;
  opportunities: number;
  won: number;
  revenue: number;
  conversion_rate: number;
  avg_deal_size: number;
  activity_count: number;
  efficiency_score: number;
}

export default function SalesEfficiencyPage() {
  const { canRead } = usePerm('/crm/budgets');

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<EfficiencyRow[]>([]);
  const [period, setPeriod] = useState('monthly');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [leadRes, oppRes, actRes] = await Promise.all([
        api.get('/crm/leads').catch(() => ({ data: [] })),
        api.get('/crm/opportunities').catch(() => ({ data: [] })),
        api.get('/crm/activities').catch(() => ({ data: [] })),
      ]);
      const leads: any[] = leadRes.data || [];
      const opps: any[] = oppRes.data || [];
      const acts: any[] = actRes.data || [];

      const byOwner: Record<string, any> = {};
      leads.forEach((l) => {
        const key = l.assigned_to || l.owner_id || 'unassigned';
        if (!byOwner[key]) byOwner[key] = { name: key, leads: 0, opportunities: 0, won: 0, revenue: 0, activity_count: 0 };
        byOwner[key].leads += 1;
      });
      opps.forEach((o) => {
        const key = o.owner_id || 'unassigned';
        if (!byOwner[key]) byOwner[key] = { name: key, leads: 0, opportunities: 0, won: 0, revenue: 0, activity_count: 0 };
        byOwner[key].opportunities += 1;
        if (o.stage === 'won' || o.won) { byOwner[key].won += 1; byOwner[key].revenue += Number(o.value || o.amount || 0); }
      });
      acts.forEach((a) => {
        const key = a.assigned_to || a.owner_id || 'unassigned';
        if (!byOwner[key]) byOwner[key] = { name: key, leads: 0, opportunities: 0, won: 0, revenue: 0, activity_count: 0 };
        byOwner[key].activity_count += 1;
      });

      const mapped: EfficiencyRow[] = Object.values(byOwner).map((v) => {
        const conversion = v.leads > 0 ? (v.won / v.leads) * 100 : 0;
        const avgDeal = v.won > 0 ? v.revenue / v.won : 0;
        const efficiency = v.opportunities > 0 ? ((v.won / v.opportunities) * 100) : 0;
        return { id: v.name, name: v.name, leads: v.leads, opportunities: v.opportunities, won: v.won, revenue: v.revenue, conversion_rate: conversion, avg_deal_size: avgDeal, activity_count: v.activity_count, efficiency_score: efficiency };
      });
      setRows(mapped);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const totalLeads = rows.reduce((s, r) => s + r.leads, 0);
  const totalWon = rows.reduce((s, r) => s + r.won, 0);
  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0);
  const avgEfficiency = rows.length > 0 ? rows.reduce((s, r) => s + r.efficiency_score, 0) / rows.length : 0;

  const handleExport = () => {
    const headers = ['Sales', 'Leads', 'Opps', 'Won', 'Revenue', 'Conv (%)', 'Avg Deal', 'Efficiency (%)'];
    const csv = [headers.join(','), ...rows.map(r => [r.name, r.leads, r.opportunities, r.won, r.revenue, r.conversion_rate.toFixed(1), r.avg_deal_size, r.efficiency_score.toFixed(1)].join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv));
    link.setAttribute('download', 'sales-efficiency.csv');
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(5,150,105,0.1)', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><TrendingUp size={20} /></div>
          <div>
            <div className="erp-topbar-title">Sales Efficiency</div>
            <div className="erp-topbar-sub">Efisiensi tim sales: konversi, deal size, dan aktivitas</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handleExport} className="erp-btn"><Download size={14} /> Export</button>
          <button onClick={() => window.print()} className="erp-btn"><Printer size={14} /> Cetak</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="erp-field" style={{ minWidth: 160 }}>
            <label className="erp-label">Periode</label>
            <select className="erp-select" value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="daily">Harian</option>
              <option value="weekly">Mingguan</option>
              <option value="monthly">Bulanan</option>
              <option value="quarterly">Triwulan</option>
              <option value="yearly">Tahunan</option>
            </select>
          </div>
          <button className="erp-btn" onClick={fetchData} style={{ alignSelf: 'flex-end' }}><RefreshCw size={14} /> Refresh</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Total Leads', value: fmt(totalLeads), color: '#2563eb' },
            { label: 'Total Won', value: fmt(totalWon), color: '#059669' },
            { label: 'Total Revenue', value: formatIDR(totalRevenue), color: '#d97706' },
            { label: 'Avg Efficiency', value: `${avgEfficiency.toFixed(1)}%`, color: '#7c3aed' },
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
                <th>Sales / Owner</th>
                <th style={{ textAlign: 'right' }}>Leads</th>
                <th style={{ textAlign: 'right' }}>Opportunities</th>
                <th style={{ textAlign: 'right' }}>Won</th>
                <th style={{ textAlign: 'right' }}>Revenue</th>
                <th style={{ textAlign: 'right' }}>Conv. Rate</th>
                <th style={{ textAlign: 'right' }}>Avg Deal Size</th>
                <th style={{ textAlign: 'right' }}>Activities</th>
                <th style={{ textAlign: 'right' }}>Efficiency</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && !loading && (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Belum ada data</td></tr>
              )}
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 600, fontSize: 12 }}>{r.name}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{r.leads}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{r.opportunities}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{r.won}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{formatIDR(r.revenue)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{r.conversion_rate.toFixed(1)}%</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{formatIDR(r.avg_deal_size)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{r.activity_count}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, fontSize: 12, color: r.efficiency_score >= 50 ? '#059669' : r.efficiency_score >= 25 ? '#d97706' : '#dc2626' }}>{r.efficiency_score.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

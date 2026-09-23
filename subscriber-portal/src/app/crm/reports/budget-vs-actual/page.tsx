'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  BarChart3, RefreshCw, Download, Printer, AlertTriangle, ChevronDown, ChevronUp, TrendingUp, Target,
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface BudgetRow {
  id: string;
  name: string;
  year: number;
  category: string;
  budget_amount: number;
  actual_amount: number;
  variance: number;
  usage_percent: number;
}

export default function BudgetVsActualPage() {
  const { canRead } = usePerm('/crm/budgets');

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<BudgetRow[]>([]);
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [groupBy, setGroupBy] = useState('category');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/analytics/revenue?period=${year}`);
      const analytics = res.data || {};
      const mapped: BudgetRow[] = [];
      for (const [key, rawVal] of Object.entries(analytics)) {
        const val = rawVal as any;
        mapped.push({
          id: key,
          name: key,
          year: Number(year),
          category: key,
          budget_amount: Number(val.budget || val.target || 0),
          actual_amount: Number(val.actual || val.amount || 0),
          variance: Number((val.budget || val.target || 0) - (val.actual || val.amount || 0)),
          usage_percent: Number((val.budget || val.target || 0) > 0 ? (((val.actual || val.amount || 0) / (val.budget || val.target || 0)) * 100) : 0),
        });
      }
      setRows(mapped);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [year]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const totalBudget = rows.reduce((s, r) => s + r.budget_amount, 0);
  const totalActual = rows.reduce((s, r) => s + r.actual_amount, 0);
  const totalVariance = totalBudget - totalActual;
  const overallUsage = totalBudget > 0 ? ((totalActual / totalBudget) * 100).toFixed(1) : '0.0';

  const toggleExpand = (id: string) => setExpanded((s) => ({ ...s, [id]: !s[id] }));

  const handleExportCSV = () => {
    if (!rows.length) return;
    const headers = ['Kategori', 'Budget', 'Aktual', 'Variance', 'Pemakaian (%)'];
    const csv = [headers.join(','), ...rows.map(r => [r.name, r.budget_amount, r.actual_amount, r.variance, `${r.usage_percent}%`].join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv));
    link.setAttribute('download', `budget-vs-actual-${year}.csv`);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><BarChart3 size={20} /></div>
          <div>
            <div className="erp-topbar-title">Budget vs Actual</div>
            <div className="erp-topbar-sub">Perbandingan anggaran vs realisasi penjualan</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handleExportCSV} className="erp-btn"><Download size={14} /> Export</button>
          <button onClick={() => window.print()} className="erp-btn"><Printer size={14} /> Cetak</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="erp-field" style={{ minWidth: 140 }}>
            <label className="erp-label">Tahun</label>
            <select className="erp-select" value={year} onChange={(e) => setYear(e.target.value)}>
              {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div className="erp-field" style={{ minWidth: 180 }}>
            <label className="erp-label">Kelompokkan</label>
            <select className="erp-select" value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
              <option value="category">Kategori</option>
              <option value="team">Team</option>
            </select>
          </div>
          <button className="erp-btn" onClick={fetchData} style={{ alignSelf: 'flex-end' }}><RefreshCw size={14} /> Refresh</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Total Budget', value: formatIDR(totalBudget), color: '#2563eb' },
            { label: 'Total Aktual', value: formatIDR(totalActual), color: '#d97706' },
            { label: 'Variance', value: formatIDR(totalVariance), color: totalVariance >= 0 ? '#059669' : '#dc2626' },
            { label: 'Pemakaian', value: `${overallUsage}%`, color: Number(overallUsage) > 100 ? '#dc2626' : Number(overallUsage) > 80 ? '#d97706' : '#059669' },
          ].map((kpi, i) => (
            <div key={i} className="erp-card" style={{ padding: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 4 }}>{kpi.label}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: kpi.color }}>{kpi.value}</div>
            </div>
          ))}
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 36 }} />
                  <th>Kategori</th>
                  <th style={{ textAlign: 'right' }}>Budget</th>
                  <th style={{ textAlign: 'right' }}>Aktual</th>
                  <th style={{ textAlign: 'right' }}>Variance</th>
                  <th style={{ textAlign: 'right', width: 160 }}>Pemakaian</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && !loading && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Belum ada data untuk tahun ini</td></tr>
                )}
                {rows.map((r) => {
                  const isOpen = expanded[r.id];
                  return (
                    <React.Fragment key={r.id}>
                      <tr style={{ background: isOpen ? 'rgba(37,99,235,0.03)' : undefined }}>
                        <td style={{ textAlign: 'center' }}>
                          <button className="erp-btn-icon" onClick={() => toggleExpand(r.id)} style={{ padding: 4 }}>
                            {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>
                        </td>
                        <td style={{ fontWeight: 600, fontSize: 12, textTransform: 'capitalize' }}>{r.category}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{formatIDR(r.budget_amount)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{formatIDR(r.actual_amount)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: r.variance >= 0 ? '#059669' : '#dc2626' }}>{formatIDR(r.variance)}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: r.usage_percent > 100 ? '#dc2626' : 'var(--text-main)', width: 50, textAlign: 'right' }}>{r.usage_percent.toFixed(1)}%</span>
                            <div style={{ width: 80, height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                              <div style={{ width: `${Math.min(100, r.usage_percent)}%`, height: '100%', borderRadius: 3, background: r.usage_percent > 100 ? '#dc2626' : r.usage_percent > 80 ? '#d97706' : '#2563eb' }} />
                            </div>
                            {r.usage_percent > 100 && <AlertTriangle size={12} style={{ color: '#dc2626' }} />}
                          </div>
                        </td>
                      </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

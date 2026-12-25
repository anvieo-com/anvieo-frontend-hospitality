'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  TrendingUp, Download, RefreshCw, Search,
  DollarSign, PieChart, ArrowUpRight, BarChart3, Loader2, FileText, FileSpreadsheet
} from 'lucide-react';
import { exportGenericTableToExcel, exportGenericTableToWord, exportElementToPdf } from '@/lib/reportExportHelper';

const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface ProfitabilityItem {
  project_id: string; project_code: string; project_name: string;
  customer_name: string; contract_value: number; revenue_recognized: number;
  actual_cost: number; margin: number; margin_percent: number;
  progress_percent: number; amount_billed: number; amount_received: number;
  status: string;
}

const STATUS_BADGES: Record<string, { bg: string; color: string }> = {
  Completed: { bg: '#d1fae5', color: '#059669' },
  Active: { bg: '#dbeafe', color: '#2563eb' },
  Planning: { bg: '#ede9fe', color: '#7c3aed' },
  OnHold: { bg: '#fef3c7', color: '#d97706' },
};

function StatusChip({ status }: { status: string }) {
  const s = STATUS_BADGES[status] || { bg: '#f1f5f9', color: '#475569' };
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color }}>{status}</span>;
}

export default function ProfitabilityReportPage() {
  const { canRead } = usePerm('/project/reports/profitability');

  const [data, setData] = useState<ProfitabilityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'margin_desc' | 'margin_asc' | 'margin_pct_desc' | 'revenue_desc'>('margin_desc');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/project/reports/profitability');
      if (res.success && res.data) setData(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const filteredData = data.filter(item => {
    const matchSearch = item.project_name.toLowerCase().includes(search.toLowerCase()) ||
      item.project_code.toLowerCase().includes(search.toLowerCase()) ||
      item.customer_name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter ? item.status === statusFilter : true;
    return matchSearch && matchStatus;
  }).sort((a, b) => {
    if (sortBy === 'margin_desc') return b.margin - a.margin;
    if (sortBy === 'margin_asc') return a.margin - b.margin;
    if (sortBy === 'margin_pct_desc') return b.margin_percent - a.margin_percent;
    if (sortBy === 'revenue_desc') return b.revenue_recognized - a.revenue_recognized;
    return 0;
  });

  const totalContract = filteredData.reduce((acc, i) => acc + (i.contract_value || 0), 0);
  const totalRev = filteredData.reduce((acc, i) => acc + (i.revenue_recognized || 0), 0);
  const totalCost = filteredData.reduce((acc, i) => acc + (i.actual_cost || 0), 0);
  const totalMargin = totalRev - totalCost;
  const avgMarginPct = totalRev > 0 ? ((totalMargin / totalRev) * 100).toFixed(1) : '0.0';

  const handleExportCSV = () => {
    if (!filteredData.length) return;
    const headers = ['Kode Proyek', 'Nama Proyek', 'Customer', 'Nilai Kontrak', 'Revenue', 'Biaya Aktual', 'Margin (Rp)', 'Margin (%)', 'Progres (%)', 'Status'];
    const rows = filteredData.map(i => [`"${i.project_code}"`, `"${i.project_name.replace(/"/g, '""')}"`, `"${(i.customer_name || '').replace(/"/g, '""')}"`, i.contract_value, i.revenue_recognized, i.actual_cost, i.margin, i.margin_percent, i.progress_percent, i.status]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Laporan_Profitabilitas_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (!filteredData.length) return;
    const headers = ['Kode Proyek', 'Nama Proyek', 'Customer', 'Nilai Kontrak (Rp)', 'Revenue (Rp)', 'Biaya Aktual (Rp)', 'Margin (Rp)', 'Margin (%)', 'Progres (%)', 'Status'];
    const rows = filteredData.map(i => [i.project_code, i.project_name, i.customer_name || '', i.contract_value, i.revenue_recognized, i.actual_cost, i.margin, `${i.margin_percent}%`, `${i.progress_percent}%`, i.status]);
    const totals = ['TOTAL', '', '', totalContract, totalRev, totalCost, totalMargin, `${avgMarginPct}%`, '', ''];
    exportGenericTableToExcel({
      filename: `Laporan_Profitabilitas_${new Date().toISOString().split('T')[0]}`,
      title: 'LAPORAN PROFITABILITAS PROYEK',
      subtitle: 'Analisa Margin Kotor, Pendapatan PSAK 72, dan Efisiensi Biaya per Kontrak',
      headers,
      rows,
      totals
    });
  };

  const handleExportWord = () => {
    if (!filteredData.length) return;
    const headers = ['Kode Proyek', 'Nama Proyek', 'Customer', 'Nilai Kontrak', 'Revenue', 'Biaya Aktual', 'Margin', 'Margin (%)', 'Progres', 'Status'];
    const rows = filteredData.map(i => [i.project_code, i.project_name, i.customer_name || '', formatIDR(i.contract_value), formatIDR(i.revenue_recognized), formatIDR(i.actual_cost), formatIDR(i.margin), `${i.margin_percent}%`, `${i.progress_percent}%`, i.status]);
    const totals = ['TOTAL', '', '', formatIDR(totalContract), formatIDR(totalRev), formatIDR(totalCost), formatIDR(totalMargin), `${avgMarginPct}%`, '', ''];
    exportGenericTableToWord({
      filename: `Laporan_Profitabilitas_${new Date().toISOString().split('T')[0]}`,
      title: 'LAPORAN PROFITABILITAS PROYEK',
      subtitle: 'Analisa Margin Kotor, Pendapatan PSAK 72, dan Efisiensi Biaya per Kontrak',
      headers,
      rows,
      totals,
      orientation: 'landscape'
    });
  };

  const handleExportPdf = () => {
    const el = document.getElementById('report-canvas');
    if (el) {
      exportElementToPdf(el, `Laporan_Profitabilitas_${new Date().toISOString().split('T')[0]}`, 'landscape');
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan profitabilitas..." />

      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(5,150,105,0.1)', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><TrendingUp size={20} /></div>
          <div>
            <h1 className="erp-topbar-title">Laporan Profitabilitas Proyek</h1>
            <p className="erp-topbar-sub">Analisa Margin Kotor, Pendapatan PSAK 72, dan Efisiensi Biaya per Kontrak</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={handleExportPdf} className="erp-btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }} title="Unduh PDF">
            <Download size={14} /><span>Unduh PDF</span>
          </button>
          <button onClick={handleExportWord} className="erp-btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }} title="Unduh Word (.doc)">
            <FileText size={14} /><span>Unduh Word</span>
          </button>
          <button onClick={handleExportExcel} className="erp-btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }} title="Unduh Excel (.xlsx)">
            <FileSpreadsheet size={14} /><span>Unduh Excel</span>
          </button>
        </div>
      </div>

      <div id="report-canvas" className="erp-scroll">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            {[
              { label: 'Total Nilai Kontrak', value: formatIDR(totalContract), color: '#2563eb', icon: <DollarSign size={20} /> },
              { label: 'Pendapatan Diakui', value: formatIDR(totalRev), color: '#059669', icon: <TrendingUp size={20} /> },
              { label: 'Total Biaya Aktual', value: formatIDR(totalCost), color: '#d97706', icon: <PieChart size={20} /> },
              { label: 'Gross Margin Rata-rata', value: `${formatIDR(totalMargin)} (${avgMarginPct}%)`, color: '#7c3aed', icon: <BarChart3 size={20} /> },
            ].map((kpi, i) => (
              <div key={i} className="erp-card" style={{ padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8' }}>{kpi.label}</span>
                  <h4 style={{ fontSize: 14, fontWeight: 700, marginTop: 4, color: kpi.color, fontFamily: 'monospace', lineHeight: 1.3 }}>{kpi.value}</h4>
                </div>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: `${kpi.color}15`, color: kpi.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{kpi.icon}</div>
              </div>
            ))}
          </div>

          <div className="erp-card" style={{ padding: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, flex: 1 }}>
              <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 10, color: '#94a3b8' }} />
                <input type="text" placeholder="Cari proyek, kode, customer..." value={search} onChange={e => setSearch(e.target.value)} className="erp-input" style={{ paddingLeft: 36 }} />
              </div>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="erp-select" style={{ width: 130 }}>
                <option value="">Semua Status</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="Planning">Planning</option>
              </select>
              <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)} className="erp-select" style={{ width: 200 }}>
                <option value="margin_desc">Margin Tertinggi (Rp)</option>
                <option value="margin_pct_desc">Margin % Tertinggi</option>
                <option value="margin_asc">Margin Terendah</option>
                <option value="revenue_desc">Revenue Terbesar</option>
              </select>
            </div>
            <button onClick={fetchReport} className="erp-btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <RefreshCw size={14} className={loading ? 'erp-spin' : ''} /><span>Refresh</span>
            </button>
          </div>

          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Rank</th><th>Kode & Nama Proyek</th><th>Customer</th><th>Nilai Kontrak</th>
                    <th>Revenue PSAK 72</th><th>Biaya Aktual</th><th>Gross Margin</th><th>Margin %</th><th>Progres</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={10} style={{ textAlign: 'center', padding: 48 }}><Loader2 size={24} className="erp-spin" style={{ color: '#2563eb', margin: '0 auto 8px', display: 'block' }} /><p style={{ fontSize: 12, color: '#94a3b8' }}>Memuat data...</p></td></tr>
                  ) : filteredData.length === 0 ? (
                    <tr><td colSpan={10} style={{ textAlign: 'center', padding: 48 }}><p style={{ fontSize: 13, fontWeight: 600 }}>Tidak ada data profitabilitas</p></td></tr>
                  ) : (
                    filteredData.map((item, idx) => {
                      const isHighMargin = item.margin_percent >= 25;
                      const isMedMargin = item.margin_percent >= 10 && item.margin_percent < 25;
                      const handleExportExcel = () => {
    if (!filteredData.length) return;
    const headers = ['Kode Proyek', 'Nama Proyek', 'Customer', 'Nilai Kontrak (Rp)', 'Revenue (Rp)', 'Biaya Aktual (Rp)', 'Margin (Rp)', 'Margin (%)', 'Progres (%)', 'Status'];
    const rows = filteredData.map(i => [i.project_code, i.project_name, i.customer_name || '', i.contract_value, i.revenue_recognized, i.actual_cost, i.margin, `${i.margin_percent}%`, `${i.progress_percent}%`, i.status]);
    const totals = ['TOTAL', '', '', totalContract, totalRev, totalCost, totalMargin, `${avgMarginPct}%`, '', ''];
    exportGenericTableToExcel({
      filename: `Laporan_Profitabilitas_${new Date().toISOString().split('T')[0]}`,
      title: 'LAPORAN PROFITABILITAS PROYEK',
      subtitle: 'Analisa Margin Kotor, Pendapatan PSAK 72, dan Efisiensi Biaya per Kontrak',
      headers,
      rows,
      totals
    });
  };

  const handleExportWord = () => {
    if (!filteredData.length) return;
    const headers = ['Kode Proyek', 'Nama Proyek', 'Customer', 'Nilai Kontrak', 'Revenue', 'Biaya Aktual', 'Margin', 'Margin (%)', 'Progres', 'Status'];
    const rows = filteredData.map(i => [i.project_code, i.project_name, i.customer_name || '', formatIDR(i.contract_value), formatIDR(i.revenue_recognized), formatIDR(i.actual_cost), formatIDR(i.margin), `${i.margin_percent}%`, `${i.progress_percent}%`, i.status]);
    const totals = ['TOTAL', '', '', formatIDR(totalContract), formatIDR(totalRev), formatIDR(totalCost), formatIDR(totalMargin), `${avgMarginPct}%`, '', ''];
    exportGenericTableToWord({
      filename: `Laporan_Profitabilitas_${new Date().toISOString().split('T')[0]}`,
      title: 'LAPORAN PROFITABILITAS PROYEK',
      subtitle: 'Analisa Margin Kotor, Pendapatan PSAK 72, dan Efisiensi Biaya per Kontrak',
      headers,
      rows,
      totals,
      orientation: 'landscape'
    });
  };

  const handleExportPdf = () => {
    const el = document.getElementById('report-canvas');
    if (el) {
      exportElementToPdf(el, `Laporan_Profitabilitas_${new Date().toISOString().split('T')[0]}`, 'landscape');
    }
  };

  return (
                        <tr key={item.project_id}>
                          <td style={{ fontWeight: 700, color: '#94a3b8' }}>#{idx + 1}</td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <Link href={`/project/list/${item.project_id}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none', fontSize: 12 }}>{item.project_code} - {item.project_name}</Link>
                            </div>
                          </td>
                          <td style={{ color: 'var(--text-main)', fontWeight: 500, fontSize: 12 }}>{item.customer_name}</td>
                          <td><strong>{formatIDR(item.contract_value)}</strong></td>
                          <td><strong style={{ color: '#059669' }}>{formatIDR(item.revenue_recognized)}</strong></td>
                          <td><span style={{ color: '#d97706', fontWeight: 600 }}>{formatIDR(item.actual_cost)}</span></td>
                          <td><strong style={{ color: item.margin >= 0 ? '#7c3aed' : '#dc2626' }}>{formatIDR(item.margin)}</strong></td>
                          <td>
                            <span className={`chip ${isHighMargin ? 'chip-success' : isMedMargin ? 'chip-warning' : 'chip-danger'}`} style={{ fontWeight: 700 }}>{item.margin_percent}%</span>
                          </td>
                          <td><span style={{ fontSize: 12, fontWeight: 600, color: '#2563eb' }}>{item.progress_percent}%</span></td>
                          <td><StatusChip status={item.status} /></td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {filteredData.length > 0 && (
                  <tfoot>
                    <tr style={{ background: 'var(--bg-page)', fontWeight: 700, borderTop: '2px solid var(--border)', fontSize: 12 }}>
                      <td colSpan={3} style={{ textAlign: 'right', padding: '10px 16px', textTransform: 'uppercase' }}>Total Keseluruhan:</td>
                      <td style={{ padding: '10px 16px' }}>{formatIDR(totalContract)}</td>
                      <td style={{ padding: '10px 16px', color: '#059669' }}>{formatIDR(totalRev)}</td>
                      <td style={{ padding: '10px 16px', color: '#d97706' }}>{formatIDR(totalCost)}</td>
                      <td style={{ padding: '10px 16px', color: '#7c3aed' }}>{formatIDR(totalMargin)}</td>
                      <td style={{ padding: '10px 16px' }}><span className="chip chip-purple" style={{ fontWeight: 700 }}>{avgMarginPct}%</span></td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

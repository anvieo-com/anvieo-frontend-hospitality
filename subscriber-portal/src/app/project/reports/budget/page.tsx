'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  PieChart, Download, RefreshCw,
  AlertCircle, DollarSign, ChevronRight, CheckCircle2,
  Loader2, FileText, FileSpreadsheet
} from 'lucide-react';
import { exportGenericTableToExcel, exportGenericTableToWord, exportElementToPdf } from '@/lib/reportExportHelper';

const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface ProjectBudgetGroup {
  project_id: string; project_code: string; project_name: string;
  budgets: Array<{ id: string; cost_category: string; budget_amount: number; actual_amount: number; variance: number; usage_percent: number; }>;
}

export default function BudgetReportPage() {
  const { canRead } = usePerm('/project/reports/budget');

  const [data, setData] = useState<ProjectBudgetGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProjectId, setSelectedProjectId] = useState('');

  const fetchBudgetReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/project/reports/budget');
      if (res.success && res.data) setData(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchBudgetReport(); }, [fetchBudgetReport]);

  const filteredProjects = selectedProjectId ? data.filter(p => p.project_id === selectedProjectId) : data;

  let totalBudget = 0, totalActual = 0;
  filteredProjects.forEach(p => p.budgets.forEach(b => { totalBudget += b.budget_amount; totalActual += b.actual_amount; }));
  const totalVariance = totalBudget - totalActual;
  const overallUsagePct = totalBudget > 0 ? ((totalActual / totalBudget) * 100).toFixed(1) : '0.0';

  const handleExportCSV = () => {
    if (!filteredProjects.length) return;
    const headers = ['Kode Proyek', 'Nama Proyek', 'Kategori Biaya', 'Anggaran', 'Aktual', 'Variance', 'Pemakaian (%)'];
    const rows: any[] = [];
    filteredProjects.forEach(p => p.budgets.forEach(b => rows.push([`"${p.project_code}"`, `"${p.project_name.replace(/"/g, '""')}"`, `"${b.cost_category}"`, b.budget_amount, b.actual_amount, b.variance, b.usage_percent])));
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Laporan_Budget_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (!filteredProjects.length) return;
    const headers = ['Kode Proyek', 'Nama Proyek', 'Kategori Biaya', 'Anggaran (Rp)', 'Realisasi (Rp)', 'Varians (Rp)', 'Pemakaian (%)'];
    const rows: (string | number)[][] = [];
    filteredProjects.forEach(p => {
      p.budgets.forEach(b => {
        rows.push([p.project_code, p.project_name, b.cost_category, b.budget_amount, b.actual_amount, b.variance, `${b.usage_percent}%`]);
      });
    });
    const totals = ['TOTAL', '', '', totalBudget, totalActual, totalVariance, `${overallUsagePct}%`];
    exportGenericTableToExcel({
      filename: `Laporan_Budget_Actual_${new Date().toISOString().split('T')[0]}`,
      title: 'LAPORAN BUDGET VS ACTUAL PROYEK',
      subtitle: 'Analisa Anggaran, Realisasi Pengeluaran, dan Varians per Kategori',
      headers,
      rows,
      totals
    });
  };

  const handleExportWord = () => {
    if (!filteredProjects.length) return;
    const headers = ['Kode Proyek', 'Nama Proyek', 'Kategori', 'Anggaran', 'Realisasi', 'Varians', 'Pemakaian'];
    const rows: (string | number)[][] = [];
    filteredProjects.forEach(p => {
      p.budgets.forEach(b => {
        rows.push([p.project_code, p.project_name, b.cost_category, formatIDR(b.budget_amount), formatIDR(b.actual_amount), formatIDR(b.variance), `${b.usage_percent}%`]);
      });
    });
    const totals = ['TOTAL', '', '', formatIDR(totalBudget), formatIDR(totalActual), formatIDR(totalVariance), `${overallUsagePct}%`];
    exportGenericTableToWord({
      filename: `Laporan_Budget_Actual_${new Date().toISOString().split('T')[0]}`,
      title: 'LAPORAN BUDGET VS ACTUAL PROYEK',
      subtitle: 'Analisa Anggaran, Realisasi Pengeluaran, dan Varians per Kategori',
      headers,
      rows,
      totals,
      orientation: 'landscape'
    });
  };

  const handleExportPdf = () => {
    const el = document.getElementById('report-canvas');
    if (el) {
      exportElementToPdf(el, `Laporan_Budget_Actual_${new Date().toISOString().split('T')[0]}`, 'landscape');
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan budget..." />

      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(217,119,6,0.1)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><PieChart size={20} /></div>
          <div>
            <h1 className="erp-topbar-title">Laporan Budget vs Actual</h1>
            <p className="erp-topbar-sub">Analisa Anggaran, Realisasi Pengeluaran, dan Varians per Kategori</p>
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
              { label: 'Total Alokasi Budget', value: formatIDR(totalBudget), color: '#2563eb', icon: <DollarSign size={20} /> },
              { label: 'Total Realisasi', value: formatIDR(totalActual), color: '#d97706', icon: <PieChart size={20} /> },
              { label: 'Sisa Anggaran', value: formatIDR(totalVariance), color: totalVariance >= 0 ? '#059669' : '#dc2626', icon: <CheckCircle2 size={20} /> },
              { label: 'Rata-rata Pemakaian', value: `${overallUsagePct}%`, color: '#7c3aed', icon: <PieChart size={20} /> },
            ].map((kpi, i) => (
              <div key={i} className="erp-card" style={{ padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8' }}>{kpi.label}</span>
                  <h4 style={{ fontSize: 16, fontWeight: 700, marginTop: 4, color: kpi.color, fontFamily: 'monospace' }}>{kpi.value}</h4>
                </div>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: `${kpi.color}15`, color: kpi.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{kpi.icon}</div>
              </div>
            ))}
          </div>

          <div className="erp-card" style={{ padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', whiteSpace: 'nowrap' }}>Pilih Proyek:</label>
              <select value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)} className="erp-select">
                <option value="">Semua Proyek Aktif</option>
                {data.map(p => <option key={p.project_id} value={p.project_id}>{p.project_code} - {p.project_name}</option>)}
              </select>
            </div>
            <button onClick={fetchBudgetReport} className="erp-btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <RefreshCw size={14} className={loading ? 'erp-spin' : ''} /><span>Refresh</span>
            </button>
          </div>

          {loading ? (
            <div className="erp-card" style={{ padding: 48, textAlign: 'center' }}>
              <Loader2 size={24} className="erp-spin" style={{ color: '#2563eb', margin: '0 auto 8px', display: 'block' }} />
              <p style={{ fontSize: 12, color: '#94a3b8' }}>Memuat laporan budget vs actual...</p>
            </div>
          ) : (
            filteredProjects.map((p) => {
              const projBudgetSum = p.budgets.reduce((acc, b) => acc + b.budget_amount, 0);
              const projActualSum = p.budgets.reduce((acc, b) => acc + b.actual_amount, 0);
              const projVariance = projBudgetSum - projActualSum;
              const projUsage = projBudgetSum > 0 ? ((projActualSum / projBudgetSum) * 100).toFixed(1) : '0';
              return (
                <div key={p.project_id} className="erp-card" style={{ overflow: 'hidden' }}>
                  <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <Link href={`/project/list/${p.project_id}`} style={{ fontWeight: 700, fontSize: 13, color: '#2563eb', textDecoration: 'none' }}>
                      {p.project_code} - {p.project_name}
                    </Link>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12 }}>
                      <span>Budget: <strong>{formatIDR(projBudgetSum)}</strong></span>
                      <span>Aktual: <strong style={{ color: '#d97706' }}>{formatIDR(projActualSum)}</strong></span>
                      <span>Sisa: <strong style={{ color: projVariance >= 0 ? '#059669' : '#dc2626' }}>{formatIDR(projVariance)}</strong></span>
                      <span className={`chip ${Number(projUsage) > 100 ? 'chip-danger' : Number(projUsage) > 80 ? 'chip-warning' : 'chip-success'}`} style={{ fontWeight: 600 }}>{projUsage}%</span>
                    </div>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="erp-table">
                      <thead>
                        <tr>
                          <th>Kategori</th><th>Anggaran</th><th>Aktual</th><th>Variance</th><th>Pemakaian</th>
                        </tr>
                      </thead>
                      <tbody>
                        {p.budgets.map((b) => (
                          <tr key={b.id || b.cost_category}>
                            <td style={{ textTransform: 'capitalize', fontWeight: 600, fontSize: 12 }}>{b.cost_category.replace('_', ' ')}</td>
                            <td><strong>{formatIDR(b.budget_amount)}</strong></td>
                            <td><span style={{ color: '#d97706', fontWeight: 600 }}>{formatIDR(b.actual_amount)}</span></td>
                            <td><span style={{ fontWeight: 600, color: b.variance >= 0 ? '#059669' : '#dc2626' }}>{formatIDR(b.variance)}</span></td>
                            <td>
                              <div style={{ width: 120 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                                  <span style={{ fontWeight: 700, color: b.usage_percent > 100 ? '#dc2626' : 'var(--text-main)' }}>{b.usage_percent}%</span>
                                  {b.usage_percent > 100 && <span style={{ fontSize: 10, color: '#dc2626', fontWeight: 700 }}>OVER</span>}
                                </div>
                                <div style={{ width: '100%', height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                                  <div style={{ width: `${Math.min(100, b.usage_percent)}%`, height: '100%', borderRadius: 3, background: b.usage_percent > 100 ? '#dc2626' : b.usage_percent > 80 ? '#d97706' : '#2563eb' }} />
                                </div>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  DollarSign, Download, RefreshCw,
  Search, PieChart, Calendar, Briefcase, Loader2, FileText, FileSpreadsheet
} from 'lucide-react';
import { exportGenericTableToExcel, exportGenericTableToWord, exportElementToPdf } from '@/lib/reportExportHelper';

const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface ProjectCostGroup {
  project_id: string; project_code: string; project_name: string;
  total_cost: number;
  costs: Array<{ id: string; cost_date: string; cost_category: string; description: string; amount: number; vendor_name?: string; }>;
}

export default function CostReportPage() {
  const { canRead } = usePerm('/project/reports/cost');

  const [data, setData] = useState<ProjectCostGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [search, setSearch] = useState('');

  const fetchCostReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/project/reports/cost');
      if (res.success && res.data) setData(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCostReport(); }, [fetchCostReport]);

  const allFlattenedCosts: any[] = [];
  data.forEach(p => p.costs.forEach(c => allFlattenedCosts.push({ ...c, project_id: p.project_id, project_code: p.project_code, project_name: p.project_name })));

  const filteredCosts = allFlattenedCosts.filter(c => {
    const matchProject = selectedProjectId ? c.project_id === selectedProjectId : true;
    const matchCat = selectedCategory ? c.cost_category === selectedCategory : true;
    const matchSearch = c.description.toLowerCase().includes(search.toLowerCase()) ||
      (c.vendor_name || '').toLowerCase().includes(search.toLowerCase()) ||
      c.project_name.toLowerCase().includes(search.toLowerCase()) ||
      c.project_code.toLowerCase().includes(search.toLowerCase());
    return matchProject && matchCat && matchSearch;
  });

  const totalCost = filteredCosts.reduce((acc, c) => acc + (c.amount || 0), 0);
  const laborCost = filteredCosts.filter(c => c.cost_category === 'tenaga_kerja').reduce((acc, c) => acc + (c.amount || 0), 0);
  const materialCost = filteredCosts.filter(c => c.cost_category === 'material').reduce((acc, c) => acc + (c.amount || 0), 0);
  const vendorCost = filteredCosts.filter(c => c.cost_category === 'subkontraktor').reduce((acc, c) => acc + (c.amount || 0), 0);

  const handleExportCSV = () => {
    if (!filteredCosts.length) return;
    const headers = ['Tanggal', 'Kode Proyek', 'Nama Proyek', 'Kategori', 'Deskripsi', 'Vendor', 'Nominal (IDR)'];
    const rows = filteredCosts.map(c => [`"${c.cost_date}"`, `"${c.project_code}"`, `"${c.project_name.replace(/"/g, '""')}"`, `"${c.cost_category}"`, `"${c.description.replace(/"/g, '""')}"`, `"${(c.vendor_name || '').replace(/"/g, '""')}"`, c.amount]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Laporan_Biaya_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (!filteredCosts.length) return;
    const headers = ['Tanggal', 'Kode Proyek', 'Nama Proyek', 'Kategori Biaya', 'Keterangan', 'Vendor / Supplier', 'Jumlah (Rp)'];
    const rows: (string | number)[][] = filteredCosts.map(c => [
      c.cost_date, c.project_code, c.project_name, c.cost_category, c.description, c.vendor_name || '-', c.amount
    ]);
    const totals = ['TOTAL', '', '', '', '', '', totalCost];
    exportGenericTableToExcel({
      filename: `Laporan_Biaya_Proyek_${new Date().toISOString().split('T')[0]}`,
      title: 'LAPORAN BIAYA PROYEK (COST LEDGER)',
      subtitle: 'Rincian Pengeluaran Material, Subkontraktor, Tenaga Kerja, dan Operasional',
      headers,
      rows,
      totals
    });
  };

  const handleExportWord = () => {
    if (!filteredCosts.length) return;
    const headers = ['Tanggal', 'Kode Proyek', 'Nama Proyek', 'Kategori', 'Keterangan', 'Vendor', 'Jumlah'];
    const rows: (string | number)[][] = filteredCosts.map(c => [
      c.cost_date, c.project_code, c.project_name, c.cost_category, c.description, c.vendor_name || '-', formatIDR(c.amount)
    ]);
    const totals = ['TOTAL', '', '', '', '', '', formatIDR(totalCost)];
    exportGenericTableToWord({
      filename: `Laporan_Biaya_Proyek_${new Date().toISOString().split('T')[0]}`,
      title: 'LAPORAN BIAYA PROYEK (COST LEDGER)',
      subtitle: 'Rincian Pengeluaran Material, Subkontraktor, Tenaga Kerja, dan Operasional',
      headers,
      rows,
      totals,
      orientation: 'landscape'
    });
  };

  const handleExportPdf = () => {
    const el = document.getElementById('report-canvas');
    if (el) {
      exportElementToPdf(el, `Laporan_Biaya_Proyek_${new Date().toISOString().split('T')[0]}`, 'landscape');
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan biaya..." />

      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(217,119,6,0.1)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><DollarSign size={20} /></div>
          <div>
            <h1 className="erp-topbar-title">Laporan Biaya Proyek (Cost Ledger)</h1>
            <p className="erp-topbar-sub">Rincian Pengeluaran Material, Subkontraktor, Tenaga Kerja, dan Operasional</p>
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {[
              { label: 'Total Seluruh Biaya', value: formatIDR(totalCost), color: '#d97706', icon: <DollarSign size={20} /> },
              { label: 'Biaya Tenaga Kerja', value: formatIDR(laborCost), color: '#2563eb', icon: <Briefcase size={20} /> },
              { label: 'Material & Hardware', value: formatIDR(materialCost), color: '#059669', icon: <PieChart size={20} /> },
              { label: 'Subkontraktor / Vendor', value: formatIDR(vendorCost), color: '#7c3aed', icon: <DollarSign size={20} /> },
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

          <div className="erp-card" style={{ padding: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, flex: 1 }}>
              <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 10, color: '#94a3b8' }} />
                <input type="text" placeholder="Cari deskripsi, vendor..." value={search} onChange={e => setSearch(e.target.value)} className="erp-input" style={{ paddingLeft: 36 }} />
              </div>
              <select value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)} className="erp-select" style={{ width: 200 }}>
                <option value="">Semua Proyek</option>
                {data.map(p => <option key={p.project_id} value={p.project_id}>{p.project_code} - {p.project_name}</option>)}
              </select>
              <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} className="erp-select" style={{ width: 160 }}>
                <option value="">Semua Kategori</option>
                <option value="tenaga_kerja">Tenaga Kerja</option>
                <option value="material">Material & Hardware</option>
                <option value="subkontraktor">Subkontraktor</option>
                <option value="perjalanan">Perjalanan</option>
                <option value="overhead">Overhead</option>
                <option value="lainnya">Lainnya</option>
              </select>
            </div>
            <button onClick={fetchCostReport} className="erp-btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <RefreshCw size={14} className={loading ? 'erp-spin' : ''} /><span>Refresh</span>
            </button>
          </div>

          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Tanggal</th><th>Proyek</th><th>Kategori</th><th>Deskripsi</th><th>Vendor</th><th style={{ textAlign: 'right' }}>Nominal Biaya</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 48 }}><Loader2 size={24} className="erp-spin" style={{ color: '#2563eb', margin: '0 auto 8px', display: 'block' }} /><p style={{ fontSize: 12, color: '#94a3b8' }}>Memuat data...</p></td></tr>
                  ) : filteredCosts.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 48 }}><p style={{ fontSize: 13, fontWeight: 600 }}>Tidak ada transaksi biaya</p></td></tr>
                  ) : (
                    filteredCosts.map((c, idx) => (
                      <tr key={idx}>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{c.cost_date}</td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <Link href={`/project/list/${c.project_id}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none', fontSize: 12 }}>{c.project_code}</Link>
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>{c.project_name}</span>
                          </div>
                        </td>
                        <td>
                          <span style={{ textTransform: 'capitalize', fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, background: 'var(--border)' }}>
                            {c.cost_category.replace('_', ' ')}
                          </span>
                        </td>
                        <td style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.description}</td>
                        <td>{c.vendor_name || '-'}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: '#d97706' }}>{formatIDR(c.amount)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
                {filteredCosts.length > 0 && (
                  <tfoot>
                    <tr style={{ background: 'var(--bg-page)', fontWeight: 700, borderTop: '2px solid var(--border)', fontSize: 12 }}>
                      <td colSpan={5} style={{ textAlign: 'right', textTransform: 'uppercase', padding: '10px 16px' }}>Total Pengeluaran:</td>
                      <td style={{ textAlign: 'right', color: '#d97706', padding: '10px 16px' }}>{formatIDR(totalCost)}</td>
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

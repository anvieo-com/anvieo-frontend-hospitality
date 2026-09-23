'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Search, Download, Loader2, CheckCircle, AlertCircle, FileText, BarChart3 } from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

const catLabels: Record<string, string> = { tanah: 'Tanah', bangunan: 'Bangunan', kendaraan: 'Kendaraan', mesin: 'Mesin', inventaris: 'Inventaris', komputer_it: 'Komputer/IT' };

export default function ReportsPage() {
  const now = new Date();
  const [activeTab, setActiveTab] = useState<'register' | 'depreciation' | 'nbv' | 'capex'>('register');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };
  const fmt = (n: number) => n?.toLocaleString('id-ID', { maximumFractionDigits: 0 }) || '0';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setData([]);
    try {
      let url = `/fixed-asset/reports/${activeTab}`;
      const params = new URLSearchParams();
      if (activeTab === 'depreciation') { params.set('year', String(year)); params.set('month', String(month)); }
      if (activeTab === 'capex' && year) params.set('year', String(year));
      if (params.toString()) url += `?${params}`;
      const res = await api.get(url);
      if (res.success) setData(res.data || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); }
    finally { setLoading(false); }
  }, [activeTab, year, month]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const tabs = [
    { id: 'register', label: 'Asset Register' },
    { id: 'depreciation', label: 'Penyusutan' },
    { id: 'nbv', label: 'NBV Report' },
    { id: 'capex', label: 'CAPEX Report' },
  ] as const;

  const totalCost = data.reduce((s: number, r: any) => s + (r.acquisition_cost || 0), 0);
  const totalDepr = data.reduce((s: number, r: any) => s + (r.accumulated_depreciation || r.depreciation_amount || 0), 0);
  const totalNbv = data.reduce((s: number, r: any) => s + (r.net_book_value || r.closing_nbv || 0), 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Laporan Aset Tetap</div>
          <div className="erp-topbar-sub">Asset Register, Penyusutan, NBV, CAPEX</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {(activeTab === 'depreciation' || activeTab === 'capex') && (
            <>
              {activeTab === 'depreciation' && (
                <select className="erp-select" style={{ width: 100 }} value={month} onChange={e => setMonth(parseInt(e.target.value))}>
                  {months.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
                </select>
              )}
              <input className="erp-input" type="number" style={{ width: 80 }} value={year} onChange={e => setYear(parseInt(e.target.value))} />
            </>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--border)', marginBottom: 16 }}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ padding: '10px 20px', fontSize: 12, fontWeight: activeTab === tab.id ? 700 : 500, color: activeTab === tab.id ? '#2563eb' : 'var(--text-sub)', background: 'none', border: 'none', borderBottom: activeTab === tab.id ? '2px solid #2563eb' : '2px solid transparent', cursor: 'pointer' }}>
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: '10px 16px', flex: 1 }}>
            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Biaya</div>
            <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace' }}>Rp {fmt(totalCost)}</div>
          </div>
          <div className="erp-card" style={{ padding: '10px 16px', flex: 1 }}>
            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Akum Depr</div>
            <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace', color: '#d97706' }}>Rp {fmt(totalDepr)}</div>
          </div>
          <div className="erp-card" style={{ padding: '10px 16px', flex: 1 }}>
            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total NBV</div>
            <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace', color: '#16a34a' }}>Rp {fmt(totalNbv)}</div>
          </div>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              {activeTab === 'register' && (
                <tr><th>Kode</th><th>Deskripsi</th><th>Kategori</th><th>Tgl Perolehan</th><th style={{ textAlign: 'right' }}>Biaya</th><th style={{ textAlign: 'right' }}>Akum Depr</th><th style={{ textAlign: 'right' }}>NBV</th><th>Status</th></tr>
              )}
              {activeTab === 'depreciation' && (
                <tr><th>Kode</th><th>Deskripsi</th><th style={{ textAlign: 'right' }}>Opening NBV</th><th style={{ textAlign: 'right' }}>Depr</th><th style={{ textAlign: 'right' }}>Akum</th><th style={{ textAlign: 'right' }}>Closing NBV</th><th style={{ textAlign: 'center' }}>Status</th></tr>
              )}
              {activeTab === 'nbv' && (
                <tr><th>Kode</th><th>Deskripsi</th><th>Kategori</th><th style={{ textAlign: 'right' }}>Biaya</th><th style={{ textAlign: 'right' }}>Akum Depr</th><th style={{ textAlign: 'right' }}>NBV</th><th style={{ textAlign: 'right' }}>Depr/Bulan</th></tr>
              )}
              {activeTab === 'capex' && (
                <tr><th>Kode</th><th>Deskripsi</th><th>Kategori</th><th>Tgl Perolehan</th><th style={{ textAlign: 'right' }}>Biaya</th><th>Lokasi</th></tr>
              )}
            </thead>
            <tbody>
              {data.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><BarChart3 size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Tidak ada data untuk periode ini.</p></td></tr>
              ) : data.map((row: any, i: number) => (
                <tr key={i}>
                  <td><span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{row.asset_code}</span></td>
                  <td style={{ fontWeight: 500, fontSize: 12 }}>{row.description}</td>
                  {activeTab === 'register' && (
                    <>
                      <td style={{ fontSize: 11 }}>{catLabels[row.category] || row.category}</td>
                      <td style={{ fontSize: 11 }}>{row.acquisition_date}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.acquisition_cost)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.accumulated_depreciation)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmt(row.net_book_value)}</td>
                      <td><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: row.status === 'Active' ? '#dcfce7' : '#fee2e2', color: row.status === 'Active' ? '#16a34a' : '#dc2626' }}>{row.status}</span></td>
                    </>
                  )}
                  {activeTab === 'depreciation' && (
                    <>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.opening_nbv)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#d97706' }}>{fmt(row.depreciation_amount)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.accumulated_depreciation)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmt(row.closing_nbv)}</td>
                      <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: row.status === 'Posted' ? '#dcfce7' : '#fef3c7', color: row.status === 'Posted' ? '#16a34a' : '#92400e' }}>{row.status}</span></td>
                    </>
                  )}
                  {activeTab === 'nbv' && (
                    <>
                      <td style={{ fontSize: 11 }}>{catLabels[row.category] || row.category}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.acquisition_cost)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.accumulated_depreciation)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmt(row.net_book_value)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#d97706' }}>{fmt(row.monthly_depreciation)}</td>
                    </>
                  )}
                  {activeTab === 'capex' && (
                    <>
                      <td style={{ fontSize: 11 }}>{catLabels[row.category] || row.category}</td>
                      <td style={{ fontSize: 11 }}>{row.acquisition_date}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmt(row.acquisition_cost)}</td>
                      <td style={{ fontSize: 11 }}>{row.location || '-'}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)' }}>Total: {data.length} aset</div>
        </div>
      </div>
    </div>
  );
}

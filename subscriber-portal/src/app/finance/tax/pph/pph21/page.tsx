'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText, Search, Loader2, CheckCircle, AlertCircle, RefreshCw,
  Download, FileSpreadsheet, ChevronLeft, ChevronRight, Users, TrendingUp, Receipt
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatRupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

interface Period { id: string; name: string; fiscal_year: number; period_number: number; }
interface PPh21Item {
  id: string;
  employee_name: string;
  nip: string;
  bruto: number;
  ptkp: number;
  pkp: number;
  tarif: number;
  pph21: number;
}

export default function PPh21Page() {
  const { canCreate } = usePerm('/finance/tax/pph21');
  const [periods, setPeriods] = useState<Period[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [items, setItems] = useState<PPh21Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchPeriods = useCallback(async () => {
    try {
      const res = await api.get('/finance/fiscal-periods');
      const list = res.data || res.items || [];
      setPeriods(list);
      if (list.length > 0) setSelectedPeriod(list[0].id);
    } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    if (!selectedPeriod) return;
    setLoading(true);
    try {
      const res = await api.get(`/finance/tax/pph21/summary/${selectedPeriod}`);
      const data = res.data || res;
      setItems(data.transactions || data.employees || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [selectedPeriod]);

  useEffect(() => { fetchPeriods(); }, [fetchPeriods]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const filteredItems = items.filter(i => {
    if (!search) return true;
    const q = search.toLowerCase();
    return i.employee_name?.toLowerCase().includes(q) || i.nip?.toLowerCase().includes(q);
  });
  const pagedItems = filteredItems.slice((page - 1) * 20, page * 20);
  const computedTotalPages = Math.max(1, Math.ceil(filteredItems.length / 20));

  const totalPPh21 = filteredItems.reduce((s, i) => s + (i.pph21 || 0), 0);
  const totalBruto = filteredItems.reduce((s, i) => s + (i.bruto || 0), 0);
  const jumlahKaryawan = filteredItems.length;

  const handleGenerateBP = async () => {
    if (!selectedPeriod) { notify('Pilih periode terlebih dahulu', false); return; }
    if (!confirm('Generate Bukti Potong 1721-A1 untuk periode ini?')) return;
    setSaving(true);
    try {
      const res = await api.post('/finance/tax/pph21/bukti-potong/generate', { period_id: selectedPeriod });
      notify(res.message || 'Bukti Potong berhasil di-generate');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal generate Bukti Potong', false); }
    finally { setSaving(false); }
  };

  const handleExport = async () => {
    if (!selectedPeriod) { notify('Pilih periode terlebih dahulu', false); return; }
    try {
      const res = await api.get(`/finance/tax/pph21/export/${selectedPeriod}`, { responseType: 'blob' } as any);
      const url = window.URL.createObjectURL(new Blob([res.data || res]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `pph21_${selectedPeriod}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
      notify('Export berhasil');
    } catch (e: any) { notify(e?.message || 'Gagal export', false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat PPh 21..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">PPh 21 - Pajak Penghasilan Karyawan</div>
          <div className="erp-topbar-sub">Pemotongan pajak penghasilan dari penggajian karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 200 }} value={selectedPeriod} onChange={e => { setSelectedPeriod(e.target.value); setPage(1); }}>
            <option value="">Pilih Periode</option>
            {periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button className="erp-btn" onClick={fetchData} disabled={loading}><RefreshCw size={14} /></button>
          {canCreate && (
            <>
              <button className="erp-btn" onClick={handleGenerateBP} disabled={saving || !selectedPeriod} style={{ background: '#dbeafe', color: '#2563eb', border: '1px solid #bfdbfe' }}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <Download size={14} />} Generate Bukti Potong
              </button>
              <button className="erp-btn" onClick={handleExport} disabled={!selectedPeriod || items.length === 0} style={{ background: '#dcfce7', color: '#16a34a', border: '1px solid #bbf7d0' }}>
                <FileSpreadsheet size={14} /> Export
              </button>
            </>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Receipt size={20} color="#2563eb" />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total PPh 21</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{formatRupiah(totalPPh21)}</div>
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={20} color="#16a34a" />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Jumlah Karyawan</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{fmt(jumlahKaryawan)}</div>
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <TrendingUp size={20} color="#d97706" />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Bruto</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{formatRupiah(totalBruto)}</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari nama karyawan atau NIP..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nama Karyawan</th>
                <th>NIP</th>
                <th style={{ textAlign: 'right' }}>Bruto</th>
                <th style={{ textAlign: 'right' }}>PTKP</th>
                <th style={{ textAlign: 'right' }}>PKP</th>
                <th style={{ textAlign: 'center' }}>Tarif (%)</th>
                <th style={{ textAlign: 'right' }}>PPh 21</th>
              </tr>
            </thead>
            <tbody>
              {pagedItems.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <FileText size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada data PPh 21.</p>
                  <p style={{ fontSize: 11 }}>Data akan muncul setelah proses payroll dijalankan.</p>
                </td></tr>
              ) : pagedItems.map(item => (
                <tr key={item.id}>
                  <td style={{ fontSize: 12, fontWeight: 600 }}>{item.employee_name}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{item.nip || '-'}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.bruto)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{fmt(item.ptkp)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.pkp)}</td>
                  <td style={{ textAlign: 'center', fontSize: 12 }}>{item.tarif}%</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: '#dc2626' }}>{fmt(item.pph21)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 700, background: '#f9fafb' }}>
                <td colSpan={2} style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontSize: 12 }}>TOTAL</td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(totalBruto)}</td>
                <td colSpan={2} style={{ padding: '8px 10px', borderTop: '2px solid var(--border)' }}></td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)' }}></td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>{fmt(totalPPh21)}</td>
              </tr>
            </tfoot>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {computedTotalPages} | {filteredItems.length} karyawan</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
              <button className="erp-btn-icon" disabled={page >= computedTotalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

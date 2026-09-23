'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText, Search, Loader2, CheckCircle, AlertCircle, RefreshCw,
  Download, FileSpreadsheet, ChevronLeft, ChevronRight, TrendingUp, Hash, Receipt
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatRupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

interface Period { id: string; name: string; fiscal_year: number; period_number: number; }
interface PPh23Tx {
  id: string;
  transaction_date: string;
  payment_number: string;
  vendor_name: string;
  vendor_npwp: string;
  jenis_penghasilan: string;
  bruto: number;
  tarif: number;
  pph_amount: number;
  bukti_potong_no: string;
  bukti_potong_status: string;
}

const BP_STATUS: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  generated: { bg: '#dbeafe', color: '#2563eb', label: 'Generated' },
  issued: { bg: '#dcfce7', color: '#16a34a', label: 'Diterbitkan' },
  voided: { bg: '#fee2e2', color: '#dc2626', label: 'Void' },
};

export default function PPh23Page() {
  const { canCreate } = usePerm('/finance/tax/pph23');
  const [periods, setPeriods] = useState<Period[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [items, setItems] = useState<PPh23Tx[]>([]);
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
      const res = await api.get(`/finance/tax/pph23/summary/${selectedPeriod}`);
      const data = res.data || res;
      setItems(data.transactions || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [selectedPeriod]);

  useEffect(() => { fetchPeriods(); }, [fetchPeriods]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const filteredItems = items.filter(i => {
    if (!search) return true;
    const q = search.toLowerCase();
    return i.vendor_name?.toLowerCase().includes(q) || i.payment_number?.toLowerCase().includes(q) || i.bukti_potong_no?.toLowerCase().includes(q);
  });
  const pagedItems = filteredItems.slice((page - 1) * 20, page * 20);
  const computedTotalPages = Math.max(1, Math.ceil(filteredItems.length / 20));

  const totalBruto = filteredItems.reduce((s, i) => s + (i.bruto || 0), 0);
  const totalPPh = filteredItems.reduce((s, i) => s + (i.pph_amount || 0), 0);

  const handleGenerateBP = async () => {
    if (!selectedPeriod) { notify('Pilih periode terlebih dahulu', false); return; }
    if (!confirm('Generate Bukti Potong untuk periode ini?')) return;
    setSaving(true);
    try {
      const res = await api.post('/finance/tax/pph23/bukti-potong/generate', { period_id: selectedPeriod });
      notify(res.message || 'Bukti Potong berhasil di-generate');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal generate Bukti Potong', false); }
    finally { setSaving(false); }
  };

  const handleGenerateSPT = async () => {
    if (!selectedPeriod) { notify('Pilih periode terlebih dahulu', false); return; }
    if (!confirm('Generate SPT untuk periode ini?')) return;
    setSaving(true);
    try {
      const res = await api.post('/finance/tax/pph23/spt/generate', { period_id: selectedPeriod });
      notify(res.message || 'SPT berhasil di-generate');
    } catch (e: any) { notify(e?.message || 'Gagal generate SPT', false); }
    finally { setSaving(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat PPh 23..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">PPh 23 - Pajak Penghasilan Jasa</div>
          <div className="erp-topbar-sub">Pemotongan pajak penghasilan atas jasa dan sewa</div>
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
              <button className="erp-btn" onClick={handleGenerateSPT} disabled={saving || !selectedPeriod} style={{ background: '#fef3c7', color: '#d97706', border: '1px solid #fde68a' }}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <FileSpreadsheet size={14} />} Generate SPT
              </button>
            </>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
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
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Receipt size={20} color="#dc2626" />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total PPh 23</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{formatRupiah(totalPPh)}</div>
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Hash size={20} color="#2563eb" />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Jumlah Transaksi</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{fmt(filteredItems.length)}</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari vendor, payment no, bukti potong..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Payment</th>
                <th>Vendor</th>
                <th>NPWP</th>
                <th>Jenis Jasa</th>
                <th style={{ textAlign: 'right' }}>Bruto</th>
                <th style={{ textAlign: 'center' }}>Tarif (%)</th>
                <th style={{ textAlign: 'right' }}>PPh</th>
                <th>Bukti Potong</th>
                <th style={{ textAlign: 'center' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {pagedItems.length === 0 ? (
                <tr><td colSpan={10} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <FileText size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada data PPh 23.</p>
                </td></tr>
              ) : pagedItems.map(item => {
                const st = BP_STATUS[item.bukti_potong_status] || BP_STATUS.draft;
                return (
                  <tr key={item.id}>
                    <td style={{ fontSize: 12 }}>{item.transaction_date}</td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.payment_number}</td>
                    <td style={{ fontSize: 12 }}>{item.vendor_name}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{item.vendor_npwp || '-'}</td>
                    <td style={{ fontSize: 12 }}>{item.jenis_penghasilan}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.bruto)}</td>
                    <td style={{ textAlign: 'center', fontSize: 12 }}>{item.tarif}%</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: '#dc2626' }}>{fmt(item.pph_amount)}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{item.bukti_potong_no || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{ fontWeight: 700, background: '#f9fafb' }}>
                <td colSpan={5} style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontSize: 12 }}>TOTAL</td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(totalBruto)}</td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)' }}></td>
                <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>{fmt(totalPPh)}</td>
                <td colSpan={2} style={{ padding: '8px 10px', borderTop: '2px solid var(--border)' }}></td>
              </tr>
            </tfoot>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {computedTotalPages} | {filteredItems.length} transaksi</span>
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

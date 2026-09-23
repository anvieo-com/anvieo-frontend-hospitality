'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, Loader2, CheckCircle, AlertCircle, FileText,
  ChevronLeft, ChevronRight, RefreshCw, Download, Printer,
  Zap, Plus, Save, X
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatRupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

interface Period { id: string; name: string; }
interface BuktiPotongItem {
  id: string;
  bukti_potong_no: string;
  bukti_potong_type: string;
  tax_date: string;
  partner_name: string;
  partner_npwp: string;
  bruto: number;
  tarif: number;
  pph_amount: number;
  status: string;
}

const STATUS_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  generated: { bg: '#dbeafe', color: '#2563eb', label: 'Generated' },
  submitted: { bg: '#dcfce7', color: '#16a34a', label: 'Submitted' },
  issued: { bg: '#dcfce7', color: '#16a34a', label: 'Diterbitkan' },
  voided: { bg: '#fee2e2', color: '#dc2626', label: 'Void' },
};

const TYPE_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  '1721-A1': { bg: '#dbeafe', color: '#2563eb', label: '1721-A1' },
  '1721': { bg: '#dbeafe', color: '#2563eb', label: '1721' },
  '1723': { bg: '#fef3c7', color: '#d97706', label: '1723' },
};

export default function BuktiPotongPage() {
  const { canCreate } = usePerm('/finance/tax/pph/bukti-potong');
  const [items, setItems] = useState<BuktiPotongItem[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterPeriod, setFilterPeriod] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const [form, setForm] = useState({
    bukti_potong_type: '1723',
    tax_date: new Date().toISOString().slice(0, 10),
    period_id: '',
    partner_name: '',
    partner_npwp: '',
    jenis_penghasilan: '',
    bruto: 0,
    tarif: 0,
    pph_amount: 0,
  });

  const fetchPeriods = useCallback(async () => {
    try {
      const res = await api.get('/finance/fiscal-periods');
      setPeriods(res.data || res.items || []);
    } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterType) params.set('bukti_type', filterType);
      if (filterPeriod) params.set('period_id', filterPeriod);
      if (search) params.set('search', search);
      const res = await api.get(`/finance/tax/pph/bukti-potong?${params}`);
      setItems(res.data || res.items || []);
      setTotalPages(res.total_pages || res.pagination?.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [page, filterType, filterPeriod, search]);

  useEffect(() => { fetchPeriods(); }, [fetchPeriods]);
  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const bruto = form.bruto;
    const tarif = form.tarif;
    setForm(prev => ({ ...prev, pph_amount: Math.round(bruto * tarif / 100) }));
  }, [form.bruto, form.tarif]);

  const handleSave = async () => {
    if (!form.partner_name) { notify('Nama wajib pajak wajib diisi', false); return; }
    if (form.bruto <= 0) { notify('Bruto harus lebih dari 0', false); return; }
    if (form.tarif <= 0) { notify('Tarif harus lebih dari 0', false); return; }
    setSaving(true);
    try {
      await api.post('/finance/tax/pph/bukti-potong', form);
      setShowForm(false);
      setForm({ bukti_potong_type: '1723', tax_date: new Date().toISOString().slice(0, 10), period_id: '', partner_name: '', partner_npwp: '', jenis_penghasilan: '', bruto: 0, tarif: 0, pph_amount: 0 });
      fetchData(); notify('Bukti Potong berhasil dibuat');
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); }
    finally { setSaving(false); }
  };

  const handlePrint = (id?: string) => {
    window.print();
  };

  const handleDownloadPDF = async (id: string) => {
    try {
      const res = await api.get(`/finance/tax/pph/bukti-potong/${id}/pdf`, { responseType: 'blob' } as any);
      const url = window.URL.createObjectURL(new Blob([res.data || res]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `bukti-potong-${id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      notify('PDF berhasil diunduh');
    } catch (e: any) { notify(e?.message || 'Gagal download PDF', false); }
  };

  const handleGenerateBatch = async () => {
    if (!confirm('Generate batch Bukti Potong untuk semua draft?')) return;
    setSaving(true);
    try {
      const res = await api.post('/finance/tax/pph/bukti-potong/generate-batch', { period_id: filterPeriod || undefined });
      notify(res.message || 'Batch generate berhasil');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal generate batch', false); }
    finally { setSaving(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Bukti Potong..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Bukti Potong PPh</div>
          <div className="erp-topbar-sub">Kelola bukti potong PPh 21 (1721-A1) & PPh 23 (1723)</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /></button>
          {canCreate && (
            <>
              <button className="erp-btn" onClick={handleGenerateBatch} disabled={saving} style={{ background: '#fef3c7', color: '#d97706', border: '1px solid #fde68a' }}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <Zap size={14} />} Generate Batch
              </button>
              <button className="erp-btn erp-btn-primary" onClick={() => {
                setForm({ bukti_potong_type: '1723', tax_date: new Date().toISOString().slice(0, 10), period_id: '', partner_name: '', partner_npwp: '', jenis_penghasilan: '', bruto: 0, tarif: 0, pph_amount: 0 });
                setShowForm(true);
              }}>
                <Plus size={14} /> Input Bukti Potong
              </button>
            </>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari nama vendor/customer..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" style={{ width: 140 }} value={filterType} onChange={e => { setFilterType(e.target.value); setPage(1); }}>
            <option value="">Semua Jenis</option>
            <option value="1721-A1">1721-A1 (PPh 21)</option>
            <option value="1723">1723 (PPh 23)</option>
          </select>
          <select className="erp-select" style={{ width: 180 }} value={filterPeriod} onChange={e => { setFilterPeriod(e.target.value); setPage(1); }}>
            <option value="">Semua Periode</option>
            {periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>No Bukti Potong</th>
                <th>Tanggal</th>
                <th style={{ textAlign: 'center' }}>Jenis</th>
                <th>Wajib Pajak</th>
                <th>NPWP</th>
                <th style={{ textAlign: 'right' }}>Bruto</th>
                <th style={{ textAlign: 'center' }}>Tarif</th>
                <th style={{ textAlign: 'right' }}>PPh</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th style={{ textAlign: 'center', width: 100 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={10} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <FileText size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada bukti potong.</p>
                </td></tr>
              ) : items.map(item => {
                const st = STATUS_COLORS[item.status] || STATUS_COLORS.draft;
                const tp = TYPE_COLORS[item.bukti_potong_type] || TYPE_COLORS['1723'];
                return (
                  <tr key={item.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.bukti_potong_no}</td>
                    <td style={{ fontSize: 12 }}>{item.tax_date}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: tp.bg, color: tp.color }}>{tp.label}</span>
                    </td>
                    <td style={{ fontSize: 12 }}>{item.partner_name}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{item.partner_npwp || '-'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.bruto)}</td>
                    <td style={{ textAlign: 'center', fontSize: 12 }}>{item.tarif}%</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: '#dc2626' }}>{fmt(item.pph_amount)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        <button className="erp-btn-icon" onClick={() => handlePrint(item.id)} title="Print"><Printer size={12} /></button>
                        <button className="erp-btn-icon" onClick={() => handleDownloadPDF(item.id)} title="Download PDF"><Download size={12} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {totalPages} | {items.length} bukti potong</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
              <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
            </div>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="erp-drawer" style={{ width: 520 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Input Bukti Potong</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Jenis Bukti Potong *</label>
                  <select className="erp-select" value={form.bukti_potong_type} onChange={e => setForm({ ...form, bukti_potong_type: e.target.value })}>
                    <option value="1721-A1">1721-A1 (PPh 21)</option>
                    <option value="1723">1723 (PPh 23)</option>
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tanggal Pajak *</label>
                  <input className="erp-input" type="date" value={form.tax_date} onChange={e => setForm({ ...form, tax_date: e.target.value })} />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Periode</label>
                <select className="erp-select" value={form.period_id} onChange={e => setForm({ ...form, period_id: e.target.value })}>
                  <option value="">Pilih Periode</option>
                  {periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Nama Wajib Pajak *</label>
                  <input className="erp-input" value={form.partner_name} onChange={e => setForm({ ...form, partner_name: e.target.value })} placeholder="Nama vendor/customer" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">NPWP</label>
                  <input className="erp-input" value={form.partner_npwp} onChange={e => setForm({ ...form, partner_npwp: e.target.value })} placeholder="00.000.000.0-000.000" />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Jenis Penghasilan</label>
                <input className="erp-input" value={form.jenis_penghasilan} onChange={e => setForm({ ...form, jenis_penghasilan: e.target.value })} placeholder="Jasa, Gaji, Sewa, dll" />
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Bruto *</label>
                  <input className="erp-input" type="number" min={0} value={form.bruto} onChange={e => setForm({ ...form, bruto: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tarif (%) *</label>
                  <input className="erp-input" type="number" min={0} max={100} step={0.5} value={form.tarif} onChange={e => setForm({ ...form, tarif: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">PPh Amount</label>
                <input className="erp-input" type="number" value={form.pph_amount} readOnly style={{ background: '#f8fafc', fontWeight: 700 }} />
                <span style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>Otomatis: Bruto x Tarif</span>
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowForm(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

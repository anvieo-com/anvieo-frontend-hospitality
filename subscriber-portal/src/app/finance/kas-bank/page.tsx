'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Save, X, Loader2, CheckCircle, AlertCircle,
  Wallet, ChevronLeft, ChevronRight, ArrowUpRight, ArrowDownRight, ArrowLeftRight
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface CashBankItem {
  id: string;
  transaction_number: string;
  transaction_date: string;
  transaction_type: string;
  amount: number;
  description: string;
  status: string;
}

const TYPE_COLORS: Record<string, { bg: string; color: string; label: string; icon: any }> = {
  in: { bg: '#dcfce7', color: '#16a34a', label: 'Masuk', icon: ArrowDownRight },
  out: { bg: '#fee2e2', color: '#dc2626', label: 'Keluar', icon: ArrowUpRight },
  transfer: { bg: '#dbeafe', color: '#2563eb', label: 'Transfer', icon: ArrowLeftRight },
};

const STATUS_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  confirmed: { bg: '#dcfce7', color: '#16a34a', label: 'Dikonfirmasi' },
  voided: { bg: '#fee2e2', color: '#dc2626', label: 'Void' },
};

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function KasBankPage() {
  const { canCreate, canUpdate, canApprove } = usePerm('/finance/kas-bank');
  const [items, setItems] = useState<CashBankItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [form, setForm] = useState({
    transaction_date: new Date().toISOString().slice(0, 10),
    transaction_type: 'in',
    amount: 0,
    description: '',
    reference_number: '',
    account_from: '',
    account_to: '',
  });

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterType) params.set('transaction_type', filterType);
      if (search) params.set('search', search);
      const res = await api.get(`/finance/kas-bank?${params}`);
      setItems(res.data || res.items || []);
      setTotalPages(res.total_pages || res.pagination?.total_pages || 1);
    } catch {} finally { setLoading(false); }
  }, [page, filterType, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSave = async () => {
    if (!form.description) { notify('Deskripsi wajib diisi', false); return; }
    if (form.amount <= 0) { notify('Jumlah harus lebih dari 0', false); return; }
    setSaving(true);
    try {
      await api.post('/finance/kas-bank', form);
      setShowForm(false);
      setForm({ transaction_date: new Date().toISOString().slice(0, 10), transaction_type: 'in', amount: 0, description: '', reference_number: '', account_from: '', account_to: '' });
      fetchData(); notify('Transaksi berhasil dibuat');
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleConfirm = async (id: string) => {
    if (!confirm('Konfirmasi transaksi ini?')) return;
    try {
      await api.post(`/finance/kas-bank/${id}/confirm`);
      fetchData(); notify('Transaksi dikonfirmasi');
    } catch (e: any) { notify(e?.message || 'Gagal konfirmasi', false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat kas & bank..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Kas & Bank</div>
          <div className="erp-topbar-sub">Kelola transaksi kas dan bank</div>
        </div>
        {canCreate && (
          <button className="erp-btn erp-btn-primary" onClick={() => {
            setForm({ transaction_date: new Date().toISOString().slice(0, 10), transaction_type: 'in', amount: 0, description: '', reference_number: '', account_from: '', account_to: '' });
            setShowForm(true);
          }}>
            <Plus size={14} /> Tambah Transaksi
          </button>
        )}
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari nomor/deskripsi transaksi..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" style={{ width: 160 }} value={filterType} onChange={e => { setFilterType(e.target.value); setPage(1); }}>
            <option value="">Semua Tipe</option>
            {Object.entries(TYPE_COLORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nomor</th>
                <th>Tanggal</th>
                <th style={{ textAlign: 'center' }}>Tipe</th>
                <th style={{ textAlign: 'right' }}>Jumlah</th>
                <th>Deskripsi</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th style={{ textAlign: 'center', width: 80 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <Wallet size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada transaksi kas/bank.</p>
                </td></tr>
              ) : items.map(item => {
                const tp = TYPE_COLORS[item.transaction_type] || TYPE_COLORS.in;
                const st = STATUS_COLORS[item.status] || STATUS_COLORS.draft;
                const IconComp = tp.icon;
                return (
                  <tr key={item.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.transaction_number}</td>
                    <td style={{ fontSize: 12 }}>{item.transaction_date}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: tp.bg, color: tp.color, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <IconComp size={10} /> {tp.label}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: item.transaction_type === 'in' ? '#16a34a' : item.transaction_type === 'out' ? '#dc2626' : '#2563eb' }}>
                      {item.transaction_type === 'in' ? '+' : item.transaction_type === 'out' ? '-' : ''}{fmt(item.amount)}
                    </td>
                    <td style={{ fontSize: 12, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.description}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {item.status === 'draft' && canApprove && (
                        <button className="erp-btn-icon" onClick={() => handleConfirm(item.id)} title="Konfirmasi"><CheckCircle size={12} color="#16a34a" /></button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {totalPages}</span>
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
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Tambah Transaksi</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Tanggal *</label><input className="erp-input" type="date" value={form.transaction_date} onChange={e => setForm({ ...form, transaction_date: e.target.value })} /></div>
                <div className="erp-field"><label className="erp-label">Tipe Transaksi *</label>
                  <select className="erp-select" value={form.transaction_type} onChange={e => setForm({ ...form, transaction_type: e.target.value })}>
                    {Object.entries(TYPE_COLORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Jumlah *</label><input className="erp-input" type="number" min={0} value={form.amount} onChange={e => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Deskripsi *</label><textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi transaksi" /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Nomor Referensi</label><input className="erp-input" value={form.reference_number} onChange={e => setForm({ ...form, reference_number: e.target.value })} placeholder="No. referensi / bukti" /></div>
              {form.transaction_type === 'transfer' && (
                <>
                  <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Dari Akun</label><input className="erp-input" value={form.account_from} onChange={e => setForm({ ...form, account_from: e.target.value })} placeholder="Sumber dana" /></div>
                  <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Ke Akun</label><input className="erp-input" value={form.account_to} onChange={e => setForm({ ...form, account_to: e.target.value })} placeholder="Tujuan transfer" /></div>
                </>
              )}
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

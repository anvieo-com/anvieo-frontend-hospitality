'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Save, X, Loader2, CheckCircle, AlertCircle,
  Receipt, ChevronLeft, ChevronRight
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface ExpenseItem {
  id: string;
  expense_number: string;
  expense_date: string;
  category: string;
  description: string;
  amount: number;
  status: string;
}

const CATEGORIES: Record<string, string> = {
  operasional: 'Operasional',
  gaji: 'Gaji',
  sewa: 'Sewa',
  utilitas: 'Utilitas',
  transport: 'Transport',
  marketing: 'Marketing',
  lainnya: 'Lainnya',
};

const STATUS_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  approved: { bg: '#dcfce7', color: '#16a34a', label: 'Disetujui' },
  rejected: { bg: '#fee2e2', color: '#dc2626', label: 'Ditolak' },
  paid: { bg: '#dbeafe', color: '#2563eb', label: 'Dibayar' },
};

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function PengeluaranPage() {
  const { canCreate, canUpdate, canApprove } = usePerm('/finance/pengeluaran');
  const [items, setItems] = useState<ExpenseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [form, setForm] = useState({
    expense_date: new Date().toISOString().slice(0, 10),
    category: 'operasional',
    description: '',
    amount: 0,
    notes: '',
    receipt_number: '',
  });

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterCategory) params.set('category', filterCategory);
      if (search) params.set('search', search);
      const res = await api.get(`/finance/pengeluaran?${params}`);
      setItems(res.data || res.items || []);
      setTotalPages(res.total_pages || res.pagination?.total_pages || 1);
    } catch {} finally { setLoading(false); }
  }, [page, filterCategory, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSave = async () => {
    if (!form.description) { notify('Deskripsi wajib diisi', false); return; }
    if (form.amount <= 0) { notify('Jumlah harus lebih dari 0', false); return; }
    setSaving(true);
    try {
      await api.post('/finance/pengeluaran', form);
      setShowForm(false);
      setForm({ expense_date: new Date().toISOString().slice(0, 10), category: 'operasional', description: '', amount: 0, notes: '', receipt_number: '' });
      fetchData(); notify('Pengeluaran berhasil dibuat');
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleApprove = async (id: string) => {
    if (!confirm('Setujui pengeluaran ini?')) return;
    try {
      await api.post(`/finance/pengeluaran/${id}/approve`);
      fetchData(); notify('Pengeluaran disetujui');
    } catch (e: any) { notify(e?.message || 'Gagal', false); }
  };

  const handleReject = async (id: string) => {
    if (!confirm('Tolak pengeluaran ini?')) return;
    try {
      await api.post(`/finance/pengeluaran/${id}/reject`);
      fetchData(); notify('Pengeluaran ditolak');
    } catch (e: any) { notify(e?.message || 'Gagal', false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat pengeluaran..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Pengeluaran</div>
          <div className="erp-topbar-sub">Kelola pengeluaran / beban usaha</div>
        </div>
        {canCreate && (
          <button className="erp-btn erp-btn-primary" onClick={() => {
            setForm({ expense_date: new Date().toISOString().slice(0, 10), category: 'operasional', description: '', amount: 0, notes: '', receipt_number: '' });
            setShowForm(true);
          }}>
            <Plus size={14} /> Tambah Pengeluaran
          </button>
        )}
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari nomor/deskripsi pengeluaran..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" style={{ width: 160 }} value={filterCategory} onChange={e => { setFilterCategory(e.target.value); setPage(1); }}>
            <option value="">Semua Kategori</option>
            {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nomor</th>
                <th>Tanggal</th>
                <th>Kategori</th>
                <th>Deskripsi</th>
                <th style={{ textAlign: 'right' }}>Jumlah</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th style={{ textAlign: 'center', width: 100 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <Receipt size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada pengeluaran.</p>
                </td></tr>
              ) : items.map(item => {
                const st = STATUS_COLORS[item.status] || STATUS_COLORS.draft;
                return (
                  <tr key={item.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.expense_number}</td>
                    <td style={{ fontSize: 12 }}>{item.expense_date}</td>
                    <td style={{ fontSize: 12 }}><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 600, background: '#f1f5f9', color: '#475569' }}>{CATEGORIES[item.category] || item.category}</span></td>
                    <td style={{ fontSize: 12, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.description}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{fmt(item.amount)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        {item.status === 'draft' && canApprove && (
                          <>
                            <button className="erp-btn-icon" onClick={() => handleApprove(item.id)} title="Setujui"><CheckCircle size={12} color="#16a34a" /></button>
                            <button className="erp-btn-icon" onClick={() => handleReject(item.id)} title="Tolak"><AlertCircle size={12} color="#dc2626" /></button>
                          </>
                        )}
                      </div>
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
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Tambah Pengeluaran</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Tanggal *</label><input className="erp-input" type="date" value={form.expense_date} onChange={e => setForm({ ...form, expense_date: e.target.value })} /></div>
                <div className="erp-field"><label className="erp-label">Kategori *</label>
                  <select className="erp-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                    {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Deskripsi *</label><textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi pengeluaran" /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Jumlah (Rp) *</label><input className="erp-input" type="number" min={0} value={form.amount} onChange={e => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Nomor Bukti</label><input className="erp-input" value={form.receipt_number} onChange={e => setForm({ ...form, receipt_number: e.target.value })} placeholder="No. faktur / bukti" /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Catatan</label><textarea className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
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

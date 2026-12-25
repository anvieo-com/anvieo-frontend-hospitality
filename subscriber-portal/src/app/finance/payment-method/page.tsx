'use client';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Search, Edit, Trash2, Save, X, Loader2, CheckCircle, AlertCircle, CreditCard } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Select2, Select2Option } from '@/components/Select2';

const emptyForm = { code: '', name: '', description: '', account_id: '', is_active: true, sort_order: 0 };

export default function PaymentMethodPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/finance/payment-method');
  const [items, setItems] = useState<any[]>([]);
  const [coaList, setCoaList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<any>({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const coaOptions: Select2Option[] = useMemo(() => {
    return coaList.map((c: any) => ({
      value: c.id,
      label: `${c.code} - ${c.name}`,
    }));
  }, [coaList]);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      params.set('limit', '200');
      const [pmRes, coaRes] = await Promise.all([
        api.get(`/finance/payment-methods?${params}`),
        api.get('/finance/coa?is_postable=true&limit=500'),
      ]);
      setItems(pmRes.success ? (pmRes.data || []) : []);
      setCoaList(coaRes.success ? (coaRes.data || []) : []);
    } catch {} finally { setLoading(false); }
  }, [search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { setEditId(null); setForm({ ...emptyForm }); setShowModal(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({ code: item.code, name: item.name, description: item.description || '', account_id: item.account_id || '', is_active: item.is_active, sort_order: item.sort_order || 0 });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.code || !form.name) { notify('Kode dan Nama wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload = { ...form, sort_order: parseInt(form.sort_order) || 0 };
      if (!payload.account_id) delete payload.account_id;
      if (editId) await api.put(`/finance/payment-methods/${editId}`, payload);
      else await api.post('/finance/payment-methods', payload);
      setShowModal(false); fetchData(); notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
    } catch (e: any) { notify(e?.message || 'Gagal', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus metode pembayaran "${name}"?`)) return;
    try { await api.delete(`/finance/payment-methods/${id}`); fetchData(); notify('Berhasil dihapus'); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat metode pembayaran..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Metode Pembayaran</div>
          <div className="erp-topbar-sub">Kelola metode pembayaran (Transfer, Tunai, E-Wallet, dll)</div>
        </div>
        {canCreate && <button className="erp-btn erp-btn-primary" onClick={openCreate}><Plus size={14} /> Tambah Metode</button>}
      </div>

      <div className="erp-scroll">
        <div style={{ marginBottom: 16, position: 'relative', maxWidth: 320 }}>
          <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
          <input className="erp-input" style={{ paddingLeft: 30, fontSize: 12 }} placeholder="Cari metode..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 100 }}>Kode</th>
                <th>Nama</th>
                <th>Akun GL</th>
                <th style={{ width: 60, textAlign: 'center' }}>Urut</th>
                <th style={{ width: 80, textAlign: 'center' }}>Status</th>
                <th style={{ width: 80, textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><CreditCard size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Belum ada metode pembayaran.</p></td></tr>
              ) : items.map((item: any) => (
                <tr key={item.id}>
                  <td><span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</span></td>
                  <td style={{ fontWeight: 500, fontSize: 12 }}>{item.name}</td>
                  <td style={{ fontSize: 11, color: 'var(--text-sub)' }}>{item.account_code ? <span style={{ fontFamily: 'monospace' }}>{item.account_code}</span> : '-'}</td>
                  <td style={{ textAlign: 'center', fontSize: 11 }}>{item.sort_order}</td>
                  <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626' }}>{item.is_active ? 'Aktif' : 'Non'}</span></td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                      {canUpdate && <button className="erp-btn-icon" title="Edit" onClick={() => openEdit(item)}><Edit size={12} /></button>}
                      {canDelete && <button className="erp-btn-icon" title="Hapus" onClick={() => handleDelete(item.id, item.name)}><Trash2 size={12} color="var(--danger)" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)' }}>Total: {items.length} metode</div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit Metode' : 'Tambah Metode'}</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Kode *</label>
                  <input className="erp-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="TRF" style={{ fontFamily: 'monospace', fontWeight: 700 }} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Urutan</label>
                  <input className="erp-input" type="number" value={form.sort_order} onChange={e => setForm({ ...form, sort_order: e.target.value })} />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Nama *</label>
                <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Transfer Bank" />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Akun GL</label>
                <Select2
                  value={form.account_id}
                  onChange={(val) => setForm({ ...form, account_id: val })}
                  options={coaOptions}
                  placeholder="-- Pilih Akun GL --"
                  searchPlaceholder="Cari kode atau nama akun..."
                  allowClear
                />
              </div>
              <div style={{ marginTop: 14, padding: '12px 16px', background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Aktif
                </label>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

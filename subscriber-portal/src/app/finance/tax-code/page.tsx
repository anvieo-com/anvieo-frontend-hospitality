'use client';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Search, Edit, Trash2, Save, X, Loader2, CheckCircle, AlertCircle, Receipt } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Select2, Select2Option } from '@/components/Select2';

const emptyForm = { code: '', name: '', tax_type: 'PPN', rate: 0, description: '', is_active: true, payable_account_id: '', receivable_account_id: '', expense_account_id: '' };

export default function TaxCodePage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/finance/tax-code');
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
      const [taxRes, coaRes] = await Promise.all([
        api.get(`/finance/tax-codes?${params}`),
        api.get('/finance/coa?is_postable=true&limit=500'),
      ]);
      setItems(taxRes.success ? (taxRes.data || []) : []);
      setCoaList(coaRes.success ? (coaRes.data || []) : []);
    } catch {} finally { setLoading(false); }
  }, [search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { setEditId(null); setForm({ ...emptyForm }); setShowModal(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({ code: item.code, name: item.name, tax_type: item.tax_type, rate: item.rate, description: item.description || '', is_active: item.is_active, payable_account_id: item.payable_account_id || '', receivable_account_id: item.receivable_account_id || '', expense_account_id: item.expense_account_id || '' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.code || !form.name) { notify('Kode dan Nama wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload = { ...form, rate: parseFloat(form.rate) || 0 };
      if (!payload.payable_account_id) delete payload.payable_account_id;
      if (!payload.receivable_account_id) delete payload.receivable_account_id;
      if (!payload.expense_account_id) delete payload.expense_account_id;
      if (editId) await api.put(`/finance/tax-codes/${editId}`, payload);
      else await api.post('/finance/tax-codes', payload);
      setShowModal(false); fetchData(); notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
    } catch (e: any) { notify(e?.message || 'Gagal', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus kode pajak "${name}"?`)) return;
    try { await api.delete(`/finance/tax-codes/${id}`); fetchData(); notify('Berhasil dihapus'); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat kode pajak..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Kode Pajak</div>
          <div className="erp-topbar-sub">Kelola kode pajak (PPN, PPh) untuk transaksi</div>
        </div>
        {canCreate && <button className="erp-btn erp-btn-primary" onClick={openCreate}><Plus size={14} /> Tambah Kode Pajak</button>}
      </div>

      <div className="erp-scroll">
        <div style={{ marginBottom: 16, position: 'relative', maxWidth: 320 }}>
          <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
          <input className="erp-input" style={{ paddingLeft: 30, fontSize: 12 }} placeholder="Cari kode/nama pajak..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 100 }}>Kode</th>
                <th>Nama</th>
                <th style={{ width: 80, textAlign: 'center' }}>Tipe</th>
                <th style={{ width: 80, textAlign: 'center' }}>Rate %</th>
                <th style={{ width: 80, textAlign: 'center' }}>Status</th>
                <th style={{ width: 80, textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><Receipt size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Belum ada kode pajak.</p></td></tr>
              ) : items.map((item: any) => (
                <tr key={item.id}>
                  <td><span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</span></td>
                  <td style={{ fontWeight: 500, fontSize: 12 }}>{item.name}</td>
                  <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: '#eff6ff', color: '#2563eb' }}>{item.tax_type}</span></td>
                  <td style={{ textAlign: 'center', fontFamily: 'monospace', fontWeight: 600 }}>{item.rate}%</td>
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
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)' }}>Total: {items.length} kode pajak</div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit Kode Pajak' : 'Tambah Kode Pajak'}</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Kode *</label>
                  <input className="erp-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="PPN11" style={{ fontFamily: 'monospace', fontWeight: 700 }} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tipe</label>
                  <select className="erp-select" value={form.tax_type} onChange={e => setForm({ ...form, tax_type: e.target.value })}>
                    <option value="PPN">PPN</option>
                    <option value="PPh21">PPh 21</option>
                    <option value="PPh23">PPh 23</option>
                    <option value="PPh4_2">PPh 4(2)</option>
                    <option value="other">Lainnya</option>
                  </select>
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Nama *</label>
                <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="PPN 11%" />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Rate (%)</label>
                <input className="erp-input" type="number" step="0.01" value={form.rate} onChange={e => setForm({ ...form, rate: e.target.value })} placeholder="11" />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Akun Hutang Pajak</label>
                <Select2
                  value={form.payable_account_id}
                  onChange={(val) => setForm({ ...form, payable_account_id: val })}
                  options={coaOptions}
                  placeholder="-- Pilih Akun Hutang Pajak --"
                  searchPlaceholder="Cari kode atau nama akun..."
                  allowClear
                />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Akun Piutang Pajak</label>
                <Select2
                  value={form.receivable_account_id}
                  onChange={(val) => setForm({ ...form, receivable_account_id: val })}
                  options={coaOptions}
                  placeholder="-- Pilih Akun Piutang Pajak --"
                  searchPlaceholder="Cari kode atau nama akun..."
                  allowClear
                />
              </div>
              <div style={{ display: 'flex', gap: 16, marginTop: 14, padding: '12px 16px', background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)' }}>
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

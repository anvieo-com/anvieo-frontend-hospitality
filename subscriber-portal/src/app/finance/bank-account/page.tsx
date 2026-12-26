'use client';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Search, Edit, Trash2, Save, X, Loader2, CheckCircle, AlertCircle, Building2 } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Select2, Select2Option } from '@/components/Select2';

const emptyForm = { bank_name: '', account_number: '', account_name: '', branch: '', currency_id: '', gl_account_id: '', opening_balance: 0, is_primary: false, is_active: true };

export default function BankAccountPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/finance/bank-account');
  const [items, setItems] = useState<any[]>([]);
  const [coaList, setCoaList] = useState<any[]>([]);
  const [currencies, setCurrencies] = useState<any[]>([]);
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
      const [bankRes, coaRes, currRes] = await Promise.all([
        api.get(`/finance/bank-accounts?${params}`),
        api.get('/finance/coa?is_cash_bank=true&limit=200'),
        api.get('/finance/currencies?limit=100'),
      ]);
      setItems(bankRes.success ? (bankRes.data || []) : []);
      setCoaList(coaRes.success ? (coaRes.data || []) : []);
      setCurrencies(currRes.success ? (currRes.data || []) : []);
    } catch {} finally { setLoading(false); }
  }, [search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { setEditId(null); setForm({ ...emptyForm }); setShowModal(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({ bank_name: item.bank_name, account_number: item.account_number, account_name: item.account_name || '', branch: item.branch || '', currency_id: item.currency_id || '', gl_account_id: item.gl_account_id || '', opening_balance: item.opening_balance || 0, is_primary: item.is_primary, is_active: item.is_active });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.bank_name || !form.account_number) { notify('Nama bank dan nomor rekening wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload: any = { ...form, opening_balance: parseFloat(form.opening_balance) || 0 };
      if (!payload.currency_id) delete payload.currency_id;
      if (!payload.gl_account_id) delete payload.gl_account_id;
      if (editId) await api.put(`/finance/bank-accounts/${editId}`, payload);
      else await api.post('/finance/bank-accounts', payload);
      setShowModal(false); fetchData(); notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
    } catch (e: any) { notify(e?.message || 'Gagal', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus rekening bank "${name}"?`)) return;
    try { await api.delete(`/finance/bank-accounts/${id}`); fetchData(); notify('Berhasil dihapus'); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const getCurrencyCode = (id: string) => currencies.find(c => c.id === id)?.code || '';

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat rekening bank..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Rekening Bank</div>
          <div className="erp-topbar-sub">Kelola rekening bank & kas perusahaan</div>
        </div>
        {canCreate && <button className="erp-btn erp-btn-primary" onClick={openCreate}><Plus size={14} /> Tambah Rekening</button>}
      </div>

      <div className="erp-scroll">
        <div style={{ marginBottom: 16, position: 'relative', maxWidth: 320 }}>
          <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
          <input className="erp-input" style={{ paddingLeft: 30, fontSize: 12 }} placeholder="Cari bank/rekening..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Bank</th>
                <th style={{ width: 150 }}>No. Rekening</th>
                <th style={{ width: 120 }}>Atas Nama</th>
                <th style={{ width: 60, textAlign: 'center' }}>Valuta</th>
                <th style={{ width: 140, textAlign: 'right' }}>Saldo</th>
                <th style={{ width: 60, textAlign: 'center' }}>Utama</th>
                <th style={{ width: 60, textAlign: 'center' }}>Status</th>
                <th style={{ width: 80, textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><Building2 size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Belum ada rekening bank.</p></td></tr>
              ) : items.map((item: any) => (
                <tr key={item.id}>
                  <td>
                    <div style={{ fontWeight: 600, fontSize: 12 }}>{item.bank_name}</div>
                    {item.branch && <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{item.branch}</div>}
                  </td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12 }}>{item.account_number}</td>
                  <td style={{ fontSize: 11 }}>{item.account_name || '-'}</td>
                  <td style={{ textAlign: 'center', fontSize: 11, fontWeight: 600 }}>{getCurrencyCode(item.currency_id) || 'IDR'}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, fontSize: 12 }}>{Number(item.current_balance || 0).toLocaleString('id-ID')}</td>
                  <td style={{ textAlign: 'center' }}>{item.is_primary && <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 700, background: '#dbeafe', color: '#2563eb' }}>✓</span>}</td>
                  <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626' }}>{item.is_active ? 'Aktif' : 'Non'}</span></td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                      {canUpdate && <button className="erp-btn-icon" title="Edit" onClick={() => openEdit(item)}><Edit size={12} /></button>}
                      {canDelete && <button className="erp-btn-icon" title="Hapus" onClick={() => handleDelete(item.id, item.bank_name)}><Trash2 size={12} color="var(--danger)" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)' }}>Total: {items.length} rekening</div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit Rekening' : 'Tambah Rekening'}</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Nama Bank *</label>
                  <input className="erp-input" value={form.bank_name} onChange={e => setForm({ ...form, bank_name: e.target.value })} placeholder="BCA" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">No. Rekening *</label>
                  <input className="erp-input" value={form.account_number} onChange={e => setForm({ ...form, account_number: e.target.value })} placeholder="1234567890" style={{ fontFamily: 'monospace' }} />
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Atas Nama</label>
                  <input className="erp-input" value={form.account_name} onChange={e => setForm({ ...form, account_name: e.target.value })} placeholder="PT Indonesia Teknologi Maju Bersama" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Cabang</label>
                  <input className="erp-input" value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} placeholder="Jakarta Pusat" />
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Mata Uang</label>
                  <select className="erp-select" value={form.currency_id} onChange={e => setForm({ ...form, currency_id: e.target.value })}>
                    <option value="">-- Pilih --</option>
                    {currencies.map((c: any) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Akun GL</label>
                  <Select2
                    value={form.gl_account_id}
                    onChange={(val) => setForm({ ...form, gl_account_id: val })}
                    options={coaOptions}
                    placeholder="-- Pilih Akun GL --"
                    searchPlaceholder="Cari kode atau nama akun..."
                    allowClear
                  />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Saldo Awal</label>
                <input className="erp-input" type="number" value={form.opening_balance} onChange={e => setForm({ ...form, opening_balance: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 16, marginTop: 14, padding: '12px 16px', background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_primary} onChange={e => setForm({ ...form, is_primary: e.target.checked })} />
                  <strong>Rekening Utama</strong>
                </label>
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

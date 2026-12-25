'use client';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Search, Edit, Trash2, Save, X, Loader2, CheckCircle, AlertCircle, ArrowLeftRight, CheckSquare } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Select2, Select2Option } from '@/components/Select2';

const emptyForm = { bank_account_id: '', period_id: '', book_balance: '', bank_statement_balance: '' };

export default function BankReconciliationPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/finance/bank-reconciliation');
  const [items, setItems] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [periods, setPeriods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<any>({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const bankAccountOptions: Select2Option[] = useMemo(() => {
    return bankAccounts.map((b: any) => ({
      value: b.id,
      label: `${b.bank_name} - ${b.account_number}`,
      subLabel: b.account_name,
    }));
  }, [bankAccounts]);

  const periodOptions: Select2Option[] = useMemo(() => {
    return periods.map((p: any) => ({
      value: p.id,
      label: p.name,
      badge: p.status,
    }));
  }, [periods]);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      params.set('limit', '100');
      const [reconRes, bankRes, periodRes] = await Promise.all([
        api.get(`/finance/bank-reconciliations?${params}`),
        api.get('/finance/bank-accounts?limit=200'),
        api.get('/finance/fiscal-periods?limit=100'),
      ]);
      setItems(reconRes.success ? (reconRes.data || []) : []);
      setBankAccounts(bankRes.success ? (bankRes.data || []) : []);
      setPeriods(periodRes.success ? (periodRes.data || []) : []);
    } catch {} finally { setLoading(false); }
  }, [statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { setEditId(null); setForm({ ...emptyForm }); setShowModal(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({ bank_account_id: item.bank_account_id, period_id: item.period_id || '', book_balance: item.book_balance || '', bank_statement_balance: item.bank_statement_balance || '' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.bank_account_id) { notify('Rekening bank wajib dipilih', false); return; }
    setSaving(true);
    try {
      const payload: any = { bank_account_id: form.bank_account_id };
      if (form.period_id) payload.period_id = form.period_id;
      if (form.book_balance) payload.book_balance = parseFloat(form.book_balance);
      if (form.bank_statement_balance) payload.bank_statement_balance = parseFloat(form.bank_statement_balance);
      if (editId) await api.put(`/finance/bank-reconciliations/${editId}`, payload);
      else await api.post('/finance/bank-reconciliations', payload);
      setShowModal(false); fetchData(); notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
    } catch (e: any) { notify(e?.message || 'Gagal', false); } finally { setSaving(false); }
  };

  const handleFinalize = async (id: string) => {
    const adjBook = prompt('Adjusted Book Balance:');
    const adjBank = prompt('Adjusted Bank Balance:');
    if (!adjBook || !adjBank) return;
    try {
      await api.post(`/finance/bank-reconciliations/${id}/finalize`, { adjusted_book_balance: parseFloat(adjBook), adjusted_bank_balance: parseFloat(adjBank) });
      fetchData(); notify('Rekonsiliasi berhasil difinalisasi');
    } catch (e: any) { notify(e?.message || 'Gagal', false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus rekonsiliasi ini?')) return;
    try { await api.delete(`/finance/bank-reconciliations/${id}`); fetchData(); notify('Berhasil dihapus'); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const getBankName = (id: string) => bankAccounts.find(b => b.id === id)?.bank_name || '';
  const getBankAcc = (id: string) => bankAccounts.find(b => b.id === id)?.account_number || '';
  const getPeriodName = (id: string) => periods.find(p => p.id === id)?.name || '';
  const statusColors: Record<string, { bg: string; color: string }> = { InProgress: { bg: '#fef3c7', color: '#92400e' }, Finalized: { bg: '#dcfce7', color: '#16a34a' } };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat rekonsiliasi bank..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Rekonsiliasi Bank</div>
          <div className="erp-topbar-sub">Rekonsiliasi saldo buku dengan saldo bank</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <select className="erp-select" style={{ width: 140 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="InProgress">In Progress</option>
            <option value="Finalized">Finalized</option>
          </select>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openCreate}><Plus size={14} /> Tambah Rekonsiliasi</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Rekening Bank</th>
                <th style={{ width: 110 }}>Periode</th>
                <th style={{ width: 140, textAlign: 'right' }}>Saldo Buku</th>
                <th style={{ width: 140, textAlign: 'right' }}>Saldo Bank</th>
                <th style={{ width: 140, textAlign: 'right' }}>Selisih</th>
                <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                <th style={{ width: 100, textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><ArrowLeftRight size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Belum ada rekonsiliasi bank.</p></td></tr>
              ) : items.map((item: any) => {
                const sc = statusColors[item.status] || statusColors.InProgress;
                return (
                  <tr key={item.id}>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 12 }}>{getBankName(item.bank_account_id)}</div>
                      <div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--text-faint)' }}>{getBankAcc(item.bank_account_id)}</div>
                    </td>
                    <td style={{ fontSize: 11 }}>{getPeriodName(item.period_id) || '-'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{item.book_balance ? Number(item.book_balance).toLocaleString('id-ID') : '-'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{item.bank_statement_balance ? Number(item.bank_statement_balance).toLocaleString('id-ID') : '-'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: item.difference && Number(item.difference) > 0 ? '#dc2626' : '#16a34a' }}>{item.difference ? Number(item.difference).toLocaleString('id-ID') : '-'}</td>
                    <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: sc.bg, color: sc.color }}>{item.status}</span></td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        {canUpdate && item.status !== 'Finalized' && <button className="erp-btn-icon" title="Edit" onClick={() => openEdit(item)}><Edit size={12} /></button>}
                        {canUpdate && item.status !== 'Finalized' && <button className="erp-btn-icon" title="Finalisasi" onClick={() => handleFinalize(item.id)}><CheckSquare size={12} color="#16a34a" /></button>}
                        {canDelete && item.status !== 'Finalized' && <button className="erp-btn-icon" title="Hapus" onClick={() => handleDelete(item.id)}><Trash2 size={12} color="var(--danger)" /></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)' }}>Total: {items.length} rekonsiliasi</div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit Rekonsiliasi' : 'Tambah Rekonsiliasi'}</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-field">
                <label className="erp-label">Rekening Bank *</label>
                <Select2
                  value={form.bank_account_id}
                  onChange={(val) => setForm({ ...form, bank_account_id: val })}
                  options={bankAccountOptions}
                  placeholder="-- Pilih Rekening Bank --"
                  searchPlaceholder="Cari rekening bank..."
                />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Periode Fiskal</label>
                <Select2
                  value={form.period_id}
                  onChange={(val) => setForm({ ...form, period_id: val })}
                  options={periodOptions}
                  placeholder="-- Pilih Periode Fiskal --"
                  searchPlaceholder="Cari periode..."
                  allowClear
                />
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Saldo Buku</label>
                  <input className="erp-input" type="number" value={form.book_balance} onChange={e => setForm({ ...form, book_balance: e.target.value })} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Saldo Bank Statement</label>
                  <input className="erp-input" type="number" value={form.bank_statement_balance} onChange={e => setForm({ ...form, bank_statement_balance: e.target.value })} />
                </div>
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

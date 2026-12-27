'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import EmployeeSelect, { useEmployees } from '@/components/EmployeeSelect';
import { Plus, Edit2, Trash2, Search, Loader2, Receipt, Wallet, X, Save } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';
import { rupiah, StatusBadge, statusLabel } from '@/components/payroll/shared';

const KATEGORI_LIST = ['TRANSPORT', 'MEAL', 'MEDICAL', 'OTHER'];
const KATEGORI_LABEL: Record<string, string> = { HRM: 'Klaim HRM', TRANSPORT: 'Transport', MEAL: 'Makan', MEDICAL: 'Kesehatan', OTHER: 'Lainnya' };
const STATUS_LIST = ['PENDING', 'APPROVED', 'REJECTED', 'PAID'];

const kategoriBadge: Record<string, string> = {
  TRANSPORT: 'erp-badge erp-badge-info',
  MEAL: 'erp-badge erp-badge-warning',
  MEDICAL: 'erp-badge erp-badge-success',
  OTHER: 'erp-badge erp-badge-default',
};

export default function ReimbursementPage() {
  const perm = usePerm('/payroll/variabel/reimbursement');
  const payer = usePerm('/payroll/persetujuan/disbursement');
  const [items, setItems] = useState<any[]>([]);
  const { employees, nameOf } = useEmployees();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState({ employee_id: '', type_code: 'TRANSPORT', amount: '', receipt_url: '', claim_date: '' });

  const [claimRange, setClaimRange] = useState({ start_date: '', end_date: '' });
  const endpoint = '/payroll/reimbursement';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint);
      setItems(data || []);
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal memuat data'), type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const importClaims = async () => {
    setSaving(true);
    try {
      const result = await apiRequest<{ imported: number; skipped: number }>(`${endpoint}/import-hrm`, {
        method: 'POST', body: JSON.stringify(claimRange),
      });
      setToast({ message: `${result.imported} klaim masuk. ${result.skipped} dilewati.`, type: 'success' });
      await fetchData();
    } catch (e) {
      setToast({ message: apiErrorMessage(e, 'Gagal menarik klaim HRM.'), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const openAdd = () => {
    setEditId(null);
    setForm({ employee_id: '', type_code: 'TRANSPORT', amount: '', receipt_url: '', claim_date: '' });
    setShowModal(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      employee_id: item.employee_id || '',
      type_code: item.type_code || 'TRANSPORT',
      amount: item.amount?.toString() || '',
      receipt_url: item.receipt_url || '',
      claim_date: item.claim_date || '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.employee_id || !form.claim_date || Number(form.amount) <= 0) { setToast({ message: 'Karyawan, nominal, dan tanggal wajib diisi', type: 'error' }); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
        receipt_url: form.receipt_url || null,
      };
      if (editId) {
        await apiRequest(`${endpoint}/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(payload) });
      }
      setToast({ message: 'Tersimpan, menunggu persetujuan', type: 'success' });
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal menyimpan data'), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Yakin ingin menghapus data ini?')) return;
    try {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal menghapus data'), type: 'error' });
    }
  };

  const handlePay = async (item: any) => {
    if (!confirm(`Bayar reimbursement ${item.employee_name} sebesar ${rupiah(item.amount)}? Pembayarannya langsung dijurnal hari ini.`)) return;
    try {
      await apiRequest(`${endpoint}/${item.id}/pay`, { method: 'POST' });
      setToast({ message: 'Reimbursement dibayar dan dijurnal', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal membayar reimbursement'), type: 'error' });
    }
  };

  const isOpen = (item: any) => item.status === 'PENDING' || item.status === 'REJECTED';

  const filtered = items.filter((item: any) => {
    const name = nameOf(item.employee_id).toLowerCase();
    const matchSearch = name.includes(search.toLowerCase()) || (KATEGORI_LABEL[item.type_code] || item.type_code || '').toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus ? item.status === filterStatus : true;
    return matchSearch && matchStatus;
  });

  return (
    <div className="erp-page">
      {perm.canCreate && <div className="erp-form-row" style={{ padding: '8px 16px' }}>
        <label className="erp-field"><span className="erp-label">Klaim HRM dari</span>
          <input type="date" className="erp-input" value={claimRange.start_date} onChange={e => setClaimRange({ ...claimRange, start_date: e.target.value })} />
        </label>
        <label className="erp-field"><span className="erp-label">Sampai</span>
          <input type="date" className="erp-input" value={claimRange.end_date} onChange={e => setClaimRange({ ...claimRange, end_date: e.target.value })} />
        </label>
        <button className="erp-btn" onClick={() => void importClaims()} disabled={saving || !claimRange.start_date || !claimRange.end_date}>Tarik Klaim HRM</button>
      </div>}

      {toast && (
        <div className={`erp-toast erp-toast-${toast.type}`}>
          {toast.message}
        </div>
      )}

      <div className="erp-topbar">
        <div className="erp-topbar-left">
          <Receipt size={20} />
          <h1>Reimbursement</h1>
        </div>
        <div className="erp-topbar-right">
          <div className="erp-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Cari..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="erp-input"
            style={{ width: 140 }}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Semua Status</option>
            {STATUS_LIST.map((s) => (
              <option key={s} value={s}>{statusLabel(s)}</option>
            ))}
          </select>
          {perm.canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openAdd}>
              <Plus size={16} /> Tambah
            </button>
          )}
        </div>
      </div>

      <div className="erp-card">
        {loading ? (
          <div className="erp-loading"><Loader2 size={24} className="erp-spin" /></div>
        ) : (
          <div className="erp-table-wrapper">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama</th>
                  <th>Kategori</th>
                  <th>Nominal</th>
                  <th>Tanggal</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="erp-empty">Tidak ada data</td></tr>
                ) : (
                  filtered.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>{nameOf(item.employee_id)}</td>
                      <td><span className={kategoriBadge[item.type_code] || 'erp-badge'}>{KATEGORI_LABEL[item.type_code] || item.type_code}</span></td>
                      <td>Rp {new Intl.NumberFormat('id-ID').format(item.amount)}</td>
                      <td>{item.claim_date}</td>
                      <td><StatusBadge row={item} /></td>
                      <td>
                        <div className="erp-actions">
                          {(payer.canCreate || payer.canUpdate) && item.status === 'APPROVED' && (
                            <button className="erp-btn erp-btn-sm erp-btn-primary" onClick={() => handlePay(item)}><Wallet size={14} /> Bayar</button>
                          )}
                          {perm.canUpdate && !item.hrm_claim_id && isOpen(item) && (
                            <button className="erp-btn erp-btn-sm erp-btn-ghost" onClick={() => openEdit(item)} title="Edit">
                              <Edit2 size={14} />
                            </button>
                          )}
                          {perm.canDelete && !item.hrm_claim_id && isOpen(item) && (
                            <button className="erp-btn erp-btn-sm erp-btn-danger" onClick={() => handleDelete(item.id)} title="Hapus">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <>
          <div className="erp-overlay" onClick={() => setShowModal(false)} />
          <div className="erp-modal">
            <div className="erp-modal-header">
              <h3>{editId ? 'Edit Reimbursement' : 'Tambah Reimbursement'}</h3>
              <button className="erp-btn erp-btn-ghost erp-btn-sm" onClick={() => setShowModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-grid">
                <div className="erp-form-group">
                  <label>Karyawan <span className="erp-required">*</span></label>
                  <EmployeeSelect employees={employees} value={form.employee_id} onChange={id => setForm({ ...form, employee_id: id })} />
                </div>
                <div className="erp-form-group">
                  <label>Kategori <span className="erp-required">*</span></label>
                  <select
                    className="erp-input"
                    value={form.type_code}
                    onChange={(e) => setForm({ ...form, type_code: e.target.value })}
                  >
                    {KATEGORI_LIST.map((k) => (
                      <option key={k} value={k}>{KATEGORI_LABEL[k]}</option>
                    ))}
                  </select>
                </div>
                <div className="erp-form-group">
                  <label>Nominal <span className="erp-required">*</span></label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Tanggal <span className="erp-required">*</span></label>
                  <input
                    type="date"
                    className="erp-input"
                    value={form.claim_date}
                    onChange={(e) => setForm({ ...form, claim_date: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Bukti (Nama File)</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={form.receipt_url}
                    onChange={(e) => setForm({ ...form, receipt_url: e.target.value })}
                    placeholder="nama-file.jpg"
                  />
                </div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn erp-btn-secondary" onClick={() => setShowModal(false)}>
                <X size={16} /> Batal
              </button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 size={16} className="erp-spin" /> : <Save size={16} />}
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

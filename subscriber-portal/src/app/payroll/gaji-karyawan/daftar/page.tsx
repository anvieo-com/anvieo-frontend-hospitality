'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import EmployeeSelect, { useEmployees } from '@/components/EmployeeSelect';
import { usePerm } from '@/components/PermissionGate';
import { StatusBadge } from '@/components/payroll/shared';
import { Plus, Edit2, Trash2, Search, Loader2, Users, X } from 'lucide-react';

const PTKP = ['TK/0', 'TK/1', 'TK/2', 'TK/3', 'K/0', 'K/1', 'K/2', 'K/3'];

export default function DaftarGajiKaryawanPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/payroll/gaji-karyawan/daftar');
  const { employees } = useEmployees();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    employee_id: '',
    basic_salary: 0,
    ptkp_status: '',
    npwp: '',
    tax_method: 'GROSS',
    bank_code: '',
    bank_account_no: '',
    bank_account_name: '',
    effective_date: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const endpoint = '/payroll/employee-salary';

  const taxMethodOptions = [
    { value: 'GROSS', label: 'GROSS' },
    { value: 'GROSS_UP', label: 'GROSS_UP' },
    { value: 'NETT', label: 'NETT' },
  ];

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(val || 0);
  };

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

  const openAdd = () => {
    setEditId(null);
    setForm({ employee_id: '', basic_salary: 0, ptkp_status: 'TK/0', npwp: '', tax_method: 'GROSS', bank_code: '', bank_account_no: '', bank_account_name: '', effective_date: '', notes: '' });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      employee_id: item.employee_id || '',
      basic_salary: item.basic_salary || 0,
      ptkp_status: item.ptkp_status || '',
      npwp: item.npwp || '',
      tax_method: item.tax_method || 'GROSS',
      bank_code: item.bank_code || '',
      bank_account_no: item.bank_account_no || '',
      bank_account_name: item.bank_account_name || '',
      effective_date: item.effective_date || '',
      notes: item.notes || '',
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.employee_id.trim()) { setToast({ message: 'Karyawan wajib dipilih!', type: 'error' }); return; }
    if (!form.basic_salary || form.basic_salary <= 0) { setToast({ message: 'Gaji pokok wajib diisi!', type: 'error' }); return; }
    if (!form.ptkp_status.trim()) { setToast({ message: 'PTKP Status wajib diisi!', type: 'error' }); return; }
    if (!form.effective_date) { setToast({ message: 'Tanggal efektif wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      const saved = await apiRequest(editId ? `${endpoint}/${editId}` : endpoint, { method: editId ? 'PUT' : 'POST', body: JSON.stringify(form) });
      setToast({ message: saved.approval_status === 'APPROVED' ? 'Data disimpan' : 'Tersimpan, berlaku setelah disetujui di Approval Perubahan Gaji', type: 'success' });
      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal menyimpan data'), type: 'error' });
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Yakin ingin menghapus data gaji karyawan ini?')) return;
    try {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal menghapus data'), type: 'error' });
    }
  };

  const filtered = items.filter((item: any) =>
    !search ||
    `${item.employee_name || ''} ${item.nip || ''}`.toLowerCase().includes(search.toLowerCase()) ||
    (item.ptkp_status || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.bank_account_name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Daftar Gaji Karyawan</div>
          <div className="erp-topbar-sub">Kelola data penggajian karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..."
              style={{ paddingLeft: 32, width: 220 }} />
          </div>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><Users size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Data Gaji</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Karyawan</th>
                  <th style={{ textAlign: 'right' }}>Gaji Pokok</th>
                  <th>PTKP Status</th>
                  <th>Metode Pajak</th>
                  <th>Tanggal Efektif</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ textAlign: 'center' }}>Approval</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  return (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{item.employee_name || '—'}<div style={{ fontSize: 10, fontWeight: 400, color: '#94a3b8' }}>{item.nip}</div></td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatCurrency(item.basic_salary)}</td>
                      <td>{item.ptkp_status || '—'}</td>
                      <td>{item.tax_method || '—'}</td>
                      <td>{item.effective_date || '—'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{
                          display: 'inline-block', padding: '2px 8px', borderRadius: 8, fontSize: 10, fontWeight: 600,
                          background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626',
                        }}>{item.is_active ? 'Aktif' : 'Tidak'}</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <StatusBadge row={{ status: item.approval_status, rejection_reason: item.rejection_reason }} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                          {canUpdate && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                          {canDelete && <button className="erp-btn-icon" onClick={() => handleDelete(item.id)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} data gaji</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Gaji Karyawan</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-field" style={{ marginTop: 16 }}>
                <label className="erp-label">Karyawan <span style={{ color: '#ef4444' }}>*</span></label>
                <EmployeeSelect employees={employees} value={form.employee_id} onChange={id => setForm({ ...form, employee_id: id })} />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="erp-field" style={{ flex: 1 }}>
                  <label className="erp-label">Gaji Pokok <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" type="number" value={form.basic_salary} onChange={e => setForm({ ...form, basic_salary: parseFloat(e.target.value) || 0 })} placeholder="0" />
                </div>
                <div className="erp-field" style={{ flex: 1 }}>
                  <label className="erp-label">PTKP Status <span style={{ color: '#ef4444' }}>*</span></label>
                  <select className="erp-select" value={form.ptkp_status} onChange={e => setForm({ ...form, ptkp_status: e.target.value })}>
                    {PTKP.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-field">
                <label className="erp-label">NPWP</label>
                <input className="erp-input" value={form.npwp} onChange={e => setForm({ ...form, npwp: e.target.value })} placeholder="Nomor NPWP" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Metode Pajak</label>
                <select className="erp-input" value={form.tax_method} onChange={e => setForm({ ...form, tax_method: e.target.value })}>
                  {taxMethodOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="erp-field" style={{ flex: 1 }}>
                  <label className="erp-label">Bank Code</label>
                  <input className="erp-input" value={form.bank_code} onChange={e => setForm({ ...form, bank_code: e.target.value })} placeholder="Contoh: BCA" />
                </div>
                <div className="erp-field" style={{ flex: 1 }}>
                  <label className="erp-label">No Rekening</label>
                  <input className="erp-input" value={form.bank_account_no} onChange={e => setForm({ ...form, bank_account_no: e.target.value })} placeholder="Nomor rekening" />
                </div>
              </div>
              <div className="erp-field">
                <label className="erp-label">Nama Rekening</label>
                <input className="erp-input" value={form.bank_account_name} onChange={e => setForm({ ...form, bank_account_name: e.target.value })} placeholder="Nama pemilik rekening" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Tanggal Efektif <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" type="date" value={form.effective_date} onChange={e => setForm({ ...form, effective_date: e.target.value })} />
              </div>
              <div className="erp-field" style={{ marginBottom: 16 }}>
                <label className="erp-label">Keterangan</label>
                <textarea className="erp-input" rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Catatan..." style={{ resize: 'vertical' }} />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowDrawer(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px',
          background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
          borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b',
        }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

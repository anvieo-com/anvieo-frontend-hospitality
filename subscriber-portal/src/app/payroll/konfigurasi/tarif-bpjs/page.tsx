'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Shield, Plus, Edit2, Trash2, Search, Loader2, X, Save } from 'lucide-react';

export default function TarifBPJS() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState({
    effective_date: '',
    bpjs_type: 'KESEHATAN',
    employer_rate: '',
    employee_rate: '',
    salary_min: '',
    salary_max: '',
    regulation_ref: '',
    is_active: true,
  });

  const endpoint = '/payroll/bpjs-rate';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint).catch(() => []);
      setItems(data || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openAdd = () => {
    setEditId(null);
    setForm({
      effective_date: '',
      bpjs_type: 'KESEHATAN',
      employer_rate: '',
      employee_rate: '',
      salary_min: '',
      salary_max: '',
      regulation_ref: '',
      is_active: true,
    });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      effective_date: item.effective_date ? item.effective_date.split('T')[0] : '',
      bpjs_type: item.bpjs_type || 'KESEHATAN',
      employer_rate: item.employer_rate?.toString() || '',
      employee_rate: item.employee_rate?.toString() || '',
      salary_min: item.salary_min?.toString() || '',
      salary_max: item.salary_max?.toString() || '',
      regulation_ref: item.regulation_ref || '',
      is_active: item.is_active ?? true,
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        employer_rate: Number(form.employer_rate),
        employee_rate: Number(form.employee_rate),
        salary_min: form.salary_min ? Number(form.salary_min) : null,
        salary_max: form.salary_max ? Number(form.salary_max) : null,
      };
      if (editId) {
        await apiRequest(`${endpoint}/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(payload) });
      }
      setToast({ message: 'Data berhasil disimpan!', type: 'success' });
      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menyimpan data', type: 'error' });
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
      setToast({ message: err.message || 'Gagal menghapus data', type: 'error' });
    }
  };

  const filtered = items.filter((item: any) =>
    item.bpjs_type?.toLowerCase().includes(search.toLowerCase()) ||
    item.regulation_ref?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page">
      {toast && (
        <div className={`erp-toast erp-toast-${toast.type}`}>
          {toast.message}
        </div>
      )}

      <div className="erp-topbar">
        <div className="erp-topbar-left">
          <Shield size={20} />
          <h1>Tarif BPJS</h1>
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
          <button className="erp-btn erp-btn-primary" onClick={openAdd}>
            <Plus size={16} /> Tambah
          </button>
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
                  <th>Tanggal Efektif</th>
                  <th>Jenis BPJS</th>
                  <th>Tarif Employer</th>
                  <th>Tarif Employee</th>
                  <th>Gaji Min</th>
                  <th>Gaji Max</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={9} className="erp-empty">Tidak ada data</td></tr>
                ) : (
                  filtered.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>{item.effective_date ? new Date(item.effective_date).toLocaleDateString('id-ID') : '-'}</td>
                      <td>{item.bpjs_type}</td>
                      <td>{(item.employer_rate * 100).toFixed(2)}%</td>
                      <td>{(item.employee_rate * 100).toFixed(2)}%</td>
                      <td>{item.salary_min ? `Rp ${new Intl.NumberFormat('id-ID').format(item.salary_min)}` : '-'}</td>
                      <td>{item.salary_max ? `Rp ${new Intl.NumberFormat('id-ID').format(item.salary_max)}` : '-'}</td>
                      <td>
                        <span className={`erp-badge erp-badge-${item.is_active ? 'active' : 'inactive'}`}>
                          {item.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td>
                        <div className="erp-actions">
                          <button className="erp-btn erp-btn-sm erp-btn-ghost" onClick={() => openEdit(item)} title="Edit">
                            <Edit2 size={14} />
                          </button>
                          <button className="erp-btn erp-btn-sm erp-btn-danger" onClick={() => handleDelete(item.id)} title="Hapus">
                            <Trash2 size={14} />
                          </button>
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

      {showDrawer && (
        <>
          <div className="erp-overlay" onClick={() => setShowDrawer(false)} />
          <div className="erp-modal">
            <div className="erp-modal-header">
              <h3>{editId ? 'Edit Tarif BPJS' : 'Tambah Tarif BPJS'}</h3>
              <button className="erp-btn erp-btn-ghost erp-btn-sm" onClick={() => setShowDrawer(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-grid">
                <div className="erp-form-group">
                  <label>Tanggal Efektif <span className="erp-required">*</span></label>
                  <input
                    type="date"
                    className="erp-input"
                    value={form.effective_date}
                    onChange={(e) => setForm({ ...form, effective_date: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Jenis BPJS</label>
                  <select
                    className="erp-select"
                    value={form.bpjs_type}
                    onChange={(e) => setForm({ ...form, bpjs_type: e.target.value })}
                  >
                    <option value="KESEHATAN">KESEHATAN</option>
                    <option value="JHT">JHT</option>
                    <option value="JP">JP</option>
                    <option value="JKK">JKK</option>
                    <option value="JKM">JKM</option>
                  </select>
                </div>
                <div className="erp-form-group">
                  <label>Tarif Employer <span className="erp-required">*</span></label>
                  <input
                    type="number"
                    step="0.001"
                    className="erp-input"
                    value={form.employer_rate}
                    onChange={(e) => setForm({ ...form, employer_rate: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Tarif Employee <span className="erp-required">*</span></label>
                  <input
                    type="number"
                    step="0.001"
                    className="erp-input"
                    value={form.employee_rate}
                    onChange={(e) => setForm({ ...form, employee_rate: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Gaji Min</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.salary_min}
                    onChange={(e) => setForm({ ...form, salary_min: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Gaji Max</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.salary_max}
                    onChange={(e) => setForm({ ...form, salary_max: e.target.value })}
                  />
                </div>
                <div className="erp-form-group erp-form-group-full">
                  <label>Regulasi</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={form.regulation_ref}
                    onChange={(e) => setForm({ ...form, regulation_ref: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label className="erp-checkbox-label">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    />
                    Status Aktif
                  </label>
                </div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn erp-btn-secondary" onClick={() => setShowDrawer(false)}>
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

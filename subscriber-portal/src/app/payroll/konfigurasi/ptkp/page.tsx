'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { FileCheck, Plus, Edit2, Trash2, Search, Loader2, X, Save } from 'lucide-react';

export default function KonfigurasiPTKP() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState({
    effective_year: '',
    status_code: '',
    status_name: '',
    ptkp_amount: '',
    description: '',
  });

  const endpoint = '/payroll/ptkp-config';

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
      effective_year: '',
      status_code: '',
      status_name: '',
      ptkp_amount: '',
      description: '',
    });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      effective_year: item.effective_year?.toString() || '',
      status_code: item.status_code || '',
      status_name: item.status_name || '',
      ptkp_amount: item.ptkp_amount?.toString() || '',
      description: item.description || '',
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        effective_year: Number(form.effective_year),
        ptkp_amount: Number(form.ptkp_amount),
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
    item.status_code?.toLowerCase().includes(search.toLowerCase()) ||
    item.status_name?.toLowerCase().includes(search.toLowerCase())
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
          <FileCheck size={20} />
          <h1>Konfigurasi PTKP</h1>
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
                  <th>Tahun</th>
                  <th>Kode Status</th>
                  <th>Nama Status</th>
                  <th>Jumlah PTKP</th>
                  <th>Keterangan</th>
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
                      <td>{item.effective_year}</td>
                      <td>{item.status_code}</td>
                      <td>{item.status_name}</td>
                      <td>Rp {new Intl.NumberFormat('id-ID').format(item.ptkp_amount)}</td>
                      <td>{item.description || '-'}</td>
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
              <h3>{editId ? 'Edit Konfigurasi PTKP' : 'Tambah Konfigurasi PTKP'}</h3>
              <button className="erp-btn erp-btn-ghost erp-btn-sm" onClick={() => setShowDrawer(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-grid">
                <div className="erp-form-group">
                  <label>Tahun <span className="erp-required">*</span></label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.effective_year}
                    onChange={(e) => setForm({ ...form, effective_year: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Kode Status <span className="erp-required">*</span></label>
                  <input
                    type="text"
                    className="erp-input"
                    value={form.status_code}
                    onChange={(e) => setForm({ ...form, status_code: e.target.value })}
                    placeholder="e.g. TK/0"
                  />
                </div>
                <div className="erp-form-group">
                  <label>Nama Status <span className="erp-required">*</span></label>
                  <input
                    type="text"
                    className="erp-input"
                    value={form.status_name}
                    onChange={(e) => setForm({ ...form, status_name: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Jumlah PTKP <span className="erp-required">*</span></label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.ptkp_amount}
                    onChange={(e) => setForm({ ...form, ptkp_amount: e.target.value })}
                  />
                </div>
                <div className="erp-form-group erp-form-group-full">
                  <label>Keterangan</label>
                  <textarea
                    className="erp-textarea"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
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

'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, BarChart3 } from 'lucide-react';

const MEASUREMENT_TYPES = [
  { value: 'quantitative', label: 'Kuantitatif' },
  { value: 'qualitative', label: 'Kualitatif' },
];
const UNITS = ['%', 'angka', 'rupiah', 'hari', 'jam', 'point'];
const DIRECTIONS = [
  { value: 'higher_better', label: 'Semakin Tinggi Semakin Baik' },
  { value: 'lower_better', label: 'Semakin Rendah Semakin Baik' },
];

export default function KPIKaryawanPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/pengembangan/kpi-karyawan');
  const [items, setItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterType, setFilterType] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ category_id: '', code: '', name: '', description: '', measurement_type: 'quantitative', unit: '%', target_direction: 'higher_better', is_active: true });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('/hcm/pengembangan/kategori-kpi?limit=100');
      setCategories(res.data || []);
    } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      if (filterCategory) params.set('category_id', filterCategory);
      if (filterType) params.set('measurement_type', filterType);
      const res = await api.get(`/hcm/pengembangan/kpi-karyawan?${params}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, search, filterCategory, filterType]);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => {
    setEditId(null);
    setForm({ category_id: '', code: '', name: '', description: '', measurement_type: 'quantitative', unit: '%', target_direction: 'higher_better', is_active: true });
    setShowModal(true);
  };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      category_id: item.category_id || '', code: item.code || '', name: item.name || '',
      description: item.description || '', measurement_type: item.measurement_type || 'quantitative',
      unit: item.unit || '%', target_direction: item.target_direction || 'higher_better',
      is_active: item.is_active ?? true,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.code.trim() || !form.name.trim()) { notify('Kode dan Nama wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload = { ...form, category_id: form.category_id || null };
      if (editId) { await api.put(`/hcm/pengembangan/kpi-karyawan/${editId}`, payload); }
      else { await api.post('/hcm/pengembangan/kpi-karyawan', payload); }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowModal(false); fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus KPI "${name}"?`)) return;
    try { await api.delete(`/hcm/pengembangan/kpi-karyawan/${id}`); notify('Berhasil dihapus'); fetchData(); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const catName = (item: any) => item.category?.name || '-';

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">KPI Karyawan</div>
          <div className="erp-topbar-sub">Kelola definisi KPI karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari kode/nama..." style={{ paddingLeft: 32, width: 180 }} />
          </div>
          <select className="erp-select" value={filterCategory} onChange={e => { setFilterCategory(e.target.value); setPage(1); }} style={{ width: 140 }}>
            <option value="">Semua Kategori</option>
            {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="erp-select" value={filterType} onChange={e => { setFilterType(e.target.value); setPage(1); }} style={{ width: 130 }}>
            <option value="">Semua Tipe</option>
            {MEASUREMENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table erp-table-compact">
            <thead>
              <tr>
                <th style={{ width: 50 }}>No</th>
                <th style={{ width: 120 }}>Kode</th>
                <th>Nama</th>
                <th style={{ width: 130 }}>Kategori</th>
                <th style={{ width: 100 }}>Tipe</th>
                <th style={{ width: 70 }}>Satuan</th>
                <th style={{ textAlign: 'center', width: 80 }}>Status</th>
                <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <BarChart3 size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p>
                </td></tr>
              ) : items.map((item: any, idx: number) => (
                <tr key={item.id}>
                  <td>{(page - 1) * 20 + idx + 1}</td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</td>
                  <td style={{ fontWeight: 600 }}>{item.name}</td>
                  <td style={{ fontSize: 12 }}>{catName(item)}</td>
                  <td style={{ fontSize: 11 }}>{item.measurement_type === 'quantitative' ? 'Kuantitatif' : 'Kualitatif'}</td>
                  <td style={{ fontSize: 12 }}>{item.unit || '-'}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626' }}>{item.is_active ? 'Aktif' : 'Non'}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                      {canUpdate && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                      {canDelete && <button className="erp-btn-icon" onClick={() => handleDelete(item.id, item.name)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-faint)' }}>
            <span>{total} data</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="erp-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Prev</button>
              <span style={{ padding: '4px 8px' }}>Hal {page}/{totalPages}</span>
              <button className="erp-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Next</button>
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} KPI Karyawan</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Kode <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="KPI-001" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nama KPI" />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Kategori</label>
                <select className="erp-select" value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })}>
                  <option value="">-- Pilih Kategori --</option>
                  {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi KPI..." />
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Tipe Pengukuran</label>
                  <select className="erp-select" value={form.measurement_type} onChange={e => setForm({ ...form, measurement_type: e.target.value })}>
                    {MEASUREMENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Satuan</label>
                  <select className="erp-select" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })}>
                    {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Arah Target</label>
                  <select className="erp-select" value={form.target_direction} onChange={e => setForm({ ...form, target_direction: e.target.value })}>
                    {DIRECTIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>
                <div className="erp-field" style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 4 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                    Aktif
                  </label>
                </div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

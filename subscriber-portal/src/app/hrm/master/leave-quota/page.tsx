'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, Calendar, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function MasterLeaveQuotaPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: '', code: '', description: '', max_days_per_year: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const { canCreate, canUpdate, canDelete, canPrint } = usePerm('/hrm/master/leave-quota');

  const endpoint = '/hrm/masters/leave-types';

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

  const openAdd = () => { setEditId(null); setForm({ name: '', code: '', description: '', max_days_per_year: '' }); setShowDrawer(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      name: item.name || '',
      code: item.code || '',
      description: item.description || '',
      max_days_per_year: item.max_days_per_year != null ? String(item.max_days_per_year) : '',
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setToast({ message: 'Nama tipe cuti wajib diisi!', type: 'error' }); return; }
    if (!form.code.trim()) { setToast({ message: 'Kode tipe cuti wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      const body: any = { id: editId, name: form.name, code: form.code, description: form.description };
      if (form.max_days_per_year !== '') body.max_days_per_year = Number(form.max_days_per_year);
      await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(body) });
      setToast({ message: 'Data berhasil disimpan!', type: 'success' });
      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menyimpan data', type: 'error' });
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Yakin ingin menghapus tipe cuti ini?')) return;
    try {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menghapus data', type: 'error' });
    }
  };

  const filtered = items.filter((item: any) => !search || (item.name || '').toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Master Tipe Cuti</div>
          <div className="erp-topbar-sub">Kelola data tipe cuti dan kuota</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari tipe cuti..."
              style={{ paddingLeft: 32, width: 220 }} />
          </div>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><Calendar size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Tipe Cuti</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama</th>
                  <th>Kode</th>
                  <th style={{ width: 140 }}>Maks Hari/Tahun</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{item.name || '—'}</td>
                    <td>{item.code || '—'}</td>
                    <td>{item.max_days_per_year != null ? item.max_days_per_year : '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        {canUpdate && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                        {canDelete && <button className="erp-btn-icon" onClick={() => handleDelete(item.id)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} tipe cuti terdaftar</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Tipe Cuti</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-field" style={{ marginTop: 16 }}>
                <label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Cuti Tahunan" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Kode <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="Contoh: CT" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Deskripsi</label>
                <input className="erp-input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi singkat..." />
              </div>
              <div className="erp-field" style={{ marginBottom: 16 }}>
                <label className="erp-label">Maks Hari/Tahun</label>
                <input className="erp-input" type="number" value={form.max_days_per_year} onChange={e => setForm({ ...form, max_days_per_year: e.target.value })} placeholder="Contoh: 12" />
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

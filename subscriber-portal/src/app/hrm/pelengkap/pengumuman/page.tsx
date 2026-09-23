'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, Megaphone, X, Calendar, Eye, EyeOff } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function PengumumanPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/pelengkap/pengumuman');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', content: '', publish_date: '', expiry_date: '', is_active: true });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const endpoint = '/hrm/announcements';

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
    setForm({ title: '', content: '', publish_date: new Date().toISOString().slice(0, 16), expiry_date: '', is_active: true });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      title: item.title || '',
      content: item.content || '',
      publish_date: item.publish_date ? item.publish_date.slice(0, 16) : '',
      expiry_date: item.expiry_date ? item.expiry_date.slice(0, 16) : '',
      is_active: item.is_active ?? true,
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) { setToast({ message: 'Judul wajib diisi!', type: 'error' }); return; }
    if (!form.content.trim()) { setToast({ message: 'Konten wajib diisi!', type: 'error' }); return; }
    if (!form.publish_date) { setToast({ message: 'Tanggal terbit wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      const payload: any = {
        title: form.title,
        content: form.content,
        publish_date: new Date(form.publish_date).toISOString(),
        is_active: form.is_active,
      };
      if (form.expiry_date) payload.expiry_date = new Date(form.expiry_date).toISOString();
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
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin ingin menghapus pengumuman ini?')) return;
    try {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menghapus data', type: 'error' });
    }
  };

  const filtered = items.filter(item => {
    const matchSearch = !search || item.title?.toLowerCase().includes(search.toLowerCase()) || item.content?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || (filterStatus === 'active' && item.is_active) || (filterStatus === 'inactive' && !item.is_active);
    return matchSearch && matchStatus;
  });

  const formatDate = (d: string) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Pengumuman</div>
          <div className="erp-topbar-sub">Kelola pengumuman untuk karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--text-faint)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <Megaphone size={13} /> {filtered.length} pengumuman
          </span>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openAdd}>
              <Plus size={13} /> Tambah
            </button>
          )}
        </div>
      </div>

      <div style={{ padding: '8px 16px', background: 'white', borderBottom: '1px solid #f1f5f9', display: 'flex', gap: 12, alignItems: 'center', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', padding: '7px 14px', borderRadius: 10, gap: 8, width: 300 }}>
          <Search size={14} color="#94a3b8" />
          <input
            type="text"
            placeholder="Cari judul atau konten..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ background: 'transparent', border: 'none', fontSize: 13, width: '100%', outline: 'none' }}
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value as any)}
          style={{ padding: '7px 12px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12, background: 'white', cursor: 'pointer' }}
        >
          <option value="all">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
        </select>
      </div>

      <div style={{ flex: 1, overflow: 'auto', background: 'white' }}>
        {loading ? (
                <LoadingOverlay loading text="Memuat data..." />
              ) : filtered.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <div style={{ textAlign: 'center' }}>
              <Megaphone size={48} style={{ color: '#cbd5e1', marginBottom: 12 }} />
              <p style={{ fontWeight: 600, color: 'var(--text-main)', margin: '0 0 4px' }}>Belum Ada Pengumuman</p>
              <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: 0 }}>Klik tombol "Tambah" untuk membuat pengumuman baru.</p>
            </div>
          </div>
        ) : (
          <table className="erp-table">
            <thead>
              <tr>
                <th>Judul</th>
                <th>Tanggal Terbit</th>
                <th>Kadaluarsa</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => (
                <tr key={item.id}>
                  <td>
                    <div style={{ fontWeight: 600, color: '#0f172a', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.content}</div>
                  </td>
                  <td style={{ fontSize: 12, color: '#475569' }}>{formatDate(item.publish_date)}</td>
                  <td style={{ fontSize: 12, color: item.expiry_date ? '#475569' : '#94a3b8' }}>{item.expiry_date ? formatDate(item.expiry_date) : 'Tidak ada'}</td>
                  <td>
                    <span style={{
                      padding: '3px 9px', borderRadius: 9999, fontSize: 11, fontWeight: 600,
                      background: item.is_active ? '#dcfce7' : '#f1f5f9',
                      color: item.is_active ? '#166534' : '#64748b',
                    }}>
                      {item.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                      {canUpdate && (
                        <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit">
                          <Edit2 size={14} />
                        </button>
                      )}
                      {canDelete && (
                        <button className="erp-btn-icon" style={{ color: '#ef4444' }} onClick={() => handleDelete(item.id)} title="Hapus">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showDrawer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: '95%', maxWidth: 520, background: 'white', height: '100vh', boxShadow: '-8px 0 24px rgba(0,0,0,0.12)', display: 'flex', flexDirection: 'column', animation: 'slideIn 0.25s ease-out' }}>
            <div style={{ padding: '10px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', flexShrink: 0 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{editId ? 'Edit Pengumuman' : 'Tambah Pengumuman'}</h3>
              <button onClick={() => setShowDrawer(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: 4 }}><X size={20} /></button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Judul *</label>
                <input className="erp-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Judul pengumuman" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Konten *</label>
                <textarea className="erp-input" style={{ minHeight: 160, resize: 'vertical' }} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} placeholder="Isi pengumuman..." />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Tanggal Terbit *</label>
                  <input className="erp-input" type="datetime-local" value={form.publish_date} onChange={e => setForm({ ...form, publish_date: e.target.value })} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Tanggal Kadaluarsa</label>
                  <input className="erp-input" type="datetime-local" value={form.expiry_date} onChange={e => setForm({ ...form, expiry_date: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" id="is_active" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <label htmlFor="is_active" style={{ fontSize: 13, fontWeight: 500, color: '#374151', cursor: 'pointer' }}>Aktif</label>
              </div>
            </div>
            <div style={{ padding: '16px 20px', borderTop: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'flex-end', gap: 10, flexShrink: 0 }}>
              <button className="erp-btn" onClick={() => setShowDrawer(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <><Loader2 size={13} className="erp-spin" /> Menyimpan...</> : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, animation: 'slideInUp 0.3s ease-out' }}>
          <div style={{
            padding: '14px 20px', borderRadius: 8, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
            fontSize: 14, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 10, minWidth: 300,
            background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2',
            color: toast.type === 'success' ? '#166534' : '#991b1b',
            borderLeft: `4px solid ${toast.type === 'success' ? '#10b981' : '#ef4444'}`,
          }}>
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}

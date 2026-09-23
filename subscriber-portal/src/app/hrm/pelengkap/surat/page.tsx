'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, FileText, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function SuratTemplatePage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/pelengkap/surat');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ template_name: '', content: '', type: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const endpoint = '/hrm/letter-templates';

  const typeOptions = [
    { value: 'surat_peringatan', label: 'Surat Peringatan' },
    { value: 'surat_pengalaman', label: 'Surat Pengalaman Kerja' },
    { value: 'surat_referensi', label: 'Surat Referensi' },
    { value: 'surat_kontrak', label: 'Surat Kontrak' },
    { value: 'lainnya', label: 'Lainnya' },
  ];

  const typeColorMap: Record<string, { bg: string; text: string; label: string }> = {
    surat_peringatan: { bg: '#fee2e2', text: '#991b1b', label: 'Surat Peringatan' },
    surat_pengalaman: { bg: '#dbeafe', text: '#1e40af', label: 'Surat Pengalaman Kerja' },
    surat_referensi: { bg: '#dcfce7', text: '#166534', label: 'Surat Referensi' },
    surat_kontrak: { bg: '#fef3c7', text: '#92400e', label: 'Surat Kontrak' },
    lainnya: { bg: '#f1f5f9', text: '#475569', label: 'Lainnya' },
  };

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
    setForm({ template_name: '', content: '', type: '' });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      template_name: item.template_name || '',
      content: item.content || '',
      type: item.type || '',
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.template_name.trim()) { setToast({ message: 'Nama template wajib diisi!', type: 'error' }); return; }
    if (!form.content.trim()) { setToast({ message: 'Konten wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      const payload = { template_name: form.template_name, content: form.content, type: form.type || null };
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
    if (!confirm('Yakin ingin menghapus template surat ini?')) return;
    try {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menghapus data', type: 'error' });
    }
  };

  const filtered = items.filter(item => {
    const matchSearch = !search || item.template_name?.toLowerCase().includes(search.toLowerCase()) || item.content?.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'all' || item.type === filterType;
    return matchSearch && matchType;
  });

  const uniqueTypes = [...new Set(items.map(i => i.type).filter(Boolean))];

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Surat & Template</div>
          <div className="erp-topbar-sub">Kelola template surat untuk karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--text-faint)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <FileText size={13} /> {filtered.length} template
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
            placeholder="Cari nama template..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ background: 'transparent', border: 'none', fontSize: 13, width: '100%', outline: 'none' }}
          />
        </div>
        <select
          value={filterType}
          onChange={e => setFilterType(e.target.value)}
          style={{ padding: '7px 12px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12, background: 'white', cursor: 'pointer' }}
        >
          <option value="all">Semua Tipe</option>
          {typeOptions.map(t => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      <div style={{ flex: 1, overflow: 'auto', background: 'white' }}>
        {loading ? (
                <LoadingOverlay loading text="Memuat data..." />
              ) : filtered.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <div style={{ textAlign: 'center' }}>
              <FileText size={48} style={{ color: '#cbd5e1', marginBottom: 12 }} />
              <p style={{ fontWeight: 600, color: 'var(--text-main)', margin: '0 0 4px' }}>Belum Ada Template Surat</p>
              <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: 0 }}>Klik tombol "Tambah" untuk membuat template baru.</p>
            </div>
          </div>
        ) : (
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nama Template</th>
                <th>Tipe</th>
                <th>Pratinjau Konten</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => {
                const tc = typeColorMap[item.type] || typeColorMap.lainnya;
                return (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600, color: '#0f172a' }}>{item.template_name}</td>
                    <td>
                      {item.type ? (
                        <span style={{ padding: '3px 9px', borderRadius: 9999, fontSize: 11, fontWeight: 600, background: tc.bg, color: tc.text }}>
                          {tc.label}
                        </span>
                      ) : <span style={{ color: '#94a3b8', fontSize: 12 }}>-</span>}
                    </td>
                    <td style={{ fontSize: 12, color: '#64748b', maxWidth: 350, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.content?.substring(0, 100)}{item.content?.length > 100 ? '...' : ''}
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
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {showDrawer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: '95%', maxWidth: 600, background: 'white', height: '100vh', boxShadow: '-8px 0 24px rgba(0,0,0,0.12)', display: 'flex', flexDirection: 'column', animation: 'slideIn 0.25s ease-out' }}>
            <div style={{ padding: '10px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', flexShrink: 0 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{editId ? 'Edit Template' : 'Tambah Template'}</h3>
              <button onClick={() => setShowDrawer(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: 4 }}><X size={20} /></button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Nama Template *</label>
                <input className="erp-input" value={form.template_name} onChange={e => setForm({ ...form, template_name: e.target.value })} placeholder="Cth: Surat Peringatan SP1" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Tipe Surat</label>
                <select className="erp-input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                  <option value="">- Pilih Tipe -</option>
                  {typeOptions.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Konten Template *</label>
                <textarea
                  className="erp-input"
                  style={{ minHeight: 280, resize: 'vertical', fontFamily: 'monospace', fontSize: 12, lineHeight: 1.6 }}
                  value={form.content}
                  onChange={e => setForm({ ...form, content: e.target.value })}
                  placeholder="Tulis konten template surat di sini..."
                />
                <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>Gunakan placeholder seperti {'{{nama_karyawan}}'}, {'{{tanggal}}'}, {'{{jabatan}}'} untuk data dinamis.</p>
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

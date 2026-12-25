'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, GraduationCap, Building2, BookOpen, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const TABS = [
  { key: 'jenjang', label: 'Jenjang', icon: GraduationCap, endpoint: '/hrm/masters/jenjang', fields: [
    { key: 'name', label: 'Nama Jenjang', placeholder: 'Contoh: Sarjana', required: true },
    { key: 'code', label: 'Kode', placeholder: 'Contoh: S1' },
  ]},
  { key: 'institusi', label: 'Institusi', icon: Building2, endpoint: '/hrm/masters/institusi', fields: [
    { key: 'name', label: 'Nama Institusi', placeholder: 'Contoh: Universitas Indonesia', required: true },
    { key: 'code', label: 'Singkatan', placeholder: 'Contoh: UI' },
    { key: 'city', label: 'Kota', placeholder: 'Contoh: Depok' },
  ]},
  { key: 'jurusan', label: 'Jurusan', icon: BookOpen, endpoint: '/hrm/masters/jurusan', fields: [
    { key: 'name', label: 'Nama Jurusan', placeholder: 'Contoh: Teknik Informatika', required: true },
    { key: 'category', label: 'Kategori', placeholder: 'Contoh: Teknik' },
  ]},
];

export default function MasterPendidikanPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/master/pendidikan');
  const [activeTab, setActiveTab] = useState('jenjang');
  const [data, setData] = useState<Record<string, any[]>>({ jenjang: [], institusi: [], jurusan: [] });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const tab = TABS.find(t => t.key === activeTab)!;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const results: Record<string, any[]> = {};
      for (const t of TABS) { results[t.key] = await apiRequest(t.endpoint).catch(() => []); }
      setData(results);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openAdd = () => { setEditId(null); setForm({}); setShowDrawer(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    const f: Record<string, string> = {};
    for (const field of tab.fields) { f[field.key] = item[field.key] || ''; }
    setForm(f); setShowDrawer(true);
  };

  const handleSave = async () => {
    for (const field of tab.fields) { if (field.required && !form[field.key]?.trim()) { setToast({ message: `${field.label} wajib diisi!`, type: 'error' }); return; } }
    setSaving(true);
    try {
      await apiRequest(tab.endpoint, { method: 'POST', body: JSON.stringify(editId ? { id: editId, ...form } : form) });
      setToast({ message: 'Data berhasil disimpan!', type: 'success' });
      setShowDrawer(false); fetchData();
    } catch (err: any) { setToast({ message: err.message || 'Gagal menyimpan data', type: 'error' }); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Yakin ingin menghapus data ini?')) return;
    try { await apiRequest(`${tab.endpoint}/${id}`, { method: 'DELETE' }); setToast({ message: 'Data berhasil dihapus!', type: 'success' }); fetchData(); }
    catch (err: any) { setToast({ message: err.message || 'Gagal menghapus data', type: 'error' }); }
  };

  const items = (data[activeTab] || []).filter((item: any) => !search || tab.fields.some(f => (item[f.key] || '').toLowerCase().includes(search.toLowerCase())));

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Master Data Pendidikan</div>
          <div className="erp-topbar-sub">Kelola data jenjang, institusi, dan jurusan pendidikan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder={`Cari ${tab.label.toLowerCase()}...`}
              style={{ paddingLeft: 32, width: 220 }} />
          </div>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
        </div>
      </div>

      {/* Tabs bar — sticky, no padding top/bottom */}
      <div style={{ background: '#fff', borderBottom: '1px solid var(--border)', padding: '0 24px', flexShrink: 0, display: 'flex', gap: 4 }}>
        {TABS.map(t => {
          const Icon = t.icon; const isActive = activeTab === t.key;
          return (
            <button key={t.key} onClick={() => { setActiveTab(t.key); setSearch(''); }} style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '10px 14px', background: 'none', border: 'none',
              borderBottom: isActive ? '2px solid var(--brand)' : '2px solid transparent', marginBottom: -1, cursor: 'pointer',
              fontSize: 12.5, fontWeight: isActive ? 700 : 500, color: isActive ? 'var(--brand)' : 'var(--text-sub)', transition: 'all 0.15s',
            }}>
              <Icon size={14} /> {t.label}
              <span style={{ background: isActive ? 'var(--brand-light)' : '#f1f5f9', color: isActive ? 'var(--brand)' : 'var(--text-faint)',
                borderRadius: 10, padding: '1px 7px', fontSize: 11, fontWeight: 600 }}>{(data[t.key] || []).length}</span>
            </button>
          );
        })}
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : items.length === 0 ? (
            <div className="erp-empty"><tab.icon size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  {tab.fields.map(f => <th key={f.key}>{f.label}</th>)}
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item: any, idx: number) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    {tab.fields.map(f => <td key={f.key} style={{ fontWeight: f.key === 'name' ? 600 : 400 }}>{item[f.key] || '—'}</td>)}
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{items.length} data {tab.label.toLowerCase()}</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} {tab.label}</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              {tab.fields.map((f, i) => (
                <div key={f.key} className="erp-field" style={{ marginTop: i === 0 ? 16 : 0, marginBottom: i === tab.fields.length - 1 ? 16 : 0 }}>
                  <label className="erp-label">{f.label} {f.required && <span style={{ color: '#ef4444' }}>*</span>}</label>
                  <input className="erp-input" value={form[f.key] || ''} onChange={e => setForm({ ...form, [f.key]: e.target.value })} placeholder={f.placeholder} />
                </div>
              ))}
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

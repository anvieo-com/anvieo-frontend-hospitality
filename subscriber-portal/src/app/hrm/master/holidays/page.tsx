'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, CalendarDays, X, RefreshCw } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function MasterHolidaysPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: '', date: '', type: 'national', description: '' });
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const { canCreate, canUpdate, canDelete, canPrint } = usePerm('/hrm/master/holidays');

  const endpoint = '/hrm/masters/holidays';

  const typeOptions = [
    { value: 'national', label: 'Nasional' },
    { value: 'company', label: 'Perusahaan' },
    { value: 'leave_together', label: 'Cuti Bersama' },
  ];

  const typeColorMap: Record<string, { bg: string; text: string; label: string }> = {
    national: { bg: '#dbeafe', text: '#1e40af', label: 'Nasional' },
    company: { bg: '#fef3c7', text: '#92400e', label: 'Perusahaan' },
    leave_together: { bg: '#dcfce7', text: '#166534', label: 'Cuti Bersama' },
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

  const openAdd = () => { setEditId(null); setForm({ name: '', date: '', type: 'national', description: '' }); setShowDrawer(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      name: item.name || '',
      date: item.date || '',
      type: item.type || 'national',
      description: item.description || '',
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setToast({ message: 'Nama hari libur wajib diisi!', type: 'error' }); return; }
    if (!form.date.trim()) { setToast({ message: 'Tanggal wajib diisi!', type: 'error' }); return; }
    if (!form.type.trim()) { setToast({ message: 'Tipe wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      await apiRequest(endpoint, { method: 'POST', body: JSON.stringify({ id: editId, name: form.name, date: form.date, type: form.type, description: form.description }) });
      setToast({ message: 'Data berhasil disimpan!', type: 'success' });
      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menyimpan data', type: 'error' });
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Yakin ingin menghapus hari libur ini?')) return;
    try {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menghapus data', type: 'error' });
    }
  };

  const handleSync = async () => {
    const currentYear = new Date().getFullYear();
    if (!confirm(`Apakah Anda yakin ingin mensinkronkan hari libur nasional untuk tahun ${currentYear}?`)) return;
    setSyncing(true);
    try {
      const res = await apiRequest(`${endpoint}/sync`, {
        method: 'POST',
        body: JSON.stringify({ year: currentYear })
      });
      if (res.success) {
        setToast({ message: res.message, type: 'success' });
        fetchData();
      } else {
        alert(res.message);
      }
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal mensinkronkan hari libur', type: 'error' });
    } finally {
      setSyncing(false);
    }
  };

  const filtered = items.filter((item: any) => !search || (item.name || '').toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Master Hari Libur</div>
          <div className="erp-topbar-sub">Kelola data hari libur nasional dan perusahaan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari hari libur..."
              style={{ paddingLeft: 32, width: 220 }} />
          </div>
          {canCreate && <button className="erp-btn" style={{ background: '#f1f5f9', color: '#1e293b' }} onClick={handleSync} disabled={syncing}>
            <RefreshCw size={14} className={syncing ? 'erp-spin' : ''} /> {syncing ? 'Sinkronisasi...' : 'Sync Api'}
          </button>}
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><CalendarDays size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Hari Libur</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah&quot; atau &quot;Sync Api&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama</th>
                  <th>Tanggal</th>
                  <th>Tipe</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  const tc = typeColorMap[item.type] || typeColorMap.national;
                  return (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>{item.name || '—'}</td>
                      <td>{item.date || '—'}</td>
                      <td>
                        <span style={{
                          display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                          background: tc.bg, color: tc.text,
                        }}>{tc.label}</span>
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} hari libur terdaftar</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Hari Libur</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-field" style={{ marginTop: 16 }}>
                <label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Hari Kemerdekaan" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Tanggal <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
              </div>
              <div className="erp-field">
                <label className="erp-label">Tipe <span style={{ color: '#ef4444' }}>*</span></label>
                <select className="erp-input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                  {typeOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="erp-field" style={{ marginBottom: 16 }}>
                <label className="erp-label">Deskripsi</label>
                <input className="erp-input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi singkat..." />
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

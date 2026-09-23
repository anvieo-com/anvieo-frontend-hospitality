'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, Clock, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function TarifLemburPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ day_type: 'WORKDAY', hour_start: '', hour_end: '', multiplier: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const { canCreate, canUpdate, canDelete } = usePerm('/payroll/konfigurasi/tarif-lembur');

  const endpoint = '/payroll/overtime-rate';

  const dayTypeOptions = [
    { value: 'WORKDAY', label: 'Hari Kerja' },
    { value: 'OFFDAY', label: 'Hari Libur' },
    { value: 'HOLIDAY', label: 'Hari Besar' },
  ];

  const dayTypeColorMap: Record<string, { bg: string; text: string; label: string }> = {
    WORKDAY: { bg: '#dbeafe', text: '#1e40af', label: 'Hari Kerja' },
    OFFDAY: { bg: '#fef3c7', text: '#92400e', label: 'Hari Libur' },
    HOLIDAY: { bg: '#dcfce7', text: '#166534', label: 'Hari Besar' },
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
    setForm({ day_type: 'WORKDAY', hour_start: '', hour_end: '', multiplier: '' });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      day_type: item.day_type || 'WORKDAY',
      hour_start: item.hour_start?.toString() || '',
      hour_end: item.hour_end?.toString() || '',
      multiplier: item.multiplier?.toString() || '',
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.day_type) { setToast({ message: 'Tipe hari wajib diisi!', type: 'error' }); return; }
    if (!form.hour_start) { setToast({ message: 'Jam mulai wajib diisi!', type: 'error' }); return; }
    if (!form.hour_end) { setToast({ message: 'Jam selesai wajib diisi!', type: 'error' }); return; }
    if (!form.multiplier) { setToast({ message: 'Multiplier wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      const payload: any = {
        day_type: form.day_type,
        hour_start: parseInt(form.hour_start),
        hour_end: parseInt(form.hour_end),
        multiplier: parseFloat(form.multiplier),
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
    } finally { setSaving(false); }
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
    !search ||
    (item.day_type || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><Clock size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Tarif Lembur</div>
          <div className="erp-topbar-sub">Kelola data tarif lembur berdasarkan tipe hari</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari tipe hari..."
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
            <div className="erp-empty"><Clock size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Tarif Lembur</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Tipe Hari</th>
                  <th style={{ textAlign: 'right' }}>Jam Mulai</th>
                  <th style={{ textAlign: 'right' }}>Jam Selesai</th>
                  <th style={{ textAlign: 'right' }}>Multiplier</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  const dc = dayTypeColorMap[item.day_type] || dayTypeColorMap.WORKDAY;
                  return (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>
                        <span style={{
                          display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                          background: dc.bg, color: dc.text,
                        }}>{dc.label}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>{item.hour_start ?? '—'}</td>
                      <td style={{ textAlign: 'right' }}>{item.hour_end ?? '—'}</td>
                      <td style={{ textAlign: 'right' }}>{item.multiplier != null ? `${item.multiplier}x` : '—'}</td>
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} tarif lembur terdaftar</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Tarif Lembur</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-field" style={{ marginTop: 16 }}>
                <label className="erp-label">Tipe Hari <span style={{ color: '#ef4444' }}>*</span></label>
                <select className="erp-input" value={form.day_type} onChange={e => setForm({ ...form, day_type: e.target.value })}>
                  {dayTypeOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Jam Mulai <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" type="number" value={form.hour_start} onChange={e => setForm({ ...form, hour_start: e.target.value })} placeholder="Contoh: 8" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Jam Selesai <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" type="number" value={form.hour_end} onChange={e => setForm({ ...form, hour_end: e.target.value })} placeholder="Contoh: 10" />
              </div>
              <div className="erp-field" style={{ marginBottom: 16 }}>
                <label className="erp-label">Multiplier <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" type="number" step="0.1" value={form.multiplier} onChange={e => setForm({ ...form, multiplier: e.target.value })} placeholder="Contoh: 1.5" />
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

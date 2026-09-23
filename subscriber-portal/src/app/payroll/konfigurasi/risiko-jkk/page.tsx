'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, AlertTriangle, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function RisikoJKKPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ risk_level: 'LOW', rate: '', description: '', is_active: true });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const { canCreate, canUpdate, canDelete } = usePerm('/payroll/konfigurasi/risiko-jkk');

  const endpoint = '/payroll/jkk-risk-class';

  const riskLevelOptions = [
    { value: 'VERY_LOW', label: 'Sangat Rendah' },
    { value: 'LOW', label: 'Rendah' },
    { value: 'MEDIUM', label: 'Sedang' },
    { value: 'HIGH', label: 'Tinggi' },
    { value: 'VERY_HIGH', label: 'Sangat Tinggi' },
  ];

  const riskLevelColorMap: Record<string, { bg: string; text: string; label: string }> = {
    VERY_LOW: { bg: '#dbeafe', text: '#1e40af', label: 'Sangat Rendah' },
    LOW: { bg: '#dcfce7', text: '#166534', label: 'Rendah' },
    MEDIUM: { bg: '#fef3c7', text: '#92400e', label: 'Sedang' },
    HIGH: { bg: '#fed7aa', text: '#9a3412', label: 'Tinggi' },
    VERY_HIGH: { bg: '#fecaca', text: '#991b1b', label: 'Sangat Tinggi' },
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
    setForm({ risk_level: 'LOW', rate: '', description: '', is_active: true });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      risk_level: item.risk_level || 'LOW',
      rate: item.rate?.toString() || '',
      description: item.description || '',
      is_active: item.is_active ?? true,
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.risk_level) { setToast({ message: 'Level risiko wajib diisi!', type: 'error' }); return; }
    if (!form.rate) { setToast({ message: 'Tarif wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      const payload: any = {
        risk_level: form.risk_level,
        rate: parseFloat(form.rate),
        description: form.description,
        is_active: form.is_active,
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
    (item.risk_level || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.description || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><AlertTriangle size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Risiko JKK (Jaminan Kecelakaan Kerja)</div>
          <div className="erp-topbar-sub">Kelola data level risiko dan tarif JKK</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari risiko..."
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
            <div className="erp-empty"><AlertTriangle size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Risiko JKK</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Level Risiko</th>
                  <th style={{ textAlign: 'right' }}>Tarif</th>
                  <th>Keterangan</th>
                  <th>Status</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  const rc = riskLevelColorMap[item.risk_level] || riskLevelColorMap.LOW;
                  return (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>
                        <span style={{
                          display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                          background: rc.bg, color: rc.text,
                        }}>{rc.label}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>{item.rate != null ? `${(item.rate * 100).toFixed(2)}%` : '—'}</td>
                      <td>{item.description || '—'}</td>
                      <td>
                        <span style={{
                          display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                          background: item.is_active ? '#dcfce7' : '#fecaca', color: item.is_active ? '#166534' : '#991b1b',
                        }}>{item.is_active ? 'Aktif' : 'Nonaktif'}</span>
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} level risiko terdaftar</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Risiko JKK</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-field" style={{ marginTop: 16 }}>
                <label className="erp-label">Level Risiko <span style={{ color: '#ef4444' }}>*</span></label>
                <select className="erp-input" value={form.risk_level} onChange={e => setForm({ ...form, risk_level: e.target.value })}>
                  {riskLevelOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Tarif <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" type="number" step="0.01" value={form.rate} onChange={e => setForm({ ...form, rate: e.target.value })} placeholder="Contoh: 0.0024 untuk 0.24%" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Keterangan</label>
                <textarea className="erp-input" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Keterangan level risiko..." />
              </div>
              <div className="erp-field" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} id="is_active" />
                <label className="erp-label" htmlFor="is_active" style={{ margin: 0 }}>Aktif</label>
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

'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, AlertTriangle, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function KaryawanSuratPeringatanPage() {
  const [items, setItems] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ employee_id: '', warning_level: '', warning_date: '', reason: '', issued_by: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/karyawan/surat-peringatan');

  const endpoint = '/hrm/karyawan/surat-peringatan';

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

  const fetchEmployees = useCallback(async () => {
    try {
      const data = await apiRequest('/hrm/employees?limit=1000').catch(() => ({ items: [] }));
      setEmployees(data?.items || []);
    } catch (err: any) {}
  }, []);

  useEffect(() => { fetchData(); fetchEmployees(); }, [fetchData, fetchEmployees]);

  const openAdd = () => { setEditId(null); setForm({ employee_id: '', warning_level: '', warning_date: '', reason: '', issued_by: '', notes: '' }); setShowDrawer(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      employee_id: item.employee_id || '',
      warning_level: item.warning_level || '',
      warning_date: item.warning_date || '',
      reason: item.reason || '',
      issued_by: item.issued_by || '',
      notes: item.notes || ''
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.employee_id || !form.warning_level.trim() || !form.warning_date) {
      setToast({ message: 'Karyawan, tingkat peringatan, dan tanggal wajib diisi!', type: 'error' });
      return;
    }
    setSaving(true);
    try {
      const body: any = {
        employee_id: form.employee_id,
        warning_level: form.warning_level,
        warning_date: form.warning_date,
        reason: form.reason || null,
        issued_by: form.issued_by || null,
        notes: form.notes || null
      };
      const url = editId ? `${endpoint}/${editId}` : endpoint;
      await apiRequest(url, { method: editId ? 'PUT' : 'POST', body: JSON.stringify(body) });
      setToast({ message: 'Data berhasil disimpan!', type: 'success' });
      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menyimpan data', type: 'error' });
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin ingin menghapus surat peringatan ini?')) return;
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
    (item.warning_level || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.employee_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const getLevelBadge = (level: string) => {
    const colors: Record<string, string> = {
      '1': 'chip-info',
      '2': 'chip-warning',
      '3': 'chip-danger'
    };
    return <span className={`chip ${colors[level] || 'chip-info'}`}>{level ? `Level ${level}` : '—'}</span>;
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Surat Peringatan Karyawan</div>
          <div className="erp-topbar-sub">Kelola data surat peringatan karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari surat peringatan..."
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
            <div className="erp-empty"><AlertTriangle size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Surat Peringatan</p><p style={{ fontSize: 12, margin: 0 }}>Klik "Tambah" untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th style={{ minWidth: 200 }}>Nama Karyawan</th>
                  <th style={{ width: 100 }}>Level</th>
                  <th style={{ width: 120 }}>Tanggal</th>
                  <th style={{ minWidth: 200 }}>Alasan</th>
                  <th style={{ width: 150 }}>Dikeluarkan Oleh</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{item.employee_name || '—'}</td>
                    <td>{getLevelBadge(item.warning_level)}</td>
                    <td>{item.warning_date || '—'}</td>
                    <td>{item.reason || '—'}</td>
                    <td>{item.issued_by || '—'}</td>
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} surat peringatan terdaftar</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Surat Peringatan</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-form-row" style={{ marginTop: 16, marginBottom: 16 }}>
                <div className="erp-field">
                  <label className="erp-label">Karyawan <span style={{ color: '#ef4444' }}>*</span></label>
                  <select className="erp-select" value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })} disabled={!!editId}>
                    <option value="">Pilih karyawan...</option>
                    {employees.map((emp: any) => (
                      <option key={emp.id} value={emp.id}>{emp.name}</option>
                    ))}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Level Peringatan <span style={{ color: '#ef4444' }}>*</span></label>
                  <select className="erp-select" value={form.warning_level} onChange={e => setForm({ ...form, warning_level: e.target.value })}>
                    <option value="">Pilih level...</option>
                    <option value="1">Level 1 - Peringatan Ringan</option>
                    <option value="2">Level 2 - Peringatan Sedang</option>
                    <option value="3">Level 3 - Peringatan Berat</option>
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tanggal <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" type="date" value={form.warning_date} onChange={e => setForm({ ...form, warning_date: e.target.value })} />
                </div>
              </div>
              <div className="erp-form-row" style={{ marginBottom: 16 }}>
                <div className="erp-field">
                  <label className="erp-label">Dikeluarkan Oleh</label>
                  <input className="erp-input" value={form.issued_by} onChange={e => setForm({ ...form, issued_by: e.target.value })} placeholder="Nama HR/Atasan" />
                </div>
                <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                  <label className="erp-label">Alasan</label>
                  <textarea className="erp-textarea" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Alasan surat peringatan..." rows={2} />
                </div>
              </div>
              <div className="erp-field" style={{ marginBottom: 16 }}>
                <label className="erp-label">Keterangan</label>
                <textarea className="erp-textarea" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Keterangan tambahan..." rows={2} />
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
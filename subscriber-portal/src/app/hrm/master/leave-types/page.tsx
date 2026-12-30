'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, CalendarDays, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const GENDER_LABEL: Record<string, string> = { M: 'Laki-laki', F: 'Perempuan' };
const MARITAL_LABEL: Record<string, string> = { single: 'Belum menikah', married: 'Sudah menikah' };

const eligibleLabel = (item: any) =>
  [GENDER_LABEL[item.for_gender], MARITAL_LABEL[item.for_marital]].filter(Boolean).join(', ') || 'Semua karyawan';

export default function MasterLeaveTypesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    default_days: 0,
    is_paid: false,
    is_active: true,
    carry_forward: false,
    max_carry_forward_days: 0,
    for_gender: '',
    for_marital: '',
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const { canCreate, canUpdate, canDelete, canPrint } = usePerm('/hrm/master/leave-types');

  const endpoint = '/hrm/master/tipe-cuti';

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
    setForm({ name: '', description: '', default_days: 0, is_paid: false, is_active: true, carry_forward: false, max_carry_forward_days: 0, for_gender: '', for_marital: '' });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      name: item.name || '',
      description: item.description || '',
      default_days: item.default_days || 0,
      is_paid: item.is_paid ?? false,
      is_active: item.is_active ?? true,
      carry_forward: item.carry_forward ?? false,
      max_carry_forward_days: item.max_carry_forward_days || 0,
      for_gender: item.for_gender || '',
      for_marital: item.for_marital || '',
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setToast({ message: 'Nama tipe cuti wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      const payload = {
        ...(editId ? { id: editId } : {}),
        name: form.name,
        description: form.description,
        default_days: Number(form.default_days) || 0,
        is_paid: form.is_paid,
        is_active: form.is_active,
        carry_forward: form.carry_forward,
        max_carry_forward_days: form.carry_forward ? Number(form.max_carry_forward_days) || 0 : 0,
        for_gender: form.for_gender || null,
        for_marital: form.for_marital || null,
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
    if (!confirm('Yakin ingin menghapus tipe cuti ini?')) return;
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
    (item.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.description || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Master Tipe Cuti</div>
          <div className="erp-topbar-sub">Kelola data tipe cuti karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari tipe cuti..."
              style={{ paddingLeft: 32, width: 220 }} />
          </div>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah Tipe Cuti</button>}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><CalendarDays size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Tipe Cuti</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah Tipe Cuti&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama</th>
                  <th>Deskripsi</th>
                  <th>Berlaku Untuk</th>
                  <th style={{ textAlign: 'center' }}>Hari Default</th>
                  <th style={{ textAlign: 'center' }}>Dibayar</th>
                  <th style={{ textAlign: 'center' }}>Carry Forward</th>
                  <th style={{ textAlign: 'center' }}>Maks CF Hari</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{item.name || '—'}</td>
                    <td style={{ color: '#64748b', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.description || '—'}</td>
                    <td>{eligibleLabel(item)}</td>
                    <td style={{ textAlign: 'center' }}>{item.default_days ?? 0}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`chip ${item.is_paid ? 'chip-success' : 'chip-info'}`}>
                        {item.is_paid ? 'Dibayar' : 'Tidak'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`chip ${item.carry_forward ? 'chip-success' : 'chip-info'}`}>
                        {item.carry_forward ? 'Ya' : 'Tidak'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>{item.carry_forward ? (item.max_carry_forward_days ?? 0) : '—'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`chip ${item.is_active ? 'chip-success' : 'chip-info'}`}>
                        {item.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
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
              <div className="erp-form-row" style={{ marginTop: 16 }}>
                <div className="erp-field">
                  <label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Cuti Tahunan, Cuti Sakit" />
                </div>
              </div>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Deskripsi</label>
                  <textarea className="erp-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi tipe cuti..." rows={3} />
                </div>
              </div>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Hari Default</label>
                  <input className="erp-input" type="number" min={0} value={form.default_days} onChange={e => setForm({ ...form, default_days: Number(e.target.value) })} placeholder="0" />
                </div>
              </div>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label" htmlFor="for_gender">Berlaku untuk</label>
                  <select id="for_gender" className="erp-select" value={form.for_gender} onChange={e => setForm({ ...form, for_gender: e.target.value })}>
                    <option value="">Laki-laki dan perempuan</option>
                    {Object.entries(GENDER_LABEL).map(([value, label]) => <option key={value} value={value}>{label} saja</option>)}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label" htmlFor="for_marital">Status nikah</label>
                  <select id="for_marital" className="erp-select" value={form.for_marital} onChange={e => setForm({ ...form, for_marital: e.target.value })}>
                    <option value="">Semua status</option>
                    {Object.entries(MARITAL_LABEL).map(([value, label]) => <option key={value} value={value}>{label} saja</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-form-row" style={{ display: 'flex', gap: 24 }}>
                <div className="erp-field" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="checkbox" className="erp-checkbox" checked={form.is_paid} onChange={e => setForm({ ...form, is_paid: e.target.checked })} id="is_paid" />
                  <label className="erp-label" htmlFor="is_paid" style={{ margin: 0, cursor: 'pointer' }}>Dibayar</label>
                </div>
                <div className="erp-field" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="checkbox" className="erp-checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} id="is_active" />
                  <label className="erp-label" htmlFor="is_active" style={{ margin: 0, cursor: 'pointer' }}>Aktif</label>
                </div>
              </div>
              <div className="erp-form-row">
                <div className="erp-field" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="checkbox" className="erp-checkbox" checked={form.carry_forward} onChange={e => setForm({ ...form, carry_forward: e.target.checked, max_carry_forward_days: e.target.checked ? form.max_carry_forward_days : 0 })} id="carry_forward" />
                  <label className="erp-label" htmlFor="carry_forward" style={{ margin: 0, cursor: 'pointer' }}>Carry Forward</label>
                </div>
              </div>
              {form.carry_forward && (
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Maks Hari Carry Forward</label>
                    <input className="erp-input" type="number" min={0} value={form.max_carry_forward_days} onChange={e => setForm({ ...form, max_carry_forward_days: Number(e.target.value) })} placeholder="0" />
                  </div>
                </div>
              )}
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

'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { NO_PLACEMENT, PLACEMENT_LEVELS, placementFields, usePlacementLists, type PlacementValue } from '@/lib/placement';
import { useState, useEffect, useCallback } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import EmployeeSelect, { useEmployees } from '@/components/EmployeeSelect';
import { Plus, Edit2, Trash2, Search, Loader2, ArrowRightLeft, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function KaryawanMutasiPage() {
  const [items, setItems] = useState<any[]>([]);
  const { employees } = useEmployees();
  const [positions, setPositions] = useState<any[]>([]);
  const placementLists = usePlacementLists();
  const [place, setPlace] = useState(NO_PLACEMENT);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    employee_id: '', mutation_type: '', effective_date: '',
    new_position_id: '',
    reason: '', document_url: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/karyawan/mutasi');

  const endpoint = '/hrm/mutations';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint);
      setItems(data || []);
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal memuat data'), type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const load = (path: string, set: (rows: any[]) => void) =>
      apiRequest(path).then((rows: any) => set(Array.isArray(rows) ? rows : [])).catch(() => {});
    load('/hrm/org/positions', setPositions);
  }, [fetchData]);

  const openAdd = () => {
    setEditId(null);
    setPlace(NO_PLACEMENT);
    setForm({
      employee_id: '', mutation_type: '', effective_date: '',
      new_position_id: '',
      reason: '', document_url: ''
    });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setPlace(Object.fromEntries(PLACEMENT_LEVELS.map(level => [level, String(item[`new_id_${level}`] ?? '')])) as PlacementValue);
    setForm({
      employee_id: item.employee_id || '',
      mutation_type: item.mutation_type || '',
      effective_date: item.effective_date || '',
      new_position_id: item.new_position_id || '',
      reason: item.reason || '',
      document_url: item.document_url || ''
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.employee_id || !form.mutation_type.trim() || !form.effective_date) {
      setToast({ message: 'Karyawan, tipe mutasi, dan tanggal efektif wajib diisi!', type: 'error' });
      return;
    }
    setSaving(true);
    try {
      // Penempatan berpindah saat mutasi dibuat; edit hanya memperbaiki catatannya.
      const body: any = {
        mutation_type: form.mutation_type,
        effective_date: form.effective_date,
        reason: form.reason || '',
        document_url: form.document_url || null,
        ...(editId ? {} : {
          employee_id: form.employee_id,
          new_position_id: form.new_position_id || null,
          ...Object.fromEntries(PLACEMENT_LEVELS.map(level => [`new_id_${level}`, place[level] || null])),
        }),
      };
      const url = editId ? `${endpoint}/${editId}` : endpoint;
      await apiRequest(url, { method: editId ? 'PUT' : 'POST', body: JSON.stringify(body) });
      setToast({ message: 'Data berhasil disimpan!', type: 'success' });
      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal menyimpan data'), type: 'error' });
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus catatan mutasi ini? Penempatan karyawan tidak ikut dikembalikan.')) return;
    try {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal menghapus data'), type: 'error' });
    }
  };

  const filtered = items.filter((item: any) =>
    !search ||
    (item.mutation_type || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.employee_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'chip-warning',
      approved: 'chip-success',
      rejected: 'chip-danger'
    };
    return <span className={`chip ${colors[status || 'approved'] || 'chip-info'}`}>{status || 'approved'}</span>;
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Mutasi Karyawan</div>
          <div className="erp-topbar-sub">Kelola data mutasi karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari mutasi..."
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
            <div className="erp-empty"><ArrowRightLeft size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Mutasi</p><p style={{ fontSize: 12, margin: 0 }}>Klik "Tambah" untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th style={{ minWidth: 180 }}>Nama Karyawan</th>
                  <th style={{ minWidth: 120 }}>Tipe Mutasi</th>
                  <th style={{ width: 120 }}>Tgl Efektif</th>
                  <th style={{ minWidth: 150 }}>Posisi Baru</th>
                  <th>Alasan</th>
                  <th style={{ width: 100 }}>Status</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{item.employee_name || '—'}</td>
                    <td>{item.mutation_type || '—'}</td>
                    <td>{item.effective_date || '—'}</td>
                    <td>{item.new_position_title || '—'}</td>
                    <td>{item.reason || '—'}</td>
                    <td>{getStatusBadge(item.status)}</td>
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} mutasi terdaftar</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 800 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Mutasi</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-form-row" style={{ marginTop: 16, marginBottom: 16 }}>
                <div className="erp-field">
                  <label className="erp-label">Karyawan <span style={{ color: '#ef4444' }}>*</span></label>
                  {editId
                    ? <input className="erp-input" value={items.find(i => i.id === editId)?.employee_name || ''} disabled />
                    : <EmployeeSelect employees={employees} value={form.employee_id} onChange={id => setForm({ ...form, employee_id: id })} />}
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tipe Mutasi <span style={{ color: '#ef4444' }}>*</span></label>
                  <select className="erp-select" value={form.mutation_type} onChange={e => setForm({ ...form, mutation_type: e.target.value })}>
                    <option value="">Pilih tipe...</option>
                    <option value="HIRE">Hire (Rekrut)</option>
                    <option value="TRANSFER">Transfer</option>
                    <option value="PROMOTION">Promotion (Naik Jabatan)</option>
                    <option value="DEMOTION">Demotion (Turun Jabatan)</option>
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tgl Efektif <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" type="date" value={form.effective_date} onChange={e => setForm({ ...form, effective_date: e.target.value })} />
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Data Baru (Setelah Mutasi)</span>
                <div className="erp-form-row" style={{ marginTop: 8 }}>
                  <div className="erp-field">
                    <label className="erp-label">Posisi</label>
                    <select className="erp-select" value={form.new_position_id} disabled={!!editId} onChange={e => setForm({ ...form, new_position_id: e.target.value })}>
                      <option value="">Tidak berubah</option>
                      {positions.map((o: any) => <option key={o.id} value={o.id}>{o.title}</option>)}
                    </select>
                  </div>
                  {placementFields(placementLists, place).map(field => (
                    <div className="erp-field" key={field.level}>
                      <label className="erp-label">{field.label}</label>
                      <select className="erp-select" value={field.value} disabled={!!editId} onChange={e => setPlace(field.pick(e.target.value))}>
                        <option value="">Tidak berubah</option>
                        {field.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
              <div className="erp-field" style={{ marginBottom: 16 }}>
                <label className="erp-label">Alasan</label>
                <textarea className="erp-textarea" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Alasan mutasi..." rows={2} />
              </div>
              <div className="erp-field" style={{ marginBottom: 16 }}>
                <label className="erp-label">URL Dokumen</label>
                <input className="erp-input" value={form.document_url} onChange={e => setForm({ ...form, document_url: e.target.value })} placeholder="URL surat keputusan" />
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
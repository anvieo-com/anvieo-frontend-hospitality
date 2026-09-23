'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, ArrowRightLeft, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function KaryawanMutasiPage() {
  const [items, setItems] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    employee_id: '', mutation_type: '', effective_date: '',
    prev_position_id: '', new_position_id: '',
    prev_id_organisasi: '', new_id_organisasi: '',
    prev_id_wilayah: '', new_id_wilayah: '',
    prev_id_cabang: '', new_id_cabang: '',
    prev_id_gudang: '', new_id_gudang: '',
    reason: '', document_url: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/karyawan/mutasi');

  const endpoint = '/hrm/karyawan/mutasi';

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

  const openAdd = () => {
    setEditId(null);
    setForm({
      employee_id: '', mutation_type: '', effective_date: '',
      prev_position_id: '', new_position_id: '',
      prev_id_organisasi: '', new_id_organisasi: '',
      prev_id_wilayah: '', new_id_wilayah: '',
      prev_id_cabang: '', new_id_cabang: '',
      prev_id_gudang: '', new_id_gudang: '',
      reason: '', document_url: ''
    });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      employee_id: item.employee_id || '',
      mutation_type: item.mutation_type || '',
      effective_date: item.effective_date || '',
      prev_position_id: item.prev_position_id || '',
      new_position_id: item.new_position_id || '',
      prev_id_organisasi: item.prev_id_organisasi || '',
      new_id_organisasi: item.new_id_organisasi || '',
      prev_id_wilayah: item.prev_id_wilayah || '',
      new_id_wilayah: item.new_id_wilayah || '',
      prev_id_cabang: item.prev_id_cabang || '',
      new_id_cabang: item.new_id_cabang || '',
      prev_id_gudang: item.prev_id_gudang || '',
      new_id_gudang: item.new_id_gudang || '',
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
      const body: any = {
        employee_id: form.employee_id,
        mutation_type: form.mutation_type,
        effective_date: form.effective_date,
        prev_position_id: form.prev_position_id || null,
        new_position_id: form.new_position_id || null,
        prev_id_organisasi: form.prev_id_organisasi || null,
        new_id_organisasi: form.new_id_organisasi || null,
        prev_id_wilayah: form.prev_id_wilayah || null,
        new_id_wilayah: form.new_id_wilayah || null,
        prev_id_cabang: form.prev_id_cabang || null,
        new_id_cabang: form.new_id_cabang || null,
        prev_id_gudang: form.prev_id_gudang || null,
        new_id_gudang: form.new_id_gudang || null,
        reason: form.reason || null,
        document_url: form.document_url || null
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
    if (!confirm('Yakin ingin menghapus mutasi ini?')) return;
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
    (item.mutation_type || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.employee_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'chip-warning',
      approved: 'chip-success',
      rejected: 'chip-danger'
    };
    return <span className={`chip ${colors[status] || 'chip-info'}`}>{status || 'pending'}</span>;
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
                  <select className="erp-select" value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })} disabled={!!editId}>
                    <option value="">Pilih karyawan...</option>
                    {employees.map((emp: any) => (
                      <option key={emp.id} value={emp.id}>{emp.name}</option>
                    ))}
                  </select>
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
                    <input className="erp-input" value={form.new_position_id} onChange={e => setForm({ ...form, new_position_id: e.target.value })} placeholder="ID Posisi" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Organisasi</label>
                    <input className="erp-input" value={form.new_id_organisasi} onChange={e => setForm({ ...form, new_id_organisasi: e.target.value })} placeholder="ID Organisasi" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Wilayah</label>
                    <input className="erp-input" value={form.new_id_wilayah} onChange={e => setForm({ ...form, new_id_wilayah: e.target.value })} placeholder="ID Wilayah" />
                  </div>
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
'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, GraduationCap, Users, BarChart3, Play, CheckSquare } from 'lucide-react';
import { useEmployees } from '@/components/EmployeeSelect';

const TRAINING_TYPES = [
  { value: 'internal', label: 'Internal' },
  { value: 'external', label: 'External' },
  { value: 'online', label: 'Online' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'seminar', label: 'Seminar' },
  { value: 'conference', label: 'Conference' },
];
const STATUS_FLOW = ['planned', 'open_registration', 'ongoing', 'completed', 'cancelled'];
const fmt = (n: number | string | null | undefined) => n != null ? new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n)) : '-';

export default function TrainingPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/pengembangan/training');
  const { nameOf } = useEmployees();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [detailItem, setDetailItem] = useState<any>(null);
  const [statsItem, setStatsItem] = useState<any>(null);
  const [form, setForm] = useState({
    code: '', title: '', description: '', training_type: 'internal', category: '',
    competency_data_id: '', program_data_id: '', duration_hours: '', max_participants: '',
    cost_per_person: '', location: '', trainer_name: '', trainer_company: '',
    status: 'planned', is_active: true,
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page)); params.set('limit', '20');
      if (search) params.set('search', search);
      if (filterType) params.set('training_type', filterType);
      if (filterStatus) params.set('status', filterStatus);
      const res = await api.get(`/hcm/pengembangan/training?${params}`);
      setItems(res.data || []); setTotal(res.total || 0); setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, search, filterType, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => {
    setEditId(null);
    setForm({ code: '', title: '', description: '', training_type: 'internal', category: '', competency_data_id: '', program_data_id: '', duration_hours: '', max_participants: '', cost_per_person: '', location: '', trainer_name: '', trainer_company: '', status: 'planned', is_active: true });
    setShowModal(true);
  };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      code: item.code || '', title: item.title || '', description: item.description || '',
      training_type: item.training_type || 'internal', category: item.category || '',
      competency_data_id: item.competency_data_id || '', program_data_id: item.program_data_id || '',
      duration_hours: String(item.duration_hours || ''), max_participants: String(item.max_participants || ''),
      cost_per_person: String(item.cost_per_person || ''), location: item.location || '',
      trainer_name: item.trainer_name || '', trainer_company: item.trainer_company || '',
      status: item.status || 'planned', is_active: item.is_active ?? true,
    });
    setShowModal(true);
  };
  const viewDetail = async (id: string) => {
    try { const res = await api.get(`/hcm/pengembangan/training/${id}`); setDetailItem(res.data); setShowDetailModal(true); }
    catch (e: any) { notify(e?.message || 'Gagal memuat detail', false); }
  };
  const viewStats = async (id: string) => {
    try { const res = await api.get(`/hcm/pengembangan/training/${id}/stats`); setStatsItem(res.data); setShowStatsModal(true); }
    catch (e: any) { notify(e?.message || 'Gagal memuat stats', false); }
  };

  const handleSave = async () => {
    if (!form.code.trim() || !form.title.trim()) { notify('Kode dan Judul wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload: any = { ...form };
      if (payload.duration_hours) payload.duration_hours = parseFloat(payload.duration_hours);
      if (payload.max_participants) payload.max_participants = parseInt(payload.max_participants);
      if (payload.cost_per_person) payload.cost_per_person = parseFloat(payload.cost_per_person);
      if (!payload.competency_data_id) delete payload.competency_data_id;
      if (!payload.program_data_id) delete payload.program_data_id;
      if (editId) { await api.put(`/hcm/pengembangan/training/${editId}`, payload); }
      else { await api.post('/hcm/pengembangan/training', payload); }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowModal(false); fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      if (newStatus === 'completed') {
        await api.post(`/hcm/pengembangan/training/${id}/complete`);
      } else {
        await api.put(`/hcm/pengembangan/training/${id}`, { status: newStatus });
      }
      notify(`Status diubah ke ${newStatus}`); fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal mengubah status', false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus training ini?')) return;
    try { await api.delete(`/hcm/pengembangan/training/${id}`); notify('Berhasil dihapus'); fetchData(); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const statusColor: Record<string, { bg: string; color: string }> = {
    planned: { bg: '#f3f4f6', color: '#6b7280' },
    open_registration: { bg: '#dbeafe', color: '#2563eb' },
    ongoing: { bg: '#fef3c7', color: '#d97706' },
    completed: { bg: '#dcfce7', color: '#16a34a' },
    cancelled: { bg: '#fee2e2', color: '#dc2626' },
  };
  const typeLabel = (v: string) => TRAINING_TYPES.find(t => t.value === v)?.label || v;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Pelatihan</div>
          <div className="erp-topbar-sub">Kelola training dan pelatihan karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari kode/judul..." style={{ paddingLeft: 32, width: 180 }} />
          </div>
          <select className="erp-select" value={filterType} onChange={e => { setFilterType(e.target.value); setPage(1); }} style={{ width: 120 }}>
            <option value="">Semua Tipe</option>
            {TRAINING_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <select className="erp-select" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} style={{ width: 140 }}>
            <option value="">Semua Status</option>
            {STATUS_FLOW.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table erp-table-compact">
            <thead>
              <tr>
                <th style={{ width: 40 }}>No</th>
                <th style={{ width: 110 }}>Kode</th>
                <th>Judul</th>
                <th style={{ width: 90 }}>Tipe</th>
                <th style={{ width: 80 }}>Durasi</th>
                <th style={{ width: 80 }}>Peserta</th>
                <th style={{ width: 100 }}>Biaya/orang</th>
                <th style={{ textAlign: 'center', width: 120 }}>Status</th>
                <th style={{ width: 160, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <GraduationCap size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p>
                </td></tr>
              ) : items.map((item: any, idx: number) => {
                const sc = statusColor[item.status] || statusColor.planned;
                return (
                  <tr key={item.id}>
                    <td>{(page - 1) * 20 + idx + 1}</td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{item.title}</td>
                    <td style={{ fontSize: 11 }}>{typeLabel(item.training_type)}</td>
                    <td style={{ fontSize: 12 }}>{item.duration_hours ? `${fmt(item.duration_hours)} jam` : '-'}</td>
                    <td style={{ fontSize: 12 }}>{item.max_participants || '-'}</td>
                    <td style={{ fontSize: 12 }}>{item.cost_per_person ? `Rp ${fmt(item.cost_per_person)}` : '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: sc.bg, color: sc.color }}>{item.status?.replace('_', ' ')}</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button className="erp-btn-icon" onClick={() => viewDetail(item.id)} title="Detail"><Users size={13} color="#6366f1" /></button>
                        <button className="erp-btn-icon" onClick={() => viewStats(item.id)} title="Stats"><BarChart3 size={13} color="#d97706" /></button>
                        {canUpdate && item.status !== 'completed' && item.status !== 'cancelled' && (
                          <button className="erp-btn-icon" onClick={() => {
                            const idx = STATUS_FLOW.indexOf(item.status);
                            if (idx < STATUS_FLOW.length - 2) handleStatusChange(item.id, STATUS_FLOW[idx + 1]);
                          }} title="Next Status"><Play size={13} color="#16a34a" /></button>
                        )}
                        {canUpdate && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                        {canDelete && <button className="erp-btn-icon" onClick={() => handleDelete(item.id)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-faint)' }}>
            <span>{total} data</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="erp-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Prev</button>
              <span style={{ padding: '4px 8px' }}>Hal {page}/{totalPages}</span>
              <button className="erp-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Next</button>
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 650, maxHeight: '90vh', overflow: 'auto' }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Pelatihan</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Kode <span style={{ color: '#ef4444' }}>*</span></label><input className="erp-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="TRN-2026-0001" /></div>
                <div className="erp-field"><label className="erp-label">Judul <span style={{ color: '#ef4444' }}>*</span></label><input className="erp-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Judul pelatihan" /></div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Deskripsi</label><textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi..." /></div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Tipe</label><select className="erp-select" value={form.training_type} onChange={e => setForm({ ...form, training_type: e.target.value })}>{TRAINING_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
                <div className="erp-field"><label className="erp-label">Kategori</label><input className="erp-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Soft Skill, Technical, dll" /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Durasi (jam)</label><input className="erp-input" type="number" value={form.duration_hours} onChange={e => setForm({ ...form, duration_hours: e.target.value })} placeholder="8" /></div>
                <div className="erp-field"><label className="erp-label">Max Peserta</label><input className="erp-input" type="number" value={form.max_participants} onChange={e => setForm({ ...form, max_participants: e.target.value })} placeholder="30" /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Biaya/orang (Rp)</label><input className="erp-input" type="number" value={form.cost_per_person} onChange={e => setForm({ ...form, cost_per_person: e.target.value })} placeholder="500000" /></div>
                <div className="erp-field"><label className="erp-label">Lokasi</label><input className="erp-input" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Ruang training" /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Trainer</label><input className="erp-input" value={form.trainer_name} onChange={e => setForm({ ...form, trainer_name: e.target.value })} placeholder="Nama trainer" /></div>
                <div className="erp-field"><label className="erp-label">Perusahaan Trainer</label><input className="erp-input" value={form.trainer_company} onChange={e => setForm({ ...form, trainer_company: e.target.value })} placeholder="Nama perusahaan" /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Status</label><select className="erp-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STATUS_FLOW.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="erp-field" style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 4 }}><label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}><input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} /> Aktif</label></div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {showDetailModal && detailItem && (
        <div className="erp-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 700, maxHeight: '90vh', overflow: 'auto' }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail: {detailItem.title}</span>
              <button className="erp-btn-icon" onClick={() => setShowDetailModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div style={{ padding: 10, background: 'var(--bg-muted)', borderRadius: 8, fontSize: 12 }}><div style={{ color: 'var(--text-faint)', marginBottom: 4 }}>Kode</div><div style={{ fontWeight: 700, fontFamily: 'monospace' }}>{detailItem.code}</div></div>
                <div style={{ padding: 10, background: 'var(--bg-muted)', borderRadius: 8, fontSize: 12 }}><div style={{ color: 'var(--text-faint)', marginBottom: 4 }}>Tipe</div><div style={{ fontWeight: 600 }}>{typeLabel(detailItem.training_type)}</div></div>
                <div style={{ padding: 10, background: 'var(--bg-muted)', borderRadius: 8, fontSize: 12 }}><div style={{ color: 'var(--text-faint)', marginBottom: 4 }}>Status</div><div><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: (statusColor[detailItem.status] || statusColor.planned).bg, color: (statusColor[detailItem.status] || statusColor.planned).color }}>{detailItem.status?.replace('_', ' ')}</span></div></div>
              </div>
              {detailItem.schedules?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <h4 style={{ fontSize: 13, marginBottom: 8 }}>Jadwal ({detailItem.schedules.length})</h4>
                  {detailItem.schedules.map((s: any) => (
                    <div key={s.id} style={{ padding: 8, border: '1px solid var(--border)', borderRadius: 6, marginBottom: 4, fontSize: 12, display: 'flex', justifyContent: 'space-between' }}>
                      <span>{s.session_date}</span><span>{s.start_time || ''} - {s.end_time || ''}</span><span>{s.location || s.room || ''}</span>
                    </div>
                  ))}
                </div>
              )}
              {detailItem.materials?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <h4 style={{ fontSize: 13, marginBottom: 8 }}>Materi ({detailItem.materials.length})</h4>
                  {detailItem.materials.map((m: any) => (
                    <div key={m.id} style={{ padding: 8, border: '1px solid var(--border)', borderRadius: 6, marginBottom: 4, fontSize: 12 }}>
                      <strong>{m.material_name}</strong> <span style={{ color: 'var(--text-faint)' }}>({m.material_type})</span>
                    </div>
                  ))}
                </div>
              )}
              <h4 style={{ fontSize: 13, marginBottom: 8 }}>Peserta ({detailItem.enrollments?.length || 0})</h4>
              {detailItem.enrollments?.length > 0 ? (
                <table className="erp-table erp-table-compact">
                  <thead><tr><th>Employee</th><th>Status</th><th>Attendance</th><th>Pre Test</th><th>Post Test</th></tr></thead>
                  <tbody>{detailItem.enrollments.map((e: any) => (
                    <tr key={e.id}>
                      <td style={{ fontSize: 12 }}>{nameOf(e.employee_id)}</td>
                      <td style={{ fontSize: 11 }}>{e.status}</td>
                      <td style={{ fontSize: 12 }}>{e.attendance_pct ? `${e.attendance_pct}%` : '-'}</td>
                      <td style={{ fontSize: 12 }}>{e.pre_test_score ?? '-'}</td>
                      <td style={{ fontSize: 12 }}>{e.post_test_score ?? '-'}</td>
                    </tr>
                  ))}</tbody>
                </table>
              ) : <p style={{ fontSize: 12, color: 'var(--text-faint)' }}>Belum ada peserta</p>}
            </div>
            <div className="erp-modal-footer"><button className="erp-btn" onClick={() => setShowDetailModal(false)}>Tutup</button></div>
          </div>
        </div>
      )}

      {showStatsModal && statsItem && (
        <div className="erp-overlay" onClick={() => setShowStatsModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Statistik Training</span>
              <button className="erp-btn-icon" onClick={() => setShowStatsModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {[
                  { label: 'Total Peserta', value: statsItem.total_enrolled },
                  { label: 'Selesai', value: statsItem.completed },
                  { label: 'Dalam Proses', value: statsItem.in_progress },
                  { label: 'Completion Rate', value: `${statsItem.completion_rate}%` },
                  { label: 'Avg Pre Test', value: statsItem.avg_pre_test ?? '-' },
                  { label: 'Avg Post Test', value: statsItem.avg_post_test ?? '-' },
                  { label: 'Improvement', value: statsItem.improvement != null ? `+${statsItem.improvement}` : '-' },
                  { label: 'Avg Content Score', value: statsItem.avg_content_score ?? '-' },
                  { label: 'Avg Trainer Score', value: statsItem.avg_trainer_score ?? '-' },
                ].map((s, i) => (
                  <div key={i} style={{ padding: 10, background: 'var(--bg-muted)', borderRadius: 8, fontSize: 12 }}>
                    <div style={{ color: 'var(--text-faint)', marginBottom: 4 }}>{s.label}</div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{s.value}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="erp-modal-footer"><button className="erp-btn" onClick={() => setShowStatsModal(false)}>Tutup</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, Briefcase, Send, Pause, XCircle, BarChart3 } from 'lucide-react';

const STATUSES = [
  { value: 'draft', label: 'Draft', bg: '#f3f4f6', color: '#374151' },
  { value: 'open', label: 'Open', bg: '#dbeafe', color: '#2563eb' },
  { value: 'on_hold', label: 'On Hold', bg: '#fef3c7', color: '#d97706' },
  { value: 'closed', label: 'Closed', bg: '#fee2e2', color: '#dc2626' },
  { value: 'cancelled', label: 'Cancelled', bg: '#e5e7eb', color: '#6b7280' },
];
const PRIORITIES = [
  { value: 'low', label: 'Low', bg: '#f0fdf4', color: '#16a34a' },
  { value: 'normal', label: 'Normal', bg: '#dbeafe', color: '#2563eb' },
  { value: 'high', label: 'High', bg: '#fef3c7', color: '#d97706' },
  { value: 'urgent', label: 'Urgent', bg: '#fee2e2', color: '#dc2626' },
];
const EMP_TYPES = [
  { value: 'full_time', label: 'Full Time' },
  { value: 'part_time', label: 'Part Time' },
  { value: 'contract', label: 'Contract' },
  { value: 'intern', label: 'Intern' },
  { value: 'freelance', label: 'Freelance' },
];

export default function VacanciesPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/rekrutmen/vacancies');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [showStats, setShowStats] = useState<any>(null);
  const [form, setForm] = useState({
    title: '', code: '', description: '', requirements_text: '', employment_type: 'full_time',
    location: '', salary_min: '', salary_max: '', headcount: '1', priority: 'normal',
    status: 'draft', closing_date: '', job_title_id: '', department_id: '', hiring_manager_id: '',
  });
  const [requirements, setRequirements] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      if (filterStatus) params.set('status', filterStatus);
      const res = await api.get(`/hcm/rekrutmen/vacancies?${params}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, search, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => {
    setEditId(null);
    setForm({ title: '', code: '', description: '', requirements_text: '', employment_type: 'full_time', location: '', salary_min: '', salary_max: '', headcount: '1', priority: 'normal', status: 'draft', closing_date: '', job_title_id: '', department_id: '', hiring_manager_id: '' });
    setRequirements([]);
    setShowModal(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      title: item.title || '', code: item.code || '', description: item.description || '',
      requirements_text: item.requirements || '', employment_type: item.employment_type || 'full_time',
      location: item.location || '', salary_min: item.salary_min?.toString() || '',
      salary_max: item.salary_max?.toString() || '', headcount: item.headcount?.toString() || '1',
      priority: item.priority || 'normal', status: item.status || 'draft',
      closing_date: item.closing_date || '', job_title_id: item.job_title_id || '',
      department_id: item.department_id || '', hiring_manager_id: item.hiring_manager_id || '',
    });
    setRequirements((item.vacancy_requirements || []).map((r: any) => ({
      requirement_type: r.requirement_type || 'other', description: r.description || '',
      is_mandatory: r.is_mandatory ?? true, sequence: r.sequence || 0,
    })));
    setShowModal(true);
  };

  const addReq = () => setRequirements([...requirements, { requirement_type: 'skill', description: '', is_mandatory: true, sequence: requirements.length + 1 }]);
  const removeReq = (i: number) => setRequirements(requirements.filter((_, idx) => idx !== i));
  const updateReq = (i: number, f: string, v: any) => { const u = [...requirements]; u[i] = { ...u[i], [f]: v }; setRequirements(u); };

  const handleSave = async () => {
    if (!form.title.trim()) { notify('Judul wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload = { ...form, salary_min: form.salary_min ? parseFloat(form.salary_min) : null, salary_max: form.salary_max ? parseFloat(form.salary_max) : null, headcount: parseInt(form.headcount) || 1, job_title_id: form.job_title_id || null, department_id: form.department_id || null, hiring_manager_id: form.hiring_manager_id || null, closing_date: form.closing_date || null, requirements };
      if (editId) { await api.put(`/hcm/rekrutmen/vacancies/${editId}`, payload); }
      else { await api.post('/hcm/rekrutmen/vacancies', payload); }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowModal(false);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus lowongan "${name}"?`)) return;
    try { await api.delete(`/hcm/rekrutmen/vacancies/${id}`); notify('Berhasil dihapus'); fetchData(); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const handleAction = async (id: string, action: string) => {
    try { await api.post(`/hcm/rekrutmen/vacancies/${id}/${action}`); notify(`Berhasil ${action}`); fetchData(); }
    catch (e: any) { notify(e?.message || `Gagal ${action}`, false); }
  };

  const showStatsModal = async (id: string) => {
    try { const res = await api.get(`/hcm/rekrutmen/vacancies/${id}/stats`); setShowStats(res.data); }
    catch { setShowStats(null); }
  };

  const statusObj = (v: string) => STATUSES.find(s => s.value === v) || STATUSES[0];
  const prioObj = (v: string) => PRIORITIES.find(p => p.value === v) || PRIORITIES[1];
  const fmt = (n: any) => n ? new Intl.NumberFormat('id-ID').format(Number(n)) : '-';

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Lowongan Kerja</div>
          <div className="erp-topbar-sub">Kelola lowongan dan posting pekerjaan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari kode/judul..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
          <select className="erp-select" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} style={{ width: 120 }}>
            <option value="">Semua Status</option>
            {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table erp-table-compact">
            <thead>
              <tr>
                <th style={{ width: 50 }}>No</th>
                <th style={{ width: 120 }}>Kode</th>
                <th>Judul</th>
                <th style={{ width: 100 }}>Tipe</th>
                <th style={{ width: 100 }}>Prioritas</th>
                <th style={{ width: 80 }}>Kuota</th>
                <th style={{ textAlign: 'center', width: 80 }}>Status</th>
                <th style={{ width: 140, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><Briefcase size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p></td></tr>
              ) : items.map((item: any, idx: number) => {
                const st = statusObj(item.status);
                const pr = prioObj(item.priority);
                return (
                  <tr key={item.id}>
                    <td>{(page - 1) * 20 + idx + 1}</td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</td>
                    <td style={{ fontWeight: 600 }}>{item.title}</td>
                    <td style={{ fontSize: 11 }}>{EMP_TYPES.find(e => e.value === item.employment_type)?.label || item.employment_type || '-'}</td>
                    <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: pr.bg, color: pr.color }}>{pr.label}</span></td>
                    <td style={{ textAlign: 'center' }}>{item.headcount || 1}</td>
                    <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: st.bg, color: st.color }}>{st.label}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                        <button className="erp-btn-icon" onClick={() => showStatsModal(item.id)} title="Stats"><BarChart3 size={13} color="#8b5cf6" /></button>
                        {item.status === 'draft' && <button className="erp-btn-icon" onClick={() => handleAction(item.id, 'publish')} title="Publish"><Send size={13} color="#16a34a" /></button>}
                        {item.status === 'open' && <button className="erp-btn-icon" onClick={() => handleAction(item.id, 'hold')} title="Hold"><Pause size={13} color="#d97706" /></button>}
                        {item.status === 'open' && <button className="erp-btn-icon" onClick={() => handleAction(item.id, 'close')} title="Close"><XCircle size={13} color="#dc2626" /></button>}
                        {canUpdate && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                        {canDelete && <button className="erp-btn-icon" onClick={() => handleDelete(item.id, item.title)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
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
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 720, maxHeight: '90vh', overflow: 'auto' }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Lowongan</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Judul <span style={{ color: '#ef4444' }}>*</span></label><input className="erp-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Nama posisi" /></div>
                <div className="erp-field"><label className="erp-label">Kode (auto)</label><input className="erp-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="VAC-2026-0001" /></div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Deskripsi</label><textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi pekerjaan..." /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Persyaratan Umum</label><textarea className="erp-textarea" rows={2} value={form.requirements_text} onChange={e => setForm({ ...form, requirements_text: e.target.value })} placeholder="Persyaratan umum..." /></div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Tipe Kerja</label><select className="erp-select" value={form.employment_type} onChange={e => setForm({ ...form, employment_type: e.target.value })}>{EMP_TYPES.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}</select></div>
                <div className="erp-field"><label className="erp-label">Lokasi</label><input className="erp-input" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Jakarta" /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Gaji Min</label><input className="erp-input" type="number" value={form.salary_min} onChange={e => setForm({ ...form, salary_min: e.target.value })} placeholder="0" /></div>
                <div className="erp-field"><label className="erp-label">Gaji Max</label><input className="erp-input" type="number" value={form.salary_max} onChange={e => setForm({ ...form, salary_max: e.target.value })} placeholder="0" /></div>
                <div className="erp-field"><label className="erp-label">Kuota</label><input className="erp-input" type="number" value={form.headcount} onChange={e => setForm({ ...form, headcount: e.target.value })} placeholder="1" /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Prioritas</label><select className="erp-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>{PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}</select></div>
                <div className="erp-field"><label className="erp-label">Status</label><select className="erp-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
                <div className="erp-field"><label className="erp-label">Tanggal Tutup</label><input className="erp-input" type="date" value={form.closing_date} onChange={e => setForm({ ...form, closing_date: e.target.value })} /></div>
              </div>

              <div style={{ marginTop: 20, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <label className="erp-label" style={{ margin: 0, fontWeight: 700 }}>Persyaratan Detail</label>
                  <button className="erp-btn" onClick={addReq} style={{ fontSize: 11, padding: '4px 10px' }}><Plus size={12} /> Tambah</button>
                </div>
                {requirements.length === 0 ? <div style={{ textAlign: 'center', padding: 16, color: 'var(--text-faint)', fontSize: 12 }}>Belum ada persyaratan</div> : requirements.map((r, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8, padding: 8, background: 'var(--surface-hover, #f8fafc)', borderRadius: 6 }}>
                    <select className="erp-select" value={r.requirement_type} onChange={e => updateReq(i, 'requirement_type', e.target.value)} style={{ width: 120, fontSize: 11 }}>
                      <option value="education">Pendidikan</option><option value="experience">Pengalaman</option><option value="skill">Skill</option><option value="certification">Sertifikasi</option><option value="other">Lainnya</option>
                    </select>
                    <input className="erp-input" value={r.description} onChange={e => updateReq(i, 'description', e.target.value)} placeholder="Deskripsi..." style={{ flex: 1, fontSize: 11 }} />
                    <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, whiteSpace: 'nowrap' }}><input type="checkbox" checked={r.is_mandatory} onChange={e => updateReq(i, 'is_mandatory', e.target.checked)} /> Wajib</label>
                    <button className="erp-btn-icon" onClick={() => removeReq(i)}><Trash2 size={13} color="#ef4444" /></button>
                  </div>
                ))}
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {showStats && (
        <div className="erp-overlay" onClick={() => setShowStats(null)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="erp-modal-header"><span className="erp-modal-title">Statistik Pelamar</span><button className="erp-btn-icon" onClick={() => setShowStats(null)}><X size={16} /></button></div>
            <div className="erp-modal-body">
              <div style={{ textAlign: 'center', marginBottom: 16, fontSize: 24, fontWeight: 700, color: '#2563eb' }}>{showStats.total_applicants || 0} Pelamar</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {Object.entries(showStats.by_stage || {}).map(([stage, count]) => (
                  <div key={stage} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--surface-hover, #f8fafc)', borderRadius: 6, fontSize: 12 }}>
                    <span style={{ textTransform: 'capitalize' }}>{stage.replace(/_/g, ' ')}</span>
                    <span style={{ fontWeight: 700 }}>{count as number}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

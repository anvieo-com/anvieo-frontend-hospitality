'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, Users, FileText } from 'lucide-react';

const SOURCES = [
  { value: 'website', label: 'Website' }, { value: 'job_portal', label: 'Job Portal' },
  { value: 'referral', label: 'Referral' }, { value: 'walk_in', label: 'Walk In' },
  { value: 'social_media', label: 'Social Media' }, { value: 'recruitment_agency', label: 'Agency' },
];
const STAGES = ['applied', 'screening', 'interview', 'technical_test', 'hr_interview', 'offering', 'onboarding', 'hired'];
const STATUSES = [
  { value: 'active', label: 'Aktif', bg: '#dcfce7', color: '#16a34a' },
  { value: 'withdrawn', label: 'Withdrawn', bg: '#fef3c7', color: '#d97706' },
  { value: 'rejected', label: 'Ditolak', bg: '#fee2e2', color: '#dc2626' },
  { value: 'hired', label: 'Diterima', bg: '#dbeafe', color: '#2563eb' },
];

export default function ApplicantsPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/rekrutmen/applicants');
  const [items, setItems] = useState<any[]>([]);
  const [vacancies, setVacancies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterVacancy, setFilterVacancy] = useState('');
  const [filterStage, setFilterStage] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ vacancy_id: '', full_name: '', email: '', phone: '', resume_url: '', cover_letter: '', source: 'website', rating: '', notes: '', status: 'active' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchVacancies = useCallback(async () => {
    try { const res = await api.get('/hcm/rekrutmen/vacancies?limit=100'); setVacancies(res.data || []); } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page)); params.set('limit', '20');
      if (search) params.set('search', search);
      if (filterVacancy) params.set('vacancy_id', filterVacancy);
      if (filterStage) params.set('stage', filterStage);
      const res = await api.get(`/hcm/rekrutmen/applicants?${params}`);
      setItems(res.data || []); setTotal(res.total || 0); setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, search, filterVacancy, filterStage]);

  useEffect(() => { fetchVacancies(); }, [fetchVacancies]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => { setEditId(null); setForm({ vacancy_id: '', full_name: '', email: '', phone: '', resume_url: '', cover_letter: '', source: 'website', rating: '', notes: '', status: 'active' }); setShowModal(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({ vacancy_id: item.vacancy_id || '', full_name: item.full_name || '', email: item.email || '', phone: item.phone || '', resume_url: item.resume_url || '', cover_letter: item.cover_letter || '', source: item.source || 'website', rating: item.rating?.toString() || '', notes: item.notes || '', status: item.status || 'active' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.full_name.trim() || !form.email.trim()) { notify('Nama dan Email wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload = { ...form, rating: form.rating ? parseFloat(form.rating) : null, vacancy_id: form.vacancy_id || null };
      if (editId) { await api.put(`/hcm/rekrutmen/applicants/${editId}`, payload); }
      else { await api.post('/hcm/rekrutmen/applicants', payload); }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan'); setShowModal(false); fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus pelamar "${name}"?`)) return;
    try { await api.delete(`/hcm/rekrutmen/applicants/${id}`); notify('Berhasil dihapus'); fetchData(); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const stageLabel = (s: string) => s?.replace(/_/g, ' ') || '-';
  const statusObj = (v: string) => STATUSES.find(s => s.value === v) || STATUSES[0];
  const vacancyName = (id: string) => vacancies.find(v => v.id === id)?.title || '-';

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div><div className="erp-topbar-title">Pelamar</div><div className="erp-topbar-sub">Kelola data pelamar kerja</div></div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}><Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} /><input className="erp-input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari nama/email..." style={{ paddingLeft: 32, width: 180 }} /></div>
          <select className="erp-select" value={filterVacancy} onChange={e => { setFilterVacancy(e.target.value); setPage(1); }} style={{ width: 150 }}><option value="">Semua Lowongan</option>{vacancies.map(v => <option key={v.id} value={v.id}>{v.title}</option>)}</select>
          <select className="erp-select" value={filterStage} onChange={e => { setFilterStage(e.target.value); setPage(1); }} style={{ width: 120 }}><option value="">Semua Stage</option>{STAGES.map(s => <option key={s} value={s}>{stageLabel(s)}</option>)}</select>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table erp-table-compact">
            <thead><tr><th style={{ width: 50 }}>No</th><th>Nama</th><th>Email</th><th style={{ width: 140 }}>Lowongan</th><th style={{ width: 110 }}>Stage</th><th style={{ width: 80 }}>Sumber</th><th style={{ textAlign: 'center', width: 80 }}>Status</th><th style={{ width: 100, textAlign: 'right' }}>Aksi</th></tr></thead>
            <tbody>
              {items.length === 0 ? <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><Users size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p></td></tr> : items.map((item: any, idx: number) => {
                const st = statusObj(item.status);
                return (
                  <tr key={item.id}>
                    <td>{(page - 1) * 20 + idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{item.full_name}</td>
                    <td style={{ fontSize: 12 }}>{item.email}</td>
                    <td style={{ fontSize: 11 }}>{item.vacancy?.title || vacancyName(item.vacancy_id)}</td>
                    <td><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: '#dbeafe', color: '#2563eb', textTransform: 'capitalize' }}>{stageLabel(item.current_stage)}</span></td>
                    <td style={{ fontSize: 11 }}>{item.source?.replace(/_/g, ' ') || '-'}</td>
                    <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: st.bg, color: st.color }}>{st.label}</span></td>
                    <td style={{ textAlign: 'right' }}><div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                      {canUpdate && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                      {canDelete && <button className="erp-btn-icon" onClick={() => handleDelete(item.id, item.full_name)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-faint)' }}>
            <span>{total} data</span>
            <div style={{ display: 'flex', gap: 6 }}><button className="erp-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Prev</button><span style={{ padding: '4px 8px' }}>Hal {page}/{totalPages}</span><button className="erp-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Next</button></div>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 600, maxHeight: '90vh', overflow: 'auto' }}>
            <div className="erp-modal-header"><span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Pelamar</span><button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button></div>
            <div className="erp-modal-body">
              <div className="erp-field" style={{ marginBottom: 12 }}><label className="erp-label">Lowongan <span style={{ color: '#ef4444' }}>*</span></label><select className="erp-select" value={form.vacancy_id} onChange={e => setForm({ ...form, vacancy_id: e.target.value })}><option value="">-- Pilih --</option>{vacancies.map(v => <option key={v.id} value={v.id}>{v.code} - {v.title}</option>)}</select></div>
              <div className="erp-form-row"><div className="erp-field"><label className="erp-label">Nama Lengkap <span style={{ color: '#ef4444' }}>*</span></label><input className="erp-input" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="Nama pelamar" /></div><div className="erp-field"><label className="erp-label">Email <span style={{ color: '#ef4444' }}>*</span></label><input className="erp-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" /></div></div>
              <div className="erp-form-row" style={{ marginTop: 12 }}><div className="erp-field"><label className="erp-label">Telepon</label><input className="erp-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="08xxx" /></div><div className="erp-field"><label className="erp-label">Sumber</label><select className="erp-select" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })}>{SOURCES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Resume URL</label><input className="erp-input" value={form.resume_url} onChange={e => setForm({ ...form, resume_url: e.target.value })} placeholder="https://..." /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Cover Letter</label><textarea className="erp-textarea" rows={2} value={form.cover_letter} onChange={e => setForm({ ...form, cover_letter: e.target.value })} placeholder="Surat lamaran..." /></div>
              <div className="erp-form-row" style={{ marginTop: 12 }}><div className="erp-field"><label className="erp-label">Rating (1-5)</label><input className="erp-input" type="number" min="1" max="5" step="0.5" value={form.rating} onChange={e => setForm({ ...form, rating: e.target.value })} placeholder="0" /></div><div className="erp-field"><label className="erp-label">Status</label><select className="erp-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Catatan</label><textarea className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Catatan..." /></div>
            </div>
            <div className="erp-modal-footer"><button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button><button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

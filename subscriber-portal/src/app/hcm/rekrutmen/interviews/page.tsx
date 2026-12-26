'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import EmployeeSelect, { useEmployees } from '@/components/EmployeeSelect';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, Calendar, CheckCircle2, XCircle, Clock } from 'lucide-react';

const TYPES = [
  { value: 'phone_screen', label: 'Phone Screen' }, { value: 'technical', label: 'Technical' },
  { value: 'hr', label: 'HR' }, { value: 'panel', label: 'Panel' },
  { value: 'final', label: 'Final' }, { value: 'group', label: 'Group' },
];
const STATUSES = [
  { value: 'scheduled', label: 'Terjadwal', bg: '#dbeafe', color: '#2563eb' },
  { value: 'in_progress', label: 'Berlangsung', bg: '#fef3c7', color: '#d97706' },
  { value: 'completed', label: 'Selesai', bg: '#dcfce7', color: '#16a34a' },
  { value: 'cancelled', label: 'Batal', bg: '#fee2e2', color: '#dc2626' },
  { value: 'no_show', label: 'No Show', bg: '#e5e7eb', color: '#6b7280' },
];

export default function InterviewsPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/rekrutmen/interviews');
  const { employees } = useEmployees();
  const [items, setItems] = useState<any[]>([]);
  const [todayItems, setTodayItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'list' | 'today'>('list');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ pipeline_id: '', interview_type: 'technical', scheduled_date: '', start_time: '', end_time: '', location: '', meeting_link: '', notes: '', status: 'scheduled' });
  const [participants, setParticipants] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page)); params.set('limit', '20');
      if (search) params.set('search', search);
      const res = await api.get(`/hcm/rekrutmen/interviews?${params}`);
      setItems(res.data || []); setTotal(res.total || 0); setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, search]);

  const fetchToday = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get('/hcm/rekrutmen/interviews/today'); setTodayItems(res.data || []); }
    catch { } finally { setLoading(false); }
  }, []);

  useEffect(() => { if (view === 'list') fetchData(); else fetchToday(); }, [view, fetchData, fetchToday]);

  const openAdd = () => { setEditId(null); setForm({ pipeline_id: '', interview_type: 'technical', scheduled_date: '', start_time: '', end_time: '', location: '', meeting_link: '', notes: '', status: 'scheduled' }); setParticipants([]); setShowModal(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({ pipeline_id: item.pipeline_id || '', interview_type: item.interview_type || 'technical', scheduled_date: item.scheduled_date || '', start_time: item.start_time || '', end_time: item.end_time || '', location: item.location || '', meeting_link: item.meeting_link || '', notes: item.notes || '', status: item.status || 'scheduled' });
    setParticipants((item.participants || []).map((p: any) => ({ employee_id: p.employee_id, role: p.role || 'interviewer', feedback: p.feedback || '', score: p.score?.toString() || '', status: p.status || 'confirmed' })));
    setShowModal(true);
  };

  const addParticipant = () => setParticipants([...participants, { employee_id: '', role: 'interviewer', feedback: '', score: '', status: 'confirmed' }]);
  const removeParticipant = (i: number) => setParticipants(participants.filter((_, idx) => idx !== i));
  const updateParticipant = (i: number, f: string, v: any) => { const u = [...participants]; u[i] = { ...u[i], [f]: v }; setParticipants(u); };

  const handleSave = async () => {
    if (!form.pipeline_id || !form.scheduled_date) { notify('Pipeline dan tanggal wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload = { ...form, participants: participants.filter(p => p.employee_id) };
      if (editId) { await api.put(`/hcm/rekrutmen/interviews/${editId}`, payload); }
      else { await api.post('/hcm/rekrutmen/interviews', payload); }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan'); setShowModal(false); view === 'list' ? fetchData() : fetchToday();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus jadwal wawancara?')) return;
    try { await api.delete(`/hcm/rekrutmen/interviews/${id}`); notify('Berhasil dihapus'); view === 'list' ? fetchData() : fetchToday(); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const handleAction = async (id: string, action: string) => {
    try { await api.post(`/hcm/rekrutmen/interviews/${id}/${action}`); notify(`Berhasil ${action}`); view === 'list' ? fetchData() : fetchToday(); }
    catch (e: any) { notify(e?.message || `Gagal ${action}`, false); }
  };

  const statusObj = (v: string) => STATUSES.find(s => s.value === v) || STATUSES[0];
  const typeLabel = (v: string) => TYPES.find(t => t.value === v)?.label || v;

  const renderTable = (data: any[]) => (
    <table className="erp-table erp-table-compact">
      <thead><tr><th style={{ width: 50 }}>No</th><th style={{ width: 120 }}>Tanggal</th><th style={{ width: 100 }}>Waktu</th><th>Kandidat</th><th style={{ width: 110 }}>Tipe</th><th>Lokasi</th><th style={{ textAlign: 'center', width: 80 }}>Status</th><th style={{ width: 120, textAlign: 'right' }}>Aksi</th></tr></thead>
      <tbody>
        {data.length === 0 ? <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><Calendar size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Tidak ada jadwal</p></td></tr> : data.map((item: any, idx: number) => {
          const st = statusObj(item.status);
          return (
            <tr key={item.id}>
              <td>{idx + 1}</td>
              <td style={{ fontSize: 12 }}>{item.scheduled_date ? new Date(item.scheduled_date).toLocaleDateString('id-ID') : '-'}</td>
              <td style={{ fontSize: 12 }}>{item.start_time || '-'} {item.end_time ? `- ${item.end_time}` : ''}</td>
              <td style={{ fontWeight: 600, fontSize: 12 }}>{item.pipeline?.applicant?.full_name || '-'}</td>
              <td style={{ fontSize: 11 }}>{typeLabel(item.interview_type)}</td>
              <td style={{ fontSize: 11, maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.location || (item.meeting_link ? 'Online' : '-')}</td>
              <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: st.bg, color: st.color }}>{st.label}</span></td>
              <td style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                  {item.status === 'scheduled' && <button className="erp-btn-icon" onClick={() => handleAction(item.id, 'complete')} title="Selesai"><CheckCircle2 size={13} color="#16a34a" /></button>}
                  {item.status === 'scheduled' && <button className="erp-btn-icon" onClick={() => handleAction(item.id, 'cancel')} title="Batal"><XCircle size={13} color="#dc2626" /></button>}
                  {canUpdate && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                  {canDelete && <button className="erp-btn-icon" onClick={() => handleDelete(item.id)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div><div className="erp-topbar-title">Jadwal Wawancara</div><div className="erp-topbar-sub">Kelola jadwal interview kandidat</div></div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 4, background: 'var(--surface-hover, #f1f5f9)', borderRadius: 6, padding: 2 }}>
            <button className={`erp-btn`} onClick={() => setView('list')} style={{ fontSize: 11, padding: '4px 12px', background: view === 'list' ? 'var(--surface, #fff)' : 'transparent', fontWeight: view === 'list' ? 700 : 400, boxShadow: view === 'list' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none' }}>Semua</button>
            <button className={`erp-btn`} onClick={() => setView('today')} style={{ fontSize: 11, padding: '4px 12px', background: view === 'today' ? 'var(--surface, #fff)' : 'transparent', fontWeight: view === 'today' ? 700 : 400, boxShadow: view === 'today' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none' }}><Clock size={12} /> Hari Ini</button>
          </div>
          {view === 'list' && <div style={{ position: 'relative' }}><Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} /><input className="erp-input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari..." style={{ paddingLeft: 32, width: 160 }} /></div>}
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          {view === 'today' ? renderTable(todayItems) : renderTable(items)}
          {view === 'list' && (
            <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-faint)' }}>
              <span>{total} data</span>
              <div style={{ display: 'flex', gap: 6 }}><button className="erp-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Prev</button><span style={{ padding: '4px 8px' }}>Hal {page}/{totalPages}</span><button className="erp-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Next</button></div>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 600, maxHeight: '90vh', overflow: 'auto' }}>
            <div className="erp-modal-header"><span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Jadwal Wawancara</span><button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button></div>
            <div className="erp-modal-body">
              <div className="erp-field" style={{ marginBottom: 12 }}><label className="erp-label">Pipeline ID <span style={{ color: '#ef4444' }}>*</span></label><input className="erp-input" value={form.pipeline_id} onChange={e => setForm({ ...form, pipeline_id: e.target.value })} placeholder="UUID pipeline" /></div>
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Tipe</label><select className="erp-select" value={form.interview_type} onChange={e => setForm({ ...form, interview_type: e.target.value })}>{TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
                <div className="erp-field"><label className="erp-label">Tanggal <span style={{ color: '#ef4444' }}>*</span></label><input className="erp-input" type="date" value={form.scheduled_date} onChange={e => setForm({ ...form, scheduled_date: e.target.value })} /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Jam Mulai</label><input className="erp-input" type="time" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} /></div>
                <div className="erp-field"><label className="erp-label">Jam Selesai</label><input className="erp-input" type="time" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Lokasi</label><input className="erp-input" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Ruang meeting / Online" /></div>
                <div className="erp-field"><label className="erp-label">Link Meeting</label><input className="erp-input" value={form.meeting_link} onChange={e => setForm({ ...form, meeting_link: e.target.value })} placeholder="https://meet.google.com/..." /></div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Catatan</label><textarea className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Catatan..." /></div>

              <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label className="erp-label" style={{ margin: 0, fontWeight: 700 }}>Peserta</label>
                  <button className="erp-btn" onClick={addParticipant} style={{ fontSize: 11, padding: '4px 10px' }}><Plus size={12} /> Tambah</button>
                </div>
                {participants.map((p, i) => (
                  <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6, padding: 6, background: 'var(--surface-hover, #f8fafc)', borderRadius: 6 }}>
                    <EmployeeSelect employees={employees} value={p.employee_id} onChange={id => updateParticipant(i, 'employee_id', id)} style={{ flex: 1, fontSize: 11 }} />
                    <select className="erp-select" value={p.role} onChange={e => updateParticipant(i, 'role', e.target.value)} style={{ width: 110, fontSize: 11 }}>
                      <option value="interviewer">Interviewer</option><option value="observer">Observer</option><option value="note_taker">Note Taker</option><option value="decision_maker">Decision Maker</option>
                    </select>
                    <button className="erp-btn-icon" onClick={() => removeParticipant(i)}><Trash2 size={13} color="#ef4444" /></button>
                  </div>
                ))}
              </div>
            </div>
            <div className="erp-modal-footer"><button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button><button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

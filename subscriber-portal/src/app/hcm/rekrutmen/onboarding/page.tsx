'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import EmployeeSelect, { useEmployees } from '@/components/EmployeeSelect';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, ClipboardList, CheckSquare, AlertTriangle, BarChart3 } from 'lucide-react';

const STATUSES = [
  { value: 'pending', label: 'Pending', bg: '#fef3c7', color: '#d97706' },
  { value: 'in_progress', label: 'Berlangsung', bg: '#dbeafe', color: '#2563eb' },
  { value: 'completed', label: 'Selesai', bg: '#dcfce7', color: '#16a34a' },
  { value: 'cancelled', label: 'Batal', bg: '#fee2e2', color: '#dc2626' },
];
const CATEGORIES = [
  { value: 'dokumen', label: 'Dokumen', bg: '#dbeafe', color: '#2563eb' },
  { value: 'orientasi', label: 'Orientasi', bg: '#ede9fe', color: '#7c3aed' },
  { value: 'teknis', label: 'Teknis', bg: '#fef3c7', color: '#d97706' },
  { value: 'training', label: 'Training', bg: '#d1fae5', color: '#059669' },
  { value: 'evaluasi', label: 'Evaluasi', bg: '#fce7f3', color: '#db2777' },
];

export default function OnboardingPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/rekrutmen/onboarding');
  const { employees, nameOf } = useEmployees();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [progress, setProgress] = useState<any>(null);
  const [form, setForm] = useState({ employee_id: '', pipeline_id: '', offer_id: '', onboarding_date: '', buddy_id: '', notes: '', status: 'pending' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page)); params.set('limit', '20');
      if (filterStatus) params.set('status', filterStatus);
      const res = await api.get(`/hcm/rekrutmen/onboarding?${params}`);
      setItems(res.data || []); setTotal(res.total || 0); setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => { setEditId(null); setForm({ employee_id: '', pipeline_id: '', offer_id: '', onboarding_date: '', buddy_id: '', notes: '', status: 'pending' }); setShowModal(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({ employee_id: item.employee_id || '', pipeline_id: item.pipeline_id || '', offer_id: item.offer_id || '', onboarding_date: item.onboarding_date || '', buddy_id: item.buddy_id || '', notes: item.notes || '', status: item.status || 'pending' });
    setShowModal(true);
  };

  const loadDetail = async (id: string) => {
    try {
      const res = await api.get(`/hcm/rekrutmen/onboarding/${id}`); setDetail(res.data);
      const progRes = await api.get(`/hcm/rekrutmen/onboarding/${id}/progress`); setProgress(progRes.data);
    } catch { setDetail(null); setProgress(null); }
  };

  const generateChecklist = async (id: string) => {
    try { await api.post(`/hcm/rekrutmen/onboarding/${id}/generate-checklist`); notify('Checklist berhasil dibuat'); loadDetail(id); fetchData(); }
    catch (e: any) { notify(e?.message || 'Gagal generate checklist', false); }
  };

  const completeItem = async (onbId: string, itemId: string) => {
    try { const res = await api.post(`/hcm/rekrutmen/onboarding/${onbId}/checklist/${itemId}/complete`); notify(`Item selesai (${res.completion_pct}%)`); loadDetail(onbId); fetchData(); }
    catch (e: any) { notify(e?.message || 'Gagal', false); }
  };

  const handleSave = async () => {
    if (!form.employee_id) { notify('Karyawan wajib dipilih', false); return; }
    setSaving(true);
    try {
      const payload = { ...form, pipeline_id: form.pipeline_id || null, offer_id: form.offer_id || null, buddy_id: form.buddy_id || null, onboarding_date: form.onboarding_date || null };
      if (editId) { await api.put(`/hcm/rekrutmen/onboarding/${editId}`, payload); }
      else { await api.post('/hcm/rekrutmen/onboarding', payload); }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan'); setShowModal(false); fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus data onboarding?')) return;
    try { await api.delete(`/hcm/rekrutmen/onboarding/${id}`); notify('Berhasil dihapus'); fetchData(); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const statusObj = (v: string) => STATUSES.find(s => s.value === v) || STATUSES[0];
  const catObj = (v: string) => CATEGORIES.find(c => c.value === v) || CATEGORIES[0];

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div><div className="erp-topbar-title">Onboarding</div><div className="erp-topbar-sub">Kelola onboarding karyawan baru</div></div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} style={{ width: 120 }}>
            <option value="">Semua Status</option>{STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table erp-table-compact">
            <thead><tr><th style={{ width: 50 }}>No</th><th>Karyawan</th><th style={{ width: 120 }}>Tanggal</th><th style={{ width: 100 }}>Progress</th><th style={{ textAlign: 'center', width: 80 }}>Status</th><th style={{ width: 140, textAlign: 'right' }}>Aksi</th></tr></thead>
            <tbody>
              {items.length === 0 ? <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><ClipboardList size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p></td></tr> : items.map((item: any, idx: number) => {
                const st = statusObj(item.status);
                const pct = Number(item.completion_pct || 0);
                return (
                  <tr key={item.id}>
                    <td>{(page - 1) * 20 + idx + 1}</td>
                    <td style={{ fontSize: 12 }}>{nameOf(item.employee_id)}</td>
                    <td style={{ fontSize: 12 }}>{item.onboarding_date ? new Date(item.onboarding_date).toLocaleDateString('id-ID') : '-'}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ flex: 1, height: 6, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden' }}><div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#16a34a' : '#2563eb', borderRadius: 3, transition: 'width 0.3s' }} /></div>
                        <span style={{ fontSize: 10, fontWeight: 700, minWidth: 32, textAlign: 'right' }}>{pct}%</span>
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: st.bg, color: st.color }}>{st.label}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                        <button className="erp-btn-icon" onClick={() => loadDetail(item.id)} title="Detail"><BarChart3 size={13} color="#8b5cf6" /></button>
                        {(!item.checklists || item.checklists.length === 0) && <button className="erp-btn-icon" onClick={() => generateChecklist(item.id)} title="Generate Checklist"><ClipboardList size={13} color="#16a34a" /></button>}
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
            <div style={{ display: 'flex', gap: 6 }}><button className="erp-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Prev</button><span style={{ padding: '4px 8px' }}>Hal {page}/{totalPages}</span><button className="erp-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Next</button></div>
          </div>
        </div>
      </div>

      {detail && (
        <div className="erp-overlay" onClick={() => { setDetail(null); setProgress(null); }}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 650, maxHeight: '90vh', overflow: 'auto' }}>
            <div className="erp-modal-header"><span className="erp-modal-title">Detail Onboarding</span><button className="erp-btn-icon" onClick={() => { setDetail(null); setProgress(null); }}><X size={16} /></button></div>
            <div className="erp-modal-body">
              {progress && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12, marginBottom: 20 }}>
                  <div style={{ textAlign: 'center', padding: 12, background: '#dbeafe', borderRadius: 8 }}><div style={{ fontSize: 20, fontWeight: 700, color: '#2563eb' }}>{progress.total_items || 0}</div><div style={{ fontSize: 10, color: '#1e40af' }}>Total</div></div>
                  <div style={{ textAlign: 'center', padding: 12, background: '#dcfce7', borderRadius: 8 }}><div style={{ fontSize: 20, fontWeight: 700, color: '#16a34a' }}>{progress.completed_items || 0}</div><div style={{ fontSize: 10, color: '#166534' }}>Selesai</div></div>
                  <div style={{ textAlign: 'center', padding: 12, background: '#fee2e2', borderRadius: 8 }}><div style={{ fontSize: 20, fontWeight: 700, color: '#dc2626' }}>{progress.overdue_items || 0}</div><div style={{ fontSize: 10, color: '#991b1b' }}>Overdue</div></div>
                  <div style={{ textAlign: 'center', padding: 12, background: '#fef3c7', borderRadius: 8 }}><div style={{ fontSize: 20, fontWeight: 700, color: '#d97706' }}>{progress.completion_pct || 0}%</div><div style={{ fontSize: 10, color: '#92400e' }}>Progress</div></div>
                </div>
              )}

              {progress?.by_category && (
                <div style={{ marginBottom: 16 }}>
                  <h4 style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Progress per Kategori</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    {Object.entries(progress.by_category).map(([cat, data]: [string, any]) => {
                      const co = catObj(cat);
                      const catPct = data.total > 0 ? Math.round(data.completed / data.total * 100) : 0;
                      return (
                        <div key={cat} style={{ padding: 8, background: 'var(--surface-hover, #f8fafc)', borderRadius: 6, border: '1px solid var(--border, #e2e8f0)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span style={{ fontSize: 11, fontWeight: 600, color: co.color }}>{co.label}</span><span style={{ fontSize: 10 }}>{data.completed}/{data.total}</span></div>
                          <div style={{ height: 4, background: '#e5e7eb', borderRadius: 2, overflow: 'hidden' }}><div style={{ width: `${catPct}%`, height: '100%', background: co.color, borderRadius: 2 }} /></div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <h4 style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Checklist</h4>
              {(!detail.checklists || detail.checklists.length === 0) ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>
                  <p>Belum ada checklist</p>
                  <button className="erp-btn erp-btn-primary" onClick={() => generateChecklist(detail.id)} style={{ marginTop: 8, fontSize: 11 }}><ClipboardList size={12} /> Generate Checklist</button>
                </div>
              ) : detail.checklists.sort((a: any, b: any) => (a.sequence || 0) - (b.sequence || 0)).map((item: any) => {
                const co = catObj(item.category);
                const isOverdue = !item.is_completed && item.due_date && new Date(item.due_date) < new Date();
                return (
                  <div key={item.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 10px', marginBottom: 4, background: item.is_completed ? '#f0fdf4' : isOverdue ? '#fef2f2' : 'var(--surface-hover, #f8fafc)', borderRadius: 6, border: `1px solid ${item.is_completed ? '#bbf7d0' : isOverdue ? '#fecaca' : 'var(--border, #e2e8f0)'}` }}>
                    <button className="erp-btn-icon" onClick={() => !item.is_completed && completeItem(detail.id, item.id)} style={{ opacity: item.is_completed ? 0.5 : 1 }}>
                      <CheckSquare size={16} color={item.is_completed ? '#16a34a' : '#94a3b8'} fill={item.is_completed ? '#16a34a' : 'none'} />
                    </button>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, textDecoration: item.is_completed ? 'line-through' : 'none', color: item.is_completed ? '#9ca3af' : 'inherit' }}>{item.item_name}</div>
                      <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                        <span style={{ padding: '1px 6px', borderRadius: 8, fontSize: 9, fontWeight: 600, background: co.bg, color: co.color }}>{co.label}</span>
                        {item.due_date && <span style={{ fontSize: 9, color: isOverdue ? '#dc2626' : 'var(--text-faint)' }}>{isOverdue && <AlertTriangle size={9} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 2 }} />}Due: {new Date(item.due_date).toLocaleDateString('id-ID')}</span>}
                      </div>
                    </div>
                    {item.is_completed && <span style={{ fontSize: 9, color: '#16a34a' }}>{item.completed_at ? new Date(item.completed_at).toLocaleDateString('id-ID') : ''}</span>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="erp-modal-header"><span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Onboarding</span><button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button></div>
            <div className="erp-modal-body">
              <div className="erp-field" style={{ marginBottom: 12 }}><label className="erp-label">Karyawan <span style={{ color: '#ef4444' }}>*</span></label><EmployeeSelect employees={employees} value={form.employee_id} onChange={id => setForm({ ...form, employee_id: id })} /></div>
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Pipeline ID</label><input className="erp-input" value={form.pipeline_id} onChange={e => setForm({ ...form, pipeline_id: e.target.value })} placeholder="UUID pipeline" /></div>
                <div className="erp-field"><label className="erp-label">Offer ID</label><input className="erp-input" value={form.offer_id} onChange={e => setForm({ ...form, offer_id: e.target.value })} placeholder="UUID offer" /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Tanggal Onboarding</label><input className="erp-input" type="date" value={form.onboarding_date} onChange={e => setForm({ ...form, onboarding_date: e.target.value })} /></div>
                <div className="erp-field"><label className="erp-label">Pendamping (Buddy)</label><EmployeeSelect employees={employees} value={form.buddy_id} onChange={id => setForm({ ...form, buddy_id: id })} placeholder="-- Tanpa Pendamping --" /></div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Status</label><select className="erp-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Catatan</label><textarea className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Catatan..." /></div>
            </div>
            <div className="erp-modal-footer"><button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button><button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

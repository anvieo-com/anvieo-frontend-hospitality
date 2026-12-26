'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import EmployeeSelect, { useEmployees } from '@/components/EmployeeSelect';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, ClipboardCheck, Calculator, Send, ThumbsUp, ThumbsDown } from 'lucide-react';

const APPRAISAL_TYPES = [
  { value: 'annual', label: 'Tahunan' },
  { value: 'semi_annual', label: 'Semester' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'probation', label: 'Probation' },
  { value: 'promotion', label: 'Promosi' },
  { value: 'special', label: 'Khusus' },
];

export default function AppraisalPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/pengembangan/appraisal');
  const { employees, nameOf } = useEmployees();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [detailItem, setDetailItem] = useState<any>(null);
  const [form, setForm] = useState({ employee_id: '', evaluator_id: '', period_id: '', appraisal_type: 'annual', appraisal_date: '', strengths: '', improvements: '', recommendations: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterStatus) params.set('status', filterStatus);
      if (filterType) params.set('appraisal_type', filterType);
      const res = await api.get(`/hcm/pengembangan/appraisal?${params}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, filterStatus, filterType]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => {
    setEditId(null);
    setForm({ employee_id: '', evaluator_id: '', period_id: '', appraisal_type: 'annual', appraisal_date: '', strengths: '', improvements: '', recommendations: '' });
    setShowModal(true);
  };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      employee_id: item.employee_id || '', evaluator_id: item.evaluator_id || '',
      period_id: item.period_id || '', appraisal_type: item.appraisal_type || 'annual',
      appraisal_date: item.appraisal_date || '', strengths: item.strengths || '',
      improvements: item.improvements || '', recommendations: item.recommendations || '',
    });
    setShowModal(true);
  };
  const viewDetail = async (id: string) => {
    try {
      const res = await api.get(`/hcm/pengembangan/appraisal/${id}`);
      setDetailItem(res);
      setShowDetailModal(true);
    } catch (e: any) { notify(e?.message || 'Gagal memuat detail', false); }
  };

  const handleSave = async () => {
    if (!form.employee_id || !form.evaluator_id) { notify('Employee dan Evaluator wajib diisi', false); return; }
    setSaving(true);
    try {
      if (editId) { await api.put(`/hcm/pengembangan/appraisal/${editId}`, form); }
      else { await api.post('/hcm/pengembangan/appraisal', form); }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowModal(false); fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleAction = async (id: string, action: string) => {
    const labels: Record<string, string> = { calculate: 'Hitung skor', submit: 'Submit', approve: 'Approve', reject: 'Reject' };
    if (action === 'reject' && !confirm('Reject appraisal ini?')) return;
    try {
      await api.post(`/hcm/pengembangan/appraisal/${id}/${action}`);
      notify(`${labels[action]} berhasil`);
      fetchData();
    } catch (e: any) { notify(e?.message || `Gagal ${labels[action]}`, false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus appraisal ini?')) return;
    try { await api.delete(`/hcm/pengembangan/appraisal/${id}`); notify('Berhasil dihapus'); fetchData(); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const statusColor: Record<string, { bg: string; color: string }> = {
    draft: { bg: '#f3f4f6', color: '#6b7280' },
    submitted: { bg: '#dbeafe', color: '#2563eb' },
    approved: { bg: '#dcfce7', color: '#16a34a' },
    rejected: { bg: '#fee2e2', color: '#dc2626' },
  };
  const gradeColor: Record<string, string> = { A: '#16a34a', B: '#2563eb', C: '#d97706', D: '#ea580c', E: '#dc2626' };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Penilaian Kinerja</div>
          <div className="erp-topbar-sub">Kelola appraisal dan penilaian kinerja karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={filterType} onChange={e => { setFilterType(e.target.value); setPage(1); }} style={{ width: 130 }}>
            <option value="">Semua Tipe</option>
            {APPRAISAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <select className="erp-select" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} style={{ width: 120 }}>
            <option value="">Semua Status</option>
            <option value="draft">Draft</option>
            <option value="submitted">Submitted</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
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
                <th>Karyawan</th>
                <th>Evaluator</th>
                <th style={{ width: 100 }}>Tipe</th>
                <th style={{ width: 90 }}>Tanggal</th>
                <th style={{ width: 70 }}>Skor</th>
                <th style={{ width: 60 }}>Grade</th>
                <th style={{ textAlign: 'center', width: 90 }}>Status</th>
                <th style={{ width: 180, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <ClipboardCheck size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p>
                </td></tr>
              ) : items.map((item: any, idx: number) => {
                const sc = statusColor[item.status] || statusColor.draft;
                return (
                  <tr key={item.id}>
                    <td>{(page - 1) * 20 + idx + 1}</td>
                    <td style={{ fontSize: 12 }}>{nameOf(item.employee_id)}</td>
                    <td style={{ fontSize: 12 }}>{nameOf(item.evaluator_id)}</td>
                    <td style={{ fontSize: 11 }}>{APPRAISAL_TYPES.find(t => t.value === item.appraisal_type)?.label || item.appraisal_type}</td>
                    <td style={{ fontSize: 12 }}>{item.appraisal_date || '-'}</td>
                    <td style={{ fontSize: 14, fontWeight: 700 }}>{item.overall_score ?? '-'}</td>
                    <td style={{ fontSize: 16, fontWeight: 800, color: gradeColor[item.overall_grade] || 'inherit' }}>{item.overall_grade || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: sc.bg, color: sc.color }}>{item.status}</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button className="erp-btn-icon" onClick={() => viewDetail(item.id)} title="Detail"><ClipboardCheck size={13} color="#6366f1" /></button>
                        {canUpdate && item.status === 'draft' && <button className="erp-btn-icon" onClick={() => handleAction(item.id, 'calculate')} title="Hitung"><Calculator size={13} color="#d97706" /></button>}
                        {canUpdate && item.status === 'draft' && <button className="erp-btn-icon" onClick={() => handleAction(item.id, 'submit')} title="Submit"><Send size={13} color="#2563eb" /></button>}
                        {canUpdate && item.status === 'submitted' && <button className="erp-btn-icon" onClick={() => handleAction(item.id, 'approve')} title="Approve"><ThumbsUp size={13} color="#16a34a" /></button>}
                        {canUpdate && item.status === 'submitted' && <button className="erp-btn-icon" onClick={() => handleAction(item.id, 'reject')} title="Reject"><ThumbsDown size={13} color="#dc2626" /></button>}
                        {canUpdate && item.status === 'draft' && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                        {canDelete && item.status === 'draft' && <button className="erp-btn-icon" onClick={() => handleDelete(item.id)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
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
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Penilaian Kinerja</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Karyawan <span style={{ color: '#ef4444' }}>*</span></label>
                  <EmployeeSelect employees={employees} value={form.employee_id} onChange={id => setForm({ ...form, employee_id: id })} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Penilai <span style={{ color: '#ef4444' }}>*</span></label>
                  <EmployeeSelect employees={employees} value={form.evaluator_id} onChange={id => setForm({ ...form, evaluator_id: id })} placeholder="-- Pilih Penilai --" />
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Tipe Appraisal</label>
                  <select className="erp-select" value={form.appraisal_type} onChange={e => setForm({ ...form, appraisal_type: e.target.value })}>
                    {APPRAISAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tanggal</label>
                  <input className="erp-input" type="date" value={form.appraisal_date} onChange={e => setForm({ ...form, appraisal_date: e.target.value })} />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Kekuatan</label>
                <textarea className="erp-textarea" rows={2} value={form.strengths} onChange={e => setForm({ ...form, strengths: e.target.value })} placeholder="Kekuatan karyawan..." />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Area Perbaikan</label>
                <textarea className="erp-textarea" rows={2} value={form.improvements} onChange={e => setForm({ ...form, improvements: e.target.value })} placeholder="Area yang perlu diperbaiki..." />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Rekomendasi</label>
                <textarea className="erp-textarea" rows={2} value={form.recommendations} onChange={e => setForm({ ...form, recommendations: e.target.value })} placeholder="Rekomendasi..." />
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
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail Penilaian Kinerja</span>
              <button className="erp-btn-icon" onClick={() => setShowDetailModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div style={{ padding: 10, background: 'var(--bg-muted)', borderRadius: 8, fontSize: 12 }}>
                  <div style={{ color: 'var(--text-faint)', marginBottom: 4 }}>Employee</div>
                  <div style={{ fontWeight: 600 }}>{nameOf(detailItem.data?.employee_id)}</div>
                </div>
                <div style={{ padding: 10, background: 'var(--bg-muted)', borderRadius: 8, fontSize: 12 }}>
                  <div style={{ color: 'var(--text-faint)', marginBottom: 4 }}>Evaluator</div>
                  <div style={{ fontWeight: 600 }}>{nameOf(detailItem.data?.evaluator_id)}</div>
                </div>
                <div style={{ padding: 10, background: 'var(--bg-muted)', borderRadius: 8, fontSize: 12 }}>
                  <div style={{ color: 'var(--text-faint)', marginBottom: 4 }}>Overall Score</div>
                  <div style={{ fontWeight: 700, fontSize: 18 }}>{detailItem.data?.overall_score ?? '-'}</div>
                </div>
                <div style={{ padding: 10, background: 'var(--bg-muted)', borderRadius: 8, fontSize: 12 }}>
                  <div style={{ color: 'var(--text-faint)', marginBottom: 4 }}>Grade</div>
                  <div style={{ fontWeight: 800, fontSize: 24, color: gradeColor[detailItem.data?.overall_grade] || 'inherit' }}>{detailItem.data?.overall_grade || '-'}</div>
                </div>
              </div>
              {detailItem.data?.details?.length > 0 && (
                <table className="erp-table erp-table-compact" style={{ marginTop: 12 }}>
                  <thead>
                    <tr>
                      <th>Section</th>
                      <th>Criteria</th>
                      <th style={{ width: 70 }}>Score</th>
                      <th style={{ width: 70 }}>Weight</th>
                      <th style={{ width: 90 }}>Weighted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailItem.data.details.map((d: any) => (
                      <tr key={d.id}>
                        <td style={{ fontSize: 12 }}>{d.section_name}</td>
                        <td style={{ fontSize: 12 }}>{d.criteria || '-'}</td>
                        <td style={{ fontSize: 12, fontWeight: 600 }}>{d.score ?? '-'}</td>
                        <td style={{ fontSize: 12 }}>{d.weight}%</td>
                        <td style={{ fontSize: 12, fontWeight: 700 }}>{d.weighted_score ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {detailItem.data?.strengths && <div style={{ marginTop: 12, fontSize: 12 }}><strong>Kekuatan:</strong> {detailItem.data.strengths}</div>}
              {detailItem.data?.improvements && <div style={{ marginTop: 4, fontSize: 12 }}><strong>Perbaikan:</strong> {detailItem.data.improvements}</div>}
              {detailItem.data?.recommendations && <div style={{ marginTop: 4, fontSize: 12 }}><strong>Rekomendasi:</strong> {detailItem.data.recommendations}</div>}
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowDetailModal(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

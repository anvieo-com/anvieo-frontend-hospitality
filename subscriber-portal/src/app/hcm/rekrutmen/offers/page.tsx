'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, FileText, Send, Check, XCircle, ShieldCheck } from 'lucide-react';

const STATUSES = [
  { value: 'draft', label: 'Draft', bg: '#f3f4f6', color: '#374151' },
  { value: 'pending', label: 'Pending', bg: '#fef3c7', color: '#d97706' },
  { value: 'accepted', label: 'Diterima', bg: '#dcfce7', color: '#16a34a' },
  { value: 'rejected', label: 'Ditolak', bg: '#fee2e2', color: '#dc2626' },
  { value: 'expired', label: 'Expired', bg: '#e5e7eb', color: '#6b7280' },
  { value: 'withdrawn', label: 'Ditarik', bg: '#fef3c7', color: '#d97706' },
];

export default function OffersPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/rekrutmen/offers');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ pipeline_id: '', position_title: '', salary_offered: '', benefits: '', start_date: '', valid_until: '', notes: '', status: 'draft' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page)); params.set('limit', '20');
      if (filterStatus) params.set('status', filterStatus);
      const res = await api.get(`/hcm/rekrutmen/offers?${params}`);
      setItems(res.data || []); setTotal(res.total || 0); setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => { setEditId(null); setForm({ pipeline_id: '', position_title: '', salary_offered: '', benefits: '', start_date: '', valid_until: '', notes: '', status: 'draft' }); setShowModal(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({ pipeline_id: item.pipeline_id || '', position_title: item.position_title || '', salary_offered: item.salary_offered?.toString() || '', benefits: item.benefits ? JSON.stringify(item.benefits) : '', start_date: item.start_date || '', valid_until: item.valid_until || '', notes: item.notes || '', status: item.status || 'draft' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.pipeline_id) { notify('Pipeline ID wajib diisi', false); return; }
    setSaving(true);
    try {
      let benefitsObj = null;
      if (form.benefits) { try { benefitsObj = JSON.parse(form.benefits); } catch { benefitsObj = { raw: form.benefits }; } }
      const payload = { ...form, salary_offered: form.salary_offered ? parseFloat(form.salary_offered) : null, benefits: benefitsObj, start_date: form.start_date || null, valid_until: form.valid_until || null };
      if (editId) { await api.put(`/hcm/rekrutmen/offers/${editId}`, payload); }
      else { await api.post('/hcm/rekrutmen/offers', payload); }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan'); setShowModal(false); fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus surat penawaran?')) return;
    try { await api.delete(`/hcm/rekrutmen/offers/${id}`); notify('Berhasil dihapus'); fetchData(); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const handleAction = async (id: string, action: string, body: any = {}) => {
    try { await api.post(`/hcm/rekrutmen/offers/${id}/${action}`, body); notify(`Berhasil ${action}`); fetchData(); }
    catch (e: any) { notify(e?.message || `Gagal ${action}`, false); }
  };

  const statusObj = (v: string) => STATUSES.find(s => s.value === v) || STATUSES[0];
  const fmt = (n: any) => n ? new Intl.NumberFormat('id-ID').format(Number(n)) : '-';

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div><div className="erp-topbar-title">Surat Penawaran</div><div className="erp-topbar-sub">Kelola surat penawaran kerja (job offers)</div></div>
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
            <thead><tr><th style={{ width: 50 }}>No</th><th>Kandidat</th><th>Posisi</th><th style={{ width: 130 }}>Gaji Ditawarkan</th><th style={{ width: 100 }}>Mulai</th><th style={{ width: 100 }}>Berlaku Hingga</th><th style={{ textAlign: 'center', width: 80 }}>Status</th><th style={{ width: 160, textAlign: 'right' }}>Aksi</th></tr></thead>
            <tbody>
              {items.length === 0 ? <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><FileText size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p></td></tr> : items.map((item: any, idx: number) => {
                const st = statusObj(item.status);
                return (
                  <tr key={item.id}>
                    <td>{(page - 1) * 20 + idx + 1}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{item.pipeline?.applicant?.full_name || '-'}</td>
                    <td style={{ fontSize: 12 }}>{item.position_title || '-'}</td>
                    <td style={{ fontSize: 12 }}>{item.salary_offered ? `Rp ${fmt(item.salary_offered)}` : '-'}</td>
                    <td style={{ fontSize: 11 }}>{item.start_date ? new Date(item.start_date).toLocaleDateString('id-ID') : '-'}</td>
                    <td style={{ fontSize: 11 }}>{item.valid_until ? new Date(item.valid_until).toLocaleDateString('id-ID') : '-'}</td>
                    <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: st.bg, color: st.color }}>{st.label}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                        {item.status === 'draft' && <button className="erp-btn-icon" onClick={() => handleAction(item.id, 'approve')} title="Approve"><ShieldCheck size={13} color="#16a34a" /></button>}
                        {item.status === 'pending' && <button className="erp-btn-icon" onClick={() => handleAction(item.id, 'accept')} title="Accept"><Check size={13} color="#16a34a" /></button>}
                        {item.status === 'pending' && <button className="erp-btn-icon" onClick={() => handleAction(item.id, 'reject', { reason: 'Candidate rejected' })} title="Reject"><XCircle size={13} color="#dc2626" /></button>}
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

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 550, maxHeight: '90vh', overflow: 'auto' }}>
            <div className="erp-modal-header"><span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Surat Penawaran</span><button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button></div>
            <div className="erp-modal-body">
              <div className="erp-field" style={{ marginBottom: 12 }}><label className="erp-label">Pipeline ID <span style={{ color: '#ef4444' }}>*</span></label><input className="erp-input" value={form.pipeline_id} onChange={e => setForm({ ...form, pipeline_id: e.target.value })} placeholder="UUID pipeline kandidat" /></div>
              <div className="erp-field" style={{ marginBottom: 12 }}><label className="erp-label">Posisi</label><input className="erp-input" value={form.position_title} onChange={e => setForm({ ...form, position_title: e.target.value })} placeholder="Nama posisi" /></div>
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Gaji Ditawarkan</label><input className="erp-input" type="number" value={form.salary_offered} onChange={e => setForm({ ...form, salary_offered: e.target.value })} placeholder="0" /></div>
                <div className="erp-field"><label className="erp-label">Status</label><select className="erp-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Tanggal Mulai</label><input className="erp-input" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
                <div className="erp-field"><label className="erp-label">Berlaku Hingga</label><input className="erp-input" type="date" value={form.valid_until} onChange={e => setForm({ ...form, valid_until: e.target.value })} /></div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Benefits (JSON)</label><textarea className="erp-textarea" rows={3} value={form.benefits} onChange={e => setForm({ ...form, benefits: e.target.value })} placeholder={'{"health_insurance": true, "transport": 500000}'} /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Catatan</label><textarea className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Catatan..." /></div>
            </div>
            <div className="erp-modal-footer"><button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button><button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, Briefcase } from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function JobCompetencyCodePage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/job-kompetensi/job-competency-code');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ job_title_id: '', competency_data_id: '', is_required: true, min_proficiency: 1, max_proficiency: 5, weight: 100, notes: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [jobOptions, setJobOptions] = useState<any[]>([]);
  const [compOptions, setCompOptions] = useState<any[]>([]);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchDropdowns = useCallback(async () => {
    try {
      const [jobs, comps] = await Promise.all([
        api.get('/hcm/job-kompetensi/master-job-title?limit=100').catch(() => ({ data: [] })),
        api.get('/hcm/job-kompetensi/competency-data?limit=100').catch(() => ({ data: [] })),
      ]);
      setJobOptions(jobs.data || []);
      setCompOptions(comps.data || []);
    } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      const res = await api.get(`/hcm/job-kompetensi/job-competency-mapping?${params}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { fetchDropdowns(); }, [fetchDropdowns]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => {
    setEditId(null);
    setForm({ job_title_id: '', competency_data_id: '', is_required: true, min_proficiency: 1, max_proficiency: 5, weight: 100, notes: '' });
    setShowModal(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      job_title_id: item.job_title_id || '',
      competency_data_id: item.competency_data_id || '',
      is_required: item.is_required ?? true,
      min_proficiency: item.min_proficiency || 1,
      max_proficiency: item.max_proficiency || 5,
      weight: item.weight || 100,
      notes: item.notes || '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.job_title_id || !form.competency_data_id) { notify('Jabatan dan Kompetensi wajib dipilih', false); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        min_proficiency: Number(form.min_proficiency),
        max_proficiency: Number(form.max_proficiency),
        weight: Number(form.weight),
      };
      if (editId) {
        await api.put(`/hcm/job-kompetensi/job-competency-mapping/${editId}`, payload);
      } else {
        await api.post('/hcm/job-kompetensi/job-competency-mapping', payload);
      }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowModal(false);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus data kompetensi jabatan ini?')) return;
    try {
      await api.delete(`/hcm/job-kompetensi/job-competency-mapping/${id}`);
      notify('Berhasil dihapus');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const getJobName = (id: string) => jobOptions.find((j: any) => j.id === id)?.name || jobOptions.find((j: any) => j.id === id)?.title || '-';
  const getCompName = (id: string) => compOptions.find((c: any) => c.id === id)?.name || '-';

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Kompetensi Jabatan</div>
          <div className="erp-topbar-sub">Kelola kompetensi yang dibutuhkan per jabatan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table erp-table-compact">
            <thead>
              <tr>
                <th style={{ width: 50 }}>No</th>
                <th>Jabatan</th>
                <th>Kompetensi</th>
                <th style={{ textAlign: 'center', width: 80 }}>Required</th>
                <th style={{ textAlign: 'center', width: 100 }}>Min/Max</th>
                <th style={{ textAlign: 'center', width: 80 }}>Bobot</th>
                <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <Briefcase size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p>
                </td></tr>
              ) : items.map((item: any, idx: number) => (
                <tr key={item.id}>
                  <td>{(page - 1) * 20 + idx + 1}</td>
                  <td style={{ fontWeight: 600 }}>{getJobName(item.job_title_id)}</td>
                  <td>{getCompName(item.competency_data_id)}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.is_required ? '#fef3c7' : '#f1f5f9', color: item.is_required ? '#d97706' : '#64748b' }}>{item.is_required ? 'Wajib' : 'Opsional'}</span>
                  </td>
                  <td style={{ textAlign: 'center', fontSize: 12 }}>{item.min_proficiency} / {item.max_proficiency}</td>
                  <td style={{ textAlign: 'center', fontWeight: 700, fontSize: 12 }}>{fmt(item.weight || 0)}%</td>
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
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Kompetensi Jabatan</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Jabatan <span style={{ color: '#ef4444' }}>*</span></label>
                  <select className="erp-select" value={form.job_title_id} onChange={e => setForm({ ...form, job_title_id: e.target.value })}>
                    <option value="">-- Pilih Jabatan --</option>
                    {jobOptions.map((j: any) => <option key={j.id} value={j.id}>{j.name || j.title}</option>)}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Kompetensi <span style={{ color: '#ef4444' }}>*</span></label>
                  <select className="erp-select" value={form.competency_data_id} onChange={e => setForm({ ...form, competency_data_id: e.target.value })}>
                    <option value="">-- Pilih Kompetensi --</option>
                    {compOptions.map((c: any) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Min Proficiency (1-5)</label>
                  <input className="erp-input" type="number" min={1} max={5} value={form.min_proficiency} onChange={e => setForm({ ...form, min_proficiency: Number(e.target.value) })} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Max Proficiency (1-5)</label>
                  <input className="erp-input" type="number" min={1} max={5} value={form.max_proficiency} onChange={e => setForm({ ...form, max_proficiency: Number(e.target.value) })} />
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Bobot (%)</label>
                  <input className="erp-input" type="number" min={0} max={100} value={form.weight} onChange={e => setForm({ ...form, weight: Number(e.target.value) })} />
                </div>
                <div className="erp-field" style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 4 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.is_required} onChange={e => setForm({ ...form, is_required: e.target.checked })} />
                    Wajib (Required)
                  </label>
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Catatan</label>
                <textarea className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Catatan tambahan..." />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

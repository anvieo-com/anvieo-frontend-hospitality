'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, Save, Briefcase, ArrowLeft } from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

interface SchemeItem { id?: string; competency_data_id: string; sequence: number; min_score: number; max_score: number; is_mandatory: boolean; }
interface WeightItem { id?: string; competency_data_id: string; weight_percentage: number; sequence: number; }

export default function JobCompetencySchemePage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/job-kompetensi/job-competency-scheme');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [compOptions, setCompOptions] = useState<any[]>([]);
  const [jobOptions, setJobOptions] = useState<any[]>([]);
  const [schemeOptions, setSchemeOptions] = useState<any[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [header, setHeader] = useState({ code: '', name: '', job_title_id: '', scheme_id: '', description: '', version: '1.0', effective_date: '', is_active: true });
  const [schemeItems, setSchemeItems] = useState<SchemeItem[]>([]);
  const [weightItems, setWeightItems] = useState<WeightItem[]>([]);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchDropdowns = useCallback(async () => {
    try {
      const [comps, jobs, schemes] = await Promise.all([
        api.get('/hcm/job-kompetensi/competency-data?limit=100').catch(() => ({ data: [] })),
        api.get('/hcm/job-kompetensi/master-job-title?limit=100').catch(() => ({ data: [] })),
        api.get('/hcm/job-kompetensi/competency-scheme?limit=100').catch(() => ({ data: [] })),
      ]);
      setCompOptions(comps.data || []);
      setJobOptions(jobs.data || []);
      setSchemeOptions(schemes.data || []);
    } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      const res = await api.get(`/hcm/job-kompetensi/job-competency-scheme?${params}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { fetchDropdowns(); }, [fetchDropdowns]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => {
    setEditId(null);
    setHeader({ code: '', name: '', job_title_id: '', scheme_id: '', description: '', version: '1.0', effective_date: '', is_active: true });
    setSchemeItems([]);
    setWeightItems([]);
    setShowForm(true);
  };

  const openEdit = async (item: any) => {
    setEditId(item.id);
    setHeader({
      code: item.code || '',
      name: item.name || '',
      job_title_id: item.job_title_id || '',
      scheme_id: item.scheme_id || '',
      description: item.description || '',
      version: item.version || '1.0',
      effective_date: item.effective_date || '',
      is_active: item.is_active ?? true,
    });
    try {
      const detail = await api.get(`/hcm/job-kompetensi/job-competency-scheme/${item.id}`);
      setSchemeItems(detail.scheme_items || detail.data?.scheme_items || []);
      setWeightItems(detail.weight_items || detail.data?.weight_items || []);
    } catch {
      setSchemeItems([]);
      setWeightItems([]);
    }
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!header.code.trim() || !header.name.trim()) { notify('Kode dan Nama wajib diisi', false); return; }
    const totalWeight = weightItems.reduce((s, w) => s + (Number(w.weight_percentage) || 0), 0);
    if (weightItems.length > 0 && totalWeight !== 100) { notify(`Total bobot harus 100%, saat ini ${totalWeight}%`, false); return; }
    setSaving(true);
    try {
      const payload = { ...header, scheme_items: schemeItems, weight_items: weightItems };
      if (editId) await api.put(`/hcm/job-kompetensi/job-competency-scheme/${editId}`, payload);
      else await api.post('/hcm/job-kompetensi/job-competency-scheme', payload);
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowForm(false);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus skema "${name}"?`)) return;
    try { await api.delete(`/hcm/job-kompetensi/job-competency-scheme/${id}`); notify('Berhasil dihapus'); fetchData(); } catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const addSchemeItem = () => setSchemeItems([...schemeItems, { competency_data_id: '', sequence: schemeItems.length + 1, min_score: 0, max_score: 100, is_mandatory: true }]);
  const removeSchemeItem = (i: number) => setSchemeItems(schemeItems.filter((_, idx) => idx !== i));
  const updateSchemeItem = (i: number, field: string, value: any) => { const arr = [...schemeItems]; (arr[i] as any)[field] = value; setSchemeItems(arr); };

  const addWeightItem = () => setWeightItems([...weightItems, { competency_data_id: '', weight_percentage: 0, sequence: weightItems.length + 1 }]);
  const removeWeightItem = (i: number) => setWeightItems(weightItems.filter((_, idx) => idx !== i));
  const updateWeightItem = (i: number, field: string, value: any) => { const arr = [...weightItems]; (arr[i] as any)[field] = value; setWeightItems(arr); };

  const getJobName = (id: string) => jobOptions.find((j: any) => j.id === id)?.name || jobOptions.find((j: any) => j.id === id)?.title || '-';
  const getSchemeName = (id: string) => schemeOptions.find((s: any) => s.id === id)?.name || '-';
  const totalWeight = weightItems.reduce((s, w) => s + (Number(w.weight_percentage) || 0), 0);

  if (showForm) {
    return (
      <div className="erp-page">
        {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}
        <div className="erp-topbar">
          <div>
            <div className="erp-topbar-title">{editId ? 'Edit' : 'Tambah'} Skema Kompetensi Jabatan</div>
            <div className="erp-topbar-sub">Isi header dan detail skema</div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="erp-btn" onClick={() => setShowForm(false)}><ArrowLeft size={14} /> Kembali</button>
            <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}><Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan'}</button>
          </div>
        </div>
        <div className="erp-scroll">
          <div className="erp-card" style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Header</div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Kode <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" value={header.code} onChange={e => setHeader({ ...header, code: e.target.value })} placeholder="JSK-001" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" value={header.name} onChange={e => setHeader({ ...header, name: e.target.value })} placeholder="Nama skema" />
              </div>
            </div>
            <div className="erp-form-row" style={{ marginTop: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Jabatan</label>
                <select className="erp-select" value={header.job_title_id} onChange={e => setHeader({ ...header, job_title_id: e.target.value })}>
                  <option value="">-- Pilih Jabatan --</option>
                  {jobOptions.map((j: any) => <option key={j.id} value={j.id}>{j.name || j.title}</option>)}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Skema Kompetensi</label>
                <select className="erp-select" value={header.scheme_id} onChange={e => setHeader({ ...header, scheme_id: e.target.value })}>
                  <option value="">-- Pilih Skema --</option>
                  {schemeOptions.map((s: any) => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}
                </select>
              </div>
            </div>
            <div className="erp-form-row" style={{ marginTop: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Versi</label>
                <input className="erp-input" value={header.version} onChange={e => setHeader({ ...header, version: e.target.value })} placeholder="1.0" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Tanggal Efektif</label>
                <input className="erp-input" type="date" value={header.effective_date} onChange={e => setHeader({ ...header, effective_date: e.target.value })} />
              </div>
            </div>
            <div className="erp-field" style={{ marginTop: 12 }}>
              <label className="erp-label">Deskripsi</label>
              <textarea className="erp-textarea" rows={2} value={header.description} onChange={e => setHeader({ ...header, description: e.target.value })} placeholder="Deskripsi..." />
            </div>
            <div className="erp-field" style={{ marginTop: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                <input type="checkbox" checked={header.is_active} onChange={e => setHeader({ ...header, is_active: e.target.checked })} />
                Aktif
              </label>
            </div>
          </div>

          <div className="erp-card" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>Scheme Items</div>
              <button className="erp-btn" onClick={addSchemeItem} style={{ fontSize: 11, padding: '4px 10px' }}><Plus size={12} /> Tambah Item</button>
            </div>
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>No</th>
                  <th>Kompetensi</th>
                  <th style={{ width: 80 }}>Seq</th>
                  <th style={{ width: 80 }}>Min</th>
                  <th style={{ width: 80 }}>Max</th>
                  <th style={{ textAlign: 'center', width: 80 }}>Mandatory</th>
                  <th style={{ width: 50 }}></th>
                </tr>
              </thead>
              <tbody>
                {schemeItems.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Belum ada item</td></tr>
                ) : schemeItems.map((item, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>
                      <select className="erp-select" value={item.competency_data_id} onChange={e => updateSchemeItem(idx, 'competency_data_id', e.target.value)} style={{ fontSize: 11 }}>
                        <option value="">-- Pilih --</option>
                        {compOptions.map((c: any) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
                      </select>
                    </td>
                    <td><input className="erp-input" type="number" value={item.sequence} onChange={e => updateSchemeItem(idx, 'sequence', Number(e.target.value))} style={{ fontSize: 11, textAlign: 'center' }} /></td>
                    <td><input className="erp-input" type="number" value={item.min_score} onChange={e => updateSchemeItem(idx, 'min_score', Number(e.target.value))} style={{ fontSize: 11, textAlign: 'center' }} /></td>
                    <td><input className="erp-input" type="number" value={item.max_score} onChange={e => updateSchemeItem(idx, 'max_score', Number(e.target.value))} style={{ fontSize: 11, textAlign: 'center' }} /></td>
                    <td style={{ textAlign: 'center' }}><input type="checkbox" checked={item.is_mandatory} onChange={e => updateSchemeItem(idx, 'is_mandatory', e.target.checked)} /></td>
                    <td><button className="erp-btn-icon" onClick={() => removeSchemeItem(idx)}><Trash2 size={12} color="#ef4444" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="erp-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Weight Items</div>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 8, background: totalWeight === 100 ? '#dcfce7' : '#fee2e2', color: totalWeight === 100 ? '#16a34a' : '#dc2626' }}>Total: {fmt(totalWeight)}%</span>
              </div>
              <button className="erp-btn" onClick={addWeightItem} style={{ fontSize: 11, padding: '4px 10px' }}><Plus size={12} /> Tambah Item</button>
            </div>
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>No</th>
                  <th>Kompetensi</th>
                  <th style={{ width: 100 }}>Bobot (%)</th>
                  <th style={{ width: 80 }}>Seq</th>
                  <th style={{ width: 50 }}></th>
                </tr>
              </thead>
              <tbody>
                {weightItems.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Belum ada item</td></tr>
                ) : weightItems.map((item, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>
                      <select className="erp-select" value={item.competency_data_id} onChange={e => updateWeightItem(idx, 'competency_data_id', e.target.value)} style={{ fontSize: 11 }}>
                        <option value="">-- Pilih --</option>
                        {compOptions.map((c: any) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
                      </select>
                    </td>
                    <td><input className="erp-input" type="number" min={0} max={100} value={item.weight_percentage} onChange={e => updateWeightItem(idx, 'weight_percentage', Number(e.target.value))} style={{ fontSize: 11, textAlign: 'center' }} /></td>
                    <td><input className="erp-input" type="number" value={item.sequence} onChange={e => updateWeightItem(idx, 'sequence', Number(e.target.value))} style={{ fontSize: 11, textAlign: 'center' }} /></td>
                    <td><button className="erp-btn-icon" onClick={() => removeWeightItem(idx)}><Trash2 size={12} color="#ef4444" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Skema Kompetensi Jabatan</div>
          <div className="erp-topbar-sub">Kelola skema kompetensi per jabatan dan bobot</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari skema..." style={{ paddingLeft: 32, width: 200 }} />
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
                <th style={{ width: 120 }}>Kode</th>
                <th>Nama</th>
                <th>Jabatan</th>
                <th style={{ width: 80 }}>Versi</th>
                <th style={{ textAlign: 'center', width: 80 }}>Status</th>
                <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><Briefcase size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p></td></tr>
              ) : items.map((item: any, idx: number) => (
                <tr key={item.id}>
                  <td>{(page - 1) * 20 + idx + 1}</td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</td>
                  <td style={{ fontWeight: 600 }}>{item.name}</td>
                  <td style={{ fontSize: 12 }}>{getJobName(item.job_title_id)}</td>
                  <td style={{ fontSize: 12 }}>{item.version || '-'}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626' }}>{item.is_active ? 'Aktif' : 'Non'}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                      {canUpdate && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                      {canDelete && <button className="erp-btn-icon" onClick={() => handleDelete(item.id, item.name)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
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
    </div>
  );
}

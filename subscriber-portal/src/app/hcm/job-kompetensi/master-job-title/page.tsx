'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Edit2, Search, X, CheckCircle, AlertCircle, Briefcase, Network } from 'lucide-react';

const ORG_CHART = '/hrm/org/chart';

export default function MasterJobTitlePage() {
  const { canUpdate } = usePerm('/hcm/job-kompetensi/master-job-title');
  const { canRead: canOpenOrgChart } = usePerm(ORG_CHART);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [filterRank, setFilterRank] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ code: '', job_level_id: '', job_rank_id: '', description: '', requirements: '', is_active: true });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [jobLevels, setJobLevels] = useState<any[]>([]);
  const [jobRanks, setJobRanks] = useState<any[]>([]);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchDropdowns = useCallback(async () => {
    try {
      const [levelsRes, ranksRes] = await Promise.all([
        api.get('/hcm/job-kompetensi/master-job-level?limit=100'),
        api.get('/hcm/job-kompetensi/master-job-rank?limit=100'),
      ]);
      setJobLevels(levelsRes.data || []);
      setJobRanks(ranksRes.data || []);
    } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      if (filterLevel) params.set('job_level_id', filterLevel);
      if (filterRank) params.set('job_rank_id', filterRank);
      const res = await api.get(`/hcm/job-kompetensi/master-job-title?${params}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, search, filterLevel, filterRank]);

  useEffect(() => { fetchDropdowns(); }, [fetchDropdowns]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({
      code: item.code || '',
      job_level_id: item.job_level_id || '',
      job_rank_id: item.job_rank_id || '',
      description: item.description || '',
      requirements: item.requirements || '',
      is_active: item.is_active ?? true,
    });
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await api.put(`/hcm/job-kompetensi/master-job-title/${editing.id}`, {
        ...form,
        code: form.code.trim() || null,
        job_level_id: form.job_level_id || null,
        job_rank_id: form.job_rank_id || null,
      });
      notify('Berhasil disimpan');
      setEditing(null);
      fetchData();
    } catch (e) { notify(apiErrorMessage(e, 'Gagal menyimpan'), false); } finally { setSaving(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Daftar Jabatan</div>
          <div className="erp-topbar-sub">Sumber: Struktur Organisasi HR</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari kode/nama..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
          <select className="erp-select" value={filterLevel} onChange={e => { setFilterLevel(e.target.value); setPage(1); }} style={{ width: 140 }}>
            <option value="">Semua Level</option>
            {jobLevels.map((l: any) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <select className="erp-select" value={filterRank} onChange={e => { setFilterRank(e.target.value); setPage(1); }} style={{ width: 140 }}>
            <option value="">Semua Rank</option>
            {jobRanks.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          {canOpenOrgChart && <Link className="erp-btn erp-btn-primary" title="Tambah, ubah nama, atau hapus jabatan" style={{ whiteSpace: 'nowrap' }} href={`${ORG_CHART}?tab=positions`}><Network size={14} /> Struktur Organisasi</Link>}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table erp-table-compact">
            <thead>
              <tr>
                <th style={{ width: 50 }}>No</th>
                <th style={{ width: 120 }}>Kode</th>
                <th>Jabatan</th>
                <th>Departemen</th>
                <th style={{ width: 150 }}>Level</th>
                <th style={{ width: 150 }}>Rank</th>
                <th style={{ textAlign: 'center', width: 80 }}>Status</th>
                <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <Briefcase size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>{search || filterLevel || filterRank ? 'Tidak ada jabatan yang cocok' : 'Belum ada jabatan. Tambahkan lewat Struktur Organisasi di Human Resource.'}</p>
                </td></tr>
              ) : items.map((item: any, idx: number) => (
                <tr key={item.id}>
                  <td>{(page - 1) * 20 + idx + 1}</td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code || '-'}</td>
                  <td style={{ fontWeight: 600 }}>{item.name}</td>
                  <td>{item.department?.name || '-'}</td>
                  <td>{item.job_level?.name || '-'}</td>
                  <td>{item.job_rank?.name || '-'}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626' }}>{item.is_active ? 'Aktif' : 'Non'}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                      {canUpdate && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Lengkapi"><Edit2 size={13} color="#3b82f6" /></button>}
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

      {editing && (
        <div className="erp-overlay" onClick={() => setEditing(null)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editing.name}{editing.department ? ` · ${editing.department.name}` : ''}</span>
              <button className="erp-btn-icon" onClick={() => setEditing(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Kode</label>
                  <input className="erp-input" value={form.code} maxLength={50} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="JT-001" />
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Job Level</label>
                  <select className="erp-select" value={form.job_level_id} onChange={e => setForm({ ...form, job_level_id: e.target.value })}>
                    <option value="">-- Pilih Level --</option>
                    {jobLevels.map((l: any) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Job Rank</label>
                  <select className="erp-select" value={form.job_rank_id} onChange={e => setForm({ ...form, job_rank_id: e.target.value })}>
                    <option value="">-- Pilih Rank --</option>
                    {jobRanks.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi jabatan..." />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Persyaratan</label>
                <textarea className="erp-textarea" rows={3} value={form.requirements} onChange={e => setForm({ ...form, requirements: e.target.value })} placeholder="Persyaratan jabatan..." />
              </div>
              <div className="erp-field" style={{ marginTop: 12, display: 'flex', alignItems: 'center' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Aktif
                </label>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setEditing(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

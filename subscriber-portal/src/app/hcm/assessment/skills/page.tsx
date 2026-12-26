'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, Wrench, Target, Grid3X3, TrendingDown } from 'lucide-react';
import { useEmployees } from '@/components/EmployeeSelect';

const METHODS = [
  { value: 'self_assessment', label: 'Self Assessment' },
  { value: 'manager_review', label: 'Manager Review' },
  { value: 'test', label: 'Test' },
  { value: 'interview', label: 'Interview' },
  { value: 'observation', label: 'Observation' },
  { value: 'certification', label: 'Certification' },
];

export default function SkillsPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/assessment/skills');
  const { nameOf } = useEmployees();
  const [tab, setTab] = useState<'categories' | 'definitions' | 'matrix' | 'gap'>('categories');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [matrixData, setMatrixData] = useState<any>(null);
  const [gapData, setGapData] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchCategories = useCallback(async () => {
    try { const res = await api.get('/hcm/assessment/skills/categories?limit=100'); setCategories(res.data || []); } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'matrix') {
        const res = await api.get('/hcm/assessment/skills/matrix');
        setMatrixData(res.data); setItems([]); setTotal(0); setTotalPages(1);
      } else if (tab === 'gap') {
        const res = await api.get('/hcm/assessment/skills/gap');
        setGapData(res.data); setItems([]); setTotal(0); setTotalPages(1);
      } else {
        const endpoint = tab === 'categories' ? '/hcm/assessment/skills/categories' : '/hcm/assessment/skills/definitions';
        const params = new URLSearchParams();
        params.set('page', String(page)); params.set('limit', '20');
        if (search) params.set('search', search);
        const res = await api.get(`${endpoint}?${params}`);
        setItems(res.data || []); setTotal(res.total || 0); setTotalPages(res.total_pages || 1);
      }
    } catch { } finally { setLoading(false); }
  }, [tab, page, search]);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);
  useEffect(() => { setPage(1); }, [tab]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => {
    setEditId(null);
    if (tab === 'categories') setForm({ code: '', name: '', description: '', is_active: true });
    else setForm({ category_id: '', code: '', name: '', description: '', proficiency_scale: '{"min":1,"max":5,"labels":["Beginner","Elementary","Intermediate","Advanced","Expert"]}', is_active: true });
    setShowModal(true);
  };
  const openEdit = (item: any) => {
    setEditId(item.id);
    if (tab === 'categories') {
      setForm({ code: item.code || '', name: item.name || '', description: item.description || '', is_active: item.is_active ?? true });
    } else {
      setForm({ category_id: item.category_id || '', code: item.code || '', name: item.name || '', description: item.description || '', proficiency_scale: typeof item.proficiency_scale === 'string' ? item.proficiency_scale : JSON.stringify(item.proficiency_scale || {}), is_active: item.is_active ?? true });
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    const codeField = form.code?.trim();
    const nameField = form.name?.trim();
    if (!codeField || !nameField) { notify('Kode dan Nama wajib diisi', false); return; }
    setSaving(true);
    try {
      const endpoint = tab === 'categories' ? '/hcm/assessment/skills/categories' : '/hcm/assessment/skills/definitions';
      const payload: any = { ...form };
      if (tab === 'definitions' && typeof payload.proficiency_scale === 'string') {
        try { payload.proficiency_scale = JSON.parse(payload.proficiency_scale); } catch { }
      }
      if (editId) { await api.put(`${endpoint}/${editId}`, payload); }
      else { await api.post(endpoint, payload); }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowModal(false); fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus "${name}"?`)) return;
    const endpoint = tab === 'categories' ? '/hcm/assessment/skills/categories' : '/hcm/assessment/skills/definitions';
    try { await api.delete(`${endpoint}/${id}`); notify('Berhasil dihapus'); fetchData(); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const levelColor = (level: number) => {
    if (level >= 5) return '#16a34a';
    if (level >= 4) return '#2563eb';
    if (level >= 3) return '#d97706';
    if (level >= 2) return '#ea580c';
    return '#dc2626';
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Skill Karyawan</div>
          <div className="erp-topbar-sub">Kelola skill categories, definitions, dan assessment</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {(tab === 'categories' || tab === 'definitions') && (
            <>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
                <input className="erp-input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari..." style={{ paddingLeft: 32, width: 180 }} />
              </div>
              {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
            </>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 4, padding: '0 16px', marginBottom: 12 }}>
        {([['categories', 'Kategori', Wrench], ['definitions', 'Definisi Skill', Target], ['matrix', 'Skill Matrix', Grid3X3], ['gap', 'Gap Analysis', TrendingDown]] as const).map(([key, label, Icon]) => (
          <button key={key} className="erp-btn" onClick={() => setTab(key as any)} style={{ fontSize: 12, padding: '6px 14px', background: tab === key ? '#2563eb' : undefined, color: tab === key ? '#fff' : undefined, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          {tab === 'matrix' ? (
            matrixData ? (
              <div style={{ overflow: 'auto' }}>
                <table className="erp-table erp-table-compact">
                  <thead>
                    <tr>
                      <th style={{ minWidth: 120 }}>Employee</th>
                      {matrixData.skills?.map((s: any) => (
                        <th key={s.id} style={{ textAlign: 'center', minWidth: 80, fontSize: 11 }}>{s.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrixData.employees?.length === 0 ? (
                      <tr><td colSpan={(matrixData.skills?.length || 0) + 1} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Belum ada data skill</td></tr>
                    ) : matrixData.employees?.map((emp: any) => (
                      <tr key={emp.employee_id}>
                        <td style={{ fontSize: 12, fontWeight: 600 }}>{nameOf(emp.employee_id)}</td>
                        {matrixData.skills?.map((s: any) => {
                          const sk = emp.skills[s.id];
                          return (
                            <td key={s.id} style={{ textAlign: 'center' }}>
                              {sk ? (
                                <div>
                                  <span style={{ fontWeight: 700, fontSize: 14, color: levelColor(sk.current_level) }}>{sk.current_level}</span>
                                  <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>/{sk.target_level}</span>
                                </div>
                              ) : <span style={{ color: 'var(--text-faint)', fontSize: 10 }}>-</span>}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Loading...</p>
          ) : tab === 'gap' ? (
            gapData ? (
              <div>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 20, fontSize: 12 }}>
                  <span>Total Gaps: <strong>{gapData.total_gaps}</strong></span>
                  <span>Skills with Gaps: <strong>{Object.keys(gapData.by_skill || {}).length}</strong></span>
                </div>
                <table className="erp-table erp-table-compact">
                  <thead>
                    <tr><th>Skill</th><th style={{ width: 80 }}>Avg Gap</th><th style={{ width: 100 }}>Employees</th></tr>
                  </thead>
                  <tbody>
                    {Object.entries(gapData.by_skill || {}).length === 0 ? (
                      <tr><td colSpan={3} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Tidak ada gap</td></tr>
                    ) : Object.entries(gapData.by_skill || {}).map(([sid, g]: any) => (
                      <tr key={sid}>
                        <td style={{ fontWeight: 600, fontSize: 12 }}>{g.skill_name}</td>
                        <td style={{ fontWeight: 700, color: g.avg_gap >= 3 ? '#dc2626' : g.avg_gap >= 2 ? '#d97706' : '#2563eb' }}>{g.avg_gap}</td>
                        <td style={{ fontSize: 12 }}>{g.employee_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>Loading...</p>
          ) : (
            <>
              <table className="erp-table erp-table-compact">
                <thead>
                  <tr>
                    <th style={{ width: 50 }}>No</th>
                    <th style={{ width: 120 }}>Kode</th>
                    <th>Nama</th>
                    {tab === 'definitions' && <th style={{ width: 130 }}>Kategori</th>}
                    <th>Deskripsi</th>
                    <th style={{ textAlign: 'center', width: 80 }}>Status</th>
                    <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr><td colSpan={tab === 'definitions' ? 7 : 6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      <Wrench size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p>
                    </td></tr>
                  ) : items.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td>{(page - 1) * 20 + idx + 1}</td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</td>
                      <td style={{ fontWeight: 600 }}>{item.name}</td>
                      {tab === 'definitions' && <td style={{ fontSize: 12 }}>{item.category?.name || '-'}</td>}
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.description || '-'}</td>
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
            </>
          )}
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 550 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} {tab === 'categories' ? 'Kategori Skill' : 'Definisi Skill'}</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Kode <span style={{ color: '#ef4444' }}>*</span></label><input className="erp-input" value={form.code || ''} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="SKL-001" /></div>
                <div className="erp-field"><label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label><input className="erp-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nama" /></div>
              </div>
              {tab === 'definitions' && (
                <div className="erp-field" style={{ marginTop: 12 }}>
                  <label className="erp-label">Kategori</label>
                  <select className="erp-select" value={form.category_id || ''} onChange={e => setForm({ ...form, category_id: e.target.value })}>
                    <option value="">-- Pilih Kategori --</option>
                    {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Deskripsi</label><textarea className="erp-textarea" rows={2} value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi..." /></div>
              {tab === 'definitions' && (
                <div className="erp-field" style={{ marginTop: 12 }}>
                  <label className="erp-label">Proficiency Scale (JSON)</label>
                  <textarea className="erp-textarea" rows={3} value={form.proficiency_scale || ''} onChange={e => setForm({ ...form, proficiency_scale: e.target.value })} placeholder='{"min":1,"max":5}' style={{ fontFamily: 'monospace', fontSize: 11 }} />
                </div>
              )}
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm({ ...form, is_active: e.target.checked })} /> Aktif
                </label>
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

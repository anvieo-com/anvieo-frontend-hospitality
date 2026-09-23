'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, Layers, GripVertical } from 'lucide-react';

export default function ProgramDataPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/job-kompetensi/program-data');
  const [items, setItems] = useState<any[]>([]);
  const [programCodes, setProgramCodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterProgram, setFilterProgram] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    program_code_id: '', code: '', name: '', description: '', objectives: '',
    duration_hours: '', max_participants: '', cost_estimate: '', is_active: true,
  });
  const [subPrograms, setSubPrograms] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchProgramCodes = useCallback(async () => {
    try {
      const res = await api.get('/hcm/job-kompetensi/program-code?limit=100');
      setProgramCodes(res.data || []);
    } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      if (filterProgram) params.set('program_code_id', filterProgram);
      const res = await api.get(`/hcm/job-kompetensi/program-data?${params}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, search, filterProgram]);

  useEffect(() => { fetchProgramCodes(); }, [fetchProgramCodes]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => {
    setEditId(null);
    setForm({ program_code_id: '', code: '', name: '', description: '', objectives: '', duration_hours: '', max_participants: '', cost_estimate: '', is_active: true });
    setSubPrograms([]);
    setShowModal(true);
  };

  const openEdit = async (item: any) => {
    setEditId(item.id);
    setForm({
      program_code_id: item.program_code_id || '',
      code: item.code || '',
      name: item.name || '',
      description: item.description || '',
      objectives: item.objectives || '',
      duration_hours: item.duration_hours?.toString() || '',
      max_participants: item.max_participants?.toString() || '',
      cost_estimate: item.cost_estimate?.toString() || '',
      is_active: item.is_active ?? true,
    });
    try {
      const res = await api.get(`/hcm/job-kompetensi/program-data/${item.id}`);
      const detail = res.data || item;
      setSubPrograms((detail.sub_programs || []).map((sp: any, idx: number) => ({
        code: sp.code || '', name: sp.name || '', description: sp.description || '',
        sequence: sp.sequence || idx + 1, is_active: sp.is_active ?? true,
      })));
    } catch {
      setSubPrograms((item.sub_programs || []).map((sp: any, idx: number) => ({
        code: sp.code || '', name: sp.name || '', description: sp.description || '',
        sequence: sp.sequence || idx + 1, is_active: sp.is_active ?? true,
      })));
    }
    setShowModal(true);
  };

  const addSubProgram = () => {
    setSubPrograms([...subPrograms, { code: '', name: '', description: '', sequence: subPrograms.length + 1, is_active: true }]);
  };

  const removeSubProgram = (idx: number) => {
    setSubPrograms(subPrograms.filter((_, i) => i !== idx));
  };

  const updateSubProgram = (idx: number, field: string, value: any) => {
    const updated = [...subPrograms];
    updated[idx] = { ...updated[idx], [field]: value };
    setSubPrograms(updated);
  };

  const handleSave = async () => {
    if (!form.code.trim() || !form.name.trim()) { notify('Kode dan Nama wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        program_code_id: form.program_code_id || null,
        duration_hours: form.duration_hours ? parseFloat(form.duration_hours) : null,
        max_participants: form.max_participants ? parseInt(form.max_participants) : null,
        cost_estimate: form.cost_estimate ? parseFloat(form.cost_estimate) : null,
        sub_programs: subPrograms,
      };
      if (editId) {
        await api.put(`/hcm/job-kompetensi/program-data/${editId}`, payload);
      } else {
        await api.post('/hcm/job-kompetensi/program-data', payload);
      }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowModal(false);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus data program "${name}"? Semua sub program akan ikut terhapus.`)) return;
    try {
      await api.delete(`/hcm/job-kompetensi/program-data/${id}`);
      notify('Berhasil dihapus');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const fmt = (n: any) => n ? new Intl.NumberFormat('id-ID').format(Number(n)) : '-';

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Data Program</div>
          <div className="erp-topbar-sub">Kelola data program pengembangan beserta sub program</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari kode/nama..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
          <select className="erp-select" value={filterProgram} onChange={e => { setFilterProgram(e.target.value); setPage(1); }} style={{ width: 160 }}>
            <option value="">Semua Program</option>
            {programCodes.map(p => <option key={p.id} value={p.id}>{p.code || p.program_code}</option>)}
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
                <th>Nama</th>
                <th style={{ width: 100 }}>Durasi (Jam)</th>
                <th style={{ width: 100 }}>Peserta</th>
                <th style={{ width: 120 }}>Estimasi Biaya</th>
                <th style={{ textAlign: 'center', width: 80 }}>Sub Prg</th>
                <th style={{ textAlign: 'center', width: 80 }}>Status</th>
                <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <Layers size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p>
                </td></tr>
              ) : items.map((item: any, idx: number) => (
                <tr key={item.id}>
                  <td>{(page - 1) * 20 + idx + 1}</td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</td>
                  <td style={{ fontWeight: 600 }}>{item.name}</td>
                  <td style={{ fontSize: 12 }}>{item.duration_hours ? fmt(item.duration_hours) : '-'}</td>
                  <td style={{ fontSize: 12, textAlign: 'center' }}>{item.max_participants || '-'}</td>
                  <td style={{ fontSize: 12 }}>{item.cost_estimate ? `Rp ${fmt(item.cost_estimate)}` : '-'}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: '#dbeafe', color: '#2563eb' }}>{item.sub_count || 0}</span>
                  </td>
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

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 720, maxHeight: '90vh', overflow: 'auto' }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Data Program</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-field" style={{ marginBottom: 12 }}>
                <label className="erp-label">Kode Program</label>
                <select className="erp-select" value={form.program_code_id} onChange={e => setForm({ ...form, program_code_id: e.target.value })}>
                  <option value="">-- Pilih --</option>
                  {programCodes.map(p => <option key={p.id} value={p.id}>{p.code || p.program_code} - {p.name || p.program_title}</option>)}
                </select>
              </div>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Kode <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="PD-001" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nama program" />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi program..." />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Objectives</label>
                <textarea className="erp-textarea" rows={2} value={form.objectives} onChange={e => setForm({ ...form, objectives: e.target.value })} placeholder="Tujuan program..." />
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Durasi (Jam)</label>
                  <input className="erp-input" type="number" value={form.duration_hours} onChange={e => setForm({ ...form, duration_hours: e.target.value })} placeholder="0" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Maks Peserta</label>
                  <input className="erp-input" type="number" value={form.max_participants} onChange={e => setForm({ ...form, max_participants: e.target.value })} placeholder="0" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Estimasi Biaya</label>
                  <input className="erp-input" type="number" value={form.cost_estimate} onChange={e => setForm({ ...form, cost_estimate: e.target.value })} placeholder="0" />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Aktif
                </label>
              </div>

              <div style={{ marginTop: 20, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <label className="erp-label" style={{ margin: 0, fontWeight: 700 }}>Sub Programs</label>
                  <button className="erp-btn" onClick={addSubProgram} style={{ fontSize: 11, padding: '4px 10px' }}><Plus size={12} /> Tambah Sub</button>
                </div>
                {subPrograms.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Belum ada sub program</div>
                ) : subPrograms.map((sp, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 8, padding: 8, background: 'var(--surface-hover, #f8fafc)', borderRadius: 6 }}>
                    <GripVertical size={14} style={{ color: 'var(--text-faint)', marginTop: 6 }} />
                    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '100px 1fr 1fr 60px 60px', gap: 6 }}>
                      <input className="erp-input" value={sp.code} onChange={e => updateSubProgram(idx, 'code', e.target.value)} placeholder="Kode" style={{ fontSize: 11 }} />
                      <input className="erp-input" value={sp.name} onChange={e => updateSubProgram(idx, 'name', e.target.value)} placeholder="Nama sub program" style={{ fontSize: 11 }} />
                      <input className="erp-input" value={sp.description} onChange={e => updateSubProgram(idx, 'description', e.target.value)} placeholder="Deskripsi" style={{ fontSize: 11 }} />
                      <input className="erp-input" type="number" value={sp.sequence} onChange={e => updateSubProgram(idx, 'sequence', parseInt(e.target.value) || 0)} placeholder="Seq" style={{ fontSize: 11, textAlign: 'center' }} />
                      <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
                        <input type="checkbox" checked={sp.is_active} onChange={e => updateSubProgram(idx, 'is_active', e.target.checked)} />
                        Aktif
                      </label>
                    </div>
                    <button className="erp-btn-icon" onClick={() => removeSubProgram(idx)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>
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
    </div>
  );
}

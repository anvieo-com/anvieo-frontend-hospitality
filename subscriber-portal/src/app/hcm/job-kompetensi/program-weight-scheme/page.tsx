'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, Scale, GripVertical } from 'lucide-react';

export default function ProgramWeightSchemePage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/job-kompetensi/program-weight-scheme');
  const [items, setItems] = useState<any[]>([]);
  const [programDataList, setProgramDataList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ code: '', name: '', description: '', is_active: true });
  const [weightItems, setWeightItems] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchProgramData = useCallback(async () => {
    try {
      const res = await api.get('/hcm/job-kompetensi/program-data?limit=100');
      setProgramDataList(res.data || []);
    } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      const res = await api.get(`/hcm/job-kompetensi/program-weight-scheme?${params}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { fetchProgramData(); }, [fetchProgramData]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const totalWeight = weightItems.reduce((sum, item) => sum + (parseFloat(item.weight_percentage) || 0), 0);
  const weightValid = Math.abs(totalWeight - 100) < 0.01 || weightItems.length === 0;

  const openAdd = () => {
    setEditId(null);
    setForm({ code: '', name: '', description: '', is_active: true });
    setWeightItems([]);
    setShowModal(true);
  };

  const openEdit = async (item: any) => {
    setEditId(item.id);
    setForm({
      code: item.code || '',
      name: item.name || '',
      description: item.description || '',
      is_active: item.is_active ?? true,
    });
    try {
      const res = await api.get(`/hcm/job-kompetensi/program-weight-scheme/${item.id}`);
      const detail = res.data || item;
      setWeightItems((detail.items || []).map((wi: any) => ({
        program_data_id: wi.program_data_id || '',
        weight_percentage: wi.weight_percentage?.toString() || '0',
        sequence: wi.sequence || 0,
      })));
    } catch {
      setWeightItems((item.items || []).map((wi: any) => ({
        program_data_id: wi.program_data_id || '',
        weight_percentage: wi.weight_percentage?.toString() || '0',
        sequence: wi.sequence || 0,
      })));
    }
    setShowModal(true);
  };

  const addWeightItem = () => {
    setWeightItems([...weightItems, { program_data_id: '', weight_percentage: '0', sequence: weightItems.length + 1 }]);
  };

  const removeWeightItem = (idx: number) => {
    setWeightItems(weightItems.filter((_, i) => i !== idx));
  };

  const updateWeightItem = (idx: number, field: string, value: any) => {
    const updated = [...weightItems];
    updated[idx] = { ...updated[idx], [field]: value };
    setWeightItems(updated);
  };

  const handleSave = async () => {
    if (!form.code.trim() || !form.name.trim()) { notify('Kode dan Nama wajib diisi', false); return; }
    if (!weightValid) { notify(`Total bobot harus 100%, saat ini ${totalWeight.toFixed(1)}%`, false); return; }
    if (weightItems.some(w => !w.program_data_id)) { notify('Semua item harus memilih program data', false); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        items: weightItems.map(w => ({
          program_data_id: w.program_data_id,
          weight_percentage: parseFloat(w.weight_percentage) || 0,
          sequence: w.sequence,
        })),
      };
      if (editId) {
        await api.put(`/hcm/job-kompetensi/program-weight-scheme/${editId}`, payload);
      } else {
        await api.post('/hcm/job-kompetensi/program-weight-scheme', payload);
      }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowModal(false);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus skema program "${name}"? Semua item bobot akan ikut terhapus.`)) return;
    try {
      await api.delete(`/hcm/job-kompetensi/program-weight-scheme/${id}`);
      notify('Berhasil dihapus');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const programDataName = (id: string) => {
    const pd = programDataList.find(p => p.id === id);
    return pd ? `${pd.code} - ${pd.name}` : id;
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Skema Program & Bobot</div>
          <div className="erp-topbar-sub">Kelola skema program pengembangan beserta bobot</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari kode/nama..." style={{ paddingLeft: 32, width: 200 }} />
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
                <th>Deskripsi</th>
                <th style={{ textAlign: 'center', width: 100 }}>Total Bobot</th>
                <th style={{ textAlign: 'center', width: 80 }}>Items</th>
                <th style={{ textAlign: 'center', width: 80 }}>Status</th>
                <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <Scale size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p>
                </td></tr>
              ) : items.map((item: any, idx: number) => (
                <tr key={item.id}>
                  <td>{(page - 1) * 20 + idx + 1}</td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</td>
                  <td style={{ fontWeight: 600 }}>{item.name}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-sub)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.description || '-'}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 700, background: Math.abs((item.total_weight || 0) - 100) < 0.01 ? '#dcfce7' : '#fee2e2', color: Math.abs((item.total_weight || 0) - 100) < 0.01 ? '#16a34a' : '#dc2626' }}>{item.total_weight || 0}%</span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: '#dbeafe', color: '#2563eb' }}>{item.items?.length || 0}</span>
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
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Skema Program</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Kode <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="WS-001" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nama skema" />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi skema..." />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Aktif
                </label>
              </div>

              <div style={{ marginTop: 20, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <label className="erp-label" style={{ margin: 0, fontWeight: 700 }}>
                    Weight Items
                    <span style={{ marginLeft: 8, padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: weightValid ? '#dcfce7' : '#fee2e2', color: weightValid ? '#16a34a' : '#dc2626' }}>
                      Total: {totalWeight.toFixed(1)}%
                    </span>
                  </label>
                  <button className="erp-btn" onClick={addWeightItem} style={{ fontSize: 11, padding: '4px 10px' }}><Plus size={12} /> Tambah Item</button>
                </div>
                {weightItems.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Belum ada weight item</div>
                ) : weightItems.map((wi, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 8, padding: 8, background: 'var(--surface-hover, #f8fafc)', borderRadius: 6 }}>
                    <GripVertical size={14} style={{ color: 'var(--text-faint)', marginTop: 6 }} />
                    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 100px 60px', gap: 6 }}>
                      <select className="erp-select" value={wi.program_data_id} onChange={e => updateWeightItem(idx, 'program_data_id', e.target.value)} style={{ fontSize: 11 }}>
                        <option value="">-- Pilih Program Data --</option>
                        {programDataList.map(pd => <option key={pd.id} value={pd.id}>{pd.code} - {pd.name}</option>)}
                      </select>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <input className="erp-input" type="number" step="0.01" value={wi.weight_percentage} onChange={e => updateWeightItem(idx, 'weight_percentage', e.target.value)} placeholder="0" style={{ fontSize: 11, textAlign: 'right' }} />
                        <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>%</span>
                      </div>
                      <input className="erp-input" type="number" value={wi.sequence} onChange={e => updateWeightItem(idx, 'sequence', parseInt(e.target.value) || 0)} placeholder="Seq" style={{ fontSize: 11, textAlign: 'center' }} />
                    </div>
                    <button className="erp-btn-icon" onClick={() => removeWeightItem(idx)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>
                  </div>
                ))}
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving || !weightValid}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

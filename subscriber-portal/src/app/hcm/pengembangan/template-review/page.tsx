'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, FileText, Copy } from 'lucide-react';

const TEMPLATE_TYPES = [
  { value: 'performance', label: 'Performance' },
  { value: 'competency', label: 'Competency' },
  { value: '360_feedback', label: '360 Feedback' },
  { value: 'self_assessment', label: 'Self Assessment' },
];

const DEFAULT_SCORING = [
  { score: 1, label: 'Poor', description: 'Sangat kurang' },
  { score: 2, label: 'Below Average', description: 'Di bawah rata-rata' },
  { score: 3, label: 'Average', description: 'Rata-rata' },
  { score: 4, label: 'Good', description: 'Baik' },
  { score: 5, label: 'Excellent', description: 'Sangat baik' },
];

export default function TemplateReviewPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/pengembangan/template-review');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [detailItem, setDetailItem] = useState<any>(null);
  const [form, setForm] = useState({ code: '', name: '', description: '', template_type: 'performance', is_active: true });
  const [sections, setSections] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      if (filterType) params.set('template_type', filterType);
      const res = await api.get(`/hcm/pengembangan/template-review?${params}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, search, filterType]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const emptySection = () => ({ section_name: '', description: '', weight: 0, max_score: 100, scoring_guide: DEFAULT_SCORING, sequence: 0 });

  const openAdd = () => {
    setEditId(null);
    setForm({ code: '', name: '', description: '', template_type: 'performance', is_active: true });
    setSections([emptySection()]);
    setShowModal(true);
  };
  const openEdit = async (item: any) => {
    try {
      const res = await api.get(`/hcm/pengembangan/template-review/${item.id}`);
      setEditId(item.id);
      setForm({
        code: res.data.code || '', name: res.data.name || '',
        description: res.data.description || '', template_type: res.data.template_type || 'performance',
        is_active: res.data.is_active ?? true,
      });
      setSections(res.data.sections?.length ? res.data.sections.map((s: any) => ({
        section_name: s.section_name || '', description: s.description || '',
        weight: s.weight || 0, max_score: s.max_score || 100,
        scoring_guide: s.scoring_guide || DEFAULT_SCORING, sequence: s.sequence || 0,
      })) : [emptySection()]);
      setShowModal(true);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
  };
  const viewDetail = async (id: string) => {
    try {
      const res = await api.get(`/hcm/pengembangan/template-review/${id}`);
      setDetailItem(res.data);
      setShowDetailModal(true);
    } catch (e: any) { notify(e?.message || 'Gagal memuat detail', false); }
  };

  const addSection = () => setSections([...sections, emptySection()]);
  const removeSection = (idx: number) => setSections(sections.filter((_, i) => i !== idx));
  const updateSection = (idx: number, field: string, value: any) => {
    const updated = [...sections];
    updated[idx] = { ...updated[idx], [field]: value };
    setSections(updated);
  };

  const handleSave = async () => {
    if (!form.code.trim() || !form.name.trim()) { notify('Kode dan Nama wajib diisi', false); return; }
    const totalWeight = sections.reduce((sum, s) => sum + (Number(s.weight) || 0), 0);
    if (sections.length > 0 && Math.abs(totalWeight - 100) > 0.01) { notify(`Total bobot section harus 100, saat ini ${totalWeight}`, false); return; }
    setSaving(true);
    try {
      const payload = { ...form, sections: sections.map((s, i) => ({ ...s, sequence: s.sequence || i + 1 })) };
      if (editId) { await api.put(`/hcm/pengembangan/template-review/${editId}`, payload); }
      else { await api.post('/hcm/pengembangan/template-review', payload); }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowModal(false); fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await api.post(`/hcm/pengembangan/template-review/${id}/duplicate`);
      notify('Template berhasil diduplikasi');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal duplikasi', false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus template "${name}"?`)) return;
    try { await api.delete(`/hcm/pengembangan/template-review/${id}`); notify('Berhasil dihapus'); fetchData(); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const typeLabel = (v: string) => TEMPLATE_TYPES.find(t => t.value === v)?.label || v;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Template Review</div>
          <div className="erp-topbar-sub">Kelola template penilaian kinerja</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari kode/nama..." style={{ paddingLeft: 32, width: 180 }} />
          </div>
          <select className="erp-select" value={filterType} onChange={e => { setFilterType(e.target.value); setPage(1); }} style={{ width: 140 }}>
            <option value="">Semua Tipe</option>
            {TEMPLATE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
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
                <th style={{ width: 120 }}>Tipe</th>
                <th style={{ width: 80 }}>Sections</th>
                <th style={{ textAlign: 'center', width: 80 }}>Status</th>
                <th style={{ width: 140, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <FileText size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p>
                </td></tr>
              ) : items.map((item: any, idx: number) => (
                <tr key={item.id}>
                  <td>{(page - 1) * 20 + idx + 1}</td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</td>
                  <td style={{ fontWeight: 600 }}>{item.name}</td>
                  <td style={{ fontSize: 11 }}>{typeLabel(item.template_type)}</td>
                  <td style={{ fontSize: 12, textAlign: 'center' }}>{item.sections?.length || 0}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626' }}>{item.is_active ? 'Aktif' : 'Non'}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                      <button className="erp-btn-icon" onClick={() => viewDetail(item.id)} title="Detail"><FileText size={13} color="#6366f1" /></button>
                      {canCreate && <button className="erp-btn-icon" onClick={() => handleDuplicate(item.id)} title="Duplikasi"><Copy size={13} color="#d97706" /></button>}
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
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 700, maxHeight: '90vh', overflow: 'auto' }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Template Review</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Kode <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="TPL-001" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nama template" />
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Tipe Template</label>
                  <select className="erp-select" value={form.template_type} onChange={e => setForm({ ...form, template_type: e.target.value })}>
                    {TEMPLATE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div className="erp-field" style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 4 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                    Aktif
                  </label>
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi template..." />
              </div>

              <div style={{ marginTop: 20, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="erp-label" style={{ margin: 0 }}>Sections (Total bobot: {sections.reduce((s, sec) => s + (Number(sec.weight) || 0), 0)}%)</label>
                <button className="erp-btn" onClick={addSection} style={{ fontSize: 11, padding: '4px 10px' }}><Plus size={12} /> Tambah Section</button>
              </div>
              {sections.map((sec, idx) => (
                <div key={idx} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 12, marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-faint)' }}>Section {idx + 1}</span>
                    {sections.length > 1 && <button className="erp-btn-icon" onClick={() => removeSection(idx)}><Trash2 size={12} color="#ef4444" /></button>}
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Nama Section <span style={{ color: '#ef4444' }}>*</span></label>
                      <input className="erp-input" value={sec.section_name} onChange={e => updateSection(idx, 'section_name', e.target.value)} placeholder="Nama section" />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Bobot (%)</label>
                      <input className="erp-input" type="number" value={sec.weight} onChange={e => updateSection(idx, 'weight', parseFloat(e.target.value) || 0)} />
                    </div>
                  </div>
                  <div className="erp-field" style={{ marginTop: 8 }}>
                    <label className="erp-label">Deskripsi</label>
                    <input className="erp-input" value={sec.description} onChange={e => updateSection(idx, 'description', e.target.value)} placeholder="Deskripsi section" />
                  </div>
                </div>
              ))}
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
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 700, maxHeight: '90vh', overflow: 'auto' }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail Template: {detailItem.name}</span>
              <button className="erp-btn-icon" onClick={() => setShowDetailModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div style={{ padding: 10, background: 'var(--bg-muted)', borderRadius: 8, fontSize: 12 }}>
                  <div style={{ color: 'var(--text-faint)', marginBottom: 4 }}>Kode</div>
                  <div style={{ fontWeight: 700, fontFamily: 'monospace' }}>{detailItem.code}</div>
                </div>
                <div style={{ padding: 10, background: 'var(--bg-muted)', borderRadius: 8, fontSize: 12 }}>
                  <div style={{ color: 'var(--text-faint)', marginBottom: 4 }}>Tipe</div>
                  <div style={{ fontWeight: 600 }}>{typeLabel(detailItem.template_type)}</div>
                </div>
              </div>
              {detailItem.description && <p style={{ fontSize: 12, marginBottom: 16 }}>{detailItem.description}</p>}
              <h4 style={{ fontSize: 13, marginBottom: 8 }}>Sections</h4>
              {detailItem.sections?.map((s: any, i: number) => (
                <div key={s.id} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 12, marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{s.section_name}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#2563eb' }}>{s.weight}%</span>
                  </div>
                  {s.description && <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>{s.description}</p>}
                  {s.scoring_guide && (
                    <div style={{ marginTop: 8, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {(Array.isArray(s.scoring_guide) ? s.scoring_guide : []).map((g: any, gi: number) => (
                        <span key={gi} style={{ padding: '2px 6px', borderRadius: 6, fontSize: 10, background: '#f3f4f6', color: '#374151' }}>{g.score}: {g.label}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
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

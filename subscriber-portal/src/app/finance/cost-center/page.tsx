'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit, Trash2, Save, X, Loader2, CheckCircle, AlertCircle, Target, ChevronRight, ChevronDown } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const emptyForm = { code: '', name: '', description: '', parent_id: '', budget_amount: '', is_active: true };

export default function CostCenterPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/finance/cost-center');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<any>({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      params.set('limit', '500');
      const res = await api.get(`/finance/cost-centers?${params}`);
      setItems(res.success ? (res.data || []) : []);
    } catch {} finally { setLoading(false); }
  }, [search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const buildTree = (list: any[]) => {
    const map: Record<string, any> = {};
    const roots: any[] = [];
    list.forEach(item => { map[item.id] = { ...item, children: [] }; });
    list.forEach(item => {
      if (item.parent_id && map[item.parent_id]) map[item.parent_id].children.push(map[item.id]);
      else roots.push(map[item.id]);
    });
    return roots;
  };

  const tree = buildTree(items);
  const toggleExpand = (id: string) => { const n = new Set(expanded); n.has(id) ? n.delete(id) : n.add(id); setExpanded(n); };

  const flatParents = items.map(i => ({ id: i.id, code: i.code, name: i.name }));

  const openCreate = (parentId: string | null = null) => { setEditId(null); setForm({ ...emptyForm, parent_id: parentId || '' }); setShowModal(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({ code: item.code, name: item.name, description: item.description || '', parent_id: item.parent_id || '', budget_amount: item.budget_amount || '', is_active: item.is_active });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.code || !form.name) { notify('Kode dan Nama wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload: any = { code: form.code, name: form.name, description: form.description, is_active: form.is_active };
      if (form.parent_id) payload.parent_id = form.parent_id;
      if (form.budget_amount) payload.budget_amount = parseFloat(form.budget_amount);
      if (editId) await api.put(`/finance/cost-centers/${editId}`, payload);
      else await api.post('/finance/cost-centers', payload);
      setShowModal(false); fetchData(); notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
    } catch (e: any) { notify(e?.message || 'Gagal', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus pusat biaya "${name}"?`)) return;
    try { await api.delete(`/finance/cost-centers/${id}`); fetchData(); notify('Berhasil dihapus'); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const renderItem = (item: any, depth = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expanded.has(item.id);
    return (
      <React.Fragment key={item.id}>
        <tr>
          <td style={{ paddingLeft: 16 + depth * 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {hasChildren ? (
                <button onClick={() => toggleExpand(item.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                  {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
              ) : <div style={{ width: 18 }} />}
              <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</span>
            </div>
          </td>
          <td style={{ fontWeight: depth === 0 ? 700 : 500, fontSize: 12 }}>{item.name}</td>
          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{item.budget_amount ? Number(item.budget_amount).toLocaleString('id-ID') : '-'}</td>
          <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626' }}>{item.is_active ? 'Aktif' : 'Non'}</span></td>
          <td style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
              {canCreate && <button className="erp-btn-icon" title="Tambah Sub" onClick={() => openCreate(item.id)}><Plus size={12} /></button>}
              {canUpdate && <button className="erp-btn-icon" title="Edit" onClick={() => openEdit(item)}><Edit size={12} /></button>}
              {canDelete && (!item.children || item.children.length === 0) && <button className="erp-btn-icon" title="Hapus" onClick={() => handleDelete(item.id, item.name)}><Trash2 size={12} color="var(--danger)" /></button>}
            </div>
          </td>
        </tr>
        {isExpanded && hasChildren && item.children.map((child: any) => renderItem(child, depth + 1))}
      </React.Fragment>
    );
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat pusat biaya..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Pusat Biaya</div>
          <div className="erp-topbar-sub">Kelola pusat biaya untuk alokasi departemen</div>
        </div>
        {canCreate && <button className="erp-btn erp-btn-primary" onClick={() => openCreate(null)}><Plus size={14} /> Tambah Pusat Biaya</button>}
      </div>

      <div className="erp-scroll">
        <div style={{ marginBottom: 16, position: 'relative', maxWidth: 320 }}>
          <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
          <input className="erp-input" style={{ paddingLeft: 30, fontSize: 12 }} placeholder="Cari kode/nama..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 130 }}>Kode</th>
                <th>Nama</th>
                <th style={{ width: 130, textAlign: 'right' }}>Anggaran</th>
                <th style={{ width: 80, textAlign: 'center' }}>Status</th>
                <th style={{ width: 110, textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><Target size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Belum ada pusat biaya.</p></td></tr>
              ) : tree.map(item => renderItem(item))}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)' }}>Total: {items.length} pusat biaya</div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit Pusat Biaya' : 'Tambah Pusat Biaya'}</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Kode *</label>
                  <input className="erp-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="CC001" style={{ fontFamily: 'monospace', fontWeight: 700 }} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Induk</label>
                  <select className="erp-select" value={form.parent_id} onChange={e => setForm({ ...form, parent_id: e.target.value })}>
                    <option value="">-- Tidak Ada (Root) --</option>
                    {flatParents.filter(p => p.id !== editId).map(p => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Nama *</label>
                <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Marketing" />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Anggaran</label>
                <input className="erp-input" type="number" value={form.budget_amount} onChange={e => setForm({ ...form, budget_amount: e.target.value })} placeholder="0" />
              </div>
              <div style={{ marginTop: 14, padding: '12px 16px', background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Aktif
                </label>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

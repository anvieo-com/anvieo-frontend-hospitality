'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import {
  Tag, AlertCircle, Plus, Search, RefreshCw, Trash2, Edit3,
  Headphones, Clock, ShieldAlert, CheckCircle2
} from 'lucide-react';

interface TicketCategoryItem {
  id: string;
  name: string;
  description?: string | null;
  created_at?: string | null;
}

interface TicketPriorityItem {
  id: string;
  name: string;
  level: number;
  color?: string | null;
  response_sla_hours?: number | null;
  resolution_sla_hours?: number | null;
  created_at?: string | null;
}

const PRESET_COLORS = ['#dc2626', '#ea580c', '#d97706', '#2563eb', '#64748b'];

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

export default function TicketCategoriesAndPrioritiesPage() {
  const { can } = useCrmPerm('settings');
  const canCreate = can('create');
  const canUpdate = can('update');
  const canDelete = can('delete');

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [activeTab, setActiveTab] = useState<'categories' | 'priorities'>('categories');
  const [categories, setCategories] = useState<TicketCategoryItem[]>([]);
  const [priorities, setPriorities] = useState<TicketPriorityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  // Drawer Form state
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [targetType, setTargetType] = useState<'category' | 'priority'>('category');

  // Category form data
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: '',
  });

  // Priority form data
  const [priorityForm, setPriorityForm] = useState({
    name: '',
    level: 1,
    color: '#dc2626',
    response_sla_hours: 2,
    resolution_sla_hours: 12,
  });

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteType, setDeleteType] = useState<'category' | 'priority'>('category');
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, priRes] = await Promise.all([
        api.get('/crm/masters/ticket-categories').catch(() => ({ data: [] })),
        api.get('/crm/masters/ticket-priorities').catch(() => ({ data: [] })),
      ]);
      setCategories(catRes.data || []);
      const priList: TicketPriorityItem[] = priRes.data || [];
      priList.sort((a, b) => (Number(a.level) || 0) - (Number(b.level) || 0));
      setPriorities(priList);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat kategori & prioritas tiket', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredCategories = useMemo(() => {
    if (!search.trim()) return categories;
    const q = search.toLowerCase();
    return categories.filter(
      c => c.name.toLowerCase().includes(q) || (c.description && c.description.toLowerCase().includes(q))
    );
  }, [categories, search]);

  const filteredPriorities = useMemo(() => {
    if (!search.trim()) return priorities;
    const q = search.toLowerCase();
    return priorities.filter(p => p.name.toLowerCase().includes(q));
  }, [priorities, search]);

  const openCreateCategory = () => {
    setEditingId(null);
    setTargetType('category');
    setCategoryForm({ name: '', description: '' });
    setShowDrawer(true);
  };

  const openEditCategory = (item: TicketCategoryItem) => {
    setEditingId(item.id);
    setTargetType('category');
    setCategoryForm({ name: item.name || '', description: item.description || '' });
    setShowDrawer(true);
  };

  const openCreatePriority = () => {
    setEditingId(null);
    setTargetType('priority');
    const maxLevel = priorities.reduce((max, p) => Math.max(max, Number(p.level) || 0), 0);
    setPriorityForm({
      name: '',
      level: maxLevel + 1,
      color: PRESET_COLORS[priorities.length % PRESET_COLORS.length] || '#2563eb',
      response_sla_hours: 4,
      resolution_sla_hours: 24,
    });
    setShowDrawer(true);
  };

  const openEditPriority = (item: TicketPriorityItem) => {
    setEditingId(item.id);
    setTargetType('priority');
    setPriorityForm({
      name: item.name || '',
      level: Number(item.level) || 1,
      color: item.color || '#2563eb',
      response_sla_hours: Number(item.response_sla_hours) || 4,
      resolution_sla_hours: Number(item.resolution_sla_hours) || 24,
    });
    setShowDrawer(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (targetType === 'category') {
        if (!categoryForm.name.trim()) return notify('Nama kategori wajib diisi', false);
        const payload = {
          name: categoryForm.name.trim(),
          description: categoryForm.description.trim() || null,
        };
        if (editingId) {
          await api.put(`/crm/masters/ticket-categories/${editingId}`, payload);
          notify('Kategori tiket berhasil diperbarui');
        } else {
          await api.post('/crm/masters/ticket-categories', payload);
          notify('Kategori tiket baru berhasil ditambahkan');
        }
      } else {
        if (!priorityForm.name.trim()) return notify('Nama prioritas wajib diisi', false);
        const payload = {
          name: priorityForm.name.trim(),
          level: Number(priorityForm.level) || 1,
          color: priorityForm.color || '#2563eb',
          response_sla_hours: Number(priorityForm.response_sla_hours) || 4,
          resolution_sla_hours: Number(priorityForm.resolution_sla_hours) || 24,
        };
        if (editingId) {
          await api.put(`/crm/masters/ticket-priorities/${editingId}`, payload);
          notify('Prioritas tiket berhasil diperbarui');
        } else {
          await api.post('/crm/masters/ticket-priorities', payload);
          notify('Prioritas tiket baru berhasil ditambahkan');
        }
      }
      setShowDrawer(false);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menyimpan data', false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const slug = deleteType === 'category' ? 'ticket-categories' : 'ticket-priorities';
      await api.delete(`/crm/masters/${slug}/${deleteTarget.id}`);
      notify(`${deleteType === 'category' ? 'Kategori' : 'Prioritas'} berhasil dihapus`);
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menghapus data', false);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat data...'} />

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Kategori & Prioritas Ticket</div>
          <div className="erp-topbar-sub">Kelola klasifikasi tiket dan batas waktu penanganan (SLA) customer support</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link href="/crm/support/tickets" className="erp-btn">
            <Headphones size={14} /> Tiket Support
          </Link>
          <Link href="/crm/master/sla-rules" className="erp-btn">
            <Clock size={14} /> Aturan SLA
          </Link>
          {canCreate && (
            <button
              className="erp-btn erp-btn-primary"
              onClick={activeTab === 'categories' ? openCreateCategory : openCreatePriority}
            >
              <Plus size={14} /> Tambah {activeTab === 'categories' ? 'Kategori' : 'Prioritas'}
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* SUMMARY METRICS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', border: activeTab === 'categories' ? '2px solid #2563eb' : '1px solid var(--border)' }} onClick={() => setActiveTab('categories')}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#dbeafe', color: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <Tag size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>TOTAL KATEGORI TIKET</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{categories.length}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', border: activeTab === 'priorities' ? '2px solid #d97706' : '1px solid var(--border)' }} onClick={() => setActiveTab('priorities')}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <AlertCircle size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>LEVEL PRIORITAS</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#d97706' }}>{priorities.length}</div>
            </div>
          </div>
        </div>

        {/* TAB SWITCHER */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
          <button
            className={`erp-btn ${activeTab === 'categories' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('categories')}
          >
            <Tag size={14} /> Kategori Tiket ({categories.length})
          </button>
          <button
            className={`erp-btn ${activeTab === 'priorities' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('priorities')}
          >
            <AlertCircle size={14} /> Tingkat Prioritas ({priorities.length})
          </button>
        </div>

        {/* SEARCH BAR */}
        <div className="erp-card" style={{ padding: 12, marginBottom: 16, display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8, flex: 1, minWidth: 260, maxWidth: 400 }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-sub)' }} />
              <input
                className="erp-input"
                placeholder={`Cari ${activeTab === 'categories' ? 'kategori' : 'prioritas'} tiket...`}
                style={{ paddingLeft: 32 }}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            {search && (
              <button className="erp-btn" onClick={() => setSearch('')}>Reset</button>
            )}
          </div>
          <button className="erp-btn" onClick={fetchData} title="Refresh Data">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {/* CATEGORIES TABLE */}
        {activeTab === 'categories' && (
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 60, textAlign: 'center' }}>No</th>
                  <th>Nama Kategori</th>
                  <th>Deskripsi Cakupan</th>
                  <th style={{ width: 140 }}>Dibuat</th>
                  <th style={{ width: 110, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.length === 0 && !loading ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                      <Tag size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} />
                      Tidak ada data kategori tiket.
                    </td>
                  </tr>
                ) : (
                  filteredCategories.map((item, idx) => (
                    <tr key={item.id}>
                      <td style={{ textAlign: 'center', color: 'var(--text-sub)', fontSize: 12 }}>{idx + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Tag size={14} style={{ color: '#2563eb' }} />
                          <span style={{ fontWeight: 700, fontSize: 13 }}>{item.name}</span>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-sub)', fontSize: 12 }}>{item.description || '-'}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>{fmtDate(item.created_at)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 4 }}>
                          {canUpdate && (
                            <button
                              className="erp-btn-icon"
                              title="Edit Kategori"
                              onClick={() => openEditCategory(item)}
                            >
                              <Edit3 size={14} style={{ color: '#2563eb' }} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              className="erp-btn-icon"
                              title="Hapus Kategori"
                              onClick={() => {
                                setDeleteTarget({ id: item.id, name: item.name });
                                setDeleteType('category');
                              }}
                            >
                              <Trash2 size={14} style={{ color: '#dc2626' }} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* PRIORITIES TABLE */}
        {activeTab === 'priorities' && (
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 80, textAlign: 'center' }}>Level</th>
                  <th>Nama Prioritas</th>
                  <th style={{ width: 140 }}>Warna Badge</th>
                  <th style={{ width: 170 }}>SLA Respon Maksimal</th>
                  <th style={{ width: 170 }}>SLA Resolusi Maksimal</th>
                  <th style={{ width: 110, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredPriorities.length === 0 && !loading ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                      <AlertCircle size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} />
                      Tidak ada data level prioritas.
                    </td>
                  </tr>
                ) : (
                  filteredPriorities.map((item) => {
                    const color = item.color || '#2563eb';
                    return (
                      <tr key={item.id}>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ fontWeight: 800, fontSize: 13, color: 'var(--text-sub)' }}>
                            Level {item.level}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ width: 10, height: 10, borderRadius: '50%', background: color }} />
                            <span style={{ fontWeight: 700, fontSize: 13 }}>{item.name}</span>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px 8px', borderRadius: 6, background: `${color}1a`, color, fontSize: 11, fontWeight: 700 }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
                            {color.toUpperCase()}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600 }}>
                            <Clock size={13} style={{ color: '#2563eb' }} />
                            <span>{item.response_sla_hours ? `${item.response_sla_hours} Jam` : '-'}</span>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600 }}>
                            <Clock size={13} style={{ color: '#d97706' }} />
                            <span>{item.resolution_sla_hours ? `${item.resolution_sla_hours} Jam` : '-'}</span>
                          </div>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 4 }}>
                            {canUpdate && (
                              <button
                                className="erp-btn-icon"
                                title="Edit Prioritas"
                                onClick={() => openEditPriority(item)}
                              >
                                <Edit3 size={14} style={{ color: '#2563eb' }} />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                className="erp-btn-icon"
                                title="Hapus Prioritas"
                                onClick={() => {
                                  setDeleteTarget({ id: item.id, name: item.name });
                                  setDeleteType('priority');
                                }}
                              >
                                <Trash2 size={14} style={{ color: '#dc2626' }} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE / EDIT DRAWER */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={() => !saving && setShowDrawer(false)}>
          <div className="erp-drawer" style={{ width: 440 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div className="erp-drawer-title">
                {targetType === 'category'
                  ? editingId ? 'Edit Kategori Tiket' : 'Tambah Kategori Tiket'
                  : editingId ? 'Edit Prioritas Tiket' : 'Tambah Prioritas Tiket'}
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)} disabled={saving}>×</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {targetType === 'category' ? (
                    <>
                      <div className="erp-field">
                        <label className="erp-label">Nama Kategori Tiket *</label>
                        <input
                          className="erp-input"
                          placeholder="cth. Bug Teknis, Permintaan Fitur, Kendala Billing..."
                          value={categoryForm.name}
                          onChange={e => setCategoryForm({ ...categoryForm, name: e.target.value })}
                          required
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Deskripsi Kategori</label>
                        <textarea
                          className="erp-textarea"
                          placeholder="Penjelasan jenis kendala yang termasuk dalam kategori ini..."
                          rows={3}
                          value={categoryForm.description}
                          onChange={e => setCategoryForm({ ...categoryForm, description: e.target.value })}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="erp-form-row">
                        <div className="erp-field" style={{ flex: 2 }}>
                          <label className="erp-label">Nama Prioritas *</label>
                          <input
                            className="erp-input"
                            placeholder="cth. Critical, High, Medium, Low..."
                            value={priorityForm.name}
                            onChange={e => setPriorityForm({ ...priorityForm, name: e.target.value })}
                            required
                          />
                        </div>
                        <div className="erp-field" style={{ flex: 1 }}>
                          <label className="erp-label">Level Urutan (1 = Tertinggi)</label>
                          <input
                            type="number"
                            min={1}
                            max={99}
                            className="erp-input"
                            value={priorityForm.level}
                            onChange={e => setPriorityForm({ ...priorityForm, level: Number(e.target.value) })}
                            required
                          />
                        </div>
                      </div>

                      <div className="erp-form-row">
                        <div className="erp-field">
                          <label className="erp-label">Target Respon SLA (Jam)</label>
                          <input
                            type="number"
                            min={1}
                            className="erp-input"
                            value={priorityForm.response_sla_hours}
                            onChange={e => setPriorityForm({ ...priorityForm, response_sla_hours: Number(e.target.value) })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Target Resolusi SLA (Jam)</label>
                          <input
                            type="number"
                            min={1}
                            className="erp-input"
                            value={priorityForm.resolution_sla_hours}
                            onChange={e => setPriorityForm({ ...priorityForm, resolution_sla_hours: Number(e.target.value) })}
                          />
                        </div>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Warna Badge</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                          {PRESET_COLORS.map(c => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setPriorityForm({ ...priorityForm, color: c })}
                              style={{
                                width: 28,
                                height: 28,
                                borderRadius: '50%',
                                background: c,
                                border: priorityForm.color === c ? '3px solid var(--text-main)' : '2px solid transparent',
                                cursor: 'pointer',
                                outline: 'none'
                              }}
                            />
                          ))}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                          <input
                            type="color"
                            value={priorityForm.color}
                            onChange={e => setPriorityForm({ ...priorityForm, color: e.target.value })}
                            style={{ width: 36, height: 32, border: 'none', background: 'transparent', cursor: 'pointer' }}
                          />
                          <input
                            className="erp-input"
                            placeholder="#2563eb"
                            value={priorityForm.color}
                            onChange={e => setPriorityForm({ ...priorityForm, color: e.target.value })}
                            style={{ width: 120, textTransform: 'uppercase' }}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)} disabled={saving}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      <CrmConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Hapus ${deleteType === 'category' ? 'Kategori Tiket' : 'Prioritas Tiket'}`}
        message={
          deleteTarget ? (
            <span>
              Apakah Anda yakin ingin menghapus {deleteType === 'category' ? 'kategori' : 'prioritas'} <strong>{deleteTarget.name}</strong>? Data tiket sebelumnya tidak akan terhapus.
            </span>
          ) : ''
        }
        confirmText="Hapus"
        type="danger"
        loading={deleteLoading}
      />
    </div>
  );
}

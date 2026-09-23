'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import {
  Clock, Plus, Search, RefreshCw, Trash2, Edit3, Headphones,
  Tag, AlertCircle, CheckCircle2, XCircle
} from 'lucide-react';

interface SLARuleItem {
  id: string;
  name: string;
  category_id?: string | null;
  priority_id?: string | null;
  response_hours: number;
  resolution_hours: number;
  is_active?: boolean;
  created_at?: string | null;
}

interface OptionItem {
  id: string;
  name: string;
  color?: string | null;
}

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

export default function SLARulesPage() {
  const { can } = useCrmPerm('settings');
  const canCreate = can('create');
  const canUpdate = can('update');
  const canDelete = can('delete');

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [items, setItems] = useState<SLARuleItem[]>([]);
  const [categories, setCategories] = useState<OptionItem[]>([]);
  const [priorities, setPriorities] = useState<OptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  // Drawer Form state
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingItem, setEditingItem] = useState<SLARuleItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    priority_id: '',
    response_hours: 4,
    resolution_hours: 24,
    is_active: true,
  });

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<SLARuleItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [rulesRes, catRes, priRes] = await Promise.all([
        api.get('/crm/masters/sla-rules?all=true'),
        api.get('/crm/masters/ticket-categories').catch(() => ({ data: [] })),
        api.get('/crm/masters/ticket-priorities').catch(() => ({ data: [] })),
      ]);
      setItems(rulesRes.data || []);
      setCategories(catRes.data || []);
      setPriorities(priRes.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat aturan SLA', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Lookup maps
  const categoryMap = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach(c => m.set(c.id, c.name));
    return m;
  }, [categories]);

  const priorityMap = useMemo(() => {
    const m = new Map<string, OptionItem>();
    priorities.forEach(p => m.set(p.id, p));
    return m;
  }, [priorities]);

  const filteredItems = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(
      i =>
        i.name.toLowerCase().includes(q) ||
        (i.category_id && categoryMap.get(i.category_id)?.toLowerCase().includes(q)) ||
        (i.priority_id && priorityMap.get(i.priority_id)?.name.toLowerCase().includes(q))
    );
  }, [items, search, categoryMap, priorityMap]);

  const openCreateDrawer = () => {
    setEditingItem(null);
    setFormData({
      name: '',
      category_id: categories[0]?.id || '',
      priority_id: priorities[0]?.id || '',
      response_hours: 4,
      resolution_hours: 24,
      is_active: true,
    });
    setShowDrawer(true);
  };

  const openEditDrawer = (item: SLARuleItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name || '',
      category_id: item.category_id || '',
      priority_id: item.priority_id || '',
      response_hours: Number(item.response_hours) || 4,
      resolution_hours: Number(item.resolution_hours) || 24,
      is_active: item.is_active !== false,
    });
    setShowDrawer(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return notify('Nama aturan SLA wajib diisi', false);
    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        category_id: formData.category_id || null,
        priority_id: formData.priority_id || null,
        response_hours: Number(formData.response_hours) || 4,
        resolution_hours: Number(formData.resolution_hours) || 24,
        is_active: formData.is_active,
      };

      if (editingItem) {
        await api.put(`/crm/masters/sla-rules/${editingItem.id}`, payload);
        notify('Aturan SLA berhasil diperbarui');
      } else {
        await api.post('/crm/masters/sla-rules', payload);
        notify('Aturan SLA baru berhasil ditambahkan');
      }
      setShowDrawer(false);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menyimpan aturan SLA', false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/crm/masters/sla-rules/${deleteTarget.id}`);
      notify('Aturan SLA berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menghapus aturan SLA', false);
    } finally {
      setDeleteLoading(false);
    }
  };

  const totalRules = items.length;
  const activeRules = items.filter(r => r.is_active !== false).length;
  const minResponse = totalRules ? Math.min(...items.map(r => Number(r.response_hours) || 999)) : 0;
  const minResolution = totalRules ? Math.min(...items.map(r => Number(r.resolution_hours) || 999)) : 0;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat data...'} />

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Aturan SLA (Service Level Agreement)</div>
          <div className="erp-topbar-sub">Kelola batas waktu target respon dan resolusi penanganan tiket support pelanggan</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link href="/crm/support/tickets" className="erp-btn">
            <Headphones size={14} /> Tiket Support
          </Link>
          <Link href="/crm/master/ticket-categories" className="erp-btn">
            <Tag size={14} /> Kategori & Prioritas
          </Link>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
              <Plus size={14} /> Tambah Aturan SLA
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* SUMMARY METRICS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#dbeafe', color: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <Clock size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>TOTAL ATURAN SLA</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{totalRules}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>ATURAN AKTIF</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#059669' }}>{activeRules}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#ede9fe', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <Clock size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>TARGET RESPON TERCEPAT</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#7c3aed' }}>{minResponse > 0 && minResponse < 999 ? `${minResponse} Jam` : '-'}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <Clock size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>TARGET RESOLUSI TERCEPAT</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#d97706' }}>{minResolution > 0 && minResolution < 999 ? `${minResolution} Jam` : '-'}</div>
            </div>
          </div>
        </div>

        {/* SEARCH BAR */}
        <div className="erp-card" style={{ padding: 12, marginBottom: 16, display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8, flex: 1, minWidth: 260, maxWidth: 400 }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-sub)' }} />
              <input
                className="erp-input"
                placeholder="Cari nama aturan, kategori, prioritas..."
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

        {/* DATA TABLE */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 60, textAlign: 'center' }}>No</th>
                <th>Nama Aturan SLA</th>
                <th>Kategori Tiket</th>
                <th>Prioritas Tiket</th>
                <th style={{ width: 170 }}>Target Respon</th>
                <th style={{ width: 170 }}>Target Resolusi</th>
                <th style={{ width: 120, textAlign: 'center' }}>Status</th>
                <th style={{ width: 140 }}>Dibuat</th>
                <th style={{ width: 110, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 && !loading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                    <Clock size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} />
                    Tidak ada data aturan SLA.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => {
                  const pri = item.priority_id ? priorityMap.get(item.priority_id) : null;
                  const priColor = pri?.color || '#2563eb';
                  return (
                    <tr key={item.id}>
                      <td style={{ textAlign: 'center', color: 'var(--text-sub)', fontSize: 12 }}>{idx + 1}</td>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{item.name}</div>
                      </td>
                      <td>
                        {item.category_id && categoryMap.get(item.category_id) ? (
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700, background: '#dbeafe', color: '#1d4ed8' }} className="dark-keep-bg">
                            {categoryMap.get(item.category_id)}
                          </span>
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>Semua Kategori</span>
                        )}
                      </td>
                      <td>
                        {pri ? (
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700, background: `${priColor}1a`, color: priColor }}>
                            {pri.name}
                          </span>
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>Semua Prioritas</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600 }}>
                          <Clock size={13} style={{ color: '#2563eb' }} />
                          <span>{item.response_hours} Jam</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600 }}>
                          <Clock size={13} style={{ color: '#d97706' }} />
                          <span>{item.resolution_hours} Jam</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {item.is_active !== false ? (
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#d1fae5', color: '#059669' }} className="dark-keep-bg">
                            Aktif
                          </span>
                        ) : (
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#f1f5f9', color: '#64748b' }} className="dark-keep-bg">
                            Non-aktif
                          </span>
                        )}
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>{fmtDate(item.created_at)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 4 }}>
                          {canUpdate && (
                            <button
                              className="erp-btn-icon"
                              title="Edit Aturan"
                              onClick={() => openEditDrawer(item)}
                            >
                              <Edit3 size={14} style={{ color: '#2563eb' }} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              className="erp-btn-icon"
                              title="Hapus Aturan"
                              onClick={() => setDeleteTarget(item)}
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
      </div>

      {/* CREATE / EDIT DRAWER */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={() => !saving && setShowDrawer(false)}>
          <div className="erp-drawer" style={{ width: 460 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div className="erp-drawer-title">
                {editingItem ? 'Edit Aturan SLA' : 'Tambah Aturan SLA Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)} disabled={saving}>×</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Aturan SLA *</label>
                    <input
                      className="erp-input"
                      placeholder="cth. SLA Standar Critical Bug, SLA Billing Inquiry..."
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Kategori Tiket</label>
                      <select
                        className="erp-select"
                        value={formData.category_id}
                        onChange={e => setFormData({ ...formData, category_id: e.target.value })}
                      >
                        <option value="">Semua Kategori</option>
                        {categories.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Tingkat Prioritas</label>
                      <select
                        className="erp-select"
                        value={formData.priority_id}
                        onChange={e => setFormData({ ...formData, priority_id: e.target.value })}
                      >
                        <option value="">Semua Prioritas</option>
                        {priorities.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Target Respon (Jam) *</label>
                      <input
                        type="number"
                        min={1}
                        className="erp-input"
                        value={formData.response_hours}
                        onChange={e => setFormData({ ...formData, response_hours: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Target Resolusi (Jam) *</label>
                      <input
                        type="number"
                        min={1}
                        className="erp-input"
                        value={formData.resolution_hours}
                        onChange={e => setFormData({ ...formData, resolution_hours: Number(e.target.value) })}
                        required
                      />
                    </div>
                  </div>

                  <div style={{ padding: 12, background: 'var(--surface-hover)', borderRadius: 8, border: '1px solid var(--border)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={formData.is_active}
                        onChange={e => setFormData({ ...formData, is_active: e.target.checked })}
                        style={{ accentColor: '#3b82f6' }}
                      />
                      <span>Status Aktif (Diterapkan saat tiket baru dibuat)</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)} disabled={saving}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Tambah Aturan'}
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
        title="Hapus Aturan SLA"
        message={
          deleteTarget ? (
            <span>
              Apakah Anda yakin ingin menghapus aturan SLA <strong>{deleteTarget.name}</strong>?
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

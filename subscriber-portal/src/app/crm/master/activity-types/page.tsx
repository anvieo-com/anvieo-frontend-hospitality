'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import {
  Activity, Plus, Search, RefreshCw, Trash2, Edit3, Calendar,
  BarChart3, CheckCircle2, XCircle
} from 'lucide-react';

interface ActivityTypeItem {
  id: string;
  name: string;
  code?: string | null;
  color?: string | null;
  is_active?: boolean;
  created_at?: string | null;
}

const PRESET_COLORS = [
  '#3b82f6', '#0ea5e9', '#10b981', '#059669', '#f59e0b',
  '#d97706', '#8b5cf6', '#ec4899', '#64748b', '#ef4444'
];

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

export default function ActivityTypesPage() {
  const { can } = useCrmPerm('settings');
  const canCreate = can('create');
  const canUpdate = can('update');
  const canDelete = can('delete');

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [items, setItems] = useState<ActivityTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  // Drawer Form state
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingItem, setEditingItem] = useState<ActivityTypeItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    color: '#3b82f6',
    is_active: true,
  });

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<ActivityTypeItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/masters/activity-types?all=true');
      const data: ActivityTypeItem[] = res.data || [];
      setItems(data);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat tipe aktivitas', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredItems = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(
      i =>
        i.name.toLowerCase().includes(q) ||
        (i.code && i.code.toLowerCase().includes(q))
    );
  }, [items, search]);

  const openCreateDrawer = () => {
    setEditingItem(null);
    setFormData({
      name: '',
      code: '',
      color: PRESET_COLORS[items.length % PRESET_COLORS.length] || '#3b82f6',
      is_active: true,
    });
    setShowDrawer(true);
  };

  const openEditDrawer = (item: ActivityTypeItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name || '',
      code: item.code || '',
      color: item.color || '#3b82f6',
      is_active: item.is_active !== false,
    });
    setShowDrawer(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return notify('Nama tipe aktivitas wajib diisi', false);
    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        code: formData.code.trim().toLowerCase() || null,
        color: formData.color || '#3b82f6',
        is_active: formData.is_active,
      };

      if (editingItem) {
        await api.put(`/crm/masters/activity-types/${editingItem.id}`, payload);
        notify('Tipe aktivitas berhasil diperbarui');
      } else {
        await api.post('/crm/masters/activity-types', payload);
        notify('Tipe aktivitas baru berhasil ditambahkan');
      }
      setShowDrawer(false);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menyimpan tipe aktivitas', false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/crm/masters/activity-types/${deleteTarget.id}`);
      notify('Tipe aktivitas berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menghapus tipe aktivitas', false);
    } finally {
      setDeleteLoading(false);
    }
  };

  const totalTypes = items.length;
  const activeTypes = items.filter(i => i.is_active !== false).length;
  const inactiveTypes = totalTypes - activeTypes;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat data...'} />

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Tipe Aktivitas Sales</div>
          <div className="erp-topbar-sub">Kelola jenis aktivitas dan pencatatan interaksi sales (Meeting, Call, Email, Demo, Visit, dll)</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link href="/crm/activities" className="erp-btn">
            <Calendar size={14} /> Daftar Aktivitas
          </Link>
          <Link href="/crm/activities/reports" className="erp-btn">
            <BarChart3 size={14} /> Laporan Aktivitas
          </Link>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
              <Plus size={14} /> Tambah Tipe Aktivitas
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* SUMMARY METRICS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#dbeafe', color: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <Activity size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>TOTAL TIPE AKTIVITAS</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{totalTypes}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>TIPE AKTIF</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#059669' }}>{activeTypes}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f1f5f9', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <XCircle size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>NON-AKTIF</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#64748b' }}>{inactiveTypes}</div>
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
                placeholder="Cari tipe aktivitas..."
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
                <th>Nama Aktivitas</th>
                <th style={{ width: 140 }}>Kode Sistem</th>
                <th style={{ width: 140 }}>Warna Kalender</th>
                <th style={{ width: 120, textAlign: 'center' }}>Status</th>
                <th style={{ width: 140 }}>Dibuat</th>
                <th style={{ width: 110, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 && !loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                    <Activity size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} />
                    Tidak ada data tipe aktivitas.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => {
                  const color = item.color || '#3b82f6';
                  return (
                    <tr key={item.id}>
                      <td style={{ textAlign: 'center', color: 'var(--text-sub)', fontSize: 12 }}>{idx + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ width: 12, height: 12, borderRadius: '50%', background: color }} />
                          <span style={{ fontWeight: 700, fontSize: 13 }}>{item.name}</span>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 700, fontSize: 11, padding: '2px 6px', borderRadius: 4, background: 'var(--border)', color: 'var(--text-main)' }}>
                          {item.code || '-'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px 8px', borderRadius: 6, background: `${color}1a`, color, fontSize: 11, fontWeight: 700 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
                          {color.toUpperCase()}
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
                              title="Edit Tipe"
                              onClick={() => openEditDrawer(item)}
                            >
                              <Edit3 size={14} style={{ color: '#2563eb' }} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              className="erp-btn-icon"
                              title="Hapus Tipe"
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
          <div className="erp-drawer" style={{ width: 440 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div className="erp-drawer-title">
                {editingItem ? 'Edit Tipe Aktivitas' : 'Tambah Tipe Aktivitas Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)} disabled={saving}>×</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Tipe Aktivitas *</label>
                    <input
                      className="erp-input"
                      placeholder="cth. Meeting Online, Demo Presentasi, WhatsApp Chat, Site Visit..."
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Kode Singkat (Slug)</label>
                    <input
                      className="erp-input"
                      placeholder="cth. meeting, call, email, demo, visit..."
                      value={formData.code}
                      onChange={e => setFormData({ ...formData, code: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Pilihan Warna Kalender / Badge</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                      {PRESET_COLORS.map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setFormData({ ...formData, color: c })}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            background: c,
                            border: formData.color === c ? '3px solid var(--text-main)' : '2px solid transparent',
                            cursor: 'pointer',
                            outline: 'none'
                          }}
                        />
                      ))}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                      <input
                        type="color"
                        value={formData.color}
                        onChange={e => setFormData({ ...formData, color: e.target.value })}
                        style={{ width: 36, height: 32, border: 'none', background: 'transparent', cursor: 'pointer' }}
                      />
                      <input
                        className="erp-input"
                        placeholder="#3b82f6"
                        value={formData.color}
                        onChange={e => setFormData({ ...formData, color: e.target.value })}
                        style={{ width: 120, textTransform: 'uppercase' }}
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
                      <span>Status Aktif (Tersedia saat mencatat aktivitas sales)</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)} disabled={saving}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Tambah Tipe'}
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
        title="Hapus Tipe Aktivitas"
        message={
          deleteTarget ? (
            <span>
              Apakah Anda yakin ingin menghapus tipe aktivitas <strong>{deleteTarget.name}</strong>? Data riwayat aktivitas sales sebelumnya tidak akan terhapus.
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

'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import {
  Share2, Plus, Search, RefreshCw, Trash2, Edit3, Users,
  BarChart3, CheckCircle2, XCircle
} from 'lucide-react';

interface LeadSource {
  id: string;
  name: string;
  description?: string | null;
  is_active?: boolean;
  created_at?: string | null;
}

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

export default function LeadSourcesPage() {
  const { can } = useCrmPerm('settings');
  const canCreate = can('create');
  const canUpdate = can('update');
  const canDelete = can('delete');

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [items, setItems] = useState<LeadSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  // Drawer Form state
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingItem, setEditingItem] = useState<LeadSource | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    is_active: true,
  });

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<LeadSource | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/masters/lead-sources?all=true');
      const data: LeadSource[] = res.data || [];
      setItems(data);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat sumber lead', false);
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
      i => i.name.toLowerCase().includes(q) || (i.description && i.description.toLowerCase().includes(q))
    );
  }, [items, search]);

  const openCreateDrawer = () => {
    setEditingItem(null);
    setFormData({
      name: '',
      description: '',
      is_active: true,
    });
    setShowDrawer(true);
  };

  const openEditDrawer = (item: LeadSource) => {
    setEditingItem(item);
    setFormData({
      name: item.name || '',
      description: item.description || '',
      is_active: item.is_active !== false,
    });
    setShowDrawer(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return notify('Nama sumber lead wajib diisi', false);
    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        is_active: formData.is_active,
      };

      if (editingItem) {
        await api.put(`/crm/masters/lead-sources/${editingItem.id}`, payload);
        notify('Sumber lead berhasil diperbarui');
      } else {
        await api.post('/crm/masters/lead-sources', payload);
        notify('Sumber lead baru berhasil ditambahkan');
      }
      setShowDrawer(false);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menyimpan sumber lead', false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/crm/masters/lead-sources/${deleteTarget.id}`);
      notify('Sumber lead berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menghapus sumber lead', false);
    } finally {
      setDeleteLoading(false);
    }
  };

  const totalSources = items.length;
  const activeSources = items.filter(i => i.is_active !== false).length;
  const inactiveSources = totalSources - activeSources;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat data...'} />

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Sumber Lead</div>
          <div className="erp-topbar-sub">Kelola saluran dan asal sumber perolehan prospek penjualan (Leads)</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link href="/crm/leads" className="erp-btn">
            <Users size={14} /> Daftar Leads
          </Link>
          <Link href="/crm/leads/reports" className="erp-btn">
            <BarChart3 size={14} /> Laporan Lead
          </Link>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
              <Plus size={14} /> Tambah Sumber
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* SUMMARY METRICS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#dbeafe', color: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <Share2 size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>TOTAL SUMBER LEAD</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{totalSources}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>SUMBER AKTIF</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#059669' }}>{activeSources}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f1f5f9', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <XCircle size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>NON-AKTIF</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#64748b' }}>{inactiveSources}</div>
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
                placeholder="Cari sumber lead..."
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
                <th>Nama Sumber Lead</th>
                <th>Deskripsi</th>
                <th style={{ width: 120, textAlign: 'center' }}>Status</th>
                <th style={{ width: 140 }}>Dibuat</th>
                <th style={{ width: 110, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 && !loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                    <Share2 size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} />
                    Tidak ada data sumber lead.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => (
                  <tr key={item.id}>
                    <td style={{ textAlign: 'center', color: 'var(--text-sub)', fontSize: 12 }}>{idx + 1}</td>
                    <td style={{ fontWeight: 700, fontSize: 13 }}>{item.name}</td>
                    <td style={{ color: 'var(--text-sub)', fontSize: 12 }}>{item.description || '-'}</td>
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
                            title="Edit Sumber Lead"
                            onClick={() => openEditDrawer(item)}
                          >
                            <Edit3 size={14} style={{ color: '#2563eb' }} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            className="erp-btn-icon"
                            title="Hapus Sumber Lead"
                            onClick={() => setDeleteTarget(item)}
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
      </div>

      {/* CREATE / EDIT DRAWER */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={() => !saving && setShowDrawer(false)}>
          <div className="erp-drawer" style={{ width: 440 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div className="erp-drawer-title">
                {editingItem ? 'Edit Sumber Lead' : 'Tambah Sumber Lead Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)} disabled={saving}>×</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Sumber Lead *</label>
                    <input
                      className="erp-input"
                      placeholder="cth. Website Form, Referral Partner, Exhibition 2026..."
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Deskripsi / Keterangan</label>
                    <textarea
                      className="erp-textarea"
                      placeholder="Penjelasan sumber prospek..."
                      rows={3}
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>

                  <div style={{ padding: 12, background: 'var(--surface-hover)', borderRadius: 8, border: '1px solid var(--border)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={formData.is_active}
                        onChange={e => setFormData({ ...formData, is_active: e.target.checked })}
                        style={{ accentColor: '#3b82f6' }}
                      />
                      <span>Status Aktif (Ditampilkan di form Lead)</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)} disabled={saving}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Tambah Sumber'}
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
        title="Hapus Sumber Lead"
        message={
          deleteTarget ? (
            <span>
              Apakah Anda yakin ingin menghapus sumber lead <strong>{deleteTarget.name}</strong>? Data lead yang telah terhubung akan tetap tersimpan.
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

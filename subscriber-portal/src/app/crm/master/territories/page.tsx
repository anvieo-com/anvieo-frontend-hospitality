'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import {
  MapPin, Plus, Search, RefreshCw, Trash2, Edit3, Users,
  Target, Globe, CheckCircle2
} from 'lucide-react';

interface Territory {
  id: string;
  name: string;
  code?: string | null;
  parent_territory_id?: string | null;
  description?: string | null;
  created_at?: string | null;
}

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

export default function TerritoriesPage() {
  const { can } = useCrmPerm('settings');
  const canCreate = can('create');
  const canUpdate = can('update');
  const canDelete = can('delete');

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [items, setItems] = useState<Territory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  // Drawer Form state
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingItem, setEditingItem] = useState<Territory | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    parent_territory_id: '',
    description: '',
  });

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<Territory | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/masters/territories');
      const data: Territory[] = res.data || [];
      setItems(data);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat data territory', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Lookup map for parent name
  const territoryMap = useMemo(() => {
    const m = new Map<string, string>();
    items.forEach(t => m.set(t.id, t.name));
    return m;
  }, [items]);

  const filteredItems = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(
      i =>
        i.name.toLowerCase().includes(q) ||
        (i.code && i.code.toLowerCase().includes(q)) ||
        (i.description && i.description.toLowerCase().includes(q))
    );
  }, [items, search]);

  const openCreateDrawer = () => {
    setEditingItem(null);
    setFormData({
      name: '',
      code: '',
      parent_territory_id: '',
      description: '',
    });
    setShowDrawer(true);
  };

  const openEditDrawer = (item: Territory) => {
    setEditingItem(item);
    setFormData({
      name: item.name || '',
      code: item.code || '',
      parent_territory_id: item.parent_territory_id || '',
      description: item.description || '',
    });
    setShowDrawer(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return notify('Nama territory wajib diisi', false);
    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        code: formData.code.trim() || null,
        parent_territory_id: formData.parent_territory_id || null,
        description: formData.description.trim() || null,
      };

      if (editingItem) {
        await api.put(`/crm/masters/territories/${editingItem.id}`, payload);
        notify('Territory berhasil diperbarui');
      } else {
        await api.post('/crm/masters/territories', payload);
        notify('Territory baru berhasil ditambahkan');
      }
      setShowDrawer(false);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menyimpan territory', false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/crm/masters/territories/${deleteTarget.id}`);
      notify('Territory berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menghapus territory', false);
    } finally {
      setDeleteLoading(false);
    }
  };

  const totalTerritories = items.length;
  const parentTerritories = items.filter(t => !t.parent_territory_id).length;
  const childTerritories = totalTerritories - parentTerritories;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat data...'} />

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Territory Penjualan</div>
          <div className="erp-topbar-sub">Kelola pembagian wilayah geografis pasar dan penugasan area sales</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link href="/crm/master/sales-teams" className="erp-btn">
            <Users size={14} /> Tim Sales
          </Link>
          <Link href="/crm/master/sales-targets" className="erp-btn">
            <Target size={14} /> Target Sales
          </Link>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
              <Plus size={14} /> Tambah Territory
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* SUMMARY METRICS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#dbeafe', color: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <MapPin size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>TOTAL TERRITORY</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{totalTerritories}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#ede9fe', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <Globe size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>WILAYAH INDUK (REGIONAL)</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#7c3aed' }}>{parentTerritories}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>SUB-WILAYAH / AREA CABANG</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#059669' }}>{childTerritories}</div>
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
                placeholder="Cari kode atau nama territory..."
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
                <th style={{ width: 100 }}>Kode</th>
                <th>Nama Territory</th>
                <th>Wilayah Induk (Parent)</th>
                <th>Deskripsi</th>
                <th style={{ width: 140 }}>Dibuat</th>
                <th style={{ width: 110, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 && !loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                    <MapPin size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} />
                    Tidak ada data territory.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      {item.code ? (
                        <span style={{ fontWeight: 700, fontSize: 11, padding: '2px 6px', borderRadius: 4, background: 'var(--border)', color: 'var(--text-main)' }}>
                          {item.code}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-sub)', fontSize: 11 }}>-</span>
                      )}
                    </td>
                    <td style={{ fontWeight: 700, fontSize: 13 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <MapPin size={13} style={{ color: '#2563eb' }} />
                        <span>{item.name}</span>
                      </div>
                    </td>
                    <td>
                      {item.parent_territory_id && territoryMap.get(item.parent_territory_id) ? (
                        <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#ede9fe', color: '#7c3aed' }} className="dark-keep-bg">
                          {territoryMap.get(item.parent_territory_id)}
                        </span>
                      ) : (
                        <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>(Wilayah Utama)</span>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-sub)', fontSize: 12 }}>{item.description || '-'}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>{fmtDate(item.created_at)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 4 }}>
                        {canUpdate && (
                          <button
                            className="erp-btn-icon"
                            title="Edit Territory"
                            onClick={() => openEditDrawer(item)}
                          >
                            <Edit3 size={14} style={{ color: '#2563eb' }} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            className="erp-btn-icon"
                            title="Hapus Territory"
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
          <div className="erp-drawer" style={{ width: 460 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div className="erp-drawer-title">
                {editingItem ? 'Edit Territory' : 'Tambah Territory Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)} disabled={saving}>×</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ flex: 1 }}>
                      <label className="erp-label">Kode Wilayah</label>
                      <input
                        className="erp-input"
                        placeholder="cth. JKT-01, JBR, SBY"
                        value={formData.code}
                        onChange={e => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      />
                    </div>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Nama Territory *</label>
                    <input
                      className="erp-input"
                      placeholder="cth. Jabodetabek, Jawa Barat, Surabaya & Sekitarnya..."
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Wilayah Induk (Parent Territory)</label>
                    <select
                      className="erp-select"
                      value={formData.parent_territory_id}
                      onChange={e => setFormData({ ...formData, parent_territory_id: e.target.value })}
                    >
                      <option value="">Tidak ada (Wilayah Utama)</option>
                      {items
                        .filter(t => !editingItem || t.id !== editingItem.id)
                        .map(t => (
                          <option key={t.id} value={t.id}>{t.name} {t.code ? `(${t.code})` : ''}</option>
                        ))}
                    </select>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Deskripsi / Cakupan Area</label>
                    <textarea
                      className="erp-textarea"
                      placeholder="Daftar kota/kabupaten yang masuk dalam wilayah ini..."
                      rows={3}
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)} disabled={saving}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Tambah Territory'}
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
        title="Hapus Territory"
        message={
          deleteTarget ? (
            <span>
              Apakah Anda yakin ingin menghapus territory <strong>{deleteTarget.name}</strong>? Akun perusahaan dan tim yang terdaftar di wilayah ini tidak akan terhapus.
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

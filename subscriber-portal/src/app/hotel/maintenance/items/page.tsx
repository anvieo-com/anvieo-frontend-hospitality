'use client';

import React, { useState, useEffect } from 'react';
import {
  Package, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Eye, Edit, Trash2, X, Check, ShieldCheck, DollarSign,
  Building, Wrench, ShieldAlert, Cpu
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface AssetItem {
  id: string;
  alias: string;
  name: string;
  item_type_id: string;
  type_name?: string;
  location_id: string;
  location_name?: string;
  category: string;
  vendor_name?: string;
  vendor_contact?: string;
  purchase_date?: string;
  warranty_till?: string;
  model_number?: string;
  serial_number?: string;
  description?: string;
  status: 'WORKING' | 'NON_WORKING' | 'UNDER_MAINTENANCE' | 'DECOMMISSIONED';
  initial_cost: number;
  fixed_asset_code?: string;
  is_active: boolean;
  warranty_status?: 'ACTIVE_WARRANTY' | 'EXPIRED' | 'NO_WARRANTY';
  warranty_days_left?: number;
}

interface ItemType {
  id: string;
  name: string;
  alias: string;
}

interface LocationItem {
  id: string;
  name: string;
  room_number?: string;
}

export default function MaintenanceItemsPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<AssetItem[]>([]);
  const [itemTypes, setItemTypes] = useState<ItemType[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Right Slider Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    alias: '',
    name: '',
    item_type_id: '',
    location_id: '',
    category: 'GENERAL',
    vendor_name: '',
    vendor_contact: '',
    purchase_date: '',
    warranty_till: '',
    model_number: '',
    serial_number: '',
    description: '',
    status: 'WORKING',
    initial_cost: 0,
    fixed_asset_code: '',
    is_active: true
  });

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [itData, typeData, locData] = await Promise.all([
        api.get('/hotel/engineering/items'),
        api.get('/hotel/engineering/item-types'),
        api.get('/hotel/engineering/locations')
      ]);
      setItems(itData || []);
      setItemTypes(typeData || []);
      setLocations(locData || []);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat master aset', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCreateDrawer = () => {
    setDrawerMode('create');
    setEditingId(null);
    setFormData({
      alias: '',
      name: '',
      item_type_id: itemTypes[0]?.id || '',
      location_id: locations[0]?.id || '',
      category: 'GENERAL',
      vendor_name: '',
      vendor_contact: '',
      purchase_date: new Date().toISOString().split('T')[0],
      warranty_till: '',
      model_number: '',
      serial_number: '',
      description: '',
      status: 'WORKING',
      initial_cost: 0,
      fixed_asset_code: '',
      is_active: true
    });
    setIsDrawerOpen(true);
  };

  const openEditDrawer = (item: AssetItem) => {
    setDrawerMode('edit');
    setEditingId(item.id);
    setFormData({
      alias: item.alias,
      name: item.name,
      item_type_id: item.item_type_id,
      location_id: item.location_id,
      category: item.category || 'GENERAL',
      vendor_name: item.vendor_name || '',
      vendor_contact: item.vendor_contact || '',
      purchase_date: item.purchase_date || '',
      warranty_till: item.warranty_till || '',
      model_number: item.model_number || '',
      serial_number: item.serial_number || '',
      description: item.description || '',
      status: item.status,
      initial_cost: item.initial_cost || 0,
      fixed_asset_code: item.fixed_asset_code || '',
      is_active: item.is_active
    });
    setIsDrawerOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.alias || !formData.item_type_id || !formData.location_id) {
      notify('Nama aset, kode alias, kategori, dan lokasi fisik wajib diisi', false);
      return;
    }

    try {
      if (drawerMode === 'create') {
        await api.post('/hotel/engineering/items', formData);
        notify('Aset baru berhasil didaftarkan ke master inventori engineering!');
      } else if (editingId) {
        await api.put(`/hotel/engineering/items/${editingId}`, formData);
        notify('Perubahan aset berhasil disimpan!');
      }
      setIsDrawerOpen(false);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan data aset', false);
    }
  };

  const handleDeleteItem = async (item: AssetItem) => {
    if (!confirm(`Hapus master aset "${item.name}" (${item.alias})?`)) return;
    try {
      await api.delete(`/hotel/engineering/items/${item.id}`);
      notify(`Aset "${item.name}" berhasil dihapus!`);
      loadAll();
    } catch (err: any) {
      // De-allocation guard notification
      notify(err.message || 'Gagal menghapus aset. Aset terhubung riwayat perbaikan.', false);
    }
  };

  const filtered = items.filter(it => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      it.name.toLowerCase().includes(q) ||
      it.alias.toLowerCase().includes(q) ||
      (it.model_number || '').toLowerCase().includes(q) ||
      (it.serial_number || '').toLowerCase().includes(q) ||
      (it.vendor_name || '').toLowerCase().includes(q) ||
      (it.location_name || '').toLowerCase().includes(q);
    const matchType = !typeFilter || it.item_type_id === typeFilter;
    const matchStatus = !statusFilter || it.status === statusFilter;
    return matchSearch && matchType && matchStatus;
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Cpu size={18} color="var(--brand)" />
            <span>Master Aset, Mesin &amp; Peralatan Hotel</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Engineering Registry &middot; Inventarisasi AC, TV, pompa, genset, masa garansi vendor &amp; nomor seri
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadAll} title="Refresh Data">
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
            <Plus size={14} />
            <span>Tambah Aset Baru</span>
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {toast && (
          <div
            className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
            style={{
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 16px',
              borderRadius: 8,
              background: toast.ok ? '#10b981' : '#ef4444',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Filter Bar */}
        <div className="erp-card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 10, flex: 1, minWidth: 280 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: '#94a3b8' }} />
                <input
                  type="text"
                  className="erp-input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Cari nama aset, alias, model, serial number, vendor..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <select
                className="erp-select"
                style={{ width: 180 }}
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
              >
                <option value="">Semua Kategori</option>
                {itemTypes.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <select
                className="erp-select"
                style={{ width: 170 }}
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="">Semua Status Aset</option>
                <option value="WORKING">Working (Beroperasi Normal)</option>
                <option value="UNDER_MAINTENANCE">Under Maintenance</option>
                <option value="NON_WORKING">Non-Working (Rusak)</option>
                <option value="DECOMMISSIONED">Decommissioned</option>
              </select>
            </div>
            <button className="erp-btn" onClick={loadAll} title="Refresh">
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* ASSET TABLE */}
        <div className="erp-card">
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Kode &amp; Nama Aset</th>
                  <th>Kategori &amp; Lokasi</th>
                  <th>Model &amp; No. Seri</th>
                  <th>Vendor &amp; Kontak</th>
                  <th style={{ textAlign: 'center' }}>Masa Garansi</th>
                  <th style={{ textAlign: 'center' }}>Status Aset</th>
                  <th style={{ textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '36px 0', color: '#64748b' }}>
                      Belum ada data aset yang cocok dengan pencarian.
                    </td>
                  </tr>
                ) : (
                  filtered.map(it => (
                    <tr key={it.id}>
                      <td>
                        <div style={{ fontWeight: 800, color: 'var(--brand)' }}>{it.name}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>Kode: {it.alias} {it.fixed_asset_code ? `&middot; FA: ${it.fixed_asset_code}` : ''}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 12 }}>{it.type_name || 'Umum'}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>📍 {it.location_name || '-'}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: 12 }}>Model: <strong>{it.model_number || '-'}</strong></div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>SN: {it.serial_number || '-'}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: 12, fontWeight: 600 }}>{it.vendor_name || '-'}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{it.vendor_contact || '-'}</div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {it.warranty_status === 'ACTIVE_WARRANTY' ? (
                          <div>
                            <span className="chip chip-success" style={{ fontSize: 10 }}>
                              GARANSI AKTIF
                            </span>
                            <div style={{ fontSize: 10.5, color: '#059669', marginTop: 2 }}>
                              s/d {it.warranty_till} ({it.warranty_days_left} hari)
                            </div>
                          </div>
                        ) : it.warranty_status === 'EXPIRED' ? (
                          <div>
                            <span className="chip chip-neutral" style={{ fontSize: 10 }}>
                              HABIS
                            </span>
                            <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                              {it.warranty_till}
                            </div>
                          </div>
                        ) : (
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>-</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          className={`chip ${
                            it.status === 'WORKING'
                              ? 'chip-success'
                              : it.status === 'UNDER_MAINTENANCE'
                              ? 'chip-warning'
                              : it.status === 'DECOMMISSIONED'
                              ? 'chip-neutral'
                              : 'chip-danger'
                          }`}
                        >
                          {it.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            className="erp-btn-icon"
                            onClick={() => openEditDrawer(it)}
                            title="Edit Data Aset"
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            className="erp-btn-icon erp-btn-icon-danger"
                            onClick={() => handleDeleteItem(it)}
                            title="Hapus Aset"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 95% RIGHT SLIDER DRAWER FOR CREATE & EDIT ASSET */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-drawer"
            style={{ width: '95vw', maxWidth: '780px' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Cpu size={18} color="var(--brand)" />
                <span style={{ fontWeight: 800 }}>
                  {drawerMode === 'create' ? 'Registrasi Aset Mesin & Peralatan Baru' : `Edit Aset: ${formData.name}`}
                </span>
              </div>
              <button className="erp-drawer-close" onClick={() => setIsDrawerOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveItem}>
              <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Kode Alias Aset (Singkat) *</label>
                    <input
                      type="text"
                      className="erp-input"
                      required
                      placeholder="Contoh: AC-R101-DAIKIN"
                      value={formData.alias}
                      onChange={e => setFormData({ ...formData, alias: e.target.value })}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 2 }}>
                    <label className="erp-label">Nama Lengkap Peralatan / Mesin *</label>
                    <input
                      type="text"
                      className="erp-input"
                      required
                      placeholder="Contoh: Daikin Inverter 1.5 PK Kamar 101"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Kategori / Tipe Aset *</label>
                    <select
                      className="erp-select"
                      required
                      value={formData.item_type_id}
                      onChange={e => setFormData({ ...formData, item_type_id: e.target.value })}
                    >
                      <option value="">Pilih Kategori</option>
                      {itemTypes.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Lokasi Fisik Terpasang *</label>
                    <select
                      className="erp-select"
                      required
                      value={formData.location_id}
                      onChange={e => setFormData({ ...formData, location_id: e.target.value })}
                    >
                      <option value="">Pilih Lokasi</option>
                      {locations.map(l => (
                        <option key={l.id} value={l.id}>
                          {l.name} {l.room_number ? `(Kamar ${l.room_number})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Nomor Model Pabrikan</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Contoh: FTKQ35UVM4"
                      value={formData.model_number}
                      onChange={e => setFormData({ ...formData, model_number: e.target.value })}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Nomor Seri (Serial Number)</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Contoh: SN-DK-892144"
                      value={formData.serial_number}
                      onChange={e => setFormData({ ...formData, serial_number: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Nama Vendor / Distributor</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Contoh: PT Daikin Aircon Indonesia"
                      value={formData.vendor_name}
                      onChange={e => setFormData({ ...formData, vendor_name: e.target.value })}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Kontak Service / Telp Vendor</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Contoh: +62 21 555-1234"
                      value={formData.vendor_contact}
                      onChange={e => setFormData({ ...formData, vendor_contact: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Tanggal Perolehan (Beli)</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={formData.purchase_date}
                      onChange={e => setFormData({ ...formData, purchase_date: e.target.value })}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Batas Masa Garansi Vendor</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={formData.warranty_till}
                      onChange={e => setFormData({ ...formData, warranty_till: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Biaya Perolehan Awal (Rp)</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formData.initial_cost}
                      onChange={e => setFormData({ ...formData, initial_cost: Number(e.target.value) })}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Kode Aktiva Tetap (Fixed Asset)</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Contoh: FA-HVAC-001"
                      value={formData.fixed_asset_code}
                      onChange={e => setFormData({ ...formData, fixed_asset_code: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Status Operasional Aset</label>
                    <select
                      className="erp-select"
                      value={formData.status}
                      onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                    >
                      <option value="WORKING">Working (Beroperasi Normal)</option>
                      <option value="UNDER_MAINTENANCE">Under Maintenance (Sedang Diperbaiki)</option>
                      <option value="NON_WORKING">Non-Working (Rusak Total)</option>
                      <option value="DECOMMISSIONED">Decommissioned (Dihapus dari Operasional)</option>
                    </select>
                  </div>
                  <div className="erp-field" style={{ flex: 1, display: 'flex', alignItems: 'center', marginTop: 22 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={formData.is_active}
                        onChange={e => setFormData({ ...formData, is_active: e.target.checked })}
                      />
                      <span>Aset Aktif dalam Sistem</span>
                    </label>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Keterangan / Catatan Spesifikasi Teknis</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Catatan teknis kapasitas PK, daya watt, freon yang digunakan, dsb..."
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setIsDrawerOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Simpan Data Aset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

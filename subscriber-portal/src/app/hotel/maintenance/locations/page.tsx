'use client';

import React, { useState, useEffect } from 'react';
import {
  MapPin, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Eye, Edit, Trash2, X, Check, Building, Layers, ShieldAlert
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface LocationType {
  id: string;
  alias: string;
  name: string;
  description?: string;
  is_active: boolean;
}

interface LocationItem {
  id: string;
  alias: string;
  name: string;
  location_type_id: string;
  type_name?: string;
  room_id?: string;
  room_number?: string;
  floor_level?: string;
  is_active: boolean;
}

interface HotelRoom {
  id: string;
  room_number: string;
  floor_number?: number;
}

export default function MaintenanceLocationsPage() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'locations' | 'types'>('locations');
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [locationTypes, setLocationTypes] = useState<LocationType[]>([]);
  const [rooms, setRooms] = useState<HotelRoom[]>([]);

  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Right Slider Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [locForm, setLocForm] = useState({
    alias: '',
    name: '',
    location_type_id: '',
    room_id: '',
    floor_level: 'Floor 1',
    is_active: true
  });

  const [typeForm, setTypeForm] = useState({
    alias: '',
    name: '',
    description: '',
    is_active: true
  });

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [locData, typeData, roomData] = await Promise.all([
        api.get('/hotel/engineering/locations'),
        api.get('/hotel/engineering/location-types'),
        api.get('/hotel/rooms')
      ]);
      setLocations(locData || []);
      setLocationTypes(typeData || []);
      setRooms(roomData || []);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat master lokasi', false);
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
    if (activeTab === 'locations') {
      setLocForm({
        alias: '',
        name: '',
        location_type_id: locationTypes[0]?.id || '',
        room_id: '',
        floor_level: 'Floor 1',
        is_active: true
      });
    } else {
      setTypeForm({
        alias: '',
        name: '',
        description: '',
        is_active: true
      });
    }
    setIsDrawerOpen(true);
  };

  const openEditDrawer = (item: any) => {
    setDrawerMode('edit');
    setEditingId(item.id);
    if (activeTab === 'locations') {
      setLocForm({
        alias: item.alias,
        name: item.name,
        location_type_id: item.location_type_id,
        room_id: item.room_id || '',
        floor_level: item.floor_level || 'Floor 1',
        is_active: item.is_active
      });
    } else {
      setTypeForm({
        alias: item.alias,
        name: item.name,
        description: item.description || '',
        is_active: item.is_active
      });
    }
    setIsDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (activeTab === 'locations') {
        if (!locForm.alias || !locForm.name || !locForm.location_type_id) {
          notify('Alias, nama lokasi, dan tipe lokasi wajib diisi', false);
          return;
        }
        const payload = {
          ...locForm,
          room_id: locForm.room_id || null
        };
        if (drawerMode === 'create') {
          await api.post('/hotel/engineering/locations', payload);
          notify('Lokasi fisik baru berhasil ditambahkan!');
        } else if (editingId) {
          await api.put(`/hotel/engineering/locations/${editingId}`, payload);
          notify('Perubahan lokasi berhasil disimpan!');
        }
      } else {
        if (!typeForm.alias || !typeForm.name) {
          notify('Alias dan nama tipe lokasi wajib diisi', false);
          return;
        }
        if (drawerMode === 'create') {
          await api.post('/hotel/engineering/location-types', typeForm);
          notify('Tipe lokasi baru berhasil ditambahkan!');
        }
      }
      setIsDrawerOpen(false);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan data lokasi', false);
    }
  };

  const handleDeleteLocation = async (loc: LocationItem) => {
    if (!confirm(`Hapus lokasi fisik "${loc.name}" (${loc.alias})?`)) return;
    try {
      await api.delete(`/hotel/engineering/locations/${loc.id}`);
      notify(`Lokasi "${loc.name}" berhasil dihapus!`);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus lokasi. Terikat aset atau tiket perbaikan.', false);
    }
  };

  const handleDeleteType = async (type: LocationType) => {
    if (!confirm(`Hapus tipe lokasi "${type.name}" (${type.alias})?`)) return;
    try {
      await api.delete(`/hotel/engineering/location-types/${type.id}`);
      notify(`Tipe lokasi "${type.name}" berhasil dihapus!`);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus tipe lokasi', false);
    }
  };

  const filteredLocations = locations.filter(l => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      l.name.toLowerCase().includes(q) ||
      l.alias.toLowerCase().includes(q) ||
      (l.type_name || '').toLowerCase().includes(q) ||
      (l.room_number || '').toLowerCase().includes(q)
    );
  });

  const filteredTypes = locationTypes.filter(t => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return t.name.toLowerCase().includes(q) || t.alias.toLowerCase().includes(q);
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MapPin size={18} color="var(--brand)" />
            <span>Master Lokasi &amp; Area Fisik Fasilitas</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Engineering Hierarchy &middot; Pemetaan lokasi kamar, area publik, ruang mesin &amp; de-allocation guard
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadAll} title="Refresh Data">
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
            <Plus size={14} />
            <span>{activeTab === 'locations' ? 'Tambah Lokasi Fisik' : 'Tambah Tipe Lokasi'}</span>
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

        {/* Tab switch */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button
            className={`erp-btn ${activeTab === 'locations' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('locations')}
          >
            <MapPin size={15} />
            <span>Lokasi Fisik Terpasang ({locations.length})</span>
          </button>
          <button
            className={`erp-btn ${activeTab === 'types' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('types')}
          >
            <Layers size={15} />
            <span>Tipe &amp; Kategori Lokasi ({locationTypes.length})</span>
          </button>
        </div>

        {/* Filter bar */}
        <div className="erp-card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: '#94a3b8' }} />
              <input
                type="text"
                className="erp-input"
                style={{ paddingLeft: 34 }}
                placeholder="Cari alias, nama lokasi..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <button className="erp-btn" onClick={loadAll} title="Refresh">
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* TAB 1: LOCATIONS */}
        {activeTab === 'locations' ? (
          <div className="erp-card">
            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Alias &amp; Nama Lokasi</th>
                    <th>Tipe Lokasi</th>
                    <th>Kamar Terhubung</th>
                    <th>Lantai (Level)</th>
                    <th style={{ textAlign: 'center' }}>Status</th>
                    <th style={{ textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLocations.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '36px 0', color: '#64748b' }}>
                        Belum ada data lokasi fisik.
                      </td>
                    </tr>
                  ) : (
                    filteredLocations.map(l => (
                      <tr key={l.id}>
                        <td>
                          <div style={{ fontWeight: 800, color: 'var(--brand)' }}>{l.name}</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>Alias: {l.alias}</div>
                        </td>
                        <td>
                          <span className="chip chip-neutral" style={{ fontSize: 11 }}>
                            {l.type_name || 'Umum'}
                          </span>
                        </td>
                        <td>
                          {l.room_number ? (
                            <span className="chip chip-primary" style={{ fontSize: 11 }}>
                              Kamar {l.room_number}
                            </span>
                          ) : (
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>Bukan Area Kamar</span>
                          )}
                        </td>
                        <td>{l.floor_level || '-'}</td>
                        <td style={{ textAlign: 'center' }}>
                          <span className={`chip ${l.is_active ? 'chip-success' : 'chip-danger'}`}>
                            {l.is_active ? 'AKTIF' : 'NONAKTIF'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              className="erp-btn-icon"
                              onClick={() => openEditDrawer(l)}
                              title="Edit Lokasi"
                            >
                              <Edit size={13} />
                            </button>
                            <button
                              className="erp-btn-icon erp-btn-icon-danger"
                              onClick={() => handleDeleteLocation(l)}
                              title="Hapus Lokasi"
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
        ) : (
          /* TAB 2: LOCATION TYPES */
          <div className="erp-card">
            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Alias &amp; Nama Tipe</th>
                    <th>Deskripsi Lingkup</th>
                    <th style={{ textAlign: 'center' }}>Status</th>
                    <th style={{ textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTypes.map(t => (
                    <tr key={t.id}>
                      <td>
                        <div style={{ fontWeight: 800, color: 'var(--brand)' }}>{t.name}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>Alias: {t.alias}</div>
                      </td>
                      <td style={{ fontSize: 12 }}>{t.description || '-'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`chip ${t.is_active ? 'chip-success' : 'chip-danger'}`}>
                          {t.is_active ? 'AKTIF' : 'NONAKTIF'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="erp-btn-icon erp-btn-icon-danger"
                          onClick={() => handleDeleteType(t)}
                          title="Hapus Tipe Lokasi"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 95% RIGHT SLIDER DRAWER FOR CREATE & EDIT */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-drawer"
            style={{ width: '95vw', maxWidth: '600px' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={18} color="var(--brand)" />
                <span style={{ fontWeight: 800 }}>
                  {activeTab === 'locations' ? 'Konfigurasi Lokasi Fisik' : 'Konfigurasi Tipe Lokasi'}
                </span>
              </div>
              <button className="erp-drawer-close" onClick={() => setIsDrawerOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {activeTab === 'locations' ? (
                  <>
                    <div className="erp-form-row">
                      <div className="erp-field" style={{ flex: 1 }}>
                        <label className="erp-label">Kode Alias *</label>
                        <input
                          type="text"
                          className="erp-input"
                          required
                          placeholder="Contoh: LOC-R101-AC"
                          value={locForm.alias}
                          onChange={e => setLocForm({ ...locForm, alias: e.target.value })}
                        />
                      </div>
                      <div className="erp-field" style={{ flex: 2 }}>
                        <label className="erp-label">Nama Lokasi Spesifik *</label>
                        <input
                          type="text"
                          className="erp-input"
                          required
                          placeholder="Contoh: Dinding AC Kamar 101"
                          value={locForm.name}
                          onChange={e => setLocForm({ ...locForm, name: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Tipe / Kategori Lokasi *</label>
                      <select
                        className="erp-select"
                        required
                        value={locForm.location_type_id}
                        onChange={e => setLocForm({ ...locForm, location_type_id: e.target.value })}
                      >
                        <option value="">Pilih Tipe</option>
                        {locationTypes.map(lt => (
                          <option key={lt.id} value={lt.id}>
                            {lt.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="erp-form-row">
                      <div className="erp-field" style={{ flex: 1 }}>
                        <label className="erp-label">Kamar Terkait (Jika Ada)</label>
                        <select
                          className="erp-select"
                          value={locForm.room_id}
                          onChange={e => setLocForm({ ...locForm, room_id: e.target.value })}
                        >
                          <option value="">Bukan Kamar Tamu (Area Umum)</option>
                          {rooms.map((r, idx) => (
                            <option key={`maint-loc-rm-${r.id || r.room_number}-${idx}`} value={r.id}>
                              Kamar {r.room_number}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="erp-field" style={{ flex: 1 }}>
                        <label className="erp-label">Lantai (Floor Level)</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Contoh: Floor 1, Rooftop, Basement"
                          value={locForm.floor_level}
                          onChange={e => setLocForm({ ...locForm, floor_level: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="erp-field">
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 600 }}>
                        <input
                          type="checkbox"
                          checked={locForm.is_active}
                          onChange={e => setLocForm({ ...locForm, is_active: e.target.checked })}
                        />
                        <span>Lokasi Aktif &amp; Siap Dipakai Aset</span>
                      </label>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="erp-form-row">
                      <div className="erp-field" style={{ flex: 1 }}>
                        <label className="erp-label">Kode Alias Tipe *</label>
                        <input
                          type="text"
                          className="erp-input"
                          required
                          placeholder="Contoh: GUEST_ROOM"
                          value={typeForm.alias}
                          onChange={e => setTypeForm({ ...typeForm, alias: e.target.value })}
                        />
                      </div>
                      <div className="erp-field" style={{ flex: 2 }}>
                        <label className="erp-label">Nama Tipe Lokasi *</label>
                        <input
                          type="text"
                          className="erp-input"
                          required
                          placeholder="Contoh: Guest Rooms"
                          value={typeForm.name}
                          onChange={e => setTypeForm({ ...typeForm, name: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Deskripsi Lingkup</label>
                      <textarea
                        className="erp-input"
                        rows={2}
                        placeholder="Contoh: Area kamar tidur, kamar mandi tamu dan balkon..."
                        value={typeForm.description}
                        onChange={e => setTypeForm({ ...typeForm, description: e.target.value })}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setIsDrawerOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Simpan Lokasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

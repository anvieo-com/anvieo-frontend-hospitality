'use client';

import React, { useState, useEffect } from 'react';
import {
  Building, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Eye, Edit, Trash2, X, Check, Users, Maximize2, DollarSign,
  Tv, Wifi, Mic, Music, Wind, Coffee, Monitor
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface BanquetVenue {
  id: string;
  alias: string;
  venue_name: string;
  venue_type: string;
  floor_level: string;
  capacity_theatre: number;
  capacity_classroom: number;
  capacity_ushape: number;
  capacity_round_table: number;
  capacity_boardroom?: number;
  capacity_cocktail?: number;
  facilities?: string[];
  width_meters: number;
  length_meters: number;
  ceiling_height_meters: number;
  total_area_sqm: number;
  hourly_rate: number;
  half_day_rate: number;
  full_day_rate: number;
  minimum_deposit_amount: number;
  is_active: boolean;
}

const AVAILABLE_FACILITIES = [
  'Sound System & Mixer',
  'Microphone Wireless (4 Set)',
  'Laser Projector & Screen 4K',
  'LED Video Wall Screen',
  'High-Speed Wi-Fi Dedicated',
  'Stage / Podium Sambutan',
  'Central AC & Air Purifier',
  'VIP Holding / Makeup Room',
  'Banquet Pantry & Kitchenette',
  'Lighting & Spotlight Rigging',
];

export default function BanquetVenuesPage() {
  const [loading, setLoading] = useState(true);
  const [venues, setVenues] = useState<BanquetVenue[]>([]);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Right Slider Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    alias: '',
    venue_name: '',
    venue_type: 'ballroom',
    floor_level: 'Lobby Level',
    capacity_theatre: 200,
    capacity_classroom: 100,
    capacity_ushape: 50,
    capacity_round_table: 120,
    capacity_boardroom: 40,
    capacity_cocktail: 250,
    facilities: ['Sound System & Mixer', 'Microphone Wireless (4 Set)', 'Laser Projector & Screen 4K', 'High-Speed Wi-Fi Dedicated', 'Central AC & Air Purifier'],
    width_meters: 15,
    length_meters: 20,
    ceiling_height_meters: 4.5,
    total_area_sqm: 300,
    hourly_rate: 2000000,
    half_day_rate: 7500000,
    full_day_rate: 14000000,
    minimum_deposit_amount: 5000000,
    is_active: true
  });

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadVenues = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/banquet/venues');
      setVenues(data || []);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat venue', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVenues();
  }, []);

  const openCreateDrawer = () => {
    setDrawerMode('create');
    setEditingId(null);
    setFormData({
      alias: '',
      venue_name: '',
      venue_type: 'ballroom',
      floor_level: 'Lobby Level',
      capacity_theatre: 200,
      capacity_classroom: 100,
      capacity_ushape: 50,
      capacity_round_table: 120,
      capacity_boardroom: 40,
      capacity_cocktail: 250,
      facilities: ['Sound System & Mixer', 'Microphone Wireless (4 Set)', 'Laser Projector & Screen 4K', 'High-Speed Wi-Fi Dedicated', 'Central AC & Air Purifier'],
      width_meters: 15,
      length_meters: 20,
      ceiling_height_meters: 4.5,
      total_area_sqm: 300,
      hourly_rate: 2000000,
      half_day_rate: 7500000,
      full_day_rate: 14000000,
      minimum_deposit_amount: 5000000,
      is_active: true
    });
    setIsDrawerOpen(true);
  };

  const openEditDrawer = (v: BanquetVenue) => {
    setDrawerMode('edit');
    setEditingId(v.id);
    setFormData({
      alias: v.alias,
      venue_name: v.venue_name,
      venue_type: v.venue_type,
      floor_level: v.floor_level,
      capacity_theatre: v.capacity_theatre,
      capacity_classroom: v.capacity_classroom,
      capacity_ushape: v.capacity_ushape,
      capacity_round_table: v.capacity_round_table,
      capacity_boardroom: v.capacity_boardroom || 30,
      capacity_cocktail: v.capacity_cocktail || 150,
      facilities: Array.isArray(v.facilities) ? v.facilities : ['Sound System & Mixer', 'High-Speed Wi-Fi Dedicated'],
      width_meters: Number(v.width_meters),
      length_meters: Number(v.length_meters),
      ceiling_height_meters: Number(v.ceiling_height_meters),
      total_area_sqm: Number(v.total_area_sqm),
      hourly_rate: Number(v.hourly_rate),
      half_day_rate: Number(v.half_day_rate),
      full_day_rate: Number(v.full_day_rate),
      minimum_deposit_amount: Number(v.minimum_deposit_amount),
      is_active: v.is_active
    });
    setIsDrawerOpen(true);
  };

  const handleSaveVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.alias || !formData.venue_name) {
      notify('Kode alias dan nama venue wajib diisi', false);
      return;
    }

    try {
      if (drawerMode === 'create') {
        await api.post('/hotel/banquet/venues', formData);
        notify('Venue banquet berhasil ditambahkan!');
      } else if (editingId) {
        await api.put(`/hotel/banquet/venues/${editingId}`, formData);
        notify('Perubahan venue banquet berhasil disimpan!');
      }
      setIsDrawerOpen(false);
      loadVenues();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan venue', false);
    }
  };

  const handleDeleteVenue = async (id: string, name: string) => {
    if (!window.confirm(`Yakin ingin menghapus venue "${name}"?`)) return;
    try {
      await api.delete(`/hotel/banquet/venues/${id}`);
      notify(`Venue "${name}" berhasil dihapus`);
      loadVenues();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus venue', false);
    }
  };

  const filtered = venues.filter(v => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (v.venue_name || '').toLowerCase().includes(q) ||
      (v.alias || '').toLowerCase().includes(q) ||
      (v.floor_level || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building size={18} color="var(--brand)" />
            <span>Venues &amp; Function Halls Master</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Banquet &amp; Events &middot; Master data ballroom, ruang rapat, kapasitas tata letak, &amp; tarif sewa
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadVenues} title="Refresh Data">
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
            <Plus size={14} />
            <span>Tambah Venue Baru</span>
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

        {/* Filter bar */}
        <div className="erp-card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: '#94a3b8' }} />
              <input
                type="text"
                className="erp-input"
                style={{ paddingLeft: 34 }}
                placeholder="Cari venue, lantai, alias..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <button className="erp-btn" onClick={loadVenues} title="Refresh">
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* VENUES TABLE */}
        <div className="erp-card">
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Kode &amp; Nama Venue</th>
                  <th>Lantai &amp; Tipe</th>
                  <th style={{ textAlign: 'center' }}>Kapasitas Layout (Pax)</th>
                  <th style={{ textAlign: 'center' }}>Dimensi (m²)</th>
                  <th>Fasilitas Terpasang</th>
                  <th style={{ textAlign: 'right' }}>Tarif Half Day</th>
                  <th style={{ textAlign: 'right' }}>Tarif Full Day</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ textAlign: 'center', width: 60 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary, #64748b)' }}>
                      Belum ada data venue function hall.
                    </td>
                  </tr>
                ) : (
                  filtered.map(v => (
                    <tr key={v.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--brand, #2563eb)' }}>{v.venue_name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)' }}>Alias: {v.alias}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{v.floor_level}</div>
                        <div style={{ fontSize: 11, textTransform: 'capitalize', color: 'var(--text-secondary, #64748b)' }}>
                          {v.venue_type}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'center', flexWrap: 'wrap', maxWidth: 220, margin: '0 auto' }}>
                          <span className="chip chip-neutral" title="Round Table (Banquet)" style={{ fontSize: 10 }}>
                            Round: {v.capacity_round_table}
                          </span>
                          <span className="chip chip-neutral" title="Theatre Style" style={{ fontSize: 10 }}>
                            Theatre: {v.capacity_theatre}
                          </span>
                          <span className="chip chip-neutral" title="Classroom" style={{ fontSize: 10 }}>
                            Class: {v.capacity_classroom}
                          </span>
                          {v.capacity_boardroom && (
                            <span className="chip chip-neutral" title="Boardroom" style={{ fontSize: 10 }}>
                              Board: {v.capacity_boardroom}
                            </span>
                          )}
                          {v.capacity_cocktail && (
                            <span className="chip chip-neutral" title="Cocktail Standing" style={{ fontSize: 10 }}>
                              Standing: {v.capacity_cocktail}
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 600 }}>
                        {Number(v.total_area_sqm)} m²
                        <div style={{ fontSize: 10, color: '#64748b', fontWeight: 400 }}>
                          Tinggi {Number(v.ceiling_height_meters)}m
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, maxWidth: 220 }}>
                          {Array.isArray(v.facilities) && v.facilities.length > 0 ? (
                            v.facilities.slice(0, 3).map((f, i) => (
                              <span key={i} className="chip chip-neutral" style={{ fontSize: 9.5, padding: '2px 6px' }}>
                                {f}
                              </span>
                            ))
                          ) : (
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>Standard AV &amp; AC</span>
                          )}
                          {Array.isArray(v.facilities) && v.facilities.length > 3 && (
                            <span className="chip chip-neutral" style={{ fontSize: 9.5, padding: '2px 6px', color: '#2563eb' }}>
                              +{v.facilities.length - 3} lainnya
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>
                        Rp {Number(v.half_day_rate).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: '#2563eb' }}>
                        Rp {Number(v.full_day_rate).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`chip ${v.is_active ? 'chip-success' : 'chip-danger'}`}>
                          {v.is_active ? 'AKTIF' : 'NONAKTIF'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            className="erp-btn-icon"
                            onClick={() => openEditDrawer(v)}
                            title="Edit Master Venue"
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            className="erp-btn-icon erp-btn-icon-danger"
                            onClick={() => handleDeleteVenue(v.id, v.venue_name)}
                            title="Hapus Master Venue"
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

      {/* 95% RIGHT SLIDER DRAWER FOR CREATE & EDIT */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-drawer"
            style={{ width: '95vw', maxWidth: '1100px' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ padding: 8, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb' }}>
                  <Building size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
                    {drawerMode === 'create' ? 'Tambah Venue / Ruang Acara Baru' : `Edit Venue: ${formData.venue_name}`}
                  </h2>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', margin: 0 }}>
                    Master Konfigurasi Ballroom, Ruang Rapat, &amp; Kapasitas
                  </p>
                </div>
              </div>
              <button className="erp-drawer-close" onClick={() => setIsDrawerOpen(false)} title="Tutup Slider">
                <X size={18} />
              </button>
            </div>

            <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: 20 }}>
              <form onSubmit={handleSaveVenue}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                  {/* LEFT: BASIC & CAPACITIES */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="erp-card" style={{ padding: 16 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Identitas Venue</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="erp-field">
                          <label className="erp-label">Kode / Alias *</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="contoh: GR-BALLROOM"
                            value={formData.alias}
                            onChange={e => setFormData({ ...formData, alias: e.target.value })}
                            required
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Tipe Ruangan</label>
                          <select
                            className="erp-select"
                            value={formData.venue_type}
                            onChange={e => setFormData({ ...formData, venue_type: e.target.value })}
                          >
                            <option value="ballroom">Grand Ballroom</option>
                            <option value="meeting_room">Meeting Room</option>
                            <option value="boardroom">Executive Boardroom</option>
                            <option value="outdoor">Outdoor Garden / Poolside</option>
                          </select>
                        </div>
                        <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                          <label className="erp-label">Nama Lengkap Venue *</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="contoh: Grand Nusantara Ballroom"
                            value={formData.venue_name}
                            onChange={e => setFormData({ ...formData, venue_name: e.target.value })}
                            required
                          />
                        </div>
                        <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                          <label className="erp-label">Lantai / Lokasi</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="Lobby Level, Level 2, Rooftop..."
                            value={formData.floor_level}
                            onChange={e => setFormData({ ...formData, floor_level: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="erp-card" style={{ padding: 16 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Kapasitas Tata Letak Ruangan (Pax)</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="erp-field">
                          <label className="erp-label">Round Table (Banquet)</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.capacity_round_table}
                            onChange={e => setFormData({ ...formData, capacity_round_table: Number(e.target.value) })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Theatre Style</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.capacity_theatre}
                            onChange={e => setFormData({ ...formData, capacity_theatre: Number(e.target.value) })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Classroom Style</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.capacity_classroom}
                            onChange={e => setFormData({ ...formData, capacity_classroom: Number(e.target.value) })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">U-Shape Style</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.capacity_ushape}
                            onChange={e => setFormData({ ...formData, capacity_ushape: Number(e.target.value) })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Boardroom Style</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.capacity_boardroom}
                            onChange={e => setFormData({ ...formData, capacity_boardroom: Number(e.target.value) })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Cocktail / Standing</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.capacity_cocktail}
                            onChange={e => setFormData({ ...formData, capacity_cocktail: Number(e.target.value) })}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="erp-card" style={{ padding: 16 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>Fasilitas &amp; Perlengkapan Ruangan</h3>
                      <p style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', marginTop: 0, marginBottom: 12 }}>
                        Pilih fasilitas yang sudah terpasang atau tersedia gratis dalam paket venue ini:
                      </p>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        {AVAILABLE_FACILITIES.map(fac => {
                          const isChecked = formData.facilities.includes(fac);
                          return (
                            <label
                              key={fac}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                fontSize: 12,
                                padding: '6px 10px',
                                borderRadius: 6,
                                background: isChecked ? 'rgba(37,99,235,0.08)' : 'var(--bg-secondary, #f8fafc)',
                                border: isChecked ? '1px solid #2563eb' : '1px solid #e2e8f0',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={e => {
                                  if (e.target.checked) {
                                    setFormData({ ...formData, facilities: [...formData.facilities, fac] });
                                  } else {
                                    setFormData({ ...formData, facilities: formData.facilities.filter(f => f !== fac) });
                                  }
                                }}
                              />
                              <span style={{ fontWeight: isChecked ? 600 : 400, color: isChecked ? '#1e40af' : 'inherit' }}>
                                {fac}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* RIGHT: DIMENSIONS & RATES */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="erp-card" style={{ padding: 16 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Dimensi Ruangan Fisik</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="erp-field">
                          <label className="erp-label">Total Luas Area (m²)</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.total_area_sqm}
                            onChange={e => setFormData({ ...formData, total_area_sqm: Number(e.target.value) })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Tinggi Plafon (m)</label>
                          <input
                            type="number"
                            className="erp-input"
                            step="0.1"
                            value={formData.ceiling_height_meters}
                            onChange={e => setFormData({ ...formData, ceiling_height_meters: Number(e.target.value) })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Lebar (m)</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.width_meters}
                            onChange={e => setFormData({ ...formData, width_meters: Number(e.target.value) })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Panjang (m)</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.length_meters}
                            onChange={e => setFormData({ ...formData, length_meters: Number(e.target.value) })}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="erp-card" style={{ padding: 16 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Tarif Sewa Venue (Rp)</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="erp-field">
                          <label className="erp-label">Tarif Per Jam</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.hourly_rate}
                            onChange={e => setFormData({ ...formData, hourly_rate: Number(e.target.value) })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Tarif Half Day (4 Jam)</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.half_day_rate}
                            onChange={e => setFormData({ ...formData, half_day_rate: Number(e.target.value) })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Tarif Full Day (8 Jam)</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.full_day_rate}
                            onChange={e => setFormData({ ...formData, full_day_rate: Number(e.target.value) })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Deposit Minimal</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={formData.minimum_deposit_amount}
                            onChange={e => setFormData({ ...formData, minimum_deposit_amount: Number(e.target.value) })}
                          />
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                      <button
                        type="button"
                        className="erp-btn"
                        style={{ flex: 1 }}
                        onClick={() => setIsDrawerOpen(false)}
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="erp-btn erp-btn-primary"
                        style={{ flex: 1.5, justifyContent: 'center' }}
                      >
                        <Check size={16} />
                        <span>Simpan Venue</span>
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

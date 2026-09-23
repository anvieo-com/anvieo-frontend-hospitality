'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  MapPin, Plus, RefreshCw, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Search, Download, Plane, Train, Bus,
  Car, Ship, Layers, Star, Navigation, ExternalLink,
  Map, Check
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import TransportNavTabs from '@/components/hotel/TransportNavTabs';

interface TransportStation {
  id: string;
  transport_mode_id?: string;
  transport_mode_code?: string;
  transport_mode_name?: string;
  code: string;
  name: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
  is_hub: boolean;
  is_active: boolean;
  origin_schedules_count?: number;
  destination_schedules_count?: number;
  created_at?: string;
}

interface TransportModeOption {
  id: string;
  code: string;
  name: string;
  icon_name?: string;
}

export default function TransportStationsPage() {
  const [stations, setStations] = useState<TransportStation[]>([]);
  const [modes, setModes] = useState<TransportModeOption[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedModeFilter, setSelectedModeFilter] = useState('ALL');
  const [hubFilter, setHubFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Drawer Form State (Right Slide-Over)
  const [showDrawer, setShowDrawer] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState({
    transport_mode_id: '',
    code: '',
    name: '',
    city: '',
    latitude: '',
    longitude: '',
    address: '',
    is_hub: false,
    is_active: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [stationsRes, modesRes, summaryRes] = await Promise.all([
        api.get('/hotel-config/transport-stations'),
        api.get('/hotel-config/transport-modes'),
        api.get('/hotel-config/transports/summary').catch(() => null),
      ]);
      setStations(Array.isArray(stationsRes) ? stationsRes : stationsRes?.items || []);
      setModes(Array.isArray(modesRes) ? modesRes : modesRes?.items || []);
      if (summaryRes) setSummary(summaryRes);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat master titik transit & stasiun', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenCreate = () => {
    setIsEditing(false);
    setEditingId(null);
    setForm({
      transport_mode_id: modes[0]?.id || '',
      code: '',
      name: '',
      city: '',
      latitude: '',
      longitude: '',
      address: '',
      is_hub: false,
      is_active: true,
    });
    setShowDrawer(true);
  };

  const handleOpenEdit = (item: TransportStation) => {
    setIsEditing(true);
    setEditingId(item.id);
    setForm({
      transport_mode_id: item.transport_mode_id || '',
      code: item.code,
      name: item.name,
      city: item.city || '',
      latitude: item.latitude !== undefined && item.latitude !== null ? String(item.latitude) : '',
      longitude: item.longitude !== undefined && item.longitude !== null ? String(item.longitude) : '',
      address: item.address || '',
      is_hub: !!item.is_hub,
      is_active: item.is_active,
    });
    setShowDrawer(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.transport_mode_id) {
      notify('Pilih Moda Transportasi terkait terlebih dahulu!', false);
      return;
    }
    if (!form.code.trim()) {
      notify('Kode stasiun / bandara wajib diisi!', false);
      return;
    }
    if (!form.name.trim()) {
      notify('Nama titik transit / stasiun wajib diisi!', false);
      return;
    }

    try {
      setIsSaving(true);
      const payload = {
        transport_mode_id: form.transport_mode_id,
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        city: form.city.trim(),
        latitude: form.latitude ? parseFloat(form.latitude) : undefined,
        longitude: form.longitude ? parseFloat(form.longitude) : undefined,
        address: form.address.trim(),
        is_hub: form.is_hub,
        is_active: form.is_active,
      };

      if (isEditing && editingId) {
        await api.put(`/hotel-config/transport-stations/${editingId}`, payload);
        notify('Titik transit / stasiun berhasil diperbarui!');
      } else {
        await api.post('/hotel-config/transport-stations', payload);
        notify('Titik transit / stasiun baru berhasil ditambahkan!');
      }
      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan data stasiun', false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item: TransportStation) => {
    if (!confirm(`Hapus titik transit "${item.name}" (${item.code})?`)) return;
    try {
      setLoading(true);
      await api.delete(`/hotel-config/transport-stations/${item.id}`);
      notify(`Titik transit ${item.name} berhasil dihapus.`);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus data', false);
      setLoading(false);
    }
  };

  const handleToggleActive = async (item: TransportStation) => {
    try {
      await api.put(`/hotel-config/transport-stations/${item.id}`, {
        is_active: !item.is_active,
      });
      notify(`Status ${item.name} diubah menjadi ${!item.is_active ? 'Aktif' : 'Non-Aktif'}.`);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal memperbarui status', false);
    }
  };

  const handleExportCSV = () => {
    if (filteredStations.length === 0) {
      notify('Tidak ada data untuk diekspor', false);
      return;
    }
    const headers = ['Kode', 'Nama Titik', 'Moda', 'Kota', 'Hub Utama', 'Latitude', 'Longitude', 'Alamat', 'Status'];
    const rows = filteredStations.map(s => [
      `"${s.code}"`,
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.transport_mode_name || s.transport_mode_code || ''}"`,
      `"${(s.city || '').replace(/"/g, '""')}"`,
      s.is_hub ? 'Ya (Hub)' : 'Bukan',
      s.latitude || '',
      s.longitude || '',
      `"${(s.address || '').replace(/"/g, '""')}"`,
      s.is_active ? 'Aktif' : 'Non-Aktif'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Master_Transport_Stations_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify('Daftar titik transit berhasil diekspor ke CSV.');
  };

  const filteredStations = useMemo(() => {
    return stations.filter(s => {
      if (selectedModeFilter !== 'ALL' && s.transport_mode_id !== selectedModeFilter && s.transport_mode_code !== selectedModeFilter) {
        return false;
      }
      if (hubFilter === 'HUB_ONLY' && !s.is_hub) return false;
      if (hubFilter === 'NON_HUB' && s.is_hub) return false;
      if (statusFilter === 'ACTIVE' && !s.is_active) return false;
      if (statusFilter === 'INACTIVE' && s.is_active) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const codeMatch = (s.code || '').toLowerCase().includes(q);
        const nameMatch = (s.name || '').toLowerCase().includes(q);
        const cityMatch = (s.city || '').toLowerCase().includes(q);
        const addressMatch = (s.address || '').toLowerCase().includes(q);
        const modeMatch = (s.transport_mode_name || s.transport_mode_code || '').toLowerCase().includes(q);
        return codeMatch || nameMatch || cityMatch || addressMatch || modeMatch;
      }
      return true;
    });
  }, [stations, selectedModeFilter, hubFilter, statusFilter, search]);

  const hubCount = useMemo(() => stations.filter(s => s.is_hub).length, [stations]);
  const activeCount = useMemo(() => stations.filter(s => s.is_active).length, [stations]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat master titik transit & stasiun..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 10050 }}
        >
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* Pinned Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MapPin size={18} color="var(--brand)" />
            <span>Titik Transit & Stasiun Transport</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel Configuration &middot; Miscellaneous &middot; Transport Stations &middot; Bandara, stasiun kereta, terminal bus, pelabuhan, dan shuttle lobby hotel
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchData}
            title="Muat Ulang Data (Refresh)"
          >
            <RefreshCw size={15} className={loading ? 'erp-spin' : ''} />
          </button>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={handleExportCSV}
            title="Ekspor Data ke CSV"
          >
            <Download size={15} />
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate}>
            <Plus size={14} /> Tambah Titik Transit
          </button>
        </div>
      </div>

      {/* Scrollable Content with zero bottom padding for flush footer */}
      <div className="erp-scroll" style={{ padding: 24, paddingBottom: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {/* Navigation Tabs */}
        <TransportNavTabs
          counts={{
            modes: summary?.total_modes ?? modes.length,
            stations: stations.length,
            names: summary?.total_names,
            schedules: summary?.total_schedules,
          }}
        />

        {/* Simpel KPI Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginBottom: 12 }}>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Total Titik</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>{stations.length}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Hub Utama</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#9333ea' }}>{hubCount}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Titik Aktif</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#16a34a' }}>{activeCount}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Moda Terkait</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>{modes.length}</span>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="erp-card" style={{ padding: '10px 14px', marginBottom: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 240 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari kode (CGK, GMR), nama stasiun, kota, atau alamat..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="erp-select"
            style={{ width: 190 }}
            value={selectedModeFilter}
            onChange={e => setSelectedModeFilter(e.target.value)}
          >
            <option value="ALL">Semua Moda Transportasi</option>
            {modes.map(m => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.code})
              </option>
            ))}
          </select>
          <select
            className="erp-select"
            style={{ width: 150 }}
            value={hubFilter}
            onChange={e => setHubFilter(e.target.value)}
          >
            <option value="ALL">Semua Prioritas</option>
            <option value="HUB_ONLY">Hanya Hub Utama</option>
            <option value="NON_HUB">Non-Hub Saja</option>
          </select>
          <select
            className="erp-select"
            style={{ width: 130 }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="ALL">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="INACTIVE">Non-Aktif</option>
          </select>
        </div>

        {/* Table Container: Flush with sticky thead and sticky footer (zero bottom margin) */}
        <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, margin: 0, marginBottom: 0, borderRadius: '8px 8px 0 0', borderBottom: 'none' }}>
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={14} />
              <span>Daftar Titik Transit & Stasiun ({filteredStations.length})</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Digunakan sebagai titik keberangkatan (Origin) & kedatangan (Destination)
            </span>
          </div>

          <div style={{ overflowX: 'auto', overflowY: 'auto', flex: 1, margin: 0, padding: 0 }}>
            <table className="erp-table">
              <thead style={{ position: 'sticky', top: 0, zIndex: 10, margin: 0 }}>
                <tr>
                  <th style={{ width: 120 }}>Kode Titik</th>
                  <th style={{ minWidth: 260 }}>Nama Titik & Moda</th>
                  <th style={{ width: 180 }}>Kota & Koordinat GPS</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Prioritas Hub</th>
                  <th style={{ minWidth: 220 }}>Alamat / Titik Jemput</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredStations.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Belum ada stasiun / titik transit terdaftar. Klik <strong>+ Tambah Titik Transit</strong> untuk mendaftarkan titik baru.
                    </td>
                  </tr>
                ) : (
                  filteredStations.map(item => (
                    <tr key={item.id}>
                      <td>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: 4,
                            background: 'rgba(59, 130, 246, 0.1)',
                            color: 'var(--brand)',
                            fontSize: 12,
                          }}
                        >
                          {item.code}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                            {item.name}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                          <span className="chip chip-info" style={{ fontSize: 10 }}>
                            {item.transport_mode_name || item.transport_mode_code || 'Moda'}
                          </span>
                          {(item.origin_schedules_count || 0) + (item.destination_schedules_count || 0) > 0 && (
                            <span style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                              {(item.origin_schedules_count || 0) + (item.destination_schedules_count || 0)} Rute Aktif
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-main)' }}>
                          {item.city || '-'}
                        </div>
                        {item.latitude && item.longitude ? (
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 10,
                              color: 'var(--brand)',
                              textDecoration: 'none',
                              marginTop: 2,
                            }}
                            title="Buka lokasi di Google Maps"
                          >
                            <Navigation size={10} />
                            <span>{Number(item.latitude).toFixed(4)}, {Number(item.longitude).toFixed(4)}</span>
                            <ExternalLink size={9} />
                          </a>
                        ) : (
                          <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>Koordinat GPS belum diatur</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {item.is_hub ? (
                          <span className="chip chip-purple" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Star size={10} /> Hub Utama
                          </span>
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Titik Standar</span>
                        )}
                      </td>
                      <td>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', lineHeight: 1.3 }}>
                          {item.address || '-'}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(item)}
                          className={`chip ${item.is_active ? 'chip-success' : 'chip-warning'}`}
                          style={{ cursor: 'pointer', border: 'none', background: 'inherit' }}
                          title="Klik untuk ubah status"
                        >
                          {item.is_active ? 'Aktif' : 'Non-Aktif'}
                        </button>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            className="erp-btn-icon"
                            title="Edit Titik"
                            onClick={() => handleOpenEdit(item)}
                          >
                            <Edit2 size={13} color="var(--brand)" />
                          </button>
                          <button
                            className="erp-btn-icon"
                            title="Hapus Titik"
                            onClick={() => handleDelete(item)}
                            style={{ color: '#ef4444' }}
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

          <div
            className="erp-card-footer"
            style={{
              position: 'sticky',
              bottom: 0,
              zIndex: 10,
              margin: 0,
              marginBottom: 0,
              borderTop: '1px solid var(--border)',
              background: 'var(--surface)',
              padding: '10px 16px',
            }}
          >
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
              Menampilkan {filteredStations.length} dari {stations.length} titik transit
            </span>
          </div>
        </div>
      </div>

      {/* Slide-Over Drawer: Tambah / Edit Titik Transit (Fit Height, MaxWidth 540px) */}
      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div
            className="erp-drawer"
            style={{
              maxWidth: 540,
              width: '100%',
              height: '100vh',
              maxHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="erp-drawer-header">
              <div>
                <div className="erp-drawer-title">
                  {isEditing ? 'Perbarui Titik Transit' : 'Tambah Titik Transit Baru'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Tentukan klasifikasi moda, koordinat GPS, dan instruksi penjemputan tamu
                </div>
              </div>
              <button
                className="erp-drawer-close"
                onClick={() => setShowDrawer(false)}
                title="Tutup Formulir"
              >
                <X size={16} />
              </button>
            </div>

            {/* Drawer Body */}
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                {/* 1. Klasifikasi Moda */}
                <div className="erp-field">
                  <label className="erp-label">Moda Transportasi Terkait *</label>
                  <select
                    className="erp-select"
                    value={form.transport_mode_id}
                    onChange={e => setForm({ ...form, transport_mode_id: e.target.value })}
                    required
                  >
                    <option value="">-- Pilih Klasifikasi Moda --</option>
                    {modes.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.code})
                      </option>
                    ))}
                  </select>
                  <span style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 3 }}>
                    Stasiun akan dikelompokkan sesuai moda (Pesawat, Kereta, Bus, atau Shuttle Hotel).
                  </span>
                </div>

                {/* 2. Kode & Nama */}
                <div className="erp-form-row" style={{ marginTop: 12 }}>
                  <div className="erp-field" style={{ width: 140 }}>
                    <label className="erp-label">Kode Stasiun/IATA *</label>
                    <input
                      className="erp-input"
                      placeholder="Misal: CGK / GMR"
                      value={form.code}
                      onChange={e => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s+/g, '') })}
                      required
                      style={{ fontFamily: 'monospace', fontWeight: 700 }}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Nama Stasiun / Bandara / Titik *</label>
                    <input
                      className="erp-input"
                      placeholder="Misal: Bandara Soekarno-Hatta / Stasiun Gambir"
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* 3. Kota & Hub Priority */}
                <div className="erp-form-row" style={{ marginTop: 12 }}>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Kota / Wilayah</label>
                    <input
                      className="erp-input"
                      placeholder="Misal: Jakarta Pusat / Tangerang / Bali"
                      value={form.city}
                      onChange={e => setForm({ ...form, city: e.target.value })}
                    />
                  </div>
                  <div className="erp-field" style={{ width: 180, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <label className="erp-label">Prioritas Penjemputan</label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer', marginTop: 4 }}>
                      <input
                        type="checkbox"
                        checked={form.is_hub}
                        onChange={e => setForm({ ...form, is_hub: e.target.checked })}
                      />
                      <span style={{ fontWeight: 600, color: form.is_hub ? '#9333ea' : 'var(--text-main)' }}>
                        Hub Utama Hotel
                      </span>
                    </label>
                  </div>
                </div>

                {/* 4. GPS Pinpoint Coordinates */}
                <div style={{ marginTop: 16, padding: '12px 14px', borderRadius: 8, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Map size={14} color="var(--brand)" /> Koordinat GPS (Akurasi Driver & Peta)
                    </span>
                    {form.latitude && form.longitude && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${form.latitude},${form.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: 11, color: 'var(--brand)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}
                      >
                        Tes Peta <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ flex: 1 }}>
                      <label className="erp-label">Latitude</label>
                      <input
                        className="erp-input"
                        placeholder="Contoh: -6.1275"
                        value={form.latitude}
                        onChange={e => setForm({ ...form, latitude: e.target.value })}
                      />
                    </div>
                    <div className="erp-field" style={{ flex: 1 }}>
                      <label className="erp-label">Longitude</label>
                      <input
                        className="erp-input"
                        placeholder="Contoh: 106.6537"
                        value={form.longitude}
                        onChange={e => setForm({ ...form, longitude: e.target.value })}
                      />
                    </div>
                  </div>
                  <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 4, display: 'block' }}>
                    Koordinat digunakan saat kalkulasi estimasi waktu tempuh & integrasi live tracking driver shuttle.
                  </span>
                </div>

                {/* 5. Alamat Lengkap & Patokan Jemput */}
                <div className="erp-field" style={{ marginTop: 14 }}>
                  <label className="erp-label">Alamat Lengkap & Titik Penjemputan Spesifik</label>
                  <textarea
                    className="erp-textarea"
                    rows={3}
                    placeholder="Contoh: Terminal 3 Kedatangan Internasional, Gate 2 dekat meeting point Tiang A3..."
                    value={form.address}
                    onChange={e => setForm({ ...form, address: e.target.value })}
                  />
                  <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                    Instruksi ini akan dicetak pada lembar konfirmasi reservasi dan voucher antar-jemput tamu.
                  </span>
                </div>

                {/* Status Toggle */}
                <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    id="station_active"
                    checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                    style={{ cursor: 'pointer', width: 16, height: 16 }}
                  />
                  <label htmlFor="station_active" style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)', cursor: 'pointer' }}>
                    Titik Transit Aktif & Tersedia untuk Penjadwalan
                  </label>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={isSaving}>
                  {isSaving ? 'Menyimpan...' : isEditing ? 'Perbarui Titik Transit' : 'Simpan Titik Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Compass, Plus, RefreshCw, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Check, Search, Download, Plane,
  Train, Bus, Car, Ship, Truck, Shield, Layers,
  ExternalLink, ArrowUpDown, Sparkles
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import TransportNavTabs from '@/components/hotel/TransportNavTabs';

interface TransportMode {
  id: string;
  code: string;
  name: string;
  description?: string;
  icon_key?: string;
  sort_order: number;
  is_active: boolean;
  stations_count?: number;
  names_count?: number;
  created_at?: string;
  updated_at?: string;
}

const ICON_OPTIONS = [
  { value: 'plane', label: 'Pesawat (Flight)', icon: Plane },
  { value: 'train', label: 'Kereta Api (Train)', icon: Train },
  { value: 'bus', label: 'Bus / Travel', icon: Bus },
  { value: 'car', label: 'Mobil / Shuttle', icon: Car },
  { value: 'ship', label: 'Kapal / Ferry', icon: Ship },
  { value: 'truck', label: 'Logistik / Van', icon: Truck },
  { value: 'shield', label: 'Layanan VIP / Khusus', icon: Shield },
];

function renderModeIcon(iconName?: string, size = 18) {
  switch (iconName?.toLowerCase()) {
    case 'plane':
    case 'flight':
      return <Plane size={size} color="var(--brand)" />;
    case 'train':
      return <Train size={size} color="var(--brand)" />;
    case 'bus':
      return <Bus size={size} color="var(--brand)" />;
    case 'car':
    case 'hotel_shuttle':
    case 'shuttle':
      return <Car size={size} color="var(--brand)" />;
    case 'ship':
    case 'ferry':
      return <Ship size={size} color="var(--brand)" />;
    case 'truck':
      return <Truck size={size} color="var(--brand)" />;
    default:
      return <Compass size={size} color="var(--brand)" />;
  }
}

export default function TransportModePage() {
  const [items, setItems] = useState<TransportMode[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    code: '',
    name: '',
    description: '',
    icon_key: 'car',
    sort_order: 0,
    is_active: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [modesRes, summaryRes] = await Promise.all([
        api.get('/hotel-config/transport-modes'),
        api.get('/hotel-config/transports/summary').catch(() => null),
      ]);
      setItems(Array.isArray(modesRes) ? modesRes : modesRes?.items || []);
      if (summaryRes) setSummary(summaryRes);
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal memuat master mode transportasi'), false);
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
      code: '',
      name: '',
      description: '',
      icon_key: 'car',
      sort_order: items.length + 1,
      is_active: true,
    });
    setShowModal(true);
  };

  const handleOpenEdit = (item: TransportMode) => {
    setIsEditing(true);
    setEditingId(item.id);
    setForm({
      code: item.code,
      name: item.name,
      description: item.description || '',
      icon_key: item.icon_key?.toLowerCase() || 'car',
      sort_order: item.sort_order ?? 0,
      is_active: item.is_active,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) {
      notify('Kode moda transportasi wajib diisi!', false);
      return;
    }
    if (!form.name.trim()) {
      notify('Nama moda transportasi wajib diisi!', false);
      return;
    }

    try {
      setIsSaving(true);
      const payload = {
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        description: form.description.trim(),
        icon_key: form.icon_key,
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active,
      };

      if (isEditing && editingId) {
        await api.put(`/hotel-config/transport-modes/${editingId}`, payload);
        notify('Mode transportasi berhasil diperbarui!');
      } else {
        await api.post('/hotel-config/transport-modes', payload);
        notify('Mode transportasi baru berhasil ditambahkan!');
      }
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menyimpan mode transportasi'), false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item: TransportMode) => {
    if (!confirm(`Hapus moda transportasi "${item.name}" (${item.code})?`)) return;
    try {
      setLoading(true);
      await api.delete(`/hotel-config/transport-modes/${item.id}`);
      notify(`Moda transportasi ${item.name} berhasil dihapus.`);
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menghapus data'), false);
      setLoading(false);
    }
  };

  const handleToggleActive = async (item: TransportMode) => {
    try {
      await api.put(`/hotel-config/transport-modes/${item.id}`, {
        is_active: !item.is_active,
      });
      notify(`Status moda ${item.name} diubah menjadi ${!item.is_active ? 'Aktif' : 'Non-Aktif'}.`);
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal memperbarui status'), false);
    }
  };

  const handleSeedDefaults = async () => {
    if (!confirm('Muat template referensi moda transportasi standar (Flight, Train, Bus, Hotel Shuttle, Ferry)?')) return;
    try {
      setLoading(true);
      await api.post('/hotel-config/transports/seed-default', {});
      notify('Referensi data moda transportasi awal berhasil dimuat!');
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal memuat data referensi'), false);
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (filteredItems.length === 0) {
      notify('Tidak ada data untuk diekspor', false);
      return;
    }
    const headers = ['Kode', 'Nama Moda', 'Ikon', 'Deskripsi', 'Urutan', 'Status'];
    const rows = filteredItems.map(m => [
      `"${m.code}"`,
      `"${m.name.replace(/"/g, '""')}"`,
      `"${m.icon_key || ''}"`,
      `"${(m.description || '').replace(/"/g, '""')}"`,
      m.sort_order,
      m.is_active ? 'Aktif' : 'Non-Aktif'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Master_Transport_Modes_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify('Daftar mode transportasi berhasil diekspor ke CSV.');
  };

  const filteredItems = useMemo(() => {
    return items.filter(m => {
      if (statusFilter === 'ACTIVE' && !m.is_active) return false;
      if (statusFilter === 'INACTIVE' && m.is_active) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const codeMatch = (m.code || '').toLowerCase().includes(q);
        const nameMatch = (m.name || '').toLowerCase().includes(q);
        const descMatch = (m.description || '').toLowerCase().includes(q);
        return codeMatch || nameMatch || descMatch;
      }
      return true;
    }).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  }, [items, statusFilter, search]);

  const activeCount = useMemo(() => items.filter(i => i.is_active).length, [items]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat master mode transportasi..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 10050 }}
        >
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* Topbar: Pinned at top, 64px height */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Compass size={18} color="var(--brand)" />
            <span>Mode Transportasi Hotel</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel Configuration &middot; Miscellaneous &middot; Transport Mode &middot; Klasifikasi moda kedatangan & kepulangan tamu
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={handleSeedDefaults}
            title="Muat Template Referensi Standar (Seed Data)"
          >
            <Sparkles size={15} color="var(--brand)" />
          </button>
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
            <Plus size={14} /> Tambah Mode Transportasi
          </button>
        </div>
      </div>

      {/* Scrollable Content with zero bottom padding for flush footer */}
      <div className="erp-scroll" style={{ padding: 24, paddingBottom: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {/* Navigation Tabs */}
        <TransportNavTabs
          counts={{
            modes: summary?.total_modes ?? items.length,
            stations: summary?.total_stations,
            names: summary?.total_names,
            schedules: summary?.total_schedules,
          }}
        />

        {/* Simpel KPI Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginBottom: 12 }}>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Total Moda</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>{items.length}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Moda Aktif</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#16a34a' }}>{activeCount}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Total Armada</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>{summary?.total_names ?? 0}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Titik Transit</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>{summary?.total_stations ?? 0}</span>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="erp-card" style={{ padding: '10px 14px', marginBottom: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 240 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari kode, nama moda, atau deskripsi..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className="erp-select" style={{ width: 160 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="ALL">Semua Status</option>
            <option value="ACTIVE">Hanya Aktif</option>
            <option value="INACTIVE">Hanya Non-Aktif</option>
          </select>
        </div>

        {/* Primary Data Table: Flush with sticky thead and sticky footer (zero bottom margin) */}
        <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, margin: 0, marginBottom: 0, borderRadius: '8px 8px 0 0', borderBottom: 'none' }}>
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={14} />
              <span>Daftar Moda Transportasi ({filteredItems.length})</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Kunci kode unik digunakan untuk relasi armada & stasiun
            </span>
          </div>

          <div style={{ overflowX: 'auto', overflowY: 'auto', flex: 1, margin: 0, padding: 0 }}>
            <table className="erp-table">
              <thead style={{ position: 'sticky', top: 0, zIndex: 10, margin: 0 }}>
                <tr>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, width: 60, textAlign: 'center' }}>Urutan</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, width: 60, textAlign: 'center' }}>Ikon</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, width: 160 }}>Kode Moda</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, minWidth: 260 }}>Nama Moda & Deskripsi</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, width: 150, textAlign: 'center' }}>Relasi Terhubung</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, width: 110, textAlign: 'center' }}>Status</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, width: 130, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Belum ada moda transportasi yang terdaftar. Klik <strong>+ Tambah Mode Transportasi</strong> atau <strong>Muat Standar</strong>.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map(item => (
                    <tr key={item.id}>
                      <td style={{ textAlign: 'center', fontWeight: 600, color: 'var(--text-sub)' }}>
                        {item.sort_order ?? 0}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 6,
                            background: 'var(--border)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {renderModeIcon(item.icon_key || item.code, 16)}
                        </div>
                      </td>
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
                        <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                          {item.name}
                        </div>
                        {item.description && (
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                            {item.description}
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 11 }}>
                          <span className="chip chip-info" title="Jumlah Armada">
                            Armada: {item.names_count ?? 0}
                          </span>
                          <span className="chip chip-purple" title="Jumlah Stasiun/Titik">
                            Titik: {item.stations_count ?? 0}
                          </span>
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
                            title="Edit Moda"
                            onClick={() => handleOpenEdit(item)}
                          >
                            <Edit2 size={13} color="var(--brand)" />
                          </button>
                          <button
                            className="erp-btn-icon"
                            title="Hapus Moda"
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
              Menampilkan {filteredItems.length} dari {items.length} moda transportasi
            </span>
          </div>
        </div>
      </div>

      {/* Modal: Tambah / Edit Mode Transportasi (Compact Form <= 5 Fields) */}
      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">
                {isEditing ? 'Perbarui Mode Transportasi' : 'Tambah Mode Transportasi Baru'}
              </div>
              <button
                className="erp-modal-close"
                onClick={() => setShowModal(false)}
                title="Tutup Formulir"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="erp-modal-body">
                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">
                      Kode Moda *
                      {isEditing && (
                        <span style={{ fontSize: 10, color: 'var(--text-sub)', marginLeft: 6, fontWeight: 400 }}>
                          (Terkunci agar relasi data konsisten)
                        </span>
                      )}
                    </label>
                    <input
                      className="erp-input"
                      placeholder="Misal: FLIGHT, TRAIN, HOTEL_SHUTTLE"
                      value={form.code}
                      onChange={e => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s+/g, '_') })}
                      disabled={isEditing}
                      required
                      style={{
                        fontFamily: 'monospace',
                        textTransform: 'uppercase',
                        fontWeight: 700,
                        opacity: isEditing ? 0.75 : 1,
                        background: isEditing ? 'var(--border)' : undefined,
                      }}
                    />
                  </div>
                  <div className="erp-field" style={{ width: 110 }}>
                    <label className="erp-label">Urutan</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={form.sort_order}
                      onChange={e => setForm({ ...form, sort_order: Number(e.target.value) || 0 })}
                    />
                  </div>
                </div>

                <div className="erp-field" style={{ marginTop: 12 }}>
                  <label className="erp-label">Nama Moda Transportasi *</label>
                  <input
                    className="erp-input"
                    placeholder="Misal: Pesawat Terbang / Kereta Api / Mobil Shuttle Hotel"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                <div className="erp-field" style={{ marginTop: 12 }}>
                  <label className="erp-label">Simbol Grafis / Ikon</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginTop: 4 }}>
                    {ICON_OPTIONS.map(opt => {
                      const Icon = opt.icon;
                      const isSelected = form.icon_key === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setForm({ ...form, icon_key: opt.value })}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 4,
                            padding: '8px 4px',
                            borderRadius: 6,
                            border: `1px solid ${isSelected ? 'var(--brand)' : 'var(--border)'}`,
                            background: isSelected ? 'rgba(59, 130, 246, 0.1)' : 'var(--surface)',
                            color: isSelected ? 'var(--brand)' : 'var(--text-sub)',
                            cursor: 'pointer',
                            fontSize: 10,
                            fontWeight: isSelected ? 700 : 500,
                          }}
                        >
                          <Icon size={18} />
                          <span style={{ textAlign: 'center', lineHeight: 1.2 }}>{opt.label.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="erp-field" style={{ marginTop: 12 }}>
                  <label className="erp-label">Deskripsi / Peruntukan Operasional</label>
                  <textarea
                    className="erp-textarea"
                    rows={2}
                    placeholder="Keterangan moda transportasi untuk integrasi antar-jemput dan penjemputan tamu..."
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                  />
                </div>

                <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    id="mode_active"
                    checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                    style={{ cursor: 'pointer', width: 16, height: 16 }}
                  />
                  <label htmlFor="mode_active" style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)', cursor: 'pointer' }}>
                    Moda Aktif & Siap Digunakan dalam Layanan Hotel
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={isSaving}>
                  {isSaving ? 'Menyimpan...' : isEditing ? 'Perbarui Moda' : 'Simpan Moda Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

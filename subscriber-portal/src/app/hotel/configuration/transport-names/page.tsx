'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Car, Plus, RefreshCw, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Search, Download, Layers, Shield,
  Phone, Mail, Users, FileText, Check, ExternalLink,
  Sliders, Globe
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import TransportNavTabs from '@/components/hotel/TransportNavTabs';

interface TransportName {
  id: string;
  transport_mode_id?: string;
  transport_mode_code?: string;
  transport_mode_name?: string;
  code: string;
  name: string;
  operator_type: 'INTERNAL' | 'PUBLIC';
  capacity?: number;
  license_plate?: string;
  carrier_name?: string;
  contact_phone?: string;
  contact_email?: string;
  notes?: string;
  is_active: boolean;
  schedules_count?: number;
  created_at?: string;
}

interface TransportModeOption {
  id: string;
  code: string;
  name: string;
  icon_name?: string;
}

export default function TransportNamesPage() {
  const [transports, setTransports] = useState<TransportName[]>([]);
  const [modes, setModes] = useState<TransportModeOption[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [operatorFilter, setOperatorFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Drawer Form State (Slide-Over Right)
  const [showDrawer, setShowDrawer] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState({
    transport_mode_id: '',
    code: '',
    name: '',
    operator_type: 'INTERNAL' as 'INTERNAL' | 'PUBLIC',
    capacity: 14,
    license_plate: '',
    carrier_name: '',
    contact_phone: '',
    contact_email: '',
    notes: '',
    is_active: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [transportsRes, modesRes, summaryRes] = await Promise.all([
        api.get('/hotel-config/transport-names'),
        api.get('/hotel-config/transport-modes'),
        api.get('/hotel-config/transports/summary').catch(() => null),
      ]);
      setTransports(Array.isArray(transportsRes) ? transportsRes : transportsRes?.items || []);
      setModes(Array.isArray(modesRes) ? modesRes : modesRes?.items || []);
      if (summaryRes) setSummary(summaryRes);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat daftar armada & operator', false);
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
      transport_mode_id: modes.find(m => m.code === 'HOTEL_SHUTTLE')?.id || modes[0]?.id || '',
      code: '',
      name: '',
      operator_type: 'INTERNAL',
      capacity: 14,
      license_plate: '',
      carrier_name: '',
      contact_phone: '',
      contact_email: '',
      notes: '',
      is_active: true,
    });
    setShowDrawer(true);
  };

  const handleOpenEdit = (item: TransportName) => {
    setIsEditing(true);
    setEditingId(item.id);
    setForm({
      transport_mode_id: item.transport_mode_id || '',
      code: item.code,
      name: item.name,
      operator_type: item.operator_type || 'INTERNAL',
      capacity: item.capacity ?? 14,
      license_plate: item.license_plate || '',
      carrier_name: item.carrier_name || '',
      contact_phone: item.contact_phone || '',
      contact_email: item.contact_email || '',
      notes: item.notes || '',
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
      notify('Kode armada / vendor wajib diisi!', false);
      return;
    }
    if (!form.name.trim()) {
      notify('Nama armada / maskapai wajib diisi!', false);
      return;
    }
    if (form.operator_type === 'INTERNAL' && !form.license_plate.trim()) {
      notify('Nomor pelat kendaraan wajib diisi untuk armada internal hotel!', false);
      return;
    }

    try {
      setIsSaving(true);
      const payload = {
        transport_mode_id: form.transport_mode_id,
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        operator_type: form.operator_type,
        capacity: form.operator_type === 'INTERNAL' ? Number(form.capacity) || 0 : undefined,
        license_plate: form.operator_type === 'INTERNAL' ? form.license_plate.trim().toUpperCase() : undefined,
        carrier_name: form.operator_type === 'PUBLIC' ? (form.carrier_name.trim() || form.name.trim()) : undefined,
        contact_phone: form.contact_phone.trim(),
        contact_email: form.contact_email.trim(),
        notes: form.notes.trim(),
        is_active: form.is_active,
      };

      if (isEditing && editingId) {
        await api.put(`/hotel-config/transport-names/${editingId}`, payload);
        notify('Data armada / operator berhasil diperbarui!');
      } else {
        await api.post('/hotel-config/transport-names', payload);
        notify('Armada / operator baru berhasil didaftarkan!');
      }
      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan armada / operator', false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item: TransportName) => {
    if (!confirm(`Hapus armada / operator "${item.name}" (${item.code})?`)) return;
    try {
      setLoading(true);
      await api.delete(`/hotel-config/transport-names/${item.id}`);
      notify(`Armada / operator ${item.name} berhasil dihapus.`);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus armada', false);
      setLoading(false);
    }
  };

  const handleToggleActive = async (item: TransportName) => {
    try {
      await api.put(`/hotel-config/transport-names/${item.id}`, {
        is_active: !item.is_active,
      });
      notify(`Status ${item.name} diubah menjadi ${!item.is_active ? 'Aktif' : 'Non-Aktif'}.`);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal mengubah status', false);
    }
  };

  const handleExportCSV = () => {
    if (filteredTransports.length === 0) {
      notify('Tidak ada data armada untuk diekspor', false);
      return;
    }
    const headers = ['Kode', 'Nama Armada', 'Moda', 'Tipe Operator', 'Kapasitas (Seat)', 'No Plat', 'Kontak', 'Status'];
    const rows = filteredTransports.map(t => [
      `"${t.code}"`,
      `"${t.name.replace(/"/g, '""')}"`,
      `"${t.transport_mode_name || t.transport_mode_code || ''}"`,
      t.operator_type === 'INTERNAL' ? 'Armada Internal Hotel' : 'Operator Publik',
      t.capacity || '',
      `"${t.license_plate || ''}"`,
      `"${t.contact_phone || ''}"`,
      t.is_active ? 'Aktif' : 'Non-Aktif'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Master_Transport_Names_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify('Daftar armada & operator berhasil diekspor ke CSV.');
  };

  const filteredTransports = useMemo(() => {
    return transports.filter(t => {
      if (modeFilter !== 'ALL' && t.transport_mode_id !== modeFilter && t.transport_mode_code !== modeFilter) {
        return false;
      }
      if (operatorFilter !== 'ALL' && t.operator_type !== operatorFilter) {
        return false;
      }
      if (statusFilter === 'ACTIVE' && !t.is_active) return false;
      if (statusFilter === 'INACTIVE' && t.is_active) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const codeMatch = (t.code || '').toLowerCase().includes(q);
        const nameMatch = (t.name || '').toLowerCase().includes(q);
        const plateMatch = (t.license_plate || '').toLowerCase().includes(q);
        const carrierMatch = (t.carrier_name || '').toLowerCase().includes(q);
        const modeMatch = (t.transport_mode_name || t.transport_mode_code || '').toLowerCase().includes(q);
        return codeMatch || nameMatch || plateMatch || carrierMatch || modeMatch;
      }
      return true;
    });
  }, [transports, modeFilter, operatorFilter, statusFilter, search]);

  const internalCount = useMemo(() => transports.filter(t => t.operator_type === 'INTERNAL').length, [transports]);
  const publicCount = useMemo(() => transports.filter(t => t.operator_type === 'PUBLIC').length, [transports]);
  const totalCapacity = useMemo(() => transports.reduce((acc, curr) => acc + (curr.capacity || 0), 0), [transports]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat master armada & operator..." />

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
            <Car size={18} color="var(--brand)" />
            <span>Armada & Operator Transportasi</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel Configuration &middot; Miscellaneous &middot; Transport Names &middot; Master armada mobil shuttle internal hotel dan operator publik / maskapai penerbangan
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
            <Plus size={14} /> Tambah Armada / Operator
          </button>
        </div>
      </div>

      {/* Scrollable Content with zero bottom padding for flush footer */}
      <div className="erp-scroll" style={{ padding: 24, paddingBottom: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {/* Navigation Tabs */}
        <TransportNavTabs
          counts={{
            modes: summary?.total_modes ?? modes.length,
            stations: summary?.total_stations,
            names: transports.length,
            schedules: summary?.total_schedules,
          }}
        />

        {/* Simpel KPI Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginBottom: 12 }}>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Total Armada</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>{transports.length}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Internal Hotel</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#0284c7' }}>{internalCount}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Operator Publik</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#9333ea' }}>{publicCount}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Kapasitas Kursi</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>{totalCapacity} Pax</span>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="erp-card" style={{ padding: '10px 14px', marginBottom: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 240 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari kode armada, nama, nomor pelat (DK 1234), atau operator..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="erp-select"
            style={{ width: 190 }}
            value={modeFilter}
            onChange={e => setModeFilter(e.target.value)}
          >
            <option value="ALL">Semua Moda Transport</option>
            {modes.map(m => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.code})
              </option>
            ))}
          </select>
          <select
            className="erp-select"
            style={{ width: 190 }}
            value={operatorFilter}
            onChange={e => setOperatorFilter(e.target.value)}
          >
            <option value="ALL">Semua Tipe Operator</option>
            <option value="INTERNAL">Armada Internal Hotel</option>
            <option value="PUBLIC">Operator Publik / Mitra</option>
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
              <span>Daftar Armada & Operator ({filteredTransports.length})</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Armada internal mengelola plat nomor & kapasitas kursi untuk alokasi shuttle
            </span>
          </div>

          <div style={{ overflowX: 'auto', overflowY: 'auto', flex: 1, margin: 0, padding: 0 }}>
            <table className="erp-table">
              <thead style={{ position: 'sticky', top: 0, zIndex: 10, margin: 0 }}>
                <tr>
                  <th style={{ width: 120 }}>Kode Armada</th>
                  <th style={{ minWidth: 260 }}>Nama Armada & Moda</th>
                  <th style={{ width: 170, textAlign: 'center' }}>Tipe Operator</th>
                  <th style={{ width: 180 }}>Spesifikasi / Kapasitas</th>
                  <th style={{ minWidth: 200 }}>Kontak & Layanan</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransports.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Belum ada armada / operator terdaftar. Klik <strong>+ Tambah Armada / Operator</strong> untuk mendaftarkan armada baru.
                    </td>
                  </tr>
                ) : (
                  filteredTransports.map(item => (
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
                        <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                          {item.name}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                          <span className="chip chip-info" style={{ fontSize: 10 }}>
                            {item.transport_mode_name || item.transport_mode_code || 'Moda'}
                          </span>
                          {(item.schedules_count || 0) > 0 && (
                            <span style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                              {item.schedules_count} Jadwal Terhubung
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {item.operator_type === 'INTERNAL' ? (
                          <span className="chip chip-info" style={{ fontWeight: 600 }}>
                            Internal Hotel
                          </span>
                        ) : (
                          <span className="chip chip-purple" style={{ fontWeight: 600 }}>
                            Operator Publik
                          </span>
                        )}
                      </td>
                      <td>
                        {item.operator_type === 'INTERNAL' ? (
                          <div>
                            {item.license_plate && (
                              <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: 'var(--text-main)' }}>
                                {item.license_plate}
                              </div>
                            )}
                            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                              Kapasitas: <strong>{item.capacity || 0} Kursi (Pax)</strong>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-main)' }}>
                              {item.carrier_name || item.name}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                              Layanan Transportasi Umum
                            </div>
                          </div>
                        )}
                      </td>
                      <td>
                        {item.contact_phone ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-main)' }}>
                            <Phone size={11} color="var(--brand)" /> {item.contact_phone}
                          </div>
                        ) : (
                          <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>Tidak ada kontak</span>
                        )}
                        {item.contact_email && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                            <Mail size={10} /> {item.contact_email}
                          </div>
                        )}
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
                            title="Edit Armada"
                            onClick={() => handleOpenEdit(item)}
                          >
                            <Edit2 size={13} color="var(--brand)" />
                          </button>
                          <button
                            className="erp-btn-icon"
                            title="Hapus Armada"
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
              Menampilkan {filteredTransports.length} dari {transports.length} armada & operator
            </span>
          </div>
        </div>
      </div>

      {/* Slide-Over Drawer: Tambah / Edit Armada & Operator (Fit Height, MaxWidth 540px) */}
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
                  {isEditing ? 'Perbarui Armada / Operator' : 'Registrasi Armada / Operator Baru'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Konfigurasi kepemilikan armada internal hotel atau registrasi operator publik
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
                {/* 1. Tipe Operator (Segmented Buttons) */}
                <div className="erp-field">
                  <label className="erp-label">Tipe Kepemilikan Operator *</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, operator_type: 'INTERNAL' })}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 6,
                        border: `1px solid ${form.operator_type === 'INTERNAL' ? 'var(--brand)' : 'var(--border)'}`,
                        background: form.operator_type === 'INTERNAL' ? 'rgba(59, 130, 246, 0.1)' : 'var(--surface)',
                        color: form.operator_type === 'INTERNAL' ? 'var(--brand)' : 'var(--text-sub)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <Car size={16} />
                      <span style={{ fontSize: 12, fontWeight: 700 }}>INTERNAL (Milik Hotel)</span>
                      <span style={{ fontSize: 10, opacity: 0.8 }}>Mobil Shuttle & Van Hotel</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, operator_type: 'PUBLIC' })}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 6,
                        border: `1px solid ${form.operator_type === 'PUBLIC' ? '#9333ea' : 'var(--border)'}`,
                        background: form.operator_type === 'PUBLIC' ? 'rgba(147, 51, 234, 0.1)' : 'var(--surface)',
                        color: form.operator_type === 'PUBLIC' ? '#9333ea' : 'var(--text-sub)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <Globe size={16} />
                      <span style={{ fontSize: 12, fontWeight: 700 }}>PUBLIC (Umum / Mitra)</span>
                      <span style={{ fontSize: 10, opacity: 0.8 }}>Maskapai, Kereta, Bus, Feri</span>
                    </button>
                  </div>
                </div>

                {/* 2. Moda & Kode */}
                <div className="erp-form-row" style={{ marginTop: 14 }}>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Moda Transportasi *</label>
                    <select
                      className="erp-select"
                      value={form.transport_mode_id}
                      onChange={e => setForm({ ...form, transport_mode_id: e.target.value })}
                      required
                    >
                      <option value="">-- Pilih Moda --</option>
                      {modes.map(m => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="erp-field" style={{ width: 140 }}>
                    <label className="erp-label">Kode Armada *</label>
                    <input
                      className="erp-input"
                      placeholder="Misal: SHT-01 / GA"
                      value={form.code}
                      onChange={e => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s+/g, '') })}
                      required
                      style={{ fontFamily: 'monospace', fontWeight: 700 }}
                    />
                  </div>
                </div>

                {/* 3. Nama Armada / Operator */}
                <div className="erp-field" style={{ marginTop: 12 }}>
                  <label className="erp-label">
                    {form.operator_type === 'INTERNAL' ? 'Nama Armada Shuttle *' : 'Nama Maskapai / Operator Publik *'}
                  </label>
                  <input
                    className="erp-input"
                    placeholder={form.operator_type === 'INTERNAL' ? 'Misal: Toyota HiAce Shuttle 01 (VIP)' : 'Misal: Garuda Indonesia / PT Kereta Api Indonesia'}
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                {/* 4. CONDITIONAL FIELDS ACCORDING TO OPERATOR TYPE */}
                {form.operator_type === 'INTERNAL' ? (
                  <div style={{ marginTop: 14, padding: '14px', borderRadius: 8, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Car size={14} /> Spesifikasi Kendaraan Internal Hotel
                    </div>
                    <div className="erp-form-row">
                      <div className="erp-field" style={{ flex: 1 }}>
                        <label className="erp-label">Nomor Pelat Kendaraan *</label>
                        <input
                          className="erp-input"
                          placeholder="Misal: B 1234 SHT / DK 8899 AA"
                          value={form.license_plate}
                          onChange={e => setForm({ ...form, license_plate: e.target.value.toUpperCase() })}
                          required
                          style={{ fontFamily: 'monospace', fontWeight: 700 }}
                        />
                        <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                          Wajib untuk armada shuttle mobil milik hotel
                        </span>
                      </div>
                      <div className="erp-field" style={{ width: 140 }}>
                        <label className="erp-label">Kapasitas (Seat)</label>
                        <input
                          type="number"
                          className="erp-input"
                          min={1}
                          max={100}
                          value={form.capacity}
                          onChange={e => setForm({ ...form, capacity: parseInt(e.target.value, 10) || 1 })}
                        />
                        <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                          Maksimal pax tamu
                        </span>
                      </div>
                    </div>
                    <div className="erp-field" style={{ marginTop: 10 }}>
                      <label className="erp-label">Kontak Pengemudi / Staf Shuttle (No HP / WhatsApp)</label>
                      <input
                        className="erp-input"
                        placeholder="Misal: 0812-3456-7890 (Pak Budi - Driver 1)"
                        value={form.contact_phone}
                        onChange={e => setForm({ ...form, contact_phone: e.target.value })}
                      />
                    </div>
                  </div>
                ) : (
                  <div style={{ marginTop: 14, padding: '14px', borderRadius: 8, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#9333ea', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Globe size={14} /> Informasi Operator Publik / Rekanan
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Nama Badan Usaha / Maskapai</label>
                      <input
                        className="erp-input"
                        placeholder="Misal: PT Garuda Indonesia (Persero) Tbk"
                        value={form.carrier_name}
                        onChange={e => setForm({ ...form, carrier_name: e.target.value })}
                      />
                    </div>
                    <div className="erp-form-row" style={{ marginTop: 10 }}>
                      <div className="erp-field" style={{ flex: 1 }}>
                        <label className="erp-label">Call Center / Layanan Pelanggan</label>
                        <input
                          className="erp-input"
                          placeholder="Misal: 0804-1-807-807"
                          value={form.contact_phone}
                          onChange={e => setForm({ ...form, contact_phone: e.target.value })}
                        />
                      </div>
                      <div className="erp-field" style={{ flex: 1 }}>
                        <label className="erp-label">Email Dukungan Tiket</label>
                        <input
                          type="email"
                          className="erp-input"
                          placeholder="Misal: customer@garuda-indonesia.com"
                          value={form.contact_email}
                          onChange={e => setForm({ ...form, contact_email: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Catatan / Servis */}
                <div className="erp-field" style={{ marginTop: 14 }}>
                  <label className="erp-label">Catatan Operasional / Riwayat Servis</label>
                  <textarea
                    className="erp-textarea"
                    rows={2}
                    placeholder="Contoh: Jadwal servis berkala tiap 10.000 KM, fasilitas air mineral & WiFi gratis di dalam shuttle..."
                    value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                  />
                </div>

                {/* Status Toggle */}
                <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    id="armada_active"
                    checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                    style={{ cursor: 'pointer', width: 16, height: 16 }}
                  />
                  <label htmlFor="armada_active" style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)', cursor: 'pointer' }}>
                    Armada Aktif & Siap Ditugaskan dalam Jadwal
                  </label>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={isSaving}>
                  {isSaving ? 'Menyimpan...' : isEditing ? 'Perbarui Armada' : 'Simpan Armada Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

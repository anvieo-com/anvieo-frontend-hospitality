'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Building2, Plus, RefreshCw, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Search, Download, Sparkles, Layers,
  Maximize2, Eye, Palette, Type, MapPin, Sliders,
  DollarSign, UserCheck, Save, Check, HelpCircle, Utensils
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface NonRentalObject {
  id: string;
  alias: string;
  name: string;
  description?: string;
  object_type: 'OTHERS' | 'BANQUET';
  outlet_id?: string;
  outlet_name?: string;
  rent_item_id?: string;
  rent_item_name?: string;
  min_deposit: number;
  owner?: string;
  floor_id?: string;
  floor_name?: string;
  h_position: number;
  v_position: number;
  width: number;
  height: number;
  text_align: string;
  back_color: string;
  fore_color: string;
  back_color_transparent: boolean;
  show_font: boolean;
  back_image?: string;
  font_family: string;
  font_size: number;
  font_style: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

const TEXT_ALIGN_OPTIONS = [
  { value: 'TOP_LEFT', label: 'Top Left' },
  { value: 'TOP_CENTER', label: 'Top Center' },
  { value: 'TOP_RIGHT', label: 'Top Right' },
  { value: 'MIDDLE_LEFT', label: 'Middle Left' },
  { value: 'MIDDLE_CENTER', label: 'Middle Center' },
  { value: 'MIDDLE_RIGHT', label: 'Middle Right' },
  { value: 'BOTTOM_LEFT', label: 'Bottom Left' },
  { value: 'BOTTOM_CENTER', label: 'Bottom Center' },
  { value: 'BOTTOM_RIGHT', label: 'Bottom Right' },
];

const FONT_FAMILY_OPTIONS = [
  'Inter',
  'Roboto',
  'Arial',
  'Montserrat',
  'Poppins',
  'Georgia',
  'Courier New',
];

const FONT_STYLE_OPTIONS = [
  'Normal',
  'Bold',
  'Italic',
  'Bold Italic',
];

const STANDARD_FLOORS = [
  'Ground Floor',
  'Mezzanine Floor',
  'First Floor',
  'Second Floor',
  'Third Floor',
  'Fourth Floor',
  'Fifth Floor',
  'Rooftop / Sky Lounge',
  'Basement 1',
  'Basement 2',
  'Outdoor / Garden',
];

const PRESET_COLORS = [
  '#2563eb', // Blue
  '#0284c7', // Sky Blue
  '#059669', // Emerald
  '#16a34a', // Green
  '#d97706', // Amber
  '#ea580c', // Orange
  '#dc2626', // Red
  '#9333ea', // Purple
  '#c026d3', // Fuchsia
  '#475569', // Slate
  '#1e293b', // Dark Slate
  '#0f172a', // Navy
];

function getAlignStyles(align: string): { display: string; justifyContent: string; alignItems: string; textAlign: any } {
  switch (align) {
    case 'TOP_LEFT':
      return { display: 'flex', justifyContent: 'flex-start', alignItems: 'flex-start', textAlign: 'left' };
    case 'TOP_CENTER':
      return { display: 'flex', justifyContent: 'center', alignItems: 'flex-start', textAlign: 'center' };
    case 'TOP_RIGHT':
      return { display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-start', textAlign: 'right' };
    case 'MIDDLE_LEFT':
      return { display: 'flex', justifyContent: 'flex-start', alignItems: 'center', textAlign: 'left' };
    case 'MIDDLE_RIGHT':
      return { display: 'flex', justifyContent: 'flex-end', alignItems: 'center', textAlign: 'right' };
    case 'BOTTOM_LEFT':
      return { display: 'flex', justifyContent: 'flex-start', alignItems: 'flex-end', textAlign: 'left' };
    case 'BOTTOM_CENTER':
      return { display: 'flex', justifyContent: 'center', alignItems: 'flex-end', textAlign: 'center' };
    case 'BOTTOM_RIGHT':
      return { display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end', textAlign: 'right' };
    case 'MIDDLE_CENTER':
    default:
      return { display: 'flex', justifyContent: 'center', alignItems: 'center', textAlign: 'center' };
  }
}

export default function NonRentalObjectsPage() {
  const [items, setItems] = useState<NonRentalObject[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [floorFilter, setFloorFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Drawer / Form State
  const [showDrawer, setShowDrawer] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'INFO' | 'APPEARANCE'>('INFO');

  // Form Model
  const [form, setForm] = useState({
    // A. Unit Information
    alias: '',
    name: '',
    description: '',
    object_type: 'OTHERS' as 'OTHERS' | 'BANQUET',
    outlet_name: '',
    rent_item_name: '',
    min_deposit: 0,
    owner: '',

    // B. Unit Appearance
    floor_name: 'Ground Floor',
    h_position: 50,
    v_position: 50,
    width: 160,
    height: 90,
    text_align: 'MIDDLE_CENTER',
    back_color: '#2563eb',
    fore_color: '#ffffff',
    back_color_transparent: false,
    show_font: true,
    back_image: '',
    font_family: 'Inter',
    font_size: 13,
    font_style: 'Bold',
    is_active: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/hotel-config/non-rental-objects');
      const list = Array.isArray(res) ? res : (res?.data || []);
      setItems(list);
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal memuat daftar Non-Rental Objects'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Derived floor list for filters & options
  const floorOptions = useMemo(() => {
    const fromItems = items.map(i => i.floor_name).filter(Boolean) as string[];
    const combined = Array.from(new Set([...STANDARD_FLOORS, ...fromItems]));
    return combined;
  }, [items]);

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      // Type Filter
      if (typeFilter !== 'ALL' && item.object_type !== typeFilter) return false;

      // Floor Filter
      if (floorFilter !== 'ALL' && item.floor_name !== floorFilter) return false;

      // Status Filter
      if (statusFilter === 'ACTIVE' && !item.is_active) return false;
      if (statusFilter === 'INACTIVE' && item.is_active) return false;

      // Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matches =
          item.alias.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          (item.description && item.description.toLowerCase().includes(q)) ||
          (item.outlet_name && item.outlet_name.toLowerCase().includes(q)) ||
          (item.floor_name && item.floor_name.toLowerCase().includes(q)) ||
          (item.owner && item.owner.toLowerCase().includes(q));
        if (!matches) return false;
      }

      return true;
    });
  }, [items, typeFilter, floorFilter, statusFilter, search]);

  // KPI Metrics
  const stats = useMemo(() => {
    return {
      total: items.length,
      others: items.filter(i => i.object_type === 'OTHERS').length,
      banquet: items.filter(i => i.object_type === 'BANQUET').length,
      active: items.filter(i => i.is_active).length,
    };
  }, [items]);

  const handleOpenCreate = () => {
    setIsEditing(false);
    setEditingId(null);
    setActiveTab('INFO');
    setForm({
      alias: '',
      name: '',
      description: '',
      object_type: 'OTHERS',
      outlet_name: '',
      rent_item_name: '',
      min_deposit: 0,
      owner: '',
      floor_name: 'Ground Floor',
      h_position: 50,
      v_position: 50,
      width: 160,
      height: 90,
      text_align: 'MIDDLE_CENTER',
      back_color: '#2563eb',
      fore_color: '#ffffff',
      back_color_transparent: false,
      show_font: true,
      back_image: '',
      font_family: 'Inter',
      font_size: 13,
      font_style: 'Bold',
      is_active: true,
    });
    setShowDrawer(true);
  };

  const handleOpenEdit = (item: NonRentalObject) => {
    setIsEditing(true);
    setEditingId(item.id);
    setActiveTab('INFO');
    setForm({
      alias: item.alias,
      name: item.name,
      description: item.description || '',
      object_type: item.object_type || 'OTHERS',
      outlet_name: item.outlet_name || '',
      rent_item_name: item.rent_item_name || '',
      min_deposit: item.min_deposit || 0,
      owner: item.owner || '',
      floor_name: item.floor_name || 'Ground Floor',
      h_position: item.h_position ?? 50,
      v_position: item.v_position ?? 50,
      width: item.width ?? 160,
      height: item.height ?? 90,
      text_align: item.text_align || 'MIDDLE_CENTER',
      back_color: item.back_color || '#2563eb',
      fore_color: item.fore_color || '#ffffff',
      back_color_transparent: !!item.back_color_transparent,
      show_font: item.show_font !== false,
      back_image: item.back_image || '',
      font_family: item.font_family || 'Inter',
      font_size: item.font_size ?? 13,
      font_style: item.font_style || 'Bold',
      is_active: item.is_active !== false,
    });
    setShowDrawer(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.alias.trim()) {
      notify('Alias / Kode singkatan objek wajib diisi!', false);
      setActiveTab('INFO');
      return;
    }
    if (!form.name.trim()) {
      notify('Nama objek visual wajib diisi!', false);
      setActiveTab('INFO');
      return;
    }

    try {
      setIsSaving(true);
      const payload: any = {
        alias: form.alias.trim().toUpperCase(),
        name: form.name.trim(),
        description: form.description.trim() || null,
        object_type: form.object_type,
        floor_name: form.floor_name,
        h_position: Number(form.h_position) || 0,
        v_position: Number(form.v_position) || 0,
        width: Number(form.width) || 120,
        height: Number(form.height) || 60,
        text_align: form.text_align,
        back_color: form.back_color,
        fore_color: form.fore_color,
        back_color_transparent: form.back_color_transparent,
        show_font: form.show_font,
        back_image: form.back_image.trim() || null,
        font_family: form.font_family,
        font_size: Number(form.font_size) || 12,
        font_style: form.font_style,
        is_active: form.is_active,
      };

      if (form.object_type === 'BANQUET') {
        payload.outlet_name = form.outlet_name.trim() || null;
        payload.rent_item_name = form.rent_item_name.trim() || null;
        payload.min_deposit = Number(form.min_deposit) || 0;
        payload.owner = form.owner.trim() || null;
      }

      if (isEditing && editingId) {
        await api.put(`/hotel-config/non-rental-objects/${editingId}`, payload);
        notify(`Objek '${form.name}' berhasil diperbarui!`, true);
      } else {
        await api.post('/hotel-config/non-rental-objects', payload);
        notify(`Objek '${form.name}' berhasil ditambahkan!`, true);
      }

      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menyimpan objek non-rental'), false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item: NonRentalObject) => {
    if (!window.confirm(`Yakin ingin menghapus objek non-sewa '${item.name}' (${item.alias})?`)) {
      return;
    }

    try {
      setLoading(true);
      await api.delete(`/hotel-config/non-rental-objects/${item.id}`);
      notify(`Objek '${item.name}' berhasil dihapus!`, true);
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menghapus objek'), false);
      setLoading(false);
    }
  };

  const handleToggleActive = async (item: NonRentalObject) => {
    try {
      await api.put(`/hotel-config/non-rental-objects/${item.id}`, {
        is_active: !item.is_active,
      });
      notify(`Status objek '${item.alias}' diubah menjadi ${!item.is_active ? 'Aktif' : 'Non-Aktif'}.`);
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal mengubah status'), false);
    }
  };

  const handleSeedDefaults = async () => {
    if (!window.confirm('Muat template data baseline Non-Rental Objects (Reception, Lobby, Pool, Gym, Ballroom)? Data yang sudah ada tidak akan terduplikasi.')) {
      return;
    }
    try {
      setLoading(true);
      const res = await api.post('/hotel-config/non-rental-objects/seed-default', {});
      notify(apiErrorMessage(res, 'Data baseline berhasil dimuat!'), true);
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal memuat template standar'), false);
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (items.length === 0) {
      notify('Tidak ada data untuk diekspor', false);
      return;
    }
    const headers = ['Alias', 'Nama Objek', 'Deskripsi', 'Tipe', 'Outlet', 'Rent Item', 'Min Deposit', 'Owner', 'Lantai', 'X', 'Y', 'Width', 'Height', 'Status'];
    const rows = items.map(i => [
      `"${i.alias}"`,
      `"${i.name}"`,
      `"${(i.description || '').replace(/"/g, '""')}"`,
      `"${i.object_type}"`,
      `"${i.outlet_name || '-'}"`,
      `"${i.rent_item_name || '-'}"`,
      `"${i.min_deposit || 0}"`,
      `"${i.owner || '-'}"`,
      `"${i.floor_name || '-'}"`,
      `"${i.h_position}"`,
      `"${i.v_position}"`,
      `"${i.width}"`,
      `"${i.height}"`,
      `"${i.is_active ? 'Aktif' : 'Non-Aktif'}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `non_rental_objects_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify('File CSV berhasil diunduh!', true);
  };

  return (
    <div className="erp-page">
      {/* Loading Overlay & Toast */}
      <LoadingOverlay loading={loading} text="Memuat data Non-Rental Objects..." />
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}
        >
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* Top Bar (Pinned 64px Height) */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={18} color="var(--brand)" />
            <span>Non-Rental Objects</span>
          </div>
          <div className="erp-topbar-sub">
            Konfigurasi Hotel &middot; Tata Letak Visual Denah & Modul Banquet &middot; Pengaturan Area Non-Sewa
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={handleSeedDefaults}
            title="Muat Template Objek Standar (Seed Data)"
            aria-label="Muat Template Objek Standar"
          >
            <Sparkles size={15} color="var(--brand)" />
          </button>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchData}
            title="Muat Ulang Data (Refresh)"
            aria-label="Muat Ulang Data"
          >
            <RefreshCw size={15} className={loading ? 'erp-spin' : ''} />
          </button>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={handleExportCSV}
            title="Ekspor Data ke CSV"
            aria-label="Ekspor Data ke CSV"
          >
            <Download size={15} />
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate}>
            <Plus size={14} /> Tambah Non-Rental Object
          </button>
        </div>
      </div>

      {/* Scrollable Content with zero bottom padding for flush footer */}
      <div
        className="erp-scroll"
        style={{ padding: 24, paddingBottom: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}
      >
        {/* Simple KPI Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 12 }}>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Total Objek</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>{stats.total}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Tipe Umum (Others)</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--brand)' }}>{stats.others}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Tipe Banquet</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#9333ea' }}>{stats.banquet}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Objek Aktif</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#16a34a' }}>{stats.active}</span>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="erp-card" style={{ padding: '10px 14px', marginBottom: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 240 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari alias, nama objek, outlet, atau deskripsi..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="erp-select"
            style={{ width: 170 }}
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
          >
            <option value="ALL">Semua Tipe Objek</option>
            <option value="OTHERS">Others (Umum)</option>
            <option value="BANQUET">Banquet (Ruang Acara)</option>
          </select>
          <select
            className="erp-select"
            style={{ width: 170 }}
            value={floorFilter}
            onChange={e => setFloorFilter(e.target.value)}
          >
            <option value="ALL">Semua Lantai</option>
            {floorOptions.map(fl => (
              <option key={fl} value={fl}>{fl}</option>
            ))}
          </select>
          <select
            className="erp-select"
            style={{ width: 150 }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="ALL">Semua Status</option>
            <option value="ACTIVE">Hanya Aktif</option>
            <option value="INACTIVE">Hanya Non-Aktif</option>
          </select>
        </div>

        {/* Primary Data Table: Flush with sticky thead and sticky footer (zero bottom margin) */}
        <div
          className="erp-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            minHeight: 0,
            margin: 0,
            marginBottom: 0,
            borderRadius: '8px 8px 0 0',
            borderBottom: 'none',
          }}
        >
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={14} />
              <span>Daftar Non-Rental Objects ({filteredItems.length})</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Objek visual denah denotasi lantai & modul fungsi Banquet
            </span>
          </div>

          <div style={{ overflowX: 'auto', overflowY: 'auto', flex: 1, margin: 0, padding: 0 }}>
            <table className="erp-table">
              <thead style={{ position: 'sticky', top: 0, zIndex: 10, margin: 0 }}>
                <tr>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, width: 100 }}>Alias</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, minWidth: 220 }}>Name</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, minWidth: 240 }}>Description</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, width: 150, textAlign: 'center' }}>Tipe & Info</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, width: 160 }}>Lantai & Posisi</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, width: 140, textAlign: 'center' }}>Visual Denah</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, width: 100, textAlign: 'center' }}>Status</th>
                  <th style={{ position: 'sticky', top: 0, zIndex: 10, width: 110, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Belum ada objek non-sewa yang sesuai kriteria. Klik <strong>+ Tambah Non-Rental Object</strong> atau <strong>Muat Template Standar</strong>.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map(item => {
                    const alignStyle = getAlignStyles(item.text_align);
                    const isBanquet = item.object_type === 'BANQUET';

                    return (
                      <tr key={item.id}>
                        <td>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: 4,
                              background: isBanquet ? 'rgba(147, 51, 234, 0.12)' : 'rgba(59, 130, 246, 0.12)',
                              color: isBanquet ? '#9333ea' : 'var(--brand)',
                              fontSize: 12,
                              letterSpacing: '0.5px',
                            }}
                          >
                            {item.alias}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                            {item.name}
                          </div>
                          {isBanquet && item.outlet_name && (
                            <div style={{ fontSize: 11, color: '#9333ea', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Utensils size={10} /> {item.outlet_name}
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.4, maxWidth: 320 }}>
                            {item.description || <span style={{ color: 'var(--text-faint)', fontStyle: 'italic' }}>Tanpa catatan</span>}
                          </div>
                          {isBanquet && (
                            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                              {item.rent_item_name ? `Item: ${item.rent_item_name} ` : ''}
                              {item.min_deposit > 0 ? `· Min Deposit: Rp ${Number(item.min_deposit).toLocaleString('id-ID')} ` : ''}
                              {item.owner ? `· PIC: ${item.owner}` : ''}
                            </div>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span
                            className={`chip ${isBanquet ? 'chip-purple' : 'chip-info'}`}
                            style={{ fontSize: 11, fontWeight: 700 }}
                          >
                            {isBanquet ? 'BANQUET' : 'OTHERS'}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                            {item.floor_name || 'Ground Floor'}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2, fontFamily: 'monospace' }}>
                            Pos: ({item.h_position}, {item.v_position}) | {item.width}×{item.height}px
                          </div>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {/* Mini Visual Preview Block */}
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: 84,
                              height: 38,
                              borderRadius: 4,
                              border: '1px solid var(--border)',
                              background: item.back_color_transparent ? 'transparent' : (item.back_color || '#2563eb'),
                              backgroundImage: item.back_color_transparent
                                ? 'repeating-conic-gradient(#808080 0% 25%, transparent 0% 50%) 50% / 10px 10px'
                                : undefined,
                              boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                              overflow: 'hidden',
                              padding: 2,
                            }}
                            title={`Tampilan Denah: ${item.name} (${item.back_color})`}
                          >
                            {item.show_font && (
                              <span
                                style={{
                                  color: item.fore_color || '#ffffff',
                                  fontSize: Math.min(item.font_size || 11, 11),
                                  fontFamily: item.font_family || 'Inter',
                                  fontWeight: (item.font_style || '').includes('Bold') ? 700 : 400,
                                  fontStyle: (item.font_style || '').includes('Italic') ? 'italic' : 'normal',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  maxWidth: '100%',
                                }}
                              >
                                {item.alias}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(item)}
                            className={`chip ${item.is_active ? 'chip-success' : 'chip-warning'}`}
                            style={{ cursor: 'pointer', border: 'none', background: 'inherit' }}
                            title="Klik untuk ubah status aktif/non-aktif"
                          >
                            {item.is_active ? 'Aktif' : 'Non-Aktif'}
                          </button>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button
                              className="erp-btn-icon"
                              title="Edit Objek"
                              onClick={() => handleOpenEdit(item)}
                            >
                              <Edit2 size={13} color="var(--brand)" />
                            </button>
                            <button
                              className="erp-btn-icon"
                              title="Hapus Objek"
                              onClick={() => handleDelete(item)}
                              style={{ color: '#ef4444' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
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
              Menampilkan {filteredItems.length} dari {items.length} non-rental objects
            </span>
          </div>
        </div>
      </div>

      {/* Right Slide-Over Drawer: Tambah / Edit Non-Rental Object */}
      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div
            className="erp-drawer"
            style={{
              width: '100%',
              maxWidth: 560,
              height: '100vh',
              maxHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
              zIndex: 10000,
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Pinned Header */}
            <div
              className="erp-drawer-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Building2 size={17} color="var(--brand)" />
                  <span>{isEditing ? `Edit Objek: ${form.alias}` : 'Tambah Non-Rental Object'}</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Konfigurasi parameter unit visual denah dan integrasi modul banquet
                </div>
              </div>
              <button
                className="erp-modal-close"
                onClick={() => setShowDrawer(false)}
                title="Tutup Formulir"
              >
                <X size={16} />
              </button>
            </div>

            {/* Navigation Tabs between Section A (Info) & Section B (Appearance) */}
            <div
              style={{
                display: 'flex',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                padding: '0 20px',
                flexShrink: 0,
                gap: 16,
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('INFO')}
                style={{
                  padding: '10px 0',
                  fontSize: 12,
                  fontWeight: activeTab === 'INFO' ? 700 : 500,
                  color: activeTab === 'INFO' ? 'var(--brand)' : 'var(--text-sub)',
                  borderBottom: activeTab === 'INFO' ? '2px solid var(--brand)' : '2px solid transparent',
                  background: 'none',
                  borderTop: 'none',
                  borderLeft: 'none',
                  borderRight: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Sliders size={14} /> A. Non Rental Unit Information
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('APPEARANCE')}
                style={{
                  padding: '10px 0',
                  fontSize: 12,
                  fontWeight: activeTab === 'APPEARANCE' ? 700 : 500,
                  color: activeTab === 'APPEARANCE' ? 'var(--brand)' : 'var(--text-sub)',
                  borderBottom: activeTab === 'APPEARANCE' ? '2px solid var(--brand)' : '2px solid transparent',
                  background: 'none',
                  borderTop: 'none',
                  borderLeft: 'none',
                  borderRight: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Palette size={14} /> B. Non Rental Unit Appearance (Denah)
              </button>
            </div>

            {/* Drawer Scrollable Body */}
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div
                className="erp-drawer-body"
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                {/* ══════════════════════════════════════════════════════════
                    TAB 1: UNIT INFORMATION
                    ══════════════════════════════════════════════════════════ */}
                {activeTab === 'INFO' && (
                  <>
                    <div className="erp-form-row">
                      <div className="erp-field" style={{ width: 150 }}>
                        <label className="erp-label">
                          Alias / Singkatan *
                        </label>
                        <input
                          className="erp-input"
                          placeholder="Misal: CNFRN, GYM"
                          value={form.alias}
                          onChange={e => setForm({ ...form, alias: e.target.value.toUpperCase().replace(/\s+/g, '') })}
                          required
                          maxLength={20}
                          style={{ fontFamily: 'monospace', fontWeight: 700, textTransform: 'uppercase' }}
                        />
                        <span style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>Kode unik singkat objek</span>
                      </div>
                      <div className="erp-field" style={{ flex: 1 }}>
                        <label className="erp-label">
                          Nama Objek Visual *
                        </label>
                        <input
                          className="erp-input"
                          placeholder="Misal: Conference Centre, Reception Front Desk"
                          value={form.name}
                          onChange={e => setForm({ ...form, name: e.target.value })}
                          required
                        />
                        <span style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>Nama lengkap fasilitas / unit</span>
                      </div>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Deskripsi & Catatan Tambahan</label>
                      <textarea
                        className="erp-textarea"
                        rows={2}
                        placeholder="Deskripsi rinci operasional, fasilitas yang tersedia, atau fungsi spesifik objek..."
                        value={form.description}
                        onChange={e => setForm({ ...form, description: e.target.value })}
                      />
                    </div>

                    {/* Object Type Selector */}
                    <div className="erp-field">
                      <label className="erp-label">Tipe Objek Non-Sewa *</label>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 4 }}>
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '10px 14px',
                            borderRadius: 6,
                            border: `1px solid ${form.object_type === 'OTHERS' ? 'var(--brand)' : 'var(--border)'}`,
                            background: form.object_type === 'OTHERS' ? 'rgba(59, 130, 246, 0.08)' : 'var(--surface)',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="radio"
                            name="object_type"
                            value="OTHERS"
                            checked={form.object_type === 'OTHERS'}
                            onChange={() => setForm({ ...form, object_type: 'OTHERS' })}
                          />
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: form.object_type === 'OTHERS' ? 'var(--brand)' : 'var(--text-main)' }}>
                              Others (Fasilitas Umum)
                            </div>
                            <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                              Objek umum non-sewa (Reception, Kolam Renang, Gym, Resto)
                            </div>
                          </div>
                        </label>

                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '10px 14px',
                            borderRadius: 6,
                            border: `1px solid ${form.object_type === 'BANQUET' ? '#9333ea' : 'var(--border)'}`,
                            background: form.object_type === 'BANQUET' ? 'rgba(147, 51, 234, 0.08)' : 'var(--surface)',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="radio"
                            name="object_type"
                            value="BANQUET"
                            checked={form.object_type === 'BANQUET'}
                            onChange={() => setForm({ ...form, object_type: 'BANQUET' })}
                          />
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: form.object_type === 'BANQUET' ? '#9333ea' : 'var(--text-main)' }}>
                              Banquet (Ruang Acara)
                            </div>
                            <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                              Khusus fungsi modul Banquet & Event MICE
                            </div>
                          </div>
                        </label>
                      </div>
                    </div>

                    {/* Banquet Specific Options (Conditional) */}
                    <div
                      className="erp-card"
                      style={{
                        padding: '14px 16px',
                        background: form.object_type === 'BANQUET' ? 'rgba(147, 51, 234, 0.04)' : 'var(--border)',
                        borderColor: form.object_type === 'BANQUET' ? 'rgba(147, 51, 234, 0.25)' : 'var(--border)',
                        opacity: form.object_type === 'BANQUET' ? 1 : 0.6,
                        pointerEvents: form.object_type === 'BANQUET' ? 'auto' : 'none',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: form.object_type === 'BANQUET' ? '#9333ea' : 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Utensils size={14} />
                          <span>Opsi Lanjutan (Khusus Banquet)</span>
                        </div>
                        {form.object_type !== 'BANQUET' && (
                          <span style={{ fontSize: 10, color: 'var(--text-faint)', fontStyle: 'italic' }}>
                            (Dinonaktifkan karena tipe objek adalah Others)
                          </span>
                        )}
                      </div>

                      <div className="erp-form-row">
                        <div className="erp-field">
                          <label className="erp-label">Outlet Operasional Terkait</label>
                          <input
                            className="erp-input"
                            placeholder="Misal: Grand Ballroom & Banquet"
                            value={form.outlet_name}
                            onChange={e => setForm({ ...form, outlet_name: e.target.value })}
                            disabled={form.object_type !== 'BANQUET'}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Tautan Rent Item Penagihan</label>
                          <input
                            className="erp-input"
                            placeholder="Misal: Ballroom Rental Full Day"
                            value={form.rent_item_name}
                            onChange={e => setForm({ ...form, rent_item_name: e.target.value })}
                            disabled={form.object_type !== 'BANQUET'}
                          />
                        </div>
                      </div>

                      <div className="erp-form-row" style={{ marginTop: 10 }}>
                        <div className="erp-field">
                          <label className="erp-label">Nilai Minimal Deposit (IDR)</label>
                          <input
                            type="number"
                            className="erp-input"
                            placeholder="0"
                            value={form.min_deposit}
                            onChange={e => setForm({ ...form, min_deposit: Number(e.target.value) || 0 })}
                            disabled={form.object_type !== 'BANQUET'}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Owner / Penanggung Jawab Area</label>
                          <input
                            className="erp-input"
                            placeholder="Misal: Banquet Event Sales Manager"
                            value={form.owner}
                            onChange={e => setForm({ ...form, owner: e.target.value })}
                            disabled={form.object_type !== 'BANQUET'}
                          />
                        </div>
                      </div>
                    </div>

                    <div style={{ marginTop: 6 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={form.is_active}
                          onChange={e => setForm({ ...form, is_active: e.target.checked })}
                        />
                        <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>Status Objek Aktif</span>
                      </label>
                    </div>
                  </>
                )}

                {/* ══════════════════════════════════════════════════════════
                    TAB 2: UNIT APPEARANCE (VISUAL DENAH)
                    ══════════════════════════════════════════════════════════ */}
                {activeTab === 'APPEARANCE' && (
                  <>
                    {/* Live Canvas Box Preview Card */}
                    <div className="erp-card" style={{ padding: '14px 16px', background: 'var(--surface)' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Preview Denah Visual (Live)</span>
                        <span style={{ fontSize: 10, color: 'var(--brand)', textTransform: 'none' }}>
                          Lantai: {form.floor_name} &middot; {form.width}×{form.height}px
                        </span>
                      </div>

                      {/* Mockup Canvas Grid */}
                      <div
                        style={{
                          height: 140,
                          borderRadius: 6,
                          border: '1px dashed var(--border)',
                          background: 'rgba(0,0,0,0.03)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          position: 'relative',
                          overflow: 'hidden',
                        }}
                      >
                        {/* Actual preview box */}
                        <div
                          style={{
                            width: Math.min(Math.max(form.width * 0.7, 100), 320),
                            height: Math.min(Math.max(form.height * 0.7, 50), 110),
                            background: form.back_color_transparent ? 'transparent' : form.back_color,
                            backgroundImage: form.back_color_transparent
                              ? 'repeating-conic-gradient(#808080 0% 25%, transparent 0% 50%) 50% / 12px 12px'
                              : (form.back_image ? `url(${form.back_image})` : undefined),
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            borderRadius: 6,
                            border: '1px solid rgba(255,255,255,0.2)',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                            padding: '6px 10px',
                            ...getAlignStyles(form.text_align),
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {form.show_font && (
                            <div
                              style={{
                                color: form.fore_color,
                                fontFamily: form.font_family,
                                fontSize: Math.max(form.font_size * 0.9, 10),
                                fontWeight: form.font_style.includes('Bold') ? 700 : 400,
                                fontStyle: form.font_style.includes('Italic') ? 'italic' : 'normal',
                                textShadow: form.back_color_transparent ? '0 1px 2px rgba(0,0,0,0.8)' : 'none',
                                lineHeight: 1.2,
                              }}
                            >
                              <div style={{ fontWeight: 800 }}>{form.alias || 'ALIAS'}</div>
                              <div style={{ fontSize: Math.max(form.font_size * 0.75, 9), opacity: 0.9 }}>{form.name || 'Nama Objek'}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Floor Selection */}
                    <div className="erp-field">
                      <label className="erp-label">Lantai Denah (Floor) *</label>
                      <select
                        className="erp-select"
                        value={form.floor_name}
                        onChange={e => setForm({ ...form, floor_name: e.target.value })}
                        required
                      >
                        {floorOptions.map(fl => (
                          <option key={fl} value={fl}>{fl}</option>
                        ))}
                      </select>
                      <span style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>
                        Tingkat lantai tempat objek visual ditempatkan
                      </span>
                    </div>

                    {/* Position & Size Coordinates */}
                    <div className="erp-card" style={{ padding: '12px 14px' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 8 }}>
                        Position & Size (Koordinat Denah)
                      </div>
                      <div className="erp-form-row">
                        <div className="erp-field">
                          <label className="erp-label">H Position (X)</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={form.h_position}
                            onChange={e => setForm({ ...form, h_position: Number(e.target.value) || 0 })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">V Position (Y)</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={form.v_position}
                            onChange={e => setForm({ ...form, v_position: Number(e.target.value) || 0 })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Width (px)</label>
                          <input
                            type="number"
                            className="erp-input"
                            min={40}
                            max={1000}
                            value={form.width}
                            onChange={e => setForm({ ...form, width: Number(e.target.value) || 120 })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Height (px)</label>
                          <input
                            type="number"
                            className="erp-input"
                            min={30}
                            max={800}
                            value={form.height}
                            onChange={e => setForm({ ...form, height: Number(e.target.value) || 60 })}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Color & Transparency Controls */}
                    <div className="erp-card" style={{ padding: '12px 14px' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 8 }}>
                        Warna Kotak & Font (Colors)
                      </div>
                      <div className="erp-form-row">
                        <div className="erp-field">
                          <label className="erp-label">Back Color (Latar)</label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <input
                              type="color"
                              value={form.back_color}
                              onChange={e => setForm({ ...form, back_color: e.target.value })}
                              style={{ width: 36, height: 34, padding: 0, border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer' }}
                            />
                            <input
                              className="erp-input"
                              value={form.back_color}
                              onChange={e => setForm({ ...form, back_color: e.target.value })}
                              style={{ flex: 1, fontFamily: 'monospace' }}
                            />
                          </div>
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Fore Color (Teks)</label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <input
                              type="color"
                              value={form.fore_color}
                              onChange={e => setForm({ ...form, fore_color: e.target.value })}
                              style={{ width: 36, height: 34, padding: 0, border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer' }}
                            />
                            <input
                              className="erp-input"
                              value={form.fore_color}
                              onChange={e => setForm({ ...form, fore_color: e.target.value })}
                              style={{ flex: 1, fontFamily: 'monospace' }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Color Presets */}
                      <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                        <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>Preset:</span>
                        {PRESET_COLORS.map(c => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setForm({ ...form, back_color: c })}
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 4,
                              background: c,
                              border: form.back_color === c ? '2px solid white' : '1px solid rgba(0,0,0,0.2)',
                              outline: form.back_color === c ? '2px solid var(--brand)' : 'none',
                              cursor: 'pointer',
                            }}
                            title={c}
                          />
                        ))}
                      </div>

                      <div style={{ display: 'flex', gap: 18, marginTop: 12 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                          <input
                            type="checkbox"
                            checked={form.back_color_transparent}
                            onChange={e => setForm({ ...form, back_color_transparent: e.target.checked })}
                          />
                          <span>Back Color Transparent</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12 }}>
                          <input
                            type="checkbox"
                            checked={form.show_font}
                            onChange={e => setForm({ ...form, show_font: e.target.checked })}
                          />
                          <span>Show Font (Label Nama)</span>
                        </label>
                      </div>
                    </div>

                    {/* Text Alignment & Font Settings */}
                    <div className="erp-card" style={{ padding: '12px 14px' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 8 }}>
                        Text Align & Font Typography
                      </div>
                      <div className="erp-form-row">
                        <div className="erp-field">
                          <label className="erp-label">Text Align</label>
                          <select
                            className="erp-select"
                            value={form.text_align}
                            onChange={e => setForm({ ...form, text_align: e.target.value })}
                          >
                            {TEXT_ALIGN_OPTIONS.map(opt => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Font Family</label>
                          <select
                            className="erp-select"
                            value={form.font_family}
                            onChange={e => setForm({ ...form, font_family: e.target.value })}
                          >
                            {FONT_FAMILY_OPTIONS.map(f => (
                              <option key={f} value={f}>{f}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="erp-form-row" style={{ marginTop: 10 }}>
                        <div className="erp-field">
                          <label className="erp-label">Font Size (px)</label>
                          <input
                            type="number"
                            className="erp-input"
                            min={8}
                            max={48}
                            value={form.font_size}
                            onChange={e => setForm({ ...form, font_size: Number(e.target.value) || 12 })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Font Style</label>
                          <select
                            className="erp-select"
                            value={form.font_style}
                            onChange={e => setForm({ ...form, font_style: e.target.value })}
                          >
                            {FONT_STYLE_OPTIONS.map(st => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="erp-field" style={{ marginTop: 10 }}>
                        <label className="erp-label">Back Image (URL Gambar Wallpaper Kustom)</label>
                        <input
                          className="erp-input"
                          placeholder="https://... / gambar latar denah (opsional)"
                          value={form.back_image}
                          onChange={e => setForm({ ...form, back_image: e.target.value })}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Drawer Pinned Footer */}
              <div
                className="erp-drawer-footer"
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: 10,
                  padding: '12px 20px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--surface)',
                  flexShrink: 0,
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setShowDrawer(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={isSaving}
                >
                  <Save size={14} />
                  {isSaving ? 'Menyimpan...' : (isEditing ? 'Perbarui Objek' : 'Simpan Objek')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

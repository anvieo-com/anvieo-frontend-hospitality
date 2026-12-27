'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Palette, Plus, Edit2, Trash2, RefreshCw, Search,
  CheckCircle, AlertCircle, X, Check, Save, Lock, Unlock,
  RotateCcw, Sparkles, LayoutGrid, Info, Shield, ShieldAlert,
  User, Wrench, Clock, Bookmark, LogOut, Coffee, Key,
  AlertTriangle, Home, Bed, Sliders, CheckSquare, Layers, HelpCircle,
  ChevronDown
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── Interfaces ───────────────────────────────────────────────
export interface RoomStatusColor {
  id: string;
  status_code: string;
  display_name: string;
  hex_color: string;
  icon_key?: string | null;
  description?: string | null;
  is_system_default: boolean;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface InventoryThresholdColor {
  id: string;
  level: 'LOW' | 'MEDIUM' | 'HIGH';
  display_name: string;
  threshold_percentage_min: number;
  threshold_percentage_max: number;
  hex_color: string;
  description?: string;
  is_active: boolean;
}

// Map icon string to Lucide component
const ICON_COMPONENTS: Record<string, any> = {
  broom: Sparkles, // broom / clean icon
  user: User,
  wrench: Wrench,
  clock: Clock,
  bookmark: Bookmark,
  'log-out': LogOut,
  coffee: Coffee,
  key: Key,
  bed: Bed,
  home: Home,
  shield: Shield,
  'alert-triangle': AlertTriangle,
};

// Helper to get contrast text color (black or white) based on hex background
function getContrastColor(hexColor: string): string {
  if (!hexColor) return '#000000';
  let hex = hexColor.replace('#', '');
  if (hex.length === 3) {
    hex = hex.split('').map((c) => c + c).join('');
  }
  const r = parseInt(hex.substring(0, 2), 16) || 0;
  const g = parseInt(hex.substring(2, 4), 16) || 0;
  const b = parseInt(hex.substring(4, 6), 16) || 0;
  // Perceptive luminance formula
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#111827' : '#FFFFFF';
}

export const AVAILABLE_ICONS = [
  { key: '', label: 'Tanpa Ikon', desc: 'Hanya warna tanpa simbol visual' },
  { key: 'broom', label: 'Sapu Pembersih (broom)', desc: 'Cocok untuk Dirty / Kamar Kotor' },
  { key: 'user', label: 'Tamu / Orang (user)', desc: 'Cocok untuk Occupied / Terisi' },
  { key: 'shield', label: 'Perisai (shield)', desc: 'Cocok untuk Inspected / Aman' },
  { key: 'wrench', label: 'Kunci Inggris (wrench)', desc: 'Cocok untuk Out of Order / Perbaikan' },
  { key: 'clock', label: 'Jam / Waktu (clock)', desc: 'Cocok untuk Due Out / Late Checkout' },
  { key: 'bookmark', label: 'Pita / Bookmark (bookmark)', desc: 'Cocok untuk Reserved / Diblokir' },
  { key: 'log-out', label: 'Pintu Keluar (log-out)', desc: 'Cocok untuk Checked Out' },
  { key: 'bed', label: 'Tempat Tidur (bed)', desc: 'Kamar siap huni' },
  { key: 'key', label: 'Kunci Kamar (key)', desc: 'Penyerahan / Kunci kamar' },
  { key: 'coffee', label: 'Secangkir Kopi (coffee)', desc: 'Layanan F&B / Sarapan' },
  { key: 'home', label: 'Rumah (home)', desc: 'Villa / Cottage / Staycation' },
  { key: 'alert-triangle', label: 'Segitiga Peringatan (alert-triangle)', desc: 'Perlu atensi khusus' },
];

function IconDropdown({
  value,
  onChange,
  accentColor,
}: {
  value: string;
  onChange: (val: string) => void;
  accentColor?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const [dropdownPos, setDropdownPos] = useState<{
    left: number;
    top?: number;
    bottom?: number;
    width: number;
    placement: 'top' | 'bottom';
  } | null>(null);

  const syncPosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const estHeight = 260;
    const spaceBelow = window.innerHeight - rect.bottom;
    const shouldFlip = spaceBelow < estHeight && rect.top > spaceBelow;

    setDropdownPos({
      left: rect.left,
      width: rect.width,
      placement: shouldFlip ? 'top' : 'bottom',
      top: shouldFlip ? undefined : rect.bottom + 4,
      bottom: shouldFlip ? window.innerHeight - rect.top + 4 : undefined,
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    syncPosition();

    function handleScrollOrResize() {
      syncPosition();
    }

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, syncPosition]);

  const selectedItem = AVAILABLE_ICONS.find((i) => i.key === (value || '')) || AVAILABLE_ICONS[0];
  const SelectedIcon = value ? ICON_COMPONENTS[value.toLowerCase()] : null;
  const contrast = accentColor ? getContrastColor(accentColor) : undefined;

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      {/* Trigger Button */}
      <button
        type="button"
        className="erp-input"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          padding: '6px 10px',
          textAlign: 'left',
          background: 'var(--surface)',
          border: isOpen ? '1px solid var(--brand)' : '1px solid var(--border)',
          borderRadius: 6,
          boxShadow: isOpen ? '0 0 0 2px rgba(37, 99, 235, 0.2)' : 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: SelectedIcon && accentColor ? accentColor : 'var(--surface-hover)',
              color: SelectedIcon && accentColor && contrast ? contrast : 'var(--text-main)',
              flexShrink: 0,
              border: '1px solid var(--border)',
              transition: 'all 0.15s ease',
            }}
          >
            {SelectedIcon ? <SelectedIcon size={16} /> : <span style={{ fontSize: 13, color: 'var(--text-sub)' }}>—</span>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {selectedItem.label}
            </span>
            <span style={{ fontSize: 10.5, color: 'var(--text-sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {selectedItem.desc}
            </span>
          </div>
        </div>
        <ChevronDown
          size={16}
          style={{
            color: 'var(--text-sub)',
            flexShrink: 0,
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease',
          }}
        />
      </button>

      {/* Portal Dropdown Menu (Fixed, Unclipped by Modal or Footer) */}
      {isOpen && dropdownPos && typeof document !== 'undefined' && createPortal(
        <div
          ref={dropdownRef}
          style={{
            position: 'fixed',
            left: dropdownPos.left,
            width: dropdownPos.width,
            top: dropdownPos.placement === 'bottom' ? dropdownPos.top : undefined,
            bottom: dropdownPos.placement === 'top' ? dropdownPos.bottom : undefined,
            zIndex: 100050,
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            boxShadow: '0 16px 36px -4px rgba(0, 0, 0, 0.4)',
            maxHeight: 260,
            overflowY: 'auto',
            padding: 4,
          }}
        >
          {AVAILABLE_ICONS.map((item) => {
            const isSelected = (value || '') === item.key;
            const Icon = item.key ? ICON_COMPONENTS[item.key.toLowerCase()] : null;

            return (
              <div
                key={item.key}
                onClick={() => {
                  onChange(item.key);
                  setIsOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '7px 10px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  backgroundColor: isSelected ? 'var(--surface-hover)' : 'transparent',
                  transition: 'background 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--surface-hover)';
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isSelected && accentColor ? accentColor : 'var(--surface-hover)',
                      color: isSelected && accentColor && contrast ? contrast : 'var(--brand)',
                      flexShrink: 0,
                      border: '1px solid var(--border)',
                    }}
                  >
                    {Icon ? <Icon size={15} /> : <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>—</span>}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <span style={{ fontSize: 12.5, fontWeight: isSelected ? 700 : 500, color: 'var(--text-main)' }}>
                      {item.label}
                    </span>
                    <span style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>
                      {item.desc}
                    </span>
                  </div>
                </div>

                {isSelected && (
                  <Check size={16} style={{ color: 'var(--brand)', flexShrink: 0 }} />
                )}
              </div>
            );
          })}
        </div>,
        document.body
      )}
    </div>
  );
}

export default function RoomStatusColorsPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/configuration/room-status-colors');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // ── State ──────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<'statuses' | 'inventory'>('statuses');
  const [statuses, setStatuses] = useState<RoomStatusColor[]>([]);
  const [thresholds, setThresholds] = useState<InventoryThresholdColor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'system' | 'custom'>('all');

  // Modal: Edit Color & Icon (System or Custom)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RoomStatusColor | null>(null);
  const [editForm, setEditForm] = useState({
    display_name: '',
    hex_color: '#007BFF',
    icon_key: '',
    description: '',
    is_active: true,
    sort_order: 0,
  });
  const [submitting, setSubmitting] = useState(false);

  // Modal: Add Custom Status
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    status_code: '',
    display_name: '',
    hex_color: '#8B5CF6',
    icon_key: 'shield',
    description: '',
    sort_order: 10,
  });

  // Modal: Edit Inventory Threshold
  const [isThresholdModalOpen, setIsThresholdModalOpen] = useState(false);
  const [editingThreshold, setEditingThreshold] = useState<InventoryThresholdColor | null>(null);
  const [thresholdForm, setThresholdForm] = useState({
    display_name: '',
    threshold_percentage_min: 0,
    threshold_percentage_max: 25,
    hex_color: '#EF4444',
    description: '',
  });

  // Drawer: Front Desk Tape Chart Simulator
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);

  // Simulated Room Rack State (12 sample rooms)
  const [sampleRooms, setSampleRooms] = useState<Array<{ room_no: string; room_type: string; status_code: string; guest?: string }>>([
    { room_no: '101', room_type: 'Deluxe Room', status_code: 'VACANT' },
    { room_no: '102', room_type: 'Deluxe Room', status_code: 'OCCUPIED', guest: 'Mr. James Carter' },
    { room_no: '103', room_type: 'Deluxe Room', status_code: 'DIRTY' },
    { room_no: '104', room_type: 'Deluxe Room', status_code: 'DUE_OUT', guest: 'Ms. Sarah Connor' },
    { room_no: '105', room_type: 'Deluxe Room', status_code: 'OOO' },
    { room_no: '106', room_type: 'Deluxe Room', status_code: 'CHECKED_OUT' },
    { room_no: '201', room_type: 'Executive Suite', status_code: 'RESERVED', guest: 'VIP Dr. William' },
    { room_no: '202', room_type: 'Executive Suite', status_code: 'OCCUPIED', guest: 'Prof. Tanaka' },
    { room_no: '203', room_type: 'Executive Suite', status_code: 'VACANT' },
    { room_no: '204', room_type: 'Executive Suite', status_code: 'DIRTY' },
    { room_no: '301', room_type: 'Presidential Villa', status_code: 'OCCUPIED', guest: 'Ambassador Lee' },
    { room_no: '302', room_type: 'Presidential Villa', status_code: 'VACANT' },
  ]);

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Fetch Master Data ──────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [statusData, threshData] = await Promise.all([
        api.get<RoomStatusColor[]>('/hotel-config/room-status-colors'),
        api.get<InventoryThresholdColor[]>('/hotel-config/inventory-threshold-colors'),
      ]);
      setStatuses(Array.isArray(statusData) ? statusData : []);
      setThresholds(Array.isArray(threshData) ? threshData : []);
    } catch (err: any) {
      console.error('Failed to load room status colors:', err);
      notify(apiErrorMessage(err, 'Gagal memuat status warna'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Filter Statuses ────────────────────────────────────────
  const filteredStatuses = useMemo(() => {
    return statuses.filter((s) => {
      const term = search.toLowerCase();
      const matchSearch =
        s.status_code.toLowerCase().includes(term) ||
        s.display_name.toLowerCase().includes(term) ||
        (s.description && s.description.toLowerCase().includes(term));

      const matchType =
        typeFilter === 'all' ||
        (typeFilter === 'system' && s.is_system_default) ||
        (typeFilter === 'custom' && !s.is_system_default);

      return matchSearch && matchType;
    });
  }, [statuses, search, typeFilter]);

  // Status color lookup map for tape chart
  const statusColorMap = useMemo(() => {
    const map: Record<string, { color: string; name: string; icon?: string | null }> = {};
    for (const s of statuses) {
      map[s.status_code.toUpperCase()] = {
        color: s.hex_color,
        name: s.display_name,
        icon: s.icon_key,
      };
    }
    return map;
  }, [statuses]);

  // ── Handlers ───────────────────────────────────────────────
  const handleOpenEdit = (item: RoomStatusColor) => {
    setEditingItem(item);
    setEditForm({
      display_name: item.display_name,
      hex_color: item.hex_color,
      icon_key: item.icon_key || '',
      description: item.description || '',
      is_active: item.is_active,
      sort_order: item.sort_order || 0,
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    setSubmitting(true);
    try {
      await api.put(`/hotel-config/room-status-colors/${editingItem.id}`, {
        hex_color: editForm.hex_color,
        display_name: editForm.display_name,
        icon_key: editForm.icon_key || null,
        description: editForm.description,
        is_active: editForm.is_active,
        sort_order: editForm.sort_order,
      });

      notify(`Warna status ${editingItem.display_name} berhasil diperbarui!`);
      setIsEditModalOpen(false);
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal memperbarui status warna'), false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.status_code.trim()) {
      notify('Kode status harus diisi!', false);
      return;
    }
    if (!addForm.display_name.trim()) {
      notify('Nama tampilan status harus diisi!', false);
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/hotel-config/room-status-colors', {
        status_code: addForm.status_code.trim().toUpperCase(),
        display_name: addForm.display_name.trim(),
        hex_color: addForm.hex_color,
        icon_key: addForm.icon_key || null,
        description: addForm.description,
        sort_order: Number(addForm.sort_order) || 10,
      });

      notify(`Status kustom ${addForm.status_code.toUpperCase()} berhasil ditambahkan!`);
      setIsAddModalOpen(false);
      setAddForm({
        status_code: '',
        display_name: '',
        hex_color: '#8B5CF6',
        icon_key: 'shield',
        description: '',
        sort_order: 10,
      });
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menambah status kustom'), false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCustom = async (item: RoomStatusColor) => {
    if (item.is_system_default) {
      notify(`Status sistem ${item.display_name} dilindungi dan tidak dapat dihapus!`, false);
      return;
    }

    if (!confirm(`Apakah Anda yakin ingin menghapus status kustom "${item.display_name}" (${item.status_code})?`)) {
      return;
    }

    try {
      await api.delete(`/hotel-config/room-status-colors/${item.id}`);
      notify(`Status kustom ${item.display_name} berhasil dihapus.`);
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menghapus status'), false);
    }
  };

  const handleResetDefaults = async () => {
    if (!confirm('Apakah Anda yakin ingin mengembalikan seluruh 7 warna status default sistem ke warna standar pabrik?')) {
      return;
    }

    setLoading(true);
    try {
      await api.post('/hotel-config/room-status-colors/reset-defaults', {});
      notify('Palet warna status default sistem berhasil dipulihkan ke standar pabrik!');
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal merestorasi default'), false);
      setLoading(false);
    }
  };

  // Inventory Threshold Handlers
  const handleOpenEditThreshold = (thresh: InventoryThresholdColor) => {
    setEditingThreshold(thresh);
    setThresholdForm({
      display_name: thresh.display_name,
      threshold_percentage_min: thresh.threshold_percentage_min,
      threshold_percentage_max: thresh.threshold_percentage_max,
      hex_color: thresh.hex_color,
      description: thresh.description || '',
    });
    setIsThresholdModalOpen(true);
  };

  const handleSaveThreshold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingThreshold) return;

    setSubmitting(true);
    try {
      await api.put(`/hotel-config/inventory-threshold-colors/${editingThreshold.level}`, {
        display_name: thresholdForm.display_name,
        threshold_percentage_min: Number(thresholdForm.threshold_percentage_min),
        threshold_percentage_max: Number(thresholdForm.threshold_percentage_max),
        hex_color: thresholdForm.hex_color,
        description: thresholdForm.description,
      });

      notify(`Ambang batas ${editingThreshold.level} berhasil diperbarui!`);
      setIsThresholdModalOpen(false);
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal memperbarui threshold'), false);
    } finally {
      setSubmitting(false);
    }
  };

  // Quick cycle room status in Tape Chart Simulator
  const handleCycleRoomStatus = (roomNo: string) => {
    const statusCodes = statuses.map((s) => s.status_code);
    if (statusCodes.length === 0) return;

    setSampleRooms((prev) =>
      prev.map((r) => {
        if (r.room_no === roomNo) {
          const currentIndex = statusCodes.indexOf(r.status_code);
          const nextIndex = (currentIndex + 1) % statusCodes.length;
          return { ...r, status_code: statusCodes[nextIndex] };
        }
        return r;
      })
    );
  };

  // Render Icon helper
  const renderStatusIcon = (iconKey?: string | null, size = 14, color?: string) => {
    if (!iconKey) return null;
    const Comp = ICON_COMPONENTS[iconKey.toLowerCase()] || Shield;
    return <Comp size={size} color={color || 'currentColor'} />;
  };

  return (
    <div className="erp-page">
      {/* 1. Loading & Toast Overlays */}
      <LoadingOverlay loading={loading} text="Memuat modul Room Status Color & Inventory Visualization..." />
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 99999 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* 2. Pinned Top Bar (64px height) */}
      <div className="erp-topbar" style={{ marginTop: 0 }}>
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Palette size={18} color="var(--brand)" />
            <span>Room Status Color & Inventory Visualization</span>
          </div>
          <div className="erp-topbar-sub">
            Warna &amp; Ikon Status Kamar &middot; Tape Chart Visualisasi &middot; Ambang Batas Inventory
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button className="erp-btn-icon" onClick={fetchData} title="Muat Ulang Data">
            <RefreshCw size={15} />
          </button>
          <button
            className="erp-btn-icon"
            onClick={handleResetDefaults}
            title="Reset ke Default Pabrik"
          >
            <RotateCcw size={15} />
          </button>
          <button
            className="erp-btn-icon"
            onClick={() => setIsSimulatorOpen(true)}
            style={{ color: 'var(--brand)', borderColor: 'var(--brand)' }}
            title="Simulator Tape Chart"
          >
            <LayoutGrid size={15} />
          </button>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={() => setIsAddModalOpen(true)}>
              <Plus size={14} /> Tambah Custom Status
            </button>
          )}
        </div>
      </div>

      {/* 3. Scrollable Content Area */}
      <main className="erp-scroll">
        {/* A. KPI Stat Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 14,
            marginBottom: 16,
          }}
        >
          {/* Card 1: Total Statuses */}
          <div className="erp-card" style={{ padding: '14px 18px', borderLeft: '4px solid var(--brand)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Total Status Kamar
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 6 }}>
              {statuses.length} Status
            </div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 4, fontWeight: 600 }}>
              7 Status Bawaan Sistem &middot; {statuses.filter((s) => !s.is_system_default).length} Kustom
            </div>
          </div>

          {/* Card 2: System Guardrails */}
          <div className="erp-card" style={{ padding: '14px 18px', borderLeft: '4px solid #10b981' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Proteksi Guardrail Sistem
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
              <Lock size={18} color="#10b981" />
              <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-main)' }}>
                7 Terkunci
              </span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Status inti dilarang dihapus (Warna & Ikon tetap dapat disesuaikan)
            </div>
          </div>

          {/* Card 3: Inventory Levels */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Ambang Batas Ketersediaan
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
              {thresholds.map((t) => (
                <div
                  key={t.level}
                  data-keep-color style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '2px 8px',
                    borderRadius: 4,
                    backgroundColor: t.hex_color,
                    color: getContrastColor(t.hex_color),
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  <span>{t.level}</span>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 6 }}>
              3 Tingkat: Low (&lt;25%), Medium (26-70%), High (&gt;70%)
            </div>
          </div>

          {/* Card 4: Front Desk Display Sync */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Sinkronisasi Front Desk
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
              <Sparkles size={16} color="var(--brand)" />
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                Live Visual Palette
              </span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Diterapkan real-time pada Tape Chart, Room Rack & Room Operation
            </div>
          </div>
        </div>

        {/* B. Tab Switcher */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 16,
            borderBottom: '1px solid var(--border)',
            paddingBottom: 4,
          }}
        >
          <button
            type="button"
            className={`erp-btn ${activeTab === 'statuses' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('statuses')}
            style={{ fontWeight: 700, fontSize: 13 }}
          >
            <Bed size={14} /> Status Operasional Kamar ({statuses.length})
          </button>
          <button
            type="button"
            className={`erp-btn ${activeTab === 'inventory' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('inventory')}
            style={{ fontWeight: 700, fontSize: 13 }}
          >
            <Sliders size={14} /> Ambang Batas Ketersediaan Kamar ({thresholds.length})
          </button>
        </div>

        {/* ── TAB 1: ROOM STATUS COLORS ───────────────────────── */}
        {activeTab === 'statuses' && (
          <>
            {/* Filter and Search Bar */}
            <div
              className="erp-card"
              style={{
                padding: '12px 16px',
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 280 }}>
                <div style={{ position: 'relative', width: '100%', maxWidth: 360 }}>
                  <Search
                    size={14}
                    style={{
                      position: 'absolute',
                      left: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-sub)',
                    }}
                  />
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Cari kode, nama status, atau keterangan..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ paddingLeft: 32, width: '100%' }}
                  />
                </div>

                <select
                  className="erp-select"
                  value={typeFilter}
                  onChange={(e: any) => setTypeFilter(e.target.value)}
                  style={{ width: 200 }}
                >
                  <option value="all">Semua Tipe ({statuses.length})</option>
                  <option value="system">Default Sistem Terkunci (7)</option>
                  <option value="custom">Status Kustom Properti</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  className="erp-btn"
                  onClick={() => setIsSimulatorOpen(true)}
                  style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <LayoutGrid size={13} />
                  <span>Uji pada Denah Kamar</span>
                </button>
              </div>
            </div>

            {/* Data Table */}
            <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  padding: '12px 18px',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Palette size={16} color="var(--brand)" />
                  <span style={{ fontWeight: 700 }}>
                    Daftar Palet Warna Status Kamar ({filteredStatuses.length})
                  </span>
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                  Urutan: Sesuai prioritas visualisasi front desk
                </span>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 200 }}>Kode & Nama Status</th>
                      <th style={{ width: 170 }}>Palet Warna (Swatch)</th>
                      <th style={{ width: 120, textAlign: 'center' }}>Ikon Grid</th>
                      <th>Keterangan Operasional</th>
                      <th style={{ width: 170, textAlign: 'center' }}>Tipe Guardrail</th>
                      <th style={{ width: 110, textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStatuses.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-sub)' }}>
                          <Palette size={32} style={{ margin: '0 auto 8px', opacity: 0.3 }} />
                          <div>Tidak ada status warna yang cocok dengan filter pencarian.</div>
                        </td>
                      </tr>
                    ) : (
                      filteredStatuses.map((item) => {
                        const contrast = getContrastColor(item.hex_color);
                        return (
                          <tr key={item.id}>
                            {/* Code & Name */}
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <div
                                  style={{
                                    width: 10,
                                    height: 32,
                                    borderRadius: 3,
                                    backgroundColor: item.hex_color,
                                    border: '1px solid rgba(0,0,0,0.15)',
                                    flexShrink: 0,
                                  }}
                                />
                                <div>
                                  <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>
                                    {item.display_name}
                                  </div>
                                  <div
                                    style={{
                                      fontFamily: 'monospace',
                                      fontSize: 11,
                                      fontWeight: 800,
                                      color: 'var(--brand)',
                                      letterSpacing: 0.5,
                                    }}
                                  >
                                    {item.status_code}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Color Swatch & Hex */}
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <div
                                  data-keep-color style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 6,
                                    padding: '4px 12px',
                                    borderRadius: 6,
                                    backgroundColor: item.hex_color,
                                    color: contrast,
                                    fontWeight: 800,
                                    fontSize: 12,
                                    fontFamily: 'monospace',
                                    border: '1px solid rgba(0,0,0,0.2)',
                                    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                                    minWidth: 90,
                                  }}
                                >
                                  {renderStatusIcon(item.icon_key, 13, contrast)}
                                  <span>{item.hex_color}</span>
                                </div>
                              </div>
                            </td>

                            {/* Icon */}
                            <td style={{ textAlign: 'center' }}>
                              {item.icon_key ? (
                                <div
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    padding: '3px 8px',
                                    borderRadius: 4,
                                    backgroundColor: 'var(--surface-hover)',
                                    border: '1px solid var(--border)',
                                    fontSize: 11,
                                    fontWeight: 600,
                                  }}
                                >
                                  {renderStatusIcon(item.icon_key, 14)}
                                  <span>{item.icon_key}</span>
                                </div>
                              ) : (
                                <span style={{ color: 'var(--text-sub)', fontSize: 11 }}>-</span>
                              )}
                            </td>

                            {/* Description */}
                            <td>
                              <div style={{ fontSize: 12, color: 'var(--text-main)', lineHeight: 1.4 }}>
                                {item.description || (
                                  <span style={{ color: 'var(--text-sub)', fontStyle: 'italic' }}>
                                    Tidak ada keterangan.
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Guardrail Type */}
                            <td style={{ textAlign: 'center' }}>
                              {item.is_system_default ? (
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    padding: '3px 8px',
                                    borderRadius: 4,
                                    fontSize: 11,
                                    fontWeight: 700,
                                    backgroundColor: 'rgba(245, 158, 11, 0.12)',
                                    color: '#d97706',
                                    border: '1px solid rgba(245, 158, 11, 0.3)',
                                  }}
                                >
                                  <Lock size={11} />
                                  <span>System Default</span>
                                </span>
                              ) : (
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    padding: '3px 8px',
                                    borderRadius: 4,
                                    fontSize: 11,
                                    fontWeight: 700,
                                    backgroundColor: 'rgba(59, 130, 246, 0.12)',
                                    color: '#2563eb',
                                    border: '1px solid rgba(59, 130, 246, 0.3)',
                                  }}
                                >
                                  <Unlock size={11} />
                                  <span>Custom Status</span>
                                </span>
                              )}
                            </td>

                            {/* Actions */}
                            <td style={{ textAlign: 'center' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                                {canUpdate && (
                                  <button
                                    className="erp-btn"
                                    style={{ padding: '4px 8px', height: 26 }}
                                    onClick={() => handleOpenEdit(item)}
                                    title="Sesuaikan Warna & Ikon"
                                  >
                                    <Edit2 size={12} />
                                  </button>
                                )}
                                {item.is_system_default ? (
                                  <button
                                    className="erp-btn"
                                    style={{
                                      padding: '4px 8px',
                                      height: 26,
                                      opacity: 0.4,
                                      cursor: 'not-allowed',
                                    }}
                                    disabled
                                    title="Status default sistem dilindungi guardrail dan dilarang dihapus"
                                  >
                                    <Lock size={12} />
                                  </button>
                                ) : (
                                  canDelete && (
                                    <button
                                      className="erp-btn erp-btn-danger"
                                      style={{ padding: '4px 8px', height: 26 }}
                                      onClick={() => handleDeleteCustom(item)}
                                      title="Hapus Status Kustom Ini"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  )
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
          </>
        )}

        {/* ── TAB 2: INVENTORY THRESHOLD COLORS ──────────────── */}
        {activeTab === 'inventory' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              className="erp-card"
              style={{
                padding: '14px 18px',
                backgroundColor: 'rgba(99, 102, 241, 0.05)',
                border: '1px solid rgba(99, 102, 241, 0.2)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13 }}>
                <Info size={16} color="var(--brand)" />
                <span>Aturan Visualisasi Kepadatan Alokasi Kamar (Room Type Inventory)</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 6, lineHeight: 1.5 }}>
                Tingkat keterisian kamar (*inventory occupancy*) dikelompokkan ke dalam 3 level warna visual pada header
                tape chart dan laporan front desk. Nilai persentase merefleksikan rasio kamar yang masih tersedia untuk dijual.
              </div>
            </div>

            {/* Threshold Cards Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: 16,
              }}
            >
              {thresholds.map((t) => {
                const contrast = getContrastColor(t.hex_color);
                return (
                  <div
                    key={t.level}
                    className="erp-card"
                    style={{
                      padding: 18,
                      borderTop: `4px solid ${t.hex_color}`,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span
                          data-keep-color style={{
                            padding: '3px 10px',
                            borderRadius: 4,
                            backgroundColor: t.hex_color,
                            color: contrast,
                            fontSize: 12,
                            fontWeight: 800,
                            letterSpacing: 0.5,
                          }}
                        >
                          {t.level} INVENTORY
                        </span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                          {t.threshold_percentage_min}% - {t.threshold_percentage_max}%
                        </span>
                      </div>

                      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)', marginTop: 12 }}>
                        {t.display_name}
                      </div>

                      <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 6, lineHeight: 1.4 }}>
                        {t.description}
                      </div>

                      {/* Visual progress bar sample */}
                      <div style={{ marginTop: 14 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 11,
                            color: 'var(--text-sub)',
                            marginBottom: 4,
                          }}
                        >
                          <span>Rentang Kuota</span>
                          <span>Warna: {t.hex_color}</span>
                        </div>
                        <div
                          style={{
                            height: 10,
                            borderRadius: 5,
                            backgroundColor: 'var(--surface-hover)',
                            overflow: 'hidden',
                            border: '1px solid var(--border)',
                          }}
                        >
                          <div
                            style={{
                              height: '100%',
                              width: `${t.threshold_percentage_max}%`,
                              backgroundColor: t.hex_color,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
                      {canUpdate && (
                        <button
                          className="erp-btn"
                          onClick={() => handleOpenEditThreshold(t)}
                          style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
                        >
                          <Edit2 size={12} /> Sesuaikan Ambang Batas
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* ── Sticky Footer ───────────────────────────────────────── */}
      <footer
        className="erp-footer"
        style={{
          position: 'sticky',
          bottom: 0,
          zIndex: 10,
          margin: 0,
          padding: '8px 16px',
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12,
          color: 'var(--text-sub)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span>
            Total Status: <strong style={{ color: 'var(--text-main)', fontWeight: 700 }}>{statuses.length}</strong>
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            System Default: <strong style={{ color: '#d97706', fontWeight: 700 }}>{statuses.filter((s) => s.is_system_default).length}</strong>
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Custom Properti: <strong style={{ color: '#2563eb', fontWeight: 700 }}>{statuses.filter((s) => !s.is_system_default).length}</strong>
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Ambang Batas Inventory: <strong style={{ color: '#10b981', fontWeight: 700 }}>{thresholds.length} Level</strong>
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-sub)' }}>
          <Palette size={13} color="var(--brand)" />
          <span>Room Status Color &amp; Inventory Visualization</span>
        </div>
      </footer>

      {/* ── Modal: Edit Status Color & Icon ───────────────────── */}
      {mounted && isEditModalOpen && editingItem && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            padding: 20,
          }}
          onClick={() => setIsEditModalOpen(false)}
        >
          <div
            className="erp-modal"
            style={{ maxWidth: 500, width: '100%', zIndex: 100000, position: 'relative' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Palette size={16} color="var(--brand)" />
                <span style={{ fontWeight: 700 }}>
                  Sesuaikan Warna & Ikon: {editingItem.display_name}
                </span>
              </div>
              <button className="erp-btn" style={{ padding: '4px 8px' }} onClick={() => setIsEditModalOpen(false)}>
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {editingItem.is_system_default && (
                  <div
                    style={{
                      padding: 10,
                      borderRadius: 6,
                      backgroundColor: 'rgba(245, 158, 11, 0.1)',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                      fontSize: 11,
                      color: '#d97706',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Lock size={14} style={{ flexShrink: 0 }} />
                    <span>
                      Status default sistem: Kode <strong>{editingItem.status_code}</strong> terkunci dan tidak dapat
                      dihapus, namun kode warna dan ikon bebas Anda sesuaikan.
                    </span>
                  </div>
                )}

                {/* Display Name (Only editable for custom) */}
                <div className="erp-field">
                  <label className="erp-label">Nama Status</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={editForm.display_name}
                    onChange={(e) => setEditForm({ ...editForm, display_name: e.target.value })}
                    disabled={editingItem.is_system_default}
                    style={editingItem.is_system_default ? { backgroundColor: 'var(--surface-hover)', opacity: 0.8 } : {}}
                    required
                  />
                </div>

                {/* Hex Color Input + Color Picker */}
                <div className="erp-field">
                  <label className="erp-label">Kode Warna Heksadesimal (HEX)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="color"
                      value={editForm.hex_color.length === 7 ? editForm.hex_color : '#007BFF'}
                      onChange={(e) => setEditForm({ ...editForm, hex_color: e.target.value.toUpperCase() })}
                      style={{
                        width: 42,
                        height: 38,
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                        padding: 2,
                        cursor: 'pointer',
                        backgroundColor: 'transparent',
                      }}
                    />
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="#007BFF"
                      maxLength={7}
                      value={editForm.hex_color}
                      onChange={(e) => setEditForm({ ...editForm, hex_color: e.target.value.toUpperCase() })}
                      style={{ fontFamily: 'monospace', fontWeight: 700 }}
                      required
                    />
                    <div
                      data-keep-color style={{
                        padding: '6px 14px',
                        borderRadius: 6,
                        backgroundColor: editForm.hex_color,
                        color: getContrastColor(editForm.hex_color),
                        fontSize: 12,
                        fontWeight: 800,
                        border: '1px solid rgba(0,0,0,0.15)',
                        minWidth: 90,
                        textAlign: 'center',
                      }}
                    >
                      Preview
                    </div>
                  </div>
                </div>

                {/* Icon Key Dropdown */}
                <div className="erp-field">
                  <label className="erp-label">Ikon Visual Grid</label>
                  <IconDropdown
                    value={editForm.icon_key || ''}
                    onChange={(val) => setEditForm({ ...editForm, icon_key: val })}
                    accentColor={editForm.hex_color}
                  />
                </div>

                {/* Description */}
                <div className="erp-field">
                  <label className="erp-label">Keterangan Operasional</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsEditModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={submitting}>
                  <Save size={14} /> {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── Modal: Add Custom Room Status ────────────────────── */}
      {mounted && isAddModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            padding: 20,
          }}
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="erp-modal"
            style={{ maxWidth: 500, width: '100%', zIndex: 100000, position: 'relative' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Plus size={16} color="var(--brand)" />
                <span style={{ fontWeight: 700 }}>Tambah Status Kamar Kustom</span>
              </div>
              <button className="erp-btn" style={{ padding: '4px 8px' }} onClick={() => setIsAddModalOpen(false)}>
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleCreateCustom}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 12 }}>
                  {/* Status Code */}
                  <div className="erp-field">
                    <label className="erp-label">
                      Kode Status <span style={{ color: 'red' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="e.g. INSPECTED"
                      value={addForm.status_code}
                      onChange={(e) => setAddForm({ ...addForm, status_code: e.target.value.toUpperCase() })}
                      style={{ fontFamily: 'monospace', fontWeight: 700 }}
                      required
                    />
                  </div>

                  {/* Display Name */}
                  <div className="erp-field">
                    <label className="erp-label">
                      Nama Tampilan <span style={{ color: 'red' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="e.g. Inspected Clean"
                      value={addForm.display_name}
                      onChange={(e) => setAddForm({ ...addForm, display_name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* Hex Color */}
                <div className="erp-field">
                  <label className="erp-label">Kode Warna Heksadesimal (HEX)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="color"
                      value={addForm.hex_color.length === 7 ? addForm.hex_color : '#8B5CF6'}
                      onChange={(e) => setAddForm({ ...addForm, hex_color: e.target.value.toUpperCase() })}
                      style={{
                        width: 42,
                        height: 38,
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                        padding: 2,
                        cursor: 'pointer',
                        backgroundColor: 'transparent',
                      }}
                    />
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="#8B5CF6"
                      maxLength={7}
                      value={addForm.hex_color}
                      onChange={(e) => setAddForm({ ...addForm, hex_color: e.target.value.toUpperCase() })}
                      style={{ fontFamily: 'monospace', fontWeight: 700 }}
                      required
                    />
                    <div
                      data-keep-color style={{
                        padding: '6px 14px',
                        borderRadius: 6,
                        backgroundColor: addForm.hex_color,
                        color: getContrastColor(addForm.hex_color),
                        fontSize: 12,
                        fontWeight: 800,
                        border: '1px solid rgba(0,0,0,0.15)',
                        minWidth: 90,
                        textAlign: 'center',
                      }}
                    >
                      Preview
                    </div>
                  </div>
                </div>

                {/* Icon Selection */}
                <div className="erp-field">
                  <label className="erp-label">Ikon Visual Grid</label>
                  <IconDropdown
                    value={addForm.icon_key || ''}
                    onChange={(val) => setAddForm({ ...addForm, icon_key: val })}
                    accentColor={addForm.hex_color}
                  />
                </div>

                {/* Description */}
                <div className="erp-field">
                  <label className="erp-label">Keterangan Operasional</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="e.g. Kamar telah diinspeksi oleh Supervisor HK dan siap untuk VIP check-in."
                    value={addForm.description}
                    onChange={(e) => setAddForm({ ...addForm, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsAddModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={submitting}>
                  <Save size={14} /> {submitting ? 'Menyimpan...' : 'Simpan Status Kustom'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── Modal: Edit Inventory Threshold ───────────────────── */}
      {mounted && isThresholdModalOpen && editingThreshold && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            padding: 20,
          }}
          onClick={() => setIsThresholdModalOpen(false)}
        >
          <div
            className="erp-modal"
            style={{ maxWidth: 480, width: '100%', zIndex: 100000, position: 'relative' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sliders size={16} color="var(--brand)" />
                <span style={{ fontWeight: 700 }}>
                  Sesuaikan Ambang Batas: {editingThreshold.level}
                </span>
              </div>
              <button className="erp-btn" style={{ padding: '4px 8px' }} onClick={() => setIsThresholdModalOpen(false)}>
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleSaveThreshold}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-field">
                  <label className="erp-label">Nama Label Tampilan</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={thresholdForm.display_name}
                    onChange={(e) => setThresholdForm({ ...thresholdForm, display_name: e.target.value })}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div className="erp-field">
                    <label className="erp-label">Batas Min (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      className="erp-input"
                      value={thresholdForm.threshold_percentage_min}
                      onChange={(e) =>
                        setThresholdForm({ ...thresholdForm, threshold_percentage_min: parseInt(e.target.value) || 0 })
                      }
                      required
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Batas Max (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      className="erp-input"
                      value={thresholdForm.threshold_percentage_max}
                      onChange={(e) =>
                        setThresholdForm({ ...thresholdForm, threshold_percentage_max: parseInt(e.target.value) || 0 })
                      }
                      required
                    />
                  </div>
                </div>

                {/* Color */}
                <div className="erp-field">
                  <label className="erp-label">Kode Warna Heksadesimal (HEX)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="color"
                      value={thresholdForm.hex_color.length === 7 ? thresholdForm.hex_color : '#EF4444'}
                      onChange={(e) => setThresholdForm({ ...thresholdForm, hex_color: e.target.value.toUpperCase() })}
                      style={{
                        width: 42,
                        height: 38,
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                        padding: 2,
                        cursor: 'pointer',
                        backgroundColor: 'transparent',
                      }}
                    />
                    <input
                      type="text"
                      className="erp-input"
                      maxLength={7}
                      value={thresholdForm.hex_color}
                      onChange={(e) => setThresholdForm({ ...thresholdForm, hex_color: e.target.value.toUpperCase() })}
                      style={{ fontFamily: 'monospace', fontWeight: 700 }}
                      required
                    />
                    <div
                      data-keep-color style={{
                        padding: '6px 14px',
                        borderRadius: 6,
                        backgroundColor: thresholdForm.hex_color,
                        color: getContrastColor(thresholdForm.hex_color),
                        fontSize: 12,
                        fontWeight: 800,
                        border: '1px solid rgba(0,0,0,0.15)',
                        minWidth: 90,
                        textAlign: 'center',
                      }}
                    >
                      Preview
                    </div>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Keterangan Ambang Batas</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    value={thresholdForm.description}
                    onChange={(e) => setThresholdForm({ ...thresholdForm, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsThresholdModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={submitting}>
                  <Save size={14} /> {submitting ? 'Menyimpan...' : 'Simpan Ambang Batas'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── Drawer: Front Desk Tape Chart Simulator ────────────── */}
      {mounted && isSimulatorOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-drawer-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
          }}
          onClick={() => setIsSimulatorOpen(false)}
        >
          <div
            className="erp-drawer"
            style={{
              maxWidth: 840,
              width: '92%',
              height: '100%',
              zIndex: 100000,
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <LayoutGrid size={16} color="var(--brand)" />
                <span style={{ fontWeight: 700, fontSize: 15 }}>
                  Simulator Denah Kamar & Tape Chart Front Desk (Live Sync)
                </span>
              </div>
              <button className="erp-btn" style={{ padding: '4px 8px' }} onClick={() => setIsSimulatorOpen(false)}>
                <X size={14} />
              </button>
            </div>

            <div className="erp-drawer-body" style={{ padding: 16 }}>
              {/* Instructions */}
              <div
                style={{
                  padding: 12,
                  borderRadius: 6,
                  backgroundColor: 'rgba(99, 102, 241, 0.08)',
                  border: '1px solid rgba(99, 102, 241, 0.2)',
                  fontSize: 12,
                  color: 'var(--text-main)',
                  lineHeight: 1.4,
                  marginBottom: 16,
                }}
              >
                <strong>Live Palette Synchronization:</strong>
                <br />
                Grid di bawah ini merefleksikan palet warna dan ikon status kamar yang sedang aktif di sistem. Klik kamar mana pun untuk mengubah statusnya secara langsung guna melihat visualisasi warna secara instan.
              </div>

              {/* Room Type Inventory Density Bars */}
              <div
                className="erp-card"
                style={{
                  padding: 14,
                  marginBottom: 16,
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginBottom: 10 }}>
                  Indikator Kepadatan Ketersediaan Tipe Kamar (Inventory Threshold)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {/* Item 1 */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                      <span><strong>Deluxe Room</strong> (85% Tersedia &middot; 17 / 20 Kamar)</span>
                      <span style={{ fontWeight: 700, color: '#10B981' }}>HIGH INVENTORY</span>
                    </div>
                    <div style={{ height: 8, borderRadius: 4, backgroundColor: 'var(--surface-hover)', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: '85%', backgroundColor: thresholds.find((t) => t.level === 'HIGH')?.hex_color || '#10B981' }} />
                    </div>
                  </div>

                  {/* Item 2 */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                      <span><strong>Executive Suite</strong> (45% Tersedia &middot; 9 / 20 Kamar)</span>
                      <span style={{ fontWeight: 700, color: '#F59E0B' }}>MEDIUM INVENTORY</span>
                    </div>
                    <div style={{ height: 8, borderRadius: 4, backgroundColor: 'var(--surface-hover)', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: '45%', backgroundColor: thresholds.find((t) => t.level === 'MEDIUM')?.hex_color || '#F59E0B' }} />
                    </div>
                  </div>

                  {/* Item 3 */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                      <span><strong>Presidential Villa</strong> (10% Tersedia &middot; 1 / 10 Kamar)</span>
                      <span style={{ fontWeight: 700, color: '#EF4444' }}>LOW INVENTORY (Near Sold Out)</span>
                    </div>
                    <div style={{ height: 8, borderRadius: 4, backgroundColor: 'var(--surface-hover)', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: '10%', backgroundColor: thresholds.find((t) => t.level === 'LOW')?.hex_color || '#EF4444' }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Tape Chart Grid Matrix */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
                  gap: 12,
                }}
              >
                {sampleRooms.map((room, idx) => {
                  const meta = statusColorMap[room.status_code] || {
                    color: '#64748B',
                    name: room.status_code,
                    icon: null,
                  };
                  const contrast = getContrastColor(meta.color);

                  return (
                    <div
                      key={`room-status-${room.room_no}-${idx}`}
                      onClick={() => handleCycleRoomStatus(room.room_no)}
                      data-keep-color style={{
                        padding: 12,
                        borderRadius: 8,
                        backgroundColor: meta.color,
                        color: contrast,
                        cursor: 'pointer',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                        border: '1px solid rgba(0,0,0,0.15)',
                        transition: 'transform 0.15s ease',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        minHeight: 105,
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                      onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                      title="Klik untuk mengganti status kamar berikutnya"
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ fontSize: 16, fontWeight: 900, letterSpacing: -0.5 }}>
                            {room.room_no}
                          </div>
                          <div style={{ fontSize: 10, opacity: 0.85, fontWeight: 600 }}>
                            {room.room_type}
                          </div>
                        </div>
                        {meta.icon && (
                          <div
                            style={{
                              padding: 4,
                              borderRadius: 4,
                              backgroundColor: 'rgba(0,0,0,0.15)',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            {renderStatusIcon(meta.icon, 14, contrast)}
                          </div>
                        )}
                      </div>

                      <div style={{ marginTop: 8 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>
                          {meta.name}
                        </div>
                        {room.guest ? (
                          <div style={{ fontSize: 10, opacity: 0.9, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {room.guest}
                          </div>
                        ) : (
                          <div style={{ fontSize: 9, opacity: 0.75 }}>Klik untuk ubah</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setIsSimulatorOpen(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

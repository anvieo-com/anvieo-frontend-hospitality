'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  UserCheck, Plus, Edit2, Trash2, RefreshCw, Search,
  CheckCircle, AlertCircle, X, Check, Layers, Save,
  Building2, Phone, Mail, MapPin, DollarSign, BedDouble,
  FileText, Globe, Filter
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface RoomOwnerItem {
  id: string;
  tenant_id?: string;
  alias?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  owner_name: string; // Contact Person
  description?: string | null;
  address?: string | null;
  city?: string | null;
  postal_code?: string | null;
  state?: string | null;
  country?: string | null;
  phone?: string | null;
  fax?: string | null;
  email?: string | null;
  commission_plan?: string | null;
  commission_value?: number | null;
  revenue_sharing_percent?: number | null;
  rooms?: string[] | null;
  room_number?: string | null;
  contract_start?: string | null;
  contract_end?: string | null;
  is_active?: boolean;
}

const COUNTRIES = [
  'United States',
  'Indonesia',
  'Singapore',
  'Malaysia',
  'Australia',
  'United Kingdom',
  'Japan',
  'China',
  'Germany',
  'Netherlands',
  'Canada',
  'Other'
];

const COMMISSION_PLANS = [
  '% of all Nights',
  'Fixed per Night',
  '% of Net Room Revenue',
  '% of Gross Room Revenue',
  'Fixed Monthly Payout',
  'Custom Agreement'
];

const defaultForm: Partial<RoomOwnerItem> = {
  alias: '',
  first_name: '',
  last_name: '',
  owner_name: '',
  description: '',
  address: '',
  city: '',
  postal_code: '',
  state: '',
  country: 'United States',
  phone: '',
  fax: '',
  email: '',
  commission_plan: '% of all Nights',
  commission_value: 70,
  rooms: [],
  is_active: true,
};

export default function RoomOwnersPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/configuration/room-owners');

  // ── State ──────────────────────────────────────────────────
  const [owners, setOwners] = useState<RoomOwnerItem[]>([]);
  const [availableRooms, setAvailableRooms] = useState<string[]>([]);
  const [roomMetas, setRoomMetas] = useState<Record<string, { room_type_name?: string; floor_number?: number }>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Form / Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<RoomOwnerItem>>(defaultForm);
  const [saving, setSaving] = useState(false);

  // Modal Room Allocation Filter State
  const [roomFilterSearch, setRoomFilterSearch] = useState('');
  const [roomFloorFilter, setRoomFloorFilter] = useState('all');
  const [roomTypeFilter, setRoomTypeFilter] = useState('all');
  const [roomSelectionFilter, setRoomSelectionFilter] = useState<'all' | 'selected' | 'unselected'>('all');

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<RoomOwnerItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Fetch Owners & Rooms ───────────────────────────────────
  const fetchOwners = useCallback(async () => {
    setLoading(true);
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}&include_inactive=true` : '?include_inactive=true';
      const res = await api.get<RoomOwnerItem[]>(`/hotel-config/room-owners${q}`);
      const data = Array.isArray(res) ? res : [];
      setOwners(data);
      if (data.length > 0 && !selectedId) {
        setSelectedId(data[0].id);
      }
    } catch (err: any) {
      console.error('Failed to load room owners:', err);
      notify('Gagal memuat data room owners: ' + (err.message || 'Error'), false);
    } finally {
      setLoading(false);
    }
  }, [search, selectedId]);

  const fetchRooms = useCallback(async () => {
    try {
      const res = await api.get<any[]>('/hotel/rooms');
      if (Array.isArray(res) && res.length > 0) {
        const metaMap: Record<string, { room_type_name?: string; floor_number?: number }> = {};
        const rNums: string[] = [];
        res.forEach((r: any) => {
          const num = String(r.room_number || '').trim();
          if (num) {
            rNums.push(num);
            metaMap[num] = {
              room_type_name: r.room_type_name,
              floor_number: r.floor_number
            };
          }
        });
        rNums.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        setAvailableRooms(rNums);
        setRoomMetas(metaMap);
        return;
      }
    } catch {
      // Fallback
    }

    try {
      const res = await api.get<string[]>('/hotel-config/room-owners/available-rooms');
      if (Array.isArray(res)) {
        setAvailableRooms(res);
      }
    } catch (err) {
      console.error('Failed to load rooms:', err);
      // Fallback standard room inventory
      setAvailableRooms(['101', '102', '103', '104', '105', '106', '201', '202', '203', '204', '205', '301', '302', '304', '305', '401', '402', '403']);
    }
  }, []);

  useEffect(() => {
    fetchOwners();
  }, [fetchOwners]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  // ── Filtered Owners List ───────────────────────────────────
  const filtered = useMemo(() => {
    return owners.filter((item) => {
      if (!showInactive && item.is_active === false) return false;
      return true;
    });
  }, [owners, showInactive]);

  // ── Computed Room Allocation Filters ────────────────────────
  const availableFloors = useMemo(() => {
    const floors = new Set<string>();
    availableRooms.forEach((r) => {
      const meta = roomMetas[r];
      if (meta?.floor_number != null) {
        floors.add(String(meta.floor_number));
      } else {
        const trimmed = r.trim();
        if (trimmed.length >= 3) {
          floors.add(trimmed.slice(0, trimmed.length - 2));
        }
      }
    });
    return Array.from(floors).sort((a, b) => Number(a) - Number(b));
  }, [availableRooms, roomMetas]);

  const availableRoomTypes = useMemo(() => {
    const types = new Set<string>();
    Object.values(roomMetas).forEach((meta) => {
      if (meta.room_type_name) {
        types.add(meta.room_type_name);
      }
    });
    return Array.from(types).sort();
  }, [roomMetas]);

  const filteredAvailableRooms = useMemo(() => {
    return availableRooms.filter((rNum) => {
      const meta = roomMetas[rNum];
      const isSelected = (form.rooms || []).includes(rNum);

      // 1. Selection status filter
      if (roomSelectionFilter === 'selected' && !isSelected) return false;
      if (roomSelectionFilter === 'unselected' && isSelected) return false;

      // 2. Search query filter
      if (roomFilterSearch.trim()) {
        const q = roomFilterSearch.trim().toLowerCase();
        const matchesNumber = rNum.toLowerCase().includes(q);
        const matchesType = meta?.room_type_name?.toLowerCase().includes(q) || false;
        if (!matchesNumber && !matchesType) return false;
      }

      // 3. Floor filter
      if (roomFloorFilter !== 'all') {
        const floorStr = meta?.floor_number != null ? String(meta.floor_number) : (rNum.length >= 3 ? rNum.slice(0, rNum.length - 2) : '');
        if (floorStr !== roomFloorFilter) return false;
      }

      // 4. Room Type filter
      if (roomTypeFilter !== 'all') {
        if (meta?.room_type_name !== roomTypeFilter) return false;
      }

      return true;
    });
  }, [availableRooms, roomMetas, form.rooms, roomSelectionFilter, roomFilterSearch, roomFloorFilter, roomTypeFilter]);

  // ── Handlers ───────────────────────────────────────────────
  const handleResetRoomFilters = () => {
    setRoomFilterSearch('');
    setRoomFloorFilter('all');
    setRoomTypeFilter('all');
    setRoomSelectionFilter('all');
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setForm({ ...defaultForm });
    handleResetRoomFilters();
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: RoomOwnerItem) => {
    setEditingId(item.id);
    setForm({
      alias: item.alias || '',
      first_name: item.first_name || '',
      last_name: item.last_name || '',
      owner_name: item.owner_name || `${item.first_name || ''} ${item.last_name || ''}`.trim(),
      description: item.description || '',
      address: item.address || '',
      city: item.city || '',
      postal_code: item.postal_code || '',
      state: item.state || '',
      country: item.country || 'United States',
      phone: item.phone || '',
      fax: item.fax || '',
      email: item.email || '',
      commission_plan: item.commission_plan || '% of all Nights',
      commission_value: item.commission_value ?? item.revenue_sharing_percent ?? 70,
      rooms: Array.isArray(item.rooms) ? [...item.rooms] : (item.room_number ? [item.room_number] : []),
      is_active: item.is_active !== false,
    });
    handleResetRoomFilters();
    setIsModalOpen(true);
  };

  const handleToggleRoom = (rNum: string) => {
    const current = form.rooms || [];
    if (current.includes(rNum)) {
      setForm({ ...form, rooms: current.filter(r => r !== rNum) });
    } else {
      setForm({ ...form, rooms: [...current, rNum] });
    }
  };

  const handleSelectAllRooms = () => {
    setForm({ ...form, rooms: [...availableRooms] });
  };

  const handleDeselectAllRooms = () => {
    setForm({ ...form, rooms: [] });
  };

  const handleSelectFilteredRooms = () => {
    const current = new Set(form.rooms || []);
    filteredAvailableRooms.forEach(r => current.add(r));
    setForm({ ...form, rooms: Array.from(current) });
  };

  const handleDeselectFilteredRooms = () => {
    const filteredSet = new Set(filteredAvailableRooms);
    const remaining = (form.rooms || []).filter(r => !filteredSet.has(r));
    setForm({ ...form, rooms: remaining });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const contactPerson = `${form.first_name || ''} ${form.last_name || ''}`.trim() || form.owner_name?.trim();
    if (!contactPerson) {
      notify('Nama kontak / pemilik wajib diisi', false);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        alias: form.alias?.trim() || null,
        first_name: form.first_name?.trim() || null,
        last_name: form.last_name?.trim() || null,
        owner_name: contactPerson,
        description: form.description?.trim() || null,
        address: form.address?.trim() || null,
        city: form.city?.trim() || null,
        postal_code: form.postal_code?.trim() || null,
        state: form.state?.trim() || null,
        country: form.country || 'United States',
        phone: form.phone?.trim() || null,
        fax: form.fax?.trim() || null,
        email: form.email?.trim() || null,
        commission_plan: form.commission_plan || '% of all Nights',
        commission_value: form.commission_value != null ? Number(form.commission_value) : 70,
        rooms: form.rooms || [],
        is_active: form.is_active !== false,
      };

      if (editingId) {
        await api.put(`/hotel-config/room-owners/${editingId}`, payload);
        notify('Data room owner berhasil diperbarui');
      } else {
        await api.post('/hotel-config/room-owners', payload);
        notify('Room owner baru berhasil ditambahkan');
      }

      setIsModalOpen(false);
      fetchOwners();
    } catch (err: any) {
      console.error('Save error:', err);
      notify('Gagal menyimpan: ' + (err.message || 'Error'), false);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/hotel-config/room-owners/${deleteTarget.id}`);
      notify('Room owner berhasil dihapus');
      setDeleteTarget(null);
      fetchOwners();
    } catch (err: any) {
      console.error('Delete error:', err);
      notify('Gagal menghapus: ' + (err.message || 'Error'), false);
    } finally {
      setDeleting(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────
  return (
    <div className="erp-page" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-app, #f8fafc)' }}>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 1. HEADER / TOPBAR                                         */}
      {/* ══════════════════════════════════════════════════════════ */}
      <header className="erp-topbar" style={{
        padding: '12px 20px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        background: 'var(--surface, #ffffff)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 30,
        flexShrink: 0
      }}>
        {/* Left: Icon + Title + Subtitle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 8,
            background: 'rgba(59, 130, 246, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--brand, #2563eb)',
            flexShrink: 0,
          }}>
            <UserCheck size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                Master Data Room Owners
              </h1>
              <span className="chip chip-info" style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 5 }}>
                Kepemilikan Kamar
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)', marginTop: 1 }}>
              Konfigurasi pemilik unit kondotel / villa, pembagian komisi, dan alokasi kamar
            </div>
          </div>
        </div>

        {/* Right: Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn"
            onClick={fetchOwners}
            disabled={loading}
            title="Muat Ulang Data (Refresh)"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 12px', fontSize: 12.5 }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Muat Ulang</span>
          </button>
          {canCreate && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={handleOpenCreate}
              title="Tambah Room Owner"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                height: 34,
                padding: '0 16px',
                fontWeight: 600,
                fontSize: 12.5
              }}
            >
              <Plus size={14} />
              <span>Tambah Room Owner</span>
            </button>
          )}
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: 20,
          right: 20,
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 18px',
          borderRadius: 8,
          background: toast.ok ? '#10b981' : '#ef4444',
          color: '#fff',
          fontWeight: 600,
          fontSize: 13,
          boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
        }}>
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Loading Overlay */}
      {loading && <LoadingOverlay />}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 2. MAIN BODY (FLUSH ZERO-GAP PMS STANDARD)                  */}
      {/* ══════════════════════════════════════════════════════════ */}
      <main className="erp-scroll" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 64px)',
        overflow: 'hidden',
        padding: 0
      }}>

        {/* ── A. SEARCH CRITERIA TOOLBAR (FLUSH TOP) ── */}
        <div style={{
          padding: '10px 16px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          flexShrink: 0
        }}>
          {/* Left: Search Input */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 280 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
              <input
                type="text"
                className="erp-input"
                placeholder="Cari alias, nama kontak, kota, email..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ height: 32, paddingLeft: 30, paddingRight: search ? 28 : 10, fontSize: 12, width: '100%' }}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  title="Bersihkan pencarian"
                  style={{ position: 'absolute', right: 7, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', display: 'flex', padding: 0 }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Inactive Toggle */}
            <label style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--text-main)',
              cursor: 'pointer',
              userSelect: 'none',
              padding: '0 10px',
              height: 32,
              borderRadius: 6,
              background: showInactive ? 'rgba(239, 68, 68, 0.08)' : 'var(--surface-hover)',
              border: showInactive ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid var(--border)',
              transition: 'all 0.15s ease',
            }}>
              <input
                type="checkbox"
                checked={showInactive}
                onChange={e => setShowInactive(e.target.checked)}
                style={{ width: 14, height: 14, accentColor: '#ef4444', cursor: 'pointer' }}
              />
              <span>Tampilkan Nonaktif ({owners.filter(o => o.is_active === false).length})</span>
            </label>
          </div>

          {/* Right: Record count */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: 'var(--text-sub)' }}>
            <span>
              Total <strong>{filtered.length}</strong> pemilik unit
            </span>
          </div>
        </div>

        {/* ── B. DATA TABLE (EXACT MATCHING REFERENCE IMAGE 1) ── */}
        <div className="erp-table-scroll" style={{ flex: 1, minHeight: 0, overflow: 'auto', background: 'var(--surface)' }}>
          <table className="erp-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: 'var(--surface-hover)', position: 'sticky', top: 0, zIndex: 20, borderBottom: '1px solid var(--border)' }}>
                {/* 1. Alias */}
                <th style={{ width: 110, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Alias</th>
                {/* 2. Contact Person */}
                <th style={{ minWidth: 200, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Contact Person</th>
                {/* 3. City */}
                <th style={{ width: 150, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>City</th>
                {/* 4. Phone */}
                <th style={{ width: 160, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Phone</th>
                {/* 5. Email */}
                <th style={{ minWidth: 200, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Email</th>
                {/* 6. Rooms */}
                <th style={{ minWidth: 160, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Alokasi Kamar</th>
                {/* 7. Plan / Value */}
                <th style={{ width: 150, textAlign: 'left', padding: '10px 14px', fontWeight: 700 }}>Commission Plan</th>
                {/* 8. Status */}
                <th style={{ width: 90, textAlign: 'center', padding: '10px 14px', fontWeight: 700 }}>Status</th>
                {/* 9. Aksi */}
                <th style={{ width: 90, textAlign: 'center', padding: '10px 14px', fontWeight: 700 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading && owners.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 48, color: 'var(--text-sub)' }}>
                    <RefreshCw size={22} className="animate-spin" style={{ margin: '0 auto 10px', display: 'block', color: 'var(--brand)' }} />
                    <span>Memuat data room owners...</span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 56, color: 'var(--text-sub)' }}>
                    <Building2 size={36} style={{ margin: '0 auto 12px auto', display: 'block', opacity: 0.3 }} />
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main, #0f172a)', marginBottom: 4 }}>
                      Belum Ada Room Owner
                    </div>
                    <div style={{ fontSize: 12, marginBottom: 16 }}>
                      Daftarkan pemilik unit villa / kondotel beserta rencana bagi hasil komisi.
                    </div>
                    <button
                      type="button"
                      className="erp-btn erp-btn-primary"
                      onClick={handleOpenCreate}
                      style={{ fontSize: 12, height: 34 }}
                    >
                      <Plus size={13} />
                      <span>Tambah Room Owner Baru</span>
                    </button>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const isSelected = item.id === selectedId;
                  const roomList = Array.isArray(item.rooms) ? item.rooms : (item.room_number ? [item.room_number] : []);
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      onDoubleClick={() => handleOpenEdit(item)}
                      style={{
                        borderBottom: '1px solid var(--border)',
                        background: isSelected
                          ? 'var(--brand-muted, rgba(37, 99, 235, 0.12))'
                          : 'transparent',
                        opacity: item.is_active === false ? 0.6 : 1,
                        cursor: 'pointer',
                        userSelect: 'none',
                        transition: 'background 0.1s ease'
                      }}
                      onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--surface-hover)'; }}
                      onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                    >
                      {/* Alias */}
                      <td style={{ padding: '9px 14px' }}>
                        {item.alias ? (
                          <span style={{
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            fontSize: 11.5,
                            padding: '2px 6px',
                            background: 'var(--surface-hover)',
                            border: '1px solid var(--border)',
                            borderRadius: 4,
                            color: isSelected ? 'var(--brand, #2563eb)' : 'var(--text-sub)'
                          }}>
                            {item.alias}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-faint)' }}>—</span>
                        )}
                      </td>

                      {/* Contact Person */}
                      <td style={{ padding: '9px 14px', fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <UserCheck size={14} style={{ color: isSelected ? 'var(--brand, #2563eb)' : 'var(--text-faint)' }} />
                          <span>{item.owner_name || `${item.first_name || ''} ${item.last_name || ''}`.trim() || '—'}</span>
                        </div>
                      </td>

                      {/* City */}
                      <td style={{ padding: '9px 14px', color: 'var(--text-sub, #475569)' }}>
                        {item.city || '—'}
                      </td>

                      {/* Phone */}
                      <td style={{ padding: '9px 14px', fontFamily: 'monospace', fontSize: 11.5, color: 'var(--text-sub, #475569)', whiteSpace: 'nowrap' }}>
                        {item.phone || '—'}
                      </td>

                      {/* Email */}
                      <td style={{ padding: '9px 14px', color: 'var(--text-sub, #475569)' }}>
                        {item.email ? (
                          <a href={`mailto:${item.email}`} style={{ color: 'var(--brand, #2563eb)', textDecoration: 'none' }} onClick={e => e.stopPropagation()}>
                            {item.email}
                          </a>
                        ) : '—'}
                      </td>

                      {/* Rooms */}
                      <td style={{ padding: '9px 14px' }}>
                        {roomList.length > 0 ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {roomList.map(r => (
                              <span key={r} style={{
                                fontSize: 11,
                                fontWeight: 700,
                                fontFamily: 'monospace',
                                background: 'rgba(37, 99, 235, 0.08)',
                                color: '#2563eb',
                                padding: '1px 6px',
                                borderRadius: 4,
                                border: '1px solid rgba(37, 99, 235, 0.2)'
                              }}>
                                {r}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Belum dialokasikan</span>
                        )}
                      </td>

                      {/* Commission Plan */}
                      <td style={{ padding: '9px 14px', whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 600, fontSize: 11.5, color: 'var(--text-main)' }}>
                          {item.commission_value != null ? `${item.commission_value}%` : `${item.revenue_sharing_percent || 70}%`}
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>
                          {item.commission_plan || '% of all Nights'}
                        </div>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '9px 14px', textAlign: 'center' }}>
                        {item.is_active !== false ? (
                          <span className="chip chip-success" style={{ fontSize: 11 }}>Aktif</span>
                        ) : (
                          <span className="chip chip-secondary" style={{ fontSize: 11 }}>Nonaktif</span>
                        )}
                      </td>

                      {/* Aksi */}
                      <td style={{ padding: '9px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                          {canUpdate && (
                            <button
                              type="button"
                              onClick={e => { e.stopPropagation(); handleOpenEdit(item); }}
                              title="Edit Room Owner"
                              style={{
                                background: 'none', border: 'none', cursor: 'pointer',
                                padding: '4px 5px', borderRadius: 5,
                                color: isSelected ? 'var(--brand, #2563eb)' : 'var(--text-faint, #94a3b8)',
                                display: 'inline-flex', alignItems: 'center',
                                transition: 'color 0.15s, background 0.15s'
                              }}
                              onMouseEnter={e => { e.currentTarget.style.color = 'var(--brand, #2563eb)'; e.currentTarget.style.background = 'rgba(37,99,235,0.08)'; }}
                              onMouseLeave={e => { e.currentTarget.style.color = isSelected ? 'var(--brand, #2563eb)' : 'var(--text-faint, #94a3b8)'; e.currentTarget.style.background = 'none'; }}
                            >
                              <Edit2 size={14} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={e => { e.stopPropagation(); setDeleteTarget(item); }}
                              title="Hapus Room Owner"
                              style={{
                                background: 'none', border: 'none', cursor: 'pointer',
                                padding: '4px 5px', borderRadius: 5,
                                color: isSelected ? '#ef4444' : 'var(--text-faint, #94a3b8)',
                                display: 'inline-flex', alignItems: 'center',
                                transition: 'color 0.15s, background 0.15s'
                              }}
                              onMouseEnter={e => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; }}
                              onMouseLeave={e => { e.currentTarget.style.color = isSelected ? '#ef4444' : 'var(--text-faint, #94a3b8)'; e.currentTarget.style.background = 'none'; }}
                            >
                              <Trash2 size={14} />
                            </button>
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

        {/* ── C. STICKY FOOTER STATUS BAR ── */}
        <div className="erp-status-footer" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '9px 16px',
          fontSize: 12,
          color: 'var(--text-sub)',
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          flexShrink: 0
        }}>
          <div>
            Total <strong>{owners.length}</strong> Pemilik Terdaftar ({owners.filter(o => o.is_active !== false).length} Aktif)
            {selectedId && (
              <span>&nbsp;&middot;&nbsp;Terpilih: <strong>{owners.find(o => o.id === selectedId)?.owner_name || ''}</strong></span>
            )}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
            Klik ganda baris untuk edit &nbsp;&middot;&nbsp; Alokasi Kamar &amp; Rencana Bagi Hasil
          </div>
        </div>

      </main>

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* 3. MODAL DIALOG: OWNER INFORMATION (MATCHING IMAGE 2 EXACTLY) */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div
            className="erp-modal"
            style={{
              width: '100%',
              maxWidth: 880,
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface, #ffffff)',
              borderRadius: 8,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              overflow: 'hidden',
              border: '1px solid var(--border, #cbd5e1)'
            }}
          >
            {/* Modal Header: "Owner Information" */}
            <div style={{
              padding: '12px 20px',
              borderBottom: '1px solid var(--border, #e2e8f0)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'linear-gradient(to right, rgba(37, 99, 235, 0.06), transparent)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={18} style={{ color: 'var(--brand, #2563eb)' }} />
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                  Owner Information
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                title="Tutup Modal"
                style={{
                  width: 32, height: 32, minWidth: 32, minHeight: 32,
                  borderRadius: 7, border: '1px solid var(--border)',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  background: 'var(--surface)', color: 'var(--text-main)', cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body: 2-Column Grid (Left: Personal/Address/Contact, Right: Commission Plan & Rooms) */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, margin: 0 }}>
              <div style={{
                padding: '16px 20px',
                overflowY: 'auto',
                flex: 1,
                display: 'grid',
                gridTemplateColumns: '1.2fr 1fr',
                gap: 20
              }}>

                {/* ── LEFT COLUMN ── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                  {/* Group 1: Personal Information */}
                  <div style={{
                    border: '1px solid var(--border, #e2e8f0)',
                    borderRadius: 6,
                    padding: '12px 14px',
                    background: 'var(--surface)'
                  }}>
                    <div style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--text-main, #0f172a)',
                      marginBottom: 10,
                      paddingBottom: 4,
                      borderBottom: '1px solid var(--border, #e2e8f0)'
                    }}>
                      Personal Information
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {/* Alias */}
                      <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', gap: 8 }}>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)' }}>
                          Alias
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          value={form.alias || ''}
                          onChange={e => setForm({ ...form, alias: e.target.value.toUpperCase() })}
                          placeholder="e.g. ALINKAN"
                          style={{ height: 28, fontSize: 11.5, width: 140 }}
                        />
                      </div>

                      {/* Last Name */}
                      <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', gap: 8 }}>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)' }}>
                          Last Name <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          required
                          className="erp-input"
                          value={form.last_name || ''}
                          onChange={e => setForm({ ...form, last_name: e.target.value })}
                          placeholder="Linkan"
                          style={{ height: 28, fontSize: 11.5 }}
                        />
                      </div>

                      {/* First Name */}
                      <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', gap: 8 }}>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)' }}>
                          First Name <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          required
                          className="erp-input"
                          value={form.first_name || ''}
                          onChange={e => setForm({ ...form, first_name: e.target.value })}
                          placeholder="Abraham"
                          style={{ height: 28, fontSize: 11.5 }}
                        />
                      </div>

                      {/* Description */}
                      <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'flex-start', gap: 8 }}>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)', marginTop: 4 }}>
                          Description
                        </label>
                        <textarea
                          className="erp-input"
                          rows={2}
                          value={form.description || ''}
                          onChange={e => setForm({ ...form, description: e.target.value })}
                          placeholder="Keterangan pemilik unit..."
                          style={{ fontSize: 11.5, resize: 'vertical' }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Group 2: Address Information */}
                  <div style={{
                    border: '1px solid var(--border, #e2e8f0)',
                    borderRadius: 6,
                    padding: '12px 14px',
                    background: 'var(--surface)'
                  }}>
                    <div style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--text-main, #0f172a)',
                      marginBottom: 10,
                      paddingBottom: 4,
                      borderBottom: '1px solid var(--border, #e2e8f0)'
                    }}>
                      Address Information
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {/* Address */}
                      <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', gap: 8 }}>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)' }}>
                          Address
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          value={form.address || ''}
                          onChange={e => setForm({ ...form, address: e.target.value })}
                          placeholder="P.O. Box 542"
                          style={{ height: 28, fontSize: 11.5 }}
                        />
                      </div>

                      {/* City & Postal */}
                      <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr 50px 1fr', alignItems: 'center', gap: 6 }}>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)' }}>
                          City
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          value={form.city || ''}
                          onChange={e => setForm({ ...form, city: e.target.value })}
                          placeholder="Newyork"
                          style={{ height: 28, fontSize: 11.5 }}
                        />
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)', textAlign: 'right' }}>
                          Postal
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          value={form.postal_code || ''}
                          onChange={e => setForm({ ...form, postal_code: e.target.value })}
                          placeholder="10001"
                          style={{ height: 28, fontSize: 11.5 }}
                        />
                      </div>

                      {/* State */}
                      <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', gap: 8 }}>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)' }}>
                          State
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          value={form.state || ''}
                          onChange={e => setForm({ ...form, state: e.target.value })}
                          placeholder="Newyork"
                          style={{ height: 28, fontSize: 11.5 }}
                        />
                      </div>

                      {/* Country */}
                      <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', gap: 8 }}>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)' }}>
                          Country
                        </label>
                        <select
                          className="erp-select"
                          value={form.country || 'United States'}
                          onChange={e => setForm({ ...form, country: e.target.value })}
                          style={{ height: 28, fontSize: 11.5 }}
                        >
                          {COUNTRIES.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Group 3: Contact Information */}
                  <div style={{
                    border: '1px solid var(--border, #e2e8f0)',
                    borderRadius: 6,
                    padding: '12px 14px',
                    background: 'var(--surface)'
                  }}>
                    <div style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--text-main, #0f172a)',
                      marginBottom: 10,
                      paddingBottom: 4,
                      borderBottom: '1px solid var(--border, #e2e8f0)'
                    }}>
                      Contact Information
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {/* Phone */}
                      <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', gap: 8 }}>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)' }}>
                          Phone
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          value={form.phone || ''}
                          onChange={e => setForm({ ...form, phone: e.target.value })}
                          placeholder="+001 - 3794788"
                          style={{ height: 28, fontSize: 11.5 }}
                        />
                      </div>

                      {/* Fax */}
                      <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', gap: 8 }}>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)' }}>
                          Fax
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          value={form.fax || ''}
                          onChange={e => setForm({ ...form, fax: e.target.value })}
                          placeholder=""
                          style={{ height: 28, fontSize: 11.5 }}
                        />
                      </div>

                      {/* Email */}
                      <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', gap: 8 }}>
                        <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)' }}>
                          Email
                        </label>
                        <input
                          type="email"
                          className="erp-input"
                          value={form.email || ''}
                          onChange={e => setForm({ ...form, email: e.target.value })}
                          placeholder="linkan@yahoo.com"
                          style={{ height: 28, fontSize: 11.5 }}
                        />
                      </div>
                    </div>
                  </div>

                </div>

                {/* ── RIGHT COLUMN: COMMISSION PLAN & ROOMS CHECKLIST ── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                  {/* Group: Commission Plan Information */}
                  <div style={{
                    border: '1px solid var(--border, #e2e8f0)',
                    borderRadius: 6,
                    padding: '12px 14px',
                    background: 'var(--surface)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10
                  }}>
                    <div style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--text-main, #0f172a)',
                      marginBottom: 4,
                      paddingBottom: 4,
                      borderBottom: '1px solid var(--border, #e2e8f0)'
                    }}>
                      Commission Plan Information
                    </div>

                    {/* Plan */}
                    <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', alignItems: 'center', gap: 8 }}>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)' }}>
                        Plan
                      </label>
                      <select
                        className="erp-select"
                        value={form.commission_plan || '% of all Nights'}
                        onChange={e => setForm({ ...form, commission_plan: e.target.value })}
                        style={{ height: 28, fontSize: 11.5 }}
                      >
                        {COMMISSION_PLANS.map(p => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>

                    {/* Value */}
                    <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', alignItems: 'center', gap: 8 }}>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub, #475569)' }}>
                        Value
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        className="erp-input"
                        value={form.commission_value ?? 70}
                        onChange={e => setForm({ ...form, commission_value: parseFloat(e.target.value) || 0 })}
                        placeholder="70"
                        style={{ height: 28, fontSize: 11.5, width: 90 }}
                      />
                    </div>

                    {/* Rooms Checklist Box with Room Filters */}
                    <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {/* Header: Title & Selected Count & Quick Actions */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                            Alokasi Kamar
                          </span>
                          <span className="chip chip-info" style={{ fontSize: 10, padding: '1px 6px', height: 'auto', fontWeight: 700 }}>
                            {form.rooms?.length || 0} dipilih
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5 }}>
                          <button
                            type="button"
                            onClick={handleSelectFilteredRooms}
                            title="Pilih semua kamar yang tampil sesuai filter"
                            style={{ background: 'none', border: 'none', color: 'var(--brand, #2563eb)', cursor: 'pointer', fontWeight: 600, padding: 0 }}
                          >
                            Pilih Tampil
                          </button>
                          <span style={{ color: 'var(--border)' }}>|</span>
                          <button
                            type="button"
                            onClick={handleDeselectFilteredRooms}
                            title="Lepas pilihan kamar yang sedang tampil"
                            style={{ background: 'none', border: 'none', color: 'var(--text-sub)', cursor: 'pointer', padding: 0 }}
                          >
                            Lepas Tampil
                          </button>
                          <span style={{ color: 'var(--border)' }}>|</span>
                          <button
                            type="button"
                            onClick={handleDeselectAllRooms}
                            title="Reset semua pilihan kamar"
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 0 }}
                          >
                            Reset
                          </button>
                        </div>
                      </div>

                      {/* ── FILTER TOOLBAR ── */}
                      <div style={{
                        background: 'var(--surface-hover, #f8fafc)',
                        border: '1px solid var(--border, #cbd5e1)',
                        borderRadius: 6,
                        padding: '6px 8px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6
                      }}>
                        {/* Filter Row 1: Search Input & Floor/Type Dropdowns */}
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          {/* Search Input */}
                          <div style={{ position: 'relative', flex: 1 }}>
                            <Search size={12} style={{ position: 'absolute', left: 7, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="Cari no. kamar / tipe..."
                              value={roomFilterSearch}
                              onChange={e => setRoomFilterSearch(e.target.value)}
                              style={{ height: 26, fontSize: 11, paddingLeft: 24, paddingRight: roomFilterSearch ? 22 : 6, width: '100%' }}
                            />
                            {roomFilterSearch && (
                              <button
                                type="button"
                                onClick={() => setRoomFilterSearch('')}
                                title="Hapus pencarian"
                                style={{ position: 'absolute', right: 5, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', padding: 0, display: 'flex' }}
                              >
                                <X size={11} />
                              </button>
                            )}
                          </div>

                          {/* Floor Filter */}
                          {availableFloors.length > 0 && (
                            <select
                              className="erp-select"
                              value={roomFloorFilter}
                              onChange={e => setRoomFloorFilter(e.target.value)}
                              title="Filter berdasarkan Lantai"
                              style={{ height: 26, fontSize: 10.5, width: 88, padding: '0 4px' }}
                            >
                              <option value="all">Semua Lt</option>
                              {availableFloors.map(f => (
                                <option key={f} value={f}>Lantai {f}</option>
                              ))}
                            </select>
                          )}

                          {/* Room Type Filter */}
                          {availableRoomTypes.length > 0 && (
                            <select
                              className="erp-select"
                              value={roomTypeFilter}
                              onChange={e => setRoomTypeFilter(e.target.value)}
                              title="Filter berdasarkan Tipe Kamar"
                              style={{ height: 26, fontSize: 10.5, width: 98, padding: '0 4px' }}
                            >
                              <option value="all">Semua Tipe</option>
                              {availableRoomTypes.map(t => (
                                <option key={t} value={t}>{t}</option>
                              ))}
                            </select>
                          )}
                        </div>

                        {/* Filter Row 2: Segmented Tabs (Semua / Terpilih / Belum) & Reset Filter */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                          <div style={{ display: 'inline-flex', background: 'var(--border, #e2e8f0)', padding: 1.5, borderRadius: 4, gap: 1 }}>
                            <button
                              type="button"
                              onClick={() => setRoomSelectionFilter('all')}
                              style={{
                                border: 'none',
                                borderRadius: 3,
                                padding: '2px 7px',
                                fontSize: 10,
                                fontWeight: roomSelectionFilter === 'all' ? 700 : 500,
                                background: roomSelectionFilter === 'all' ? 'var(--surface, #ffffff)' : 'transparent',
                                color: roomSelectionFilter === 'all' ? 'var(--brand, #2563eb)' : 'var(--text-sub)',
                                cursor: 'pointer'
                              }}
                            >
                              Semua ({availableRooms.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setRoomSelectionFilter('selected')}
                              style={{
                                border: 'none',
                                borderRadius: 3,
                                padding: '2px 7px',
                                fontSize: 10,
                                fontWeight: roomSelectionFilter === 'selected' ? 700 : 500,
                                background: roomSelectionFilter === 'selected' ? 'var(--surface, #ffffff)' : 'transparent',
                                color: roomSelectionFilter === 'selected' ? 'var(--brand, #2563eb)' : 'var(--text-sub)',
                                cursor: 'pointer'
                              }}
                            >
                              Terpilih ({form.rooms?.length || 0})
                            </button>
                            <button
                              type="button"
                              onClick={() => setRoomSelectionFilter('unselected')}
                              style={{
                                border: 'none',
                                borderRadius: 3,
                                padding: '2px 7px',
                                fontSize: 10,
                                fontWeight: roomSelectionFilter === 'unselected' ? 700 : 500,
                                background: roomSelectionFilter === 'unselected' ? 'var(--surface, #ffffff)' : 'transparent',
                                color: roomSelectionFilter === 'unselected' ? 'var(--brand, #2563eb)' : 'var(--text-sub)',
                                cursor: 'pointer'
                              }}
                            >
                              Belum ({Math.max(0, availableRooms.length - (form.rooms?.length || 0))})
                            </button>
                          </div>

                          {(roomFilterSearch || roomFloorFilter !== 'all' || roomTypeFilter !== 'all' || roomSelectionFilter !== 'all') && (
                            <button
                              type="button"
                              onClick={handleResetRoomFilters}
                              title="Reset semua kriteria filter kamar"
                              style={{
                                background: 'none',
                                border: 'none',
                                fontSize: 10,
                                color: 'var(--brand, #2563eb)',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                padding: '1px 4px',
                                fontWeight: 600
                              }}
                            >
                              <X size={10} />
                              <span>Reset Filter</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Scrollable Room Checklist */}
                      <div style={{
                        height: 200,
                        overflowY: 'auto',
                        border: '1px solid var(--border, #cbd5e1)',
                        borderRadius: 5,
                        background: 'var(--surface-hover, #f8fafc)',
                        padding: '4px 6px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3
                      }}>
                        {filteredAvailableRooms.length === 0 ? (
                          <div style={{ textAlign: 'center', padding: '28px 10px', color: 'var(--text-faint)', fontSize: 11 }}>
                            <div>Tidak ada kamar yang cocok dengan kriteria filter.</div>
                            <button
                              type="button"
                              onClick={handleResetRoomFilters}
                              style={{ marginTop: 6, background: 'none', border: 'none', color: 'var(--brand, #2563eb)', fontSize: 11, cursor: 'pointer', fontWeight: 600 }}
                            >
                              Reset Filter
                            </button>
                          </div>
                        ) : (
                          filteredAvailableRooms.map((rNum) => {
                            const isChecked = (form.rooms || []).includes(rNum);
                            const meta = roomMetas[rNum];
                            return (
                              <label
                                key={rNum}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '4px 8px',
                                  borderRadius: 4,
                                  background: isChecked ? 'rgba(37, 99, 235, 0.08)' : 'var(--surface, #ffffff)',
                                  border: isChecked ? '1px solid rgba(37, 99, 235, 0.3)' : '1px solid var(--border)',
                                  cursor: 'pointer',
                                  fontSize: 11.5,
                                  fontWeight: isChecked ? 600 : 400,
                                  color: isChecked ? 'var(--brand, #2563eb)' : 'var(--text-main)',
                                  userSelect: 'none',
                                  transition: 'all 0.1s'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, overflow: 'hidden' }}>
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => handleToggleRoom(rNum)}
                                    style={{ width: 14, height: 14, accentColor: 'var(--brand, #2563eb)', cursor: 'pointer', flexShrink: 0 }}
                                  />
                                  <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                                    {rNum}
                                  </span>
                                  {meta?.room_type_name && (
                                    <span style={{
                                      fontSize: 10.5,
                                      color: isChecked ? 'var(--brand, #2563eb)' : 'var(--text-sub)',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis'
                                    }}>
                                      &middot; {meta.room_type_name}
                                    </span>
                                  )}
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                  {meta?.floor_number && (
                                    <span style={{ fontSize: 9.5, color: 'var(--text-faint)', fontFamily: 'monospace', background: 'var(--surface-hover)', padding: '1px 4px', borderRadius: 3, border: '1px solid var(--border)' }}>
                                      Lt {meta.floor_number}
                                    </span>
                                  )}
                                  {isChecked && (
                                    <Check size={12} style={{ color: 'var(--brand, #2563eb)' }} />
                                  )}
                                </div>
                              </label>
                            );
                          })
                        )}
                      </div>

                      {/* Footer Info: Filter count status */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, color: 'var(--text-faint)', padding: '0 2px' }}>
                        <span>Menampilkan {filteredAvailableRooms.length} dari {availableRooms.length} kamar</span>
                        <span>{form.rooms?.length || 0} kamar dialokasikan</span>
                      </div>
                    </div>

                    {/* Active Status Checkbox */}
                    <label style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--text-main, #0f172a)',
                      cursor: 'pointer',
                      userSelect: 'none',
                      marginTop: 4
                    }}>
                      <input
                        type="checkbox"
                        checked={form.is_active !== false}
                        onChange={e => setForm({ ...form, is_active: e.target.checked })}
                        style={{
                          width: 15,
                          height: 15,
                          accentColor: 'var(--brand, #2563eb)',
                          cursor: 'pointer'
                        }}
                      />
                      <span>Status Pemilik Aktif</span>
                    </label>

                  </div>

                </div>

              </div>

              {/* Modal Footer */}
              <div style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border, #e2e8f0)',
                background: 'var(--surface)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 10
              }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                  style={{ height: 34, padding: '0 16px', fontSize: 12.5 }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="erp-btn erp-btn-primary"
                  style={{
                    height: 34,
                    padding: '0 20px',
                    fontSize: 12.5,
                    background: 'var(--brand, #2563eb)',
                    color: '#ffffff',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  {saving && <RefreshCw size={14} className="animate-spin" />}
                  {editingId ? 'Perbarui Owner' : 'Simpan Owner Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 4. DIALOG KONFIRMASI HAPUS                                    */}
      {/* ══════════════════════════════════════════════════════════ */}
      {deleteTarget && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div
            className="erp-modal"
            style={{
              width: '100%',
              maxWidth: 420,
              borderRadius: 8,
              background: 'var(--surface, #ffffff)',
              padding: 20,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.25)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ef4444'
              }}>
                <Trash2 size={18} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                  Hapus Room Owner?
                </h3>
                <span style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)' }}>
                  Tindakan ini tidak dapat dibatalkan.
                </span>
              </div>
            </div>

            <p style={{ fontSize: 12.5, color: 'var(--text-main, #334155)', margin: '12px 0 20px 0', lineHeight: 1.5 }}>
              Yakin ingin menghapus pemilik <strong>{deleteTarget.owner_name}</strong>? Unit kamar yang dialokasikan ke pemilik ini akan dilepas.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                style={{ height: 34, padding: '0 16px', fontSize: 12.5 }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                style={{
                  height: 34,
                  padding: '0 18px',
                  fontSize: 12.5,
                  background: '#ef4444',
                  color: '#ffffff',
                  fontWeight: 600,
                  borderRadius: 6,
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                {deleting && <RefreshCw size={14} className="animate-spin" />}
                Hapus Owner
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

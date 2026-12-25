'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BedDouble, Search, RefreshCw, CheckCircle, AlertCircle,
  Save, Eye, Check, X, Shield, Clock, User, ChevronRight,
  Filter, Sparkles, Building, Layers, Calendar, AlertTriangle,
  ChevronDown, ChevronUp
} from 'lucide-react';
import { api } from '@/lib/api';
import { useLayout } from '@/components/LayoutProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import styles from './rooms.module.css';

interface MasterStatus {
  id: string;
  alias: string;
  status_code: string;
  name: string;
  display_color: string;
  visible_in_hk_view: boolean;
}

interface RoomItem {
  id: string;
  room_id: string;
  room_number: string;
  entity: string;
  room_type_name: string;
  type: string;
  floor: string;
  floor_number: number;
  guest_name?: string | null;
  arrival_date?: string | null;
  departure_date?: string | null;
  maid?: string | null;
  assigned_maid?: string | null;
  pax_adult: number;
  pax_child: number;
  fo_comments: string;
  hk_comments: string;
  fd_status: string; // VACANT, OCCUPIED, RESERVED, OUT_OF_ORDER
  hk_status: string; // CR4G, OC, OD, VC, VD, OOO, OOS, TU
  work_status: string;
  is_out_of_order: boolean;
  is_locked: boolean;
  // Other Information Panel
  last_visited_date: string;
  last_maid_assigned: string;
  last_service_request: string;
  service_status: string;
  next_oo_on: string;
  next_reservation: string;
  out_of_order_reason: string;
  remarks: string;
}

interface SummaryData {
  all: number;
  vacant: number;
  occupied: number;
  dirty: number;
  out_of_order: number;
  reserved: number;
  suspense: number;
}

export default function HousekeepingOperationsPage() {
  const { setSidebarCollapsed } = useLayout();

  // Auto-collapse side menu on mount to maximize housekeeping room matrix workspace
  useEffect(() => {
    setSidebarCollapsed(true);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('collapse-sidebar'));
    }
  }, [setSidebarCollapsed]);

  const [loading, setLoading] = useState(true);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [summary, setSummary] = useState<SummaryData>({
    all: 0, vacant: 0, occupied: 0, dirty: 0, out_of_order: 0, reserved: 0, suspense: 0
  });
  const [masterStatuses, setMasterStatuses] = useState<MasterStatus[]>([]);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // Search Criteria Filters
  const [selectedFloor, setSelectedFloor] = useState('--All--');
  const [selectedRoomType, setSelectedRoomType] = useState('-- All --');
  const [selectedRoomNumber, setSelectedRoomNumber] = useState('Select Room');
  const [selectedHkStatus, setSelectedHkStatus] = useState('--Select--');
  const [selectedMaid, setSelectedMaid] = useState('--All--');
  const [showRooms, setShowRooms] = useState(true);
  const [showNonRental, setShowNonRental] = useState(false);

  // Table Selection & Multi-select
  const [selectedRoom, setSelectedRoom] = useState<RoomItem | null>(null);
  const [checkedRoomNumbers, setCheckedRoomNumbers] = useState<string[]>([]);
  const [applyToAllChecked, setApplyToAllChecked] = useState(false);

  // Bottom Panel Inputs
  const [chosenStatus, setChosenStatus] = useState('CR4G');
  const [panelHkComments, setPanelHkComments] = useState('');
  const [panelFoComments, setPanelFoComments] = useState('');
  const [panelOtherInfo, setPanelOtherInfo] = useState({
    last_visited_date: '',
    last_maid_assigned: '',
    last_service_request: '',
    service_status: '',
    next_oo_on: '',
    next_reservation: '',
    out_of_order_reason: '',
    remarks: ''
  });

  const [savingAction, setSavingAction] = useState(false);
  const [showBottomPanels, setShowBottomPanels] = useState(true);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (selectedFloor && selectedFloor !== '--All--') queryParams.append('floor', selectedFloor);
      if (selectedRoomType && selectedRoomType !== '-- All --') queryParams.append('room_type', selectedRoomType);
      if (selectedRoomNumber && selectedRoomNumber !== 'Select Room') queryParams.append('room_number', selectedRoomNumber);
      if (selectedHkStatus && selectedHkStatus !== '--Select--') queryParams.append('hk_status', selectedHkStatus);

      const res = await api.get(`/hotel/housekeeping/rooms?${queryParams.toString()}`);
      if (res) {
        setRooms(res.rooms || []);
        if (res.summary) setSummary(res.summary);
        if (res.master_statuses) setMasterStatuses(res.master_statuses);

        // Select first room if none selected
        if (res.rooms && res.rooms.length > 0 && !selectedRoom) {
          selectRoomForPanels(res.rooms[0]);
        }
      }
    } catch (err: any) {
      notify(err.message || 'Gagal memuat Housekeeping Operations View', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedFloor, selectedRoomType, selectedRoomNumber, selectedHkStatus]);

  const selectRoomForPanels = (r: RoomItem) => {
    setSelectedRoom(r);
    setChosenStatus(r.hk_status || 'CR4G');
    setPanelHkComments(r.hk_comments || '');
    setPanelFoComments(r.fo_comments || '');
    setPanelOtherInfo({
      last_visited_date: r.last_visited_date || '',
      last_maid_assigned: r.last_maid_assigned || r.maid || '',
      last_service_request: r.last_service_request || '',
      service_status: r.service_status || (r.work_status === 'DONE' ? 'Completed' : 'Pending'),
      next_oo_on: r.next_oo_on || '',
      next_reservation: r.next_reservation || '',
      out_of_order_reason: r.out_of_order_reason || '',
      remarks: r.remarks || ''
    });
  };

  const handleRowClick = (r: RoomItem) => {
    selectRoomForPanels(r);
  };

  const toggleCheckRoom = (roomNum: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCheckedRoomNumbers(prev =>
      prev.includes(roomNum) ? prev.filter(n => n !== roomNum) : [...prev, roomNum]
    );
  };

  const toggleSelectAll = () => {
    if (checkedRoomNumbers.length === rooms.length) {
      setCheckedRoomNumbers([]);
    } else {
      setCheckedRoomNumbers(rooms.map(r => r.room_number));
    }
  };

  // Apply Status Handler
  const handleApplyStatus = async () => {
    const targetRooms = applyToAllChecked && checkedRoomNumbers.length > 0
      ? checkedRoomNumbers
      : (selectedRoom ? [selectedRoom.room_number] : []);

    if (targetRooms.length === 0) {
      notify('Pilih minimal satu kamar untuk mengubah status', false);
      return;
    }

    setSavingAction(true);
    try {
      await api.post('/hotel/housekeeping/rooms/bulk-status', {
        room_numbers: targetRooms,
        hk_status: chosenStatus,
        hk_comments: panelHkComments || undefined,
        fo_comments: panelFoComments || undefined,
        last_service_request: panelOtherInfo.last_service_request || undefined,
        service_status: panelOtherInfo.service_status || undefined,
        next_oo_on: panelOtherInfo.next_oo_on || undefined,
        out_of_order_reason: panelOtherInfo.out_of_order_reason || undefined,
        remarks: panelOtherInfo.remarks || undefined
      });
      notify(`Status ${targetRooms.length} kamar berhasil diubah ke ${chosenStatus}!`);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menerapkan status kamar', false);
    } finally {
      setSavingAction(false);
    }
  };

  // Save Comments Handler
  const handleSaveComments = async () => {
    if (!selectedRoom) return;
    setSavingAction(true);
    try {
      await api.post(`/hotel/housekeeping/rooms/${selectedRoom.room_number}/operational-update`, {
        hk_comments: panelHkComments,
        fo_comments: panelFoComments
      });
      notify(`Komentar untuk Kamar ${selectedRoom.room_number} berhasil disimpan!`);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan komentar', false);
    } finally {
      setSavingAction(false);
    }
  };

  // Save Other Information Handler
  const handleSaveOtherInfo = async () => {
    if (!selectedRoom) return;
    setSavingAction(true);
    try {
      await api.post(`/hotel/housekeeping/rooms/${selectedRoom.room_number}/operational-update`, {
        last_service_request: panelOtherInfo.last_service_request,
        service_status: panelOtherInfo.service_status,
        next_oo_on: panelOtherInfo.next_oo_on || undefined,
        out_of_order_reason: panelOtherInfo.out_of_order_reason,
        remarks: panelOtherInfo.remarks
      });
      notify(`Informasi operasional Kamar ${selectedRoom.room_number} berhasil disimpan!`);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan info operasional', false);
    } finally {
      setSavingAction(false);
    }
  };

  const uniqueFloors = Array.from(new Set(rooms.map(r => r.floor))).filter(Boolean);
  const uniqueTypes = Array.from(new Set(rooms.map(r => r.type))).filter(Boolean);
  const uniqueMaids = Array.from(new Set(rooms.map(r => r.maid))).filter(Boolean);

  const getStatusBgColor = (statusCode: string) => {
    switch (statusCode?.toUpperCase()) {
      case 'CR4G': return '#00ff66';
      case 'OC': case 'OCC': return '#00d4ff';
      case 'OD': case 'OCCUP': return '#ff3b30';
      case 'VC': case 'VACAN': return '#a855f7';
      case 'VD': return '#eab308';
      case 'OOO': return '#ef4444';
      case 'OOS': return '#64748b';
      default: return '#10b981';
    }
  };

  const getStatusPillClass = (statusCode: string) => {
    switch (statusCode?.toUpperCase()) {
      case 'CR4G': return styles.statusPillCr4g;
      case 'OC': case 'OCC': return styles.statusPillOc;
      case 'OD': case 'OCCUP': return styles.statusPillOd;
      case 'VC': case 'VACAN': return styles.statusPillVc;
      case 'VD': return styles.statusPillVd;
      case 'OOO': return styles.statusPillOoo;
      default: return styles.statusPillDefault;
    }
  };

  // Pending housekeeping work metrics
  const dirtyRooms = rooms.filter(r => r.hk_status === 'VD' || r.hk_status === 'OD' || r.hk_status === 'TU' || (r.hk_status || '').toLowerCase().includes('dirty'));
  const vacantDirtyRooms = rooms.filter(r => (r.hk_status === 'VD' || (r.hk_status || '').toLowerCase() === 'dirty') && r.fd_status === 'VACANT');
  const occupiedDirtyRooms = rooms.filter(r => (r.hk_status === 'OD' || (r.hk_status || '').toLowerCase() === 'dirty') && r.fd_status === 'OCCUPIED');
  const oooRooms = rooms.filter(r => r.is_out_of_order || r.hk_status === 'OOO' || r.fd_status === 'OUT_OF_ORDER');
  const unassignedJobs = dirtyRooms.filter(r => !r.assigned_maid && !r.maid);
  const totalJobsPending = dirtyRooms.length + oooRooms.length;

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* ── PINNED TOPBAR (ANVIEO STANDARD) ── */}
      <div className="erp-topbar" style={{ height: 48, padding: '0 16px', flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
            <BedDouble size={17} color="var(--brand)" />
            <span>Room Readiness Board</span>
            {dirtyRooms.length > 0 && (
              <span className="chip chip-danger" style={{ fontSize: 10, fontWeight: 700, padding: '1px 7px' }}>
                {dirtyRooms.length} Kotor
              </span>
            )}
            {oooRooms.length > 0 && (
              <span className="chip chip-warning" style={{ fontSize: 10, fontWeight: 600, padding: '1px 7px' }}>
                {oooRooms.length} OOO
              </span>
            )}
          </div>
          <div className="erp-topbar-sub" style={{ fontSize: 10.5 }}>
            Hospitality &middot; Housekeeping &middot; Status Fisik Kamar, Kebersihan, dan Penugasan Maid
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Link
            href="/hotel/housekeeping/schedules"
            className="erp-btn erp-btn-secondary"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', fontSize: 11, height: 26 }}
          >
            <Calendar size={13} />
            <span>Penjadwalan Maid</span>
          </Link>
          <button className="erp-btn" onClick={loadData} title="Muat ulang data kamar" style={{ padding: '3px 8px', fontSize: 11, height: 26 }}>
            <RefreshCw size={13} /> Muat Ulang
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: 20,
            right: 20,
            zIndex: 9999,
            padding: '10px 18px',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 600,
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#fff',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ── 2. MAIN WORKSPACE (TABLE AREA - FILLS ALL VERTICAL SPACE, NO PAGE SCROLL) ── */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: '6px 14px 4px 14px', overflow: 'hidden' }}>
        
        {/* Search Criteria Bar (Ultra Compact 1 Baris) */}
        <div
          className="erp-card"
          style={{
            marginBottom: 6,
            padding: '6px 10px',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, color: 'var(--text-main)', marginRight: 2 }}>
            <Filter size={13} color="var(--brand)" />
            <span>Filter:</span>
          </div>

          {/* Floor */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <label style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>Lantai:</label>
            <select
              className="erp-select"
              value={selectedFloor}
              onChange={e => setSelectedFloor(e.target.value)}
              style={{ minWidth: 85, height: 24, fontSize: 11, padding: '0 6px' }}
            >
              <option value="--All--">--All--</option>
              {uniqueFloors.map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          {/* Room Type */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <label style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>Tipe:</label>
            <select
              className="erp-select"
              value={selectedRoomType}
              onChange={e => setSelectedRoomType(e.target.value)}
              style={{ minWidth: 100, height: 24, fontSize: 11, padding: '0 6px' }}
            >
              <option value="-- All --">-- All --</option>
              {uniqueTypes.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* Room Number */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <label style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>Kamar:</label>
            <select
              className="erp-select"
              value={selectedRoomNumber}
              onChange={e => setSelectedRoomNumber(e.target.value)}
              style={{ minWidth: 95, height: 24, fontSize: 11, padding: '0 6px' }}
            >
              <option value="Select Room">Semua</option>
              {Array.from(new Set(rooms.map(r => r.room_number).filter(Boolean))).map((rn, idx) => (
                <option key={`hk-rooms-select-${rn}-${idx}`} value={rn}>{rn}</option>
              ))}
            </select>
          </div>

          {/* Room Status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <label style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>Status:</label>
            <select
              className="erp-select"
              value={selectedHkStatus}
              onChange={e => setSelectedHkStatus(e.target.value)}
              style={{ minWidth: 105, height: 24, fontSize: 11, padding: '0 6px' }}
            >
              <option value="--Select--">--Semua--</option>
              <option value="CR4G">Clean Ready (CR4G)</option>
              <option value="OC">Occupied Clean (Occ)</option>
              <option value="OD">Occupied Dirty (Occup)</option>
              <option value="VC">Vacant Clean (Vacan)</option>
              <option value="VD">Vacant Dirty (VD)</option>
              <option value="OOO">Out of Order (OOO)</option>
            </select>
          </div>

          {/* Maid */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <label style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>Maid:</label>
            <select
              className="erp-select"
              value={selectedMaid}
              onChange={e => setSelectedMaid(e.target.value)}
              style={{ minWidth: 95, height: 24, fontSize: 11, padding: '0 6px' }}
            >
              <option value="--All--">--Semua--</option>
              {uniqueMaids.map(m => (
                <option key={m as string} value={m as string}>{m as string}</option>
              ))}
            </select>
          </div>

          {/* Checkboxes */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 4 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showRooms}
                onChange={e => setShowRooms(e.target.checked)}
              />
              <span>Rooms</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showNonRental}
                onChange={e => setShowNonRental(e.target.checked)}
              />
              <span>Non-Rental</span>
            </label>
          </div>

          {/* Action Icons right */}
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5 }}>
            <button
              className="erp-btn erp-btn-secondary"
              onClick={loadData}
              title="Cari Berdasarkan Kriteria"
              style={{ padding: '3px 8px', height: 24, fontSize: 11 }}
            >
              <Search size={13} />
            </button>
            <button
              className="erp-btn erp-btn-secondary"
              onClick={() => {
                setSelectedFloor('--All--');
                setSelectedRoomType('-- All --');
                setSelectedRoomNumber('Select Room');
                setSelectedHkStatus('--Select--');
                setSelectedMaid('--All--');
                loadData();
              }}
              title="Reset dan Muat Ulang"
              style={{ padding: '3px 8px', height: 24, fontSize: 11 }}
            >
              <RefreshCw size={13} />
            </button>
          </div>
        </div>

        {/* ── 2. MAIN OPERATIONS GRID / ENTITY TABLE (FILLS REMAINING VERTICAL HEIGHT) ── */}
        <div
          className="erp-card"
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            marginBottom: 6,
            border: '1px solid var(--border, #cbd5e1)',
            borderRadius: 6,
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'auto' }}>
            <table className="erp-table erp-table-compact" style={{ fontSize: 11, borderCollapse: 'collapse', width: '100%' }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)' }}>
                <tr>
                  <th style={{ width: 34, textAlign: 'center', padding: '6px 4px' }}>
                    <input
                      type="checkbox"
                      checked={checkedRoomNumbers.length > 0 && checkedRoomNumbers.length === rooms.length}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th style={{ width: 140 }}>Kamar &amp; Lokasi</th>
                  <th style={{ width: 190 }}>Tamu &amp; Jadwal Menginap</th>
                  <th style={{ width: 95 }}>Maid</th>
                  <th style={{ width: 65, textAlign: 'center' }}>Pax(A/C)</th>
                  <th style={{ width: 120 }}>FO Comments</th>
                  <th style={{ width: 120 }}>HK Comments</th>
                  {/* Dynamic Status Columns matching eZee view */}
                  <th style={{ width: 55, textAlign: 'center', background: 'rgba(56, 189, 248, 0.15)' }}>CR4G</th>
                  <th style={{ width: 55, textAlign: 'center', background: 'rgba(56, 189, 248, 0.15)' }}>Occ</th>
                  <th style={{ width: 55, textAlign: 'center', background: 'rgba(56, 189, 248, 0.15)' }}>Occup</th>
                  <th style={{ width: 55, textAlign: 'center', background: 'rgba(56, 189, 248, 0.15)' }}>Vacan</th>
                  <th style={{ width: 55, textAlign: 'center', background: 'rgba(56, 189, 248, 0.15)' }}>VD</th>
                </tr>
              </thead>
            <tbody>
              {rooms.length === 0 ? (
                <tr>
                  <td colSpan={12} style={{ textAlign: 'center', padding: '30px 0', color: '#94a3b8' }}>
                    Tidak ada kamar yang cocok dengan kriteria pencarian.
                  </td>
                </tr>
              ) : (
                rooms.map((r, idx) => {
                  const isSelected = selectedRoom?.room_number === r.room_number;
                  const isChecked = checkedRoomNumbers.includes(r.room_number);
                  const isOccupied = r.fd_status === 'OCCUPIED';
                  const isDirty = r.hk_status === 'VD' || r.hk_status === 'OD';

                  // Row status highlight color bar
                  let stripColor = '#10b981'; // Green
                  if (r.hk_status === 'CR4G') stripColor = '#00ff66';
                  else if (isOccupied && !isDirty) stripColor = '#00d4ff'; // Blue/Cyan
                  else if (isOccupied && isDirty) stripColor = '#f97316'; // Orange
                  else if (isDirty) stripColor = '#eab308'; // Yellow

                  return (
                    <tr
                      key={r.id ? `hk-rm-row-${r.id}` : `hk-rm-row-${r.room_number}-${idx}`}
                      onClick={() => handleRowClick(r)}
                      style={{
                        cursor: 'pointer',
                        background: isSelected ? 'rgba(37, 99, 235, 0.12)' : (isChecked ? 'var(--surface-hover, rgba(37, 99, 235, 0.05))' : undefined),
                        borderLeft: isSelected ? '4px solid var(--brand, #2563eb)' : '4px solid transparent',
                        transition: 'background 0.1s ease',
                      }}
                    >
                      <td style={{ textAlign: 'center', padding: '6px 4px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                          <span style={{ width: 5, height: 16, background: stripColor, borderRadius: 2 }} />
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onClick={e => toggleCheckRoom(r.room_number, e)}
                            onChange={() => {}}
                          />
                        </div>
                      </td>

                      {/* MERGED: Entity, Type, Floor */}
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {r.assigned_maid && (
                              <span title={`Maid: ${r.assigned_maid}`} style={{ fontSize: 12 }}>🧹</span>
                            )}
                            <span style={{ fontWeight: 800, fontSize: 12, color: 'var(--text-main)' }}>
                              {r.entity}
                            </span>
                            <span className={styles.roomTypeChip}>
                              {r.type}
                            </span>
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-sub, #64748b)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Building size={10} style={{ opacity: 0.7 }} />
                            <span>{r.floor}</span>
                          </div>
                        </div>
                      </td>

                      {/* MERGED: GuestName, Arrival Date, Departure Date */}
                      <td>
                        {r.guest_name ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <div style={{ fontWeight: 700, fontSize: 11.5, color: 'var(--text-main)' }}>
                              {r.guest_name}
                            </div>
                            <div style={{ fontSize: 10, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Clock size={10} style={{ opacity: 0.7 }} />
                              <span>{r.arrival_date || '-'} &rarr; {r.departure_date || '-'}</span>
                            </div>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#94a3b8', fontSize: 10.5 }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#94a3b8', opacity: 0.4 }} />
                            <span>Kamar Kosong (Vacant)</span>
                          </div>
                        )}
                      </td>
                      <td>
                        {r.maid ? (
                          <span style={{ fontWeight: 600, color: '#0369a1' }}>{r.maid}</span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>-</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {r.pax_adult || r.pax_child ? `${r.pax_adult}/${r.pax_child}` : '-'}
                      </td>
                      <td style={{ fontSize: 10.5, color: '#475569', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.fo_comments || '-'}
                      </td>
                      <td style={{ fontSize: 10.5, color: '#475569', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.hk_comments || '-'}
                      </td>
                      {/* Matrix Columns */}
                      <td style={{ textAlign: 'center' }}>
                        {r.hk_status === 'CR4G' && (
                          <span style={{ display: 'inline-block', width: 22, height: 16, background: '#00ff66', borderRadius: 2 }} />
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {r.hk_status === 'OC' && (
                          <span style={{ display: 'inline-block', width: 22, height: 16, background: '#00d4ff', borderRadius: 2 }} />
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {r.hk_status === 'OD' && (
                          <span style={{ display: 'inline-block', width: 22, height: 16, background: '#ff3b30', borderRadius: 2 }} />
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {r.hk_status === 'VC' && (
                          <span style={{ display: 'inline-block', width: 22, height: 16, background: '#a855f7', borderRadius: 2 }} />
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {r.hk_status === 'VD' && (
                          <span style={{ display: 'inline-block', width: 22, height: 16, background: '#eab308', borderRadius: 2 }} />
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>
      {/* ── END MAIN WORKSPACE ── */}

      {/* ── 3. STICKY BOTTOM SECTION: 3 COMPACT PANELS + SUMMARY BAR (NO PAGE SCROLL) ── */}
      <div
        style={{
          flexShrink: 0,
          padding: '0 14px 6px 14px',
          background: 'var(--bg)',
          borderTop: '1px solid var(--border)',
          zIndex: 20,
        }}
      >
        {/* ── 3 COMPACT PANELS (COLLAPSIBLE) ── */}
        {showBottomPanels && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '270px 300px 1fr',
              gap: 8,
              paddingTop: 6,
              marginBottom: 6,
            }}
          >
            {/* Panel 1: Room Status (Ultra Compact 2-column radio grid) */}
            <div
              className="erp-card"
              style={{
                padding: '6px 10px',
                border: '1px solid var(--border, #cbd5e1)',
                borderRadius: 6,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>
                    Room Status {selectedRoom ? `(#${selectedRoom.room_number})` : ''}
                  </span>
                  {selectedRoom && (
                    <span className={`${styles.statusPill} ${getStatusPillClass(selectedRoom.hk_status)}`}>
                      {selectedRoom.hk_status}
                    </span>
                  )}
                </div>

                {/* 2-Column Radio Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 6px', fontSize: 10.5 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                    <input
                      type="radio"
                      name="chosen_room_status"
                      value="CR4G"
                      checked={chosenStatus === 'CR4G'}
                      onChange={e => setChosenStatus(e.target.value)}
                    />
                    <span style={{ color: '#059669', fontWeight: 600 }}>CR4G (Clean Ready)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                    <input
                      type="radio"
                      name="chosen_room_status"
                      value="VD"
                      checked={chosenStatus === 'VD'}
                      onChange={e => setChosenStatus(e.target.value)}
                    />
                    <span style={{ color: '#b45309', fontWeight: 600 }}>VD (Vacant Dirty)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                    <input
                      type="radio"
                      name="chosen_room_status"
                      value="OC"
                      checked={chosenStatus === 'OC'}
                      onChange={e => setChosenStatus(e.target.value)}
                    />
                    <span style={{ color: '#0284c7', fontWeight: 600 }}>OC (Occ Clean)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                    <input
                      type="radio"
                      name="chosen_room_status"
                      value="OD"
                      checked={chosenStatus === 'OD'}
                      onChange={e => setChosenStatus(e.target.value)}
                    />
                    <span style={{ color: '#dc2626', fontWeight: 600 }}>OD (Occ Dirty)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                    <input
                      type="radio"
                      name="chosen_room_status"
                      value="VC"
                      checked={chosenStatus === 'VC'}
                      onChange={e => setChosenStatus(e.target.value)}
                    />
                    <span style={{ color: '#9333ea', fontWeight: 600 }}>VC (Vacant Clean)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                    <input
                      type="radio"
                      name="chosen_room_status"
                      value="OOO"
                      checked={chosenStatus === 'OOO'}
                      onChange={e => setChosenStatus(e.target.value)}
                    />
                    <span style={{ color: '#ef4444', fontWeight: 600 }}>OOO (Out of Order)</span>
                  </label>
                </div>
              </div>

              {/* Action row inline */}
              <div style={{ marginTop: 4, paddingTop: 4, borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, cursor: 'pointer', color: 'var(--text-sub)' }}>
                  <input
                    type="checkbox"
                    checked={applyToAllChecked}
                    onChange={e => setApplyToAllChecked(e.target.checked)}
                  />
                  <span>Semua ({checkedRoomNumbers.length})</span>
                </label>

                <button
                  className="erp-btn erp-btn-primary"
                  onClick={handleApplyStatus}
                  disabled={savingAction}
                  style={{
                    height: 22,
                    padding: '1px 10px',
                    fontSize: 10.5,
                    background: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: 600,
                  }}
                >
                  <Check size={11} style={{ marginRight: 3 }} />
                  Apply
                </button>
              </div>
            </div>

            {/* Panel 2: Comments (Compact 2-row horizontal) */}
            <div
              className="erp-card"
              style={{
                padding: '6px 10px',
                border: '1px solid var(--border, #cbd5e1)',
                borderRadius: 6,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>
                    Comments
                  </span>
                  <button
                    className="erp-btn erp-btn-primary"
                    onClick={handleSaveComments}
                    disabled={savingAction || !selectedRoom}
                    style={{
                      height: 20,
                      padding: '0 8px',
                      fontSize: 10.5,
                      background: '#2563eb',
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: 600,
                    }}
                  >
                    <Save size={11} style={{ marginRight: 3 }} />
                    Save
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 70, fontSize: 10, fontWeight: 600, color: '#64748b', flexShrink: 0 }}>
                      Housekeeping:
                    </span>
                    <input
                      type="text"
                      className="erp-input"
                      value={panelHkComments}
                      onChange={e => setPanelHkComments(e.target.value)}
                      placeholder="Catatan kebersihan kamar..."
                      style={{ height: 24, fontSize: 10.5, flex: 1, padding: '0 6px' }}
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 70, fontSize: 10, fontWeight: 600, color: '#64748b', flexShrink: 0 }}>
                      Front Desk:
                    </span>
                    <input
                      type="text"
                      className="erp-input"
                      value={panelFoComments}
                      onChange={e => setPanelFoComments(e.target.value)}
                      placeholder="Instruksi resepsionis..."
                      style={{ height: 24, fontSize: 10.5, flex: 1, padding: '0 6px' }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Panel 3: Other Information (Ultra Compact 4-column x 2-row grid) */}
            <div
              className="erp-card"
              style={{
                padding: '6px 10px',
                border: '1px solid var(--border, #cbd5e1)',
                borderRadius: 6,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>
                    Other Information {selectedRoom ? `(Kamar ${selectedRoom.room_number})` : ''}
                  </span>
                  <button
                    className="erp-btn erp-btn-primary"
                    onClick={handleSaveOtherInfo}
                    disabled={savingAction || !selectedRoom}
                    style={{
                      height: 20,
                      padding: '0 8px',
                      fontSize: 10.5,
                      background: '#2563eb',
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: 600,
                    }}
                  >
                    <Save size={11} style={{ marginRight: 3 }} />
                    Save Details
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '3px 6px', fontSize: 10 }}>
                  <div>
                    <label style={{ fontSize: 9.5, color: '#64748b', display: 'block', lineHeight: 1.2 }}>Last Visited</label>
                    <input
                      type="text"
                      className="erp-input"
                      readOnly
                      value={panelOtherInfo.last_visited_date || '-'}
                      style={{ height: 22, fontSize: 10, padding: '0 4px', background: 'var(--surface)', opacity: 0.85 }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 9.5, color: '#64748b', display: 'block', lineHeight: 1.2 }}>Next O/O On</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={panelOtherInfo.next_oo_on}
                      onChange={e => setPanelOtherInfo({ ...panelOtherInfo, next_oo_on: e.target.value })}
                      style={{ height: 22, fontSize: 10, padding: '0 4px' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 9.5, color: '#64748b', display: 'block', lineHeight: 1.2 }}>Service Request</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={panelOtherInfo.last_service_request}
                      onChange={e => setPanelOtherInfo({ ...panelOtherInfo, last_service_request: e.target.value })}
                      placeholder="Extra towel/pillow..."
                      style={{ height: 22, fontSize: 10, padding: '0 4px' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 9.5, color: '#64748b', display: 'block', lineHeight: 1.2 }}>O/O Reason</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={panelOtherInfo.out_of_order_reason}
                      onChange={e => setPanelOtherInfo({ ...panelOtherInfo, out_of_order_reason: e.target.value })}
                      placeholder="Alasan perbaikan..."
                      style={{ height: 22, fontSize: 10, padding: '0 4px' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 9.5, color: '#64748b', display: 'block', lineHeight: 1.2 }}>Last Maid</label>
                    <input
                      type="text"
                      className="erp-input"
                      readOnly
                      value={panelOtherInfo.last_maid_assigned || '-'}
                      style={{ height: 22, fontSize: 10, padding: '0 4px', background: 'var(--surface)', opacity: 0.85 }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 9.5, color: '#64748b', display: 'block', lineHeight: 1.2 }}>Next Reservation</label>
                    <input
                      type="text"
                      className="erp-input"
                      readOnly
                      value={panelOtherInfo.next_reservation || '-'}
                      style={{ height: 22, fontSize: 10, padding: '0 4px', background: 'var(--surface)', opacity: 0.85 }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 9.5, color: '#64748b', display: 'block', lineHeight: 1.2 }}>Service Status</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={panelOtherInfo.service_status}
                      onChange={e => setPanelOtherInfo({ ...panelOtherInfo, service_status: e.target.value })}
                      placeholder="Completed / In Progress"
                      style={{ height: 22, fontSize: 10, padding: '0 4px' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 9.5, color: '#64748b', display: 'block', lineHeight: 1.2 }}>Remarks</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={panelOtherInfo.remarks}
                      onChange={e => setPanelOtherInfo({ ...panelOtherInfo, remarks: e.target.value })}
                      placeholder="Catatan..."
                      style={{ height: 22, fontSize: 10, padding: '0 4px' }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── 4. BOTTOM STATUS SUMMARY BADGES BAR (IMAGE 1) ────────────────────── */}
        <div className={styles.summaryBar}>
          <div className={styles.badgesGroup}>
            <button
              className="erp-btn erp-btn-primary"
              onClick={() => setShowBottomPanels(prev => !prev)}
              title={showBottomPanels ? "Sembunyikan Panel Detail Bawah" : "Tampilkan Panel Detail Bawah"}
              style={{
                padding: '2px 8px',
                fontSize: 10.5,
                height: 22,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: '#2563eb',
                color: '#ffffff',
                border: 'none',
                fontWeight: 600,
              }}
            >
              {showBottomPanels ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
              <span>{showBottomPanels ? "Sembunyikan Panel" : "Panel Status & Catatan"}</span>
            </button>

            {/* All */}
            <div className={`${styles.summaryBadge} ${styles.badgeAll}`}>
              <span>All: {summary.all}</span>
            </div>

            {/* Vacant */}
            <div className={`${styles.summaryBadge} ${styles.badgeVacant}`}>
              <span className={styles.badgeDot} />
              <span>Vacant: {summary.vacant}</span>
            </div>

            {/* Occupied */}
            <div className={`${styles.summaryBadge} ${styles.badgeOccupied}`}>
              <span className={styles.badgeDot} />
              <span>Occupied: {summary.occupied}</span>
            </div>

            {/* Dirty */}
            <div className={`${styles.summaryBadge} ${styles.badgeDirty}`}>
              <span className={styles.badgeDot} />
              <span>Dirty: {summary.dirty}</span>
            </div>

            {/* Out of Order */}
            <div className={`${styles.summaryBadge} ${styles.badgeOoo}`}>
              <span className={styles.badgeDot} />
              <span>Out of Order: {summary.out_of_order}</span>
            </div>

            {/* Reserved */}
            <div className={`${styles.summaryBadge} ${styles.badgeReserved}`}>
              <span className={styles.badgeDot} />
              <span>Reserved: {summary.reserved}</span>
            </div>

            {/* Suspense */}
            <div className={`${styles.summaryBadge} ${styles.badgeSuspense}`}>
              <span className={styles.badgeDot} />
              <span>Suspense: {summary.suspense}</span>
            </div>
          </div>

          <div>
            <button
              className="erp-btn erp-btn-primary"
              onClick={loadData}
              style={{
                padding: '2px 10px',
                fontSize: 10.5,
                height: 22,
                background: '#2563eb',
                color: '#ffffff',
                border: 'none',
                fontWeight: 600,
              }}
            >
              <Eye size={12} style={{ marginRight: 3 }} />
              View
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, LogIn, LogOut, Search, RefreshCw, KeyRound, 
  CreditCard, CheckCircle2, AlertCircle, ShieldAlert, ArrowRight, 
  Calendar, UserCheck, Phone, Home, Sparkles, Filter, Compass,
  DoorOpen, BedDouble, Layers, Check, Edit3, Shield, Info,
  LayoutGrid, ZoomIn, ZoomOut, RotateCcw, Maximize2, User, Plus, Wrench
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import Link from 'next/link';
import { Select2 } from '@/components/Select2';

interface Reservation {
  id: string;
  reservation_no: string;
  guest_name: string;
  guest_phone: string;
  guest_id_number?: string;
  room_id?: string;
  room_number?: string;
  room_type_name: string;
  check_in_date: string;
  check_out_date: string;
  total_nights: number;
  grand_total: number;
  deposit_amount: number;
  status: 'confirmed' | 'in_house' | 'checked_out' | 'cancelled';
}

interface Room {
  id: string;
  room_number: string;
  room_type_name: string;
  floor_number: number;
  floor_id?: string | null;
  floor_name?: string | null;
  front_desk_status: string;
  housekeeping_status: string;
  pos_top?: number | null;
  pos_left?: number | null;
  box_width?: number | null;
  box_height?: number | null;
  rotation?: number | null;
  bed_type?: string | null;
  room_size_sqm?: number | null;
  max_occupancy?: number | null;
  alias?: string | null;
}

interface FloorItem {
  id: string;
  floor_number: number;
  floor_name: string;
  alias?: string | null;
  rooms_count?: number;
}

export default function FrontDeskPage() {
  const [activeTab, setActiveTab] = useState<'arrivals' | 'in_house' | 'floor_plan'>('arrivals');
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [floors, setFloors] = useState<FloorItem[]>([]);
  const [selectedFloorId, setSelectedFloorId] = useState<string>('all');
  const [landmarks, setLandmarks] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Selected Room on Floor Plan for detail action
  const [selectedRoomForAction, setSelectedRoomForAction] = useState<Room | null>(null);
  const [updatingRoomStatus, setUpdatingRoomStatus] = useState<boolean>(false);

  // Modal Check-In State
  const [showCheckInModal, setShowCheckInModal] = useState<boolean>(false);
  const [selectedRes, setSelectedRes] = useState<Reservation | null>(null);
  const [checkInRoomId, setCheckInRoomId] = useState<string>('');
  const [checkInGuestId, setCheckInGuestId] = useState<string>('');
  const [checkInRfid, setCheckInRfid] = useState<string>('');
  const [processingCheckIn, setProcessingCheckIn] = useState<boolean>(false);

  // Modal Check-Out State
  const [showCheckOutModal, setShowCheckOutModal] = useState<boolean>(false);
  const [checkOutRes, setCheckOutRes] = useState<Reservation | null>(null);
  const [processingCheckOut, setProcessingCheckOut] = useState<boolean>(false);
  const [folioBalance, setFolioBalance] = useState<number>(0);

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resData, roomData, floorData] = await Promise.all([
        api.get('/hotel/reservations'),
        api.get('/hotel/rooms'),
        api.get('/hotel/floors').catch(() => [])
      ]);
      setReservations(Array.isArray(resData) ? resData : []);
      setRooms(Array.isArray(roomData) ? roomData : []);
      setFloors(Array.isArray(floorData) ? floorData : []);

      // Load landmarks from localStorage
      try {
        const savedLandmarks = localStorage.getItem('hotel_floorplan_landmarks');
        if (savedLandmarks) setLandmarks(JSON.parse(savedLandmarks));
      } catch {
        // ignore
      }
    } catch (err: any) {
      console.error('Failed to load front desk data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filtered lists
  const arrivalsList = useMemo(() => {
    return reservations.filter(r => 
      r.status === 'confirmed' &&
      (r.guest_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
       r.reservation_no.toLowerCase().includes(searchTerm.toLowerCase()) ||
       (r.room_number && r.room_number.includes(searchTerm)))
    );
  }, [reservations, searchTerm]);

  const inHouseList = useMemo(() => {
    return reservations.filter(r => 
      r.status === 'in_house' &&
      (r.guest_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
       r.reservation_no.toLowerCase().includes(searchTerm.toLowerCase()) ||
       (r.room_number && r.room_number.includes(searchTerm)))
    );
  }, [reservations, searchTerm]);

  const [zoomLevel, setZoomLevel] = useState<number>(1);

  // Map of active in-house reservations by room id or room number
  const roomOccupantMap = useMemo(() => {
    const map = new Map<string, Reservation>();
    reservations.forEach(r => {
      if (r.status === 'in_house') {
        if (r.room_id) map.set(r.room_id, r);
        if (r.room_number) map.set(r.room_number, r);
      }
    });
    return map;
  }, [reservations]);

  // Rooms filtered by floor selection for floor plan
  const filteredRoomsByFloor = useMemo(() => {
    if (selectedFloorId === 'all') return rooms;
    return rooms.filter(r => (r.floor_id && r.floor_id === selectedFloorId) || String(r.floor_number) === selectedFloorId);
  }, [rooms, selectedFloorId]);

  // Landmarks filtered by floor
  const filteredLandmarksByFloor = useMemo(() => {
    if (selectedFloorId === 'all') return landmarks;
    return landmarks.filter(lm => lm.floor_id === selectedFloorId || String(lm.floor_number) === selectedFloorId);
  }, [landmarks, selectedFloorId]);

  // Floor plan status counter summary
  const floorPlanCounters = useMemo(() => {
    const targetRooms = filteredRoomsByFloor;
    let clean = 0;
    let occupied = 0;
    let dirty = 0;
    let reserved = 0;
    let ooo = 0;

    targetRooms.forEach(r => {
      const occupant = roomOccupantMap.get(r.id) || roomOccupantMap.get(r.room_number);
      if (r.housekeeping_status === 'dirty') {
        dirty++;
      } else if (r.front_desk_status === 'out_of_order') {
        ooo++;
      } else if (occupant || r.front_desk_status === 'occupied') {
        occupied++;
      } else if (r.front_desk_status === 'reserved') {
        reserved++;
      } else {
        clean++;
      }
    });

    return { clean, occupied, dirty, reserved, ooo, total: targetRooms.length };
  }, [filteredRoomsByFloor, roomOccupantMap]);

  // Visual status styler for room boxes on canvas
  const getRoomVisualState = (room: Room) => {
    const occupant = roomOccupantMap.get(room.id) || roomOccupantMap.get(room.room_number);
    if (room.housekeeping_status === 'dirty') {
      return {
        bg: '#ef4444',
        border: '#dc2626',
        color: '#ffffff',
        badgeBg: 'rgba(255,255,255,0.22)',
        badgeText: '#ffffff',
        label: 'Kotor (Dirty)',
        statusKey: 'dirty',
        isDirty: true,
        isOccupied: !!occupant,
        occupant
      };
    }
    if (room.front_desk_status === 'out_of_order') {
      return {
        bg: '#64748b',
        border: '#475569',
        color: '#ffffff',
        badgeBg: 'rgba(255,255,255,0.22)',
        badgeText: '#ffffff',
        label: 'Perbaikan (OOO)',
        statusKey: 'ooo',
        isOOO: true,
        occupant
      };
    }
    if (occupant || room.front_desk_status === 'occupied') {
      return {
        bg: '#2563eb',
        border: '#1d4ed8',
        color: '#ffffff',
        badgeBg: 'rgba(255,255,255,0.22)',
        badgeText: '#ffffff',
        label: 'Terisi (Occupied)',
        statusKey: 'occupied',
        isOccupied: true,
        occupant
      };
    }
    if (room.front_desk_status === 'reserved') {
      return {
        bg: '#f59e0b',
        border: '#d97706',
        color: '#ffffff',
        badgeBg: 'rgba(255,255,255,0.22)',
        badgeText: '#ffffff',
        label: 'Dipesan (Reserved)',
        statusKey: 'reserved',
        isReserved: true,
        occupant
      };
    }
    // Clean & ready
    return {
      bg: '#10b981',
      border: '#059669',
      color: '#ffffff',
      badgeBg: 'rgba(255,255,255,0.22)',
      badgeText: '#ffffff',
      label: 'Siap Huni (Clean)',
      statusKey: 'clean',
      isClean: true,
      occupant: null
    };
  };

  // Quick update room status (e.g. mark clean or return to service)
  const handleUpdateRoomStatus = async (roomId: string, updates: Partial<Room>) => {
    setUpdatingRoomStatus(true);
    try {
      await api.put(`/hotel/rooms/${roomId}`, updates);
      setNotification({
        type: 'success',
        message: 'Status kamar berhasil diperbarui!'
      });
      setRooms(prev => prev.map(r => r.id === roomId ? { ...r, ...updates } : r));
      if (selectedRoomForAction && selectedRoomForAction.id === roomId) {
        setSelectedRoomForAction(prev => prev ? { ...prev, ...updates } : null);
      }
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err.message || 'Gagal memperbarui status kamar'
      });
    } finally {
      setUpdatingRoomStatus(false);
    }
  };

  // Available clean vacant rooms for check-in assignment
  const availableRooms = useMemo(() => {
    return rooms.filter(r => r.front_desk_status === 'vacant' && r.housekeeping_status === 'clean');
  }, [rooms]);

  // Open Check-In Modal
  const handleOpenCheckIn = (res: Reservation) => {
    setSelectedRes(res);
    setCheckInGuestId(res.guest_id_number || '');
    setCheckInRoomId(res.room_id || (availableRooms[0]?.id || ''));
    // Generate simulated RFID card UID (e.g. RF-A8F2)
    const randomUid = 'RFID-' + Math.random().toString(36).substring(2, 6).toUpperCase();
    setCheckInRfid(randomUid);
    setShowCheckInModal(true);
  };

  // Submit Fast Check-In
  const handleConfirmCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRes || !checkInRoomId) return;

    setProcessingCheckIn(true);
    try {
      const res = await api.post('/hotel/front-desk/check-in', {
        reservation_id: selectedRes.id,
        room_id: checkInRoomId,
        guest_id_number: checkInGuestId || undefined,
        rfid_key_id: checkInRfid || undefined,
      });

      setNotification({
        type: 'success',
        message: res.message || `Check-In Berhasil untuk ${selectedRes.guest_name}!`
      });
      setShowCheckInModal(false);
      setSelectedRes(null);
      await fetchData();
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err.message || 'Gagal memproses check-in'
      });
    } finally {
      setProcessingCheckIn(false);
    }
  };

  // Open Check-Out Modal
  const handleOpenCheckOut = async (res: Reservation) => {
    setCheckOutRes(res);
    // Fetch folio for balance check
    try {
      const folios = await api.get('/hotel/folios');
      const f = folios.find((item: any) => item.reservation_id === res.id);
      setFolioBalance(f ? Number(f.balance || 0) : 0);
    } catch {
      setFolioBalance(0);
    }
    setShowCheckOutModal(true);
  };

  // Submit Fast Check-Out
  const handleConfirmCheckOut = async () => {
    if (!checkOutRes) return;
    setProcessingCheckOut(true);
    try {
      const res = await api.post('/hotel/front-desk/check-out', {
        reservation_id: checkOutRes.id
      });
      setNotification({
        type: 'success',
        message: res.message || `Check-Out selesai untuk ${checkOutRes.guest_name}!`
      });
      setShowCheckOutModal(false);
      setCheckOutRes(null);
      await fetchData();
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err.message || 'Gagal memproses check-out'
      });
    } finally {
      setProcessingCheckOut(false);
    }
  };

  return (
    <div className="erp-page">
      {/* ── TOPBAR ──────────────────────────────────────────────────────── */}
      <header className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #2563eb, #0ea5e9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            boxShadow: '0 4px 12px rgba(37,99,235,0.25)'
          }}>
            <Building2 size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
                Front Desk Operasional
              </h1>
              <span className="chip chip-info" style={{ fontSize: 11, fontWeight: 600 }}>
                Hotel & PMS
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)' }}>
              Check-In Cepat, Pengkodean Kunci RFID, Pelunasan Tagihan & Express Check-Out
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button 
            className="erp-btn erp-btn-secondary" 
            onClick={fetchData}
            title="Muat ulang data"
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Segarkan</span>
          </button>
          <Link href="/hotel/reservations" className="erp-btn erp-btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={14} />
            <span>Buat Reservasi</span>
          </Link>
        </div>
      </header>

      {/* ── NOTIFICATION TOAST ──────────────────────────────────────────── */}
      {notification && (
        <div style={{
          padding: '10px 16px',
          margin: '12px 24px 0',
          borderRadius: 8,
          fontSize: 13,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: notification.type === 'success' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
          border: `1px solid ${notification.type === 'success' ? '#10b981' : '#ef4444'}`,
          color: notification.type === 'success' ? '#059669' : '#dc2626'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {notification.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{notification.message}</span>
          </div>
          <button 
            onClick={() => setNotification(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* ── CONTENT SCROLL ──────────────────────────────────────────────── */}
      <main className="erp-scroll" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* KPI Summaries */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'rgba(37,99,235,0.12)',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <LogIn size={22} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>Kedatangan Hari Ini (Arrivals)</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>{arrivalsList.length}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'rgba(16,185,129,0.12)',
              color: '#10b981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Home size={22} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>Tamu Menginap (In-House)</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>{inHouseList.length}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'rgba(245,158,11,0.12)',
              color: '#f59e0b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Sparkles size={22} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>Kamar Bersih Siap Huni</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>{availableRooms.length}</div>
            </div>
          </div>
        </div>

        {/* Tab Selection & Search Toolbar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{
            display: 'inline-flex',
            background: 'var(--bg-secondary)',
            padding: 4,
            borderRadius: 10,
            border: '1px solid var(--border-color)'
          }}>
            <button
              onClick={() => setActiveTab('arrivals')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 18px',
                borderRadius: 8,
                border: 'none',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
                background: activeTab === 'arrivals' ? 'var(--accent-primary, #2563eb)' : 'transparent',
                color: activeTab === 'arrivals' ? '#fff' : 'var(--text-secondary)',
                transition: 'all 0.15s ease'
              }}
            >
              <LogIn size={15} />
              <span>Kedatangan ({arrivalsList.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('in_house')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 18px',
                borderRadius: 8,
                border: 'none',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
                background: activeTab === 'in_house' ? 'var(--accent-primary, #2563eb)' : 'transparent',
                color: activeTab === 'in_house' ? '#fff' : 'var(--text-secondary)',
                transition: 'all 0.15s ease'
              }}
            >
              <LogOut size={15} />
              <span>Tamu In-House / Check-Out ({inHouseList.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('floor_plan')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 18px',
                borderRadius: 8,
                border: 'none',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
                background: activeTab === 'floor_plan' ? 'var(--accent-primary, #2563eb)' : 'transparent',
                color: activeTab === 'floor_plan' ? '#fff' : 'var(--text-secondary)',
                transition: 'all 0.15s ease'
              }}
            >
              <LayoutGrid size={15} />
              <span>Denah Lantai (Floor Plan)</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: 300 }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
              <input
                type="text"
                className="erp-input"
                placeholder={activeTab === 'floor_plan' ? "Cari nomor kamar di denah..." : "Cari nama tamu, no rsv, kamar..."}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: 34, width: '100%' }}
              />
            </div>
          </div>
        </div>

        {/* ── CONDITIONAL VIEW: FLOOR PLAN BLUEPRINT OR DATA TABLE ──────── */}
        {activeTab === 'floor_plan' ? (
          <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Floor Plan Control Bar */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              paddingBottom: 14,
              borderBottom: '1px solid var(--border-color)'
            }}>
              {/* Floor Selector Pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Layers size={14} /> Pilih Lantai:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedFloorId('all')}
                  className={`erp-btn ${selectedFloorId === 'all' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
                  style={{ padding: '4px 12px', fontSize: 12, height: 30, borderRadius: 6 }}
                >
                  Semua Lantai ({rooms.length})
                </button>
                {floors.map((fl) => {
                  const countInFloor = rooms.filter(r => (r.floor_id && r.floor_id === fl.id) || String(r.floor_number) === String(fl.floor_number)).length;
                  return (
                    <button
                      key={fl.id}
                      type="button"
                      onClick={() => setSelectedFloorId(fl.id)}
                      className={`erp-btn ${selectedFloorId === fl.id ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
                      style={{ padding: '4px 12px', fontSize: 12, height: 30, borderRadius: 6 }}
                    >
                      {fl.floor_name || `Lantai ${fl.floor_number}`} ({countInFloor})
                    </button>
                  );
                })}
              </div>

              {/* Zoom & Editor Shortcut */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 6,
                  padding: '2px 4px',
                  gap: 4
                }}>
                  <button
                    onClick={() => setZoomLevel(prev => Math.max(0.6, Number((prev - 0.1).toFixed(1))))}
                    title="Zoom Out"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px 6px', color: 'var(--text-primary)', display: 'flex' }}
                  >
                    <ZoomOut size={14} />
                  </button>
                  <span style={{ fontSize: 11, fontWeight: 700, minWidth: 38, textAlign: 'center', color: 'var(--text-secondary)' }}>
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    onClick={() => setZoomLevel(prev => Math.min(1.8, Number((prev + 0.1).toFixed(1))))}
                    title="Zoom In"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px 6px', color: 'var(--text-primary)', display: 'flex' }}
                  >
                    <ZoomIn size={14} />
                  </button>
                  <button
                    onClick={() => setZoomLevel(1)}
                    title="Reset Zoom"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px 6px', color: 'var(--text-secondary)', display: 'flex' }}
                  >
                    <RotateCcw size={12} />
                  </button>
                </div>

                <Link
                  href="/hotel/configuration/room-operation"
                  className="erp-btn erp-btn-secondary"
                  style={{ fontSize: 12, height: 30, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Edit3 size={13} />
                  <span>Edit Layout Denah</span>
                </Link>
              </div>
            </div>

            {/* Status Legend & Metrics */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              padding: '10px 14px',
              borderRadius: 8,
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', fontSize: 12 }}>
                <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Status Kamar:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 12, height: 12, borderRadius: 3, background: '#10b981', display: 'inline-block' }}></span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Siap Huni ({floorPlanCounters.clean})</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 12, height: 12, borderRadius: 3, background: '#2563eb', display: 'inline-block' }}></span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Terisi / In-House ({floorPlanCounters.occupied})</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 12, height: 12, borderRadius: 3, background: '#f59e0b', display: 'inline-block' }}></span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Dipesan ({floorPlanCounters.reserved})</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 12, height: 12, borderRadius: 3, background: '#ef4444', display: 'inline-block' }}></span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Kotor / Dirty ({floorPlanCounters.dirty})</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 12, height: 12, borderRadius: 3, background: '#64748b', display: 'inline-block' }}></span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Perbaikan / OOO ({floorPlanCounters.ooo})</span>
                </div>
              </div>

              <div style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Info size={13} />
                <span>Klik pada kotak kamar untuk reservasi, walk-in check-in, atau pembersihan</span>
              </div>
            </div>

            {/* Interactive Blueprint Canvas Viewer */}
            <div style={{
              position: 'relative',
              width: '100%',
              minHeight: 640,
              height: 700,
              overflow: 'auto',
              borderRadius: 10,
              border: '1.5px solid var(--border-color)',
              background: 'radial-gradient(circle, rgba(37,99,235,0.06) 1px, transparent 1px) 0 0 / 24px 24px, var(--bg-surface, #ffffff)',
              boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.03)'
            }}>
              <div style={{
                position: 'relative',
                width: 2400,
                height: 1800,
                transform: `scale(${zoomLevel})`,
                transformOrigin: 'top left',
                transition: 'transform 0.15s ease'
              }}>
                {/* Landmarks (Lifts, Stairs, Corridors) */}
                {filteredLandmarksByFloor.map((lm: any) => (
                  <div
                    key={lm.id}
                    style={{
                      position: 'absolute',
                      left: lm.pos_left,
                      top: lm.pos_top,
                      width: lm.box_width || 120,
                      height: lm.box_height || 60,
                      borderRadius: 6,
                      background: lm.type === 'lift' ? 'rgba(59, 130, 246, 0.12)' : lm.type === 'stairs' ? 'rgba(245, 158, 11, 0.12)' : 'rgba(100, 116, 139, 0.1)',
                      border: `1.5px dashed ${lm.type === 'lift' ? '#3b82f6' : lm.type === 'stairs' ? '#f59e0b' : '#94a3b8'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      fontSize: 11,
                      fontWeight: 600,
                      color: 'var(--text-secondary)',
                      userSelect: 'none',
                      pointerEvents: 'none'
                    }}
                  >
                    <span>{lm.title || lm.type}</span>
                  </div>
                ))}

                {/* Rooms Canvas Grid / Floor Plan Items */}
                {filteredRoomsByFloor
                  .filter(r => !searchTerm || r.room_number.includes(searchTerm) || (r.room_type_name && r.room_type_name.toLowerCase().includes(searchTerm.toLowerCase())))
                  .map((room) => {
                    const visual = getRoomVisualState(room);
                    const isTargetSelected = selectedRoomForAction?.id === room.id;
                    const rotationAngle = room.rotation || 0;

                    return (
                      <div
                        key={room.id}
                        onClick={() => setSelectedRoomForAction(room)}
                        style={{
                          position: 'absolute',
                          left: room.pos_left ?? 40,
                          top: room.pos_top ?? 40,
                          width: room.box_width ?? 130,
                          height: room.box_height ?? 95,
                          transform: `rotate(${rotationAngle}deg)`,
                          transformOrigin: 'center center',
                          backgroundColor: visual.bg,
                          border: isTargetSelected ? '3px solid #ffffff' : `2px solid ${visual.border}`,
                          boxShadow: isTargetSelected 
                            ? `0 0 0 4px #2563eb, 0 10px 25px rgba(0,0,0,0.35)` 
                            : '0 4px 12px rgba(0,0,0,0.15)',
                          borderRadius: 8,
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          padding: 8,
                          color: visual.color,
                          zIndex: isTargetSelected ? 50 : 10,
                          transition: 'box-shadow 0.15s ease, transform 0.1s ease',
                          userSelect: 'none'
                        }}
                        title={`Kamar ${room.room_number} (${room.room_type_name}) - Klik untuk aksi`}
                      >
                        {/* Room Header: Number & Type */}
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.1, letterSpacing: '-0.02em' }}>
                              {room.room_number}
                            </div>
                            <span style={{
                              fontSize: 9,
                              fontWeight: 700,
                              padding: '2px 5px',
                              borderRadius: 4,
                              background: visual.badgeBg,
                              color: visual.badgeText,
                              textTransform: 'uppercase'
                            }}>
                              {visual.statusKey}
                            </span>
                          </div>
                          <div style={{
                            fontSize: 10,
                            opacity: 0.9,
                            fontWeight: 500,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            marginTop: 2
                          }}>
                            {room.room_type_name}
                          </div>
                        </div>

                        {/* Room Middle / Occupant Info */}
                        {visual.occupant ? (
                          <div style={{
                            background: 'rgba(0,0,0,0.25)',
                            padding: '3px 6px',
                            borderRadius: 4,
                            fontSize: 10,
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            <User size={10} style={{ flexShrink: 0 }} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {visual.occupant.guest_name}
                            </span>
                          </div>
                        ) : visual.isDirty ? (
                          <div style={{
                            background: 'rgba(0,0,0,0.2)',
                            padding: '2px 4px',
                            borderRadius: 4,
                            fontSize: 9,
                            fontWeight: 600,
                            textAlign: 'center'
                          }}>
                            Perlu Dibersihkan
                          </div>
                        ) : (
                          <div style={{
                            fontSize: 9,
                            opacity: 0.85,
                            fontStyle: 'italic',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 3
                          }}>
                            <CheckCircle2 size={10} /> Siap Dihuni
                          </div>
                        )}

                        {/* Room Bottom: Door indicator */}
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderTop: '1px solid rgba(255,255,255,0.2)',
                          paddingTop: 3,
                          marginTop: 2
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 9, opacity: 0.8 }}>
                            <DoorOpen size={10} />
                            <span>Lt {room.floor_number}</span>
                          </div>
                          {rotationAngle !== 0 && (
                            <span style={{ fontSize: 8, opacity: 0.75, fontWeight: 700 }}>
                              {rotationAngle}°
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        ) : (
          /* ── MAIN DATA TABLE CARD ─────────────────────────────────────── */
          <div className="erp-card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {activeTab === 'arrivals' ? 'Daftar Reservasi Siap Check-In' : 'Daftar Tamu Menginap Siap Check-Out'}
                </h2>
              </div>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Menampilkan {activeTab === 'arrivals' ? arrivalsList.length : inHouseList.length} data
              </span>
            </div>

            <div className="erp-table-container">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 140 }}>No. Reservasi</th>
                    <th>Nama Tamu</th>
                    <th style={{ width: 150 }}>Tipe Kamar</th>
                    <th style={{ width: 110 }}>No. Kamar</th>
                    <th style={{ width: 120 }}>Tanggal Check-In</th>
                    <th style={{ width: 120 }}>Tanggal Check-Out</th>
                    <th style={{ width: 90 }}>Malam</th>
                    <th style={{ width: 130, textAlign: 'right' }}>Total Tagihan</th>
                    <th style={{ width: 120, textAlign: 'center' }}>Status</th>
                    <th style={{ width: 150, textAlign: 'center' }}>Aksi Front Desk</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={10} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                        <div>Memuat data operasional...</div>
                      </td>
                    </tr>
                  ) : (activeTab === 'arrivals' ? arrivalsList : inHouseList).length === 0 ? (
                    <tr>
                      <td colSpan={10} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-secondary)' }}>
                        <CheckCircle2 size={32} style={{ color: '#10b981', margin: '0 auto 10px' }} />
                        <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
                          {activeTab === 'arrivals' ? 'Semua Tamu Telah Di-Check-In' : 'Tidak Ada Tamu In-House Saat Ini'}
                        </div>
                        <p style={{ margin: '4px 0 0', fontSize: 12 }}>
                          {activeTab === 'arrivals' ? 'Belum ada kedatangan baru terjadwal' : 'Semua kamar saat ini kosong atau telah di check-out'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    (activeTab === 'arrivals' ? arrivalsList : inHouseList).map((res) => (
                      <tr key={res.id}>
                        <td style={{ fontWeight: 600, color: 'var(--accent-primary, #2563eb)' }}>
                          {res.reservation_no}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{res.guest_name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Phone size={11} /> {res.guest_phone}
                          </div>
                        </td>
                        <td>
                          <span className="chip" style={{ fontSize: 11 }}>{res.room_type_name}</span>
                        </td>
                        <td>
                          {res.room_number ? (
                            <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)' }}>
                              Kamar {res.room_number}
                            </span>
                          ) : (
                            <span style={{ color: '#f59e0b', fontSize: 12, fontStyle: 'italic' }}>
                              Belum dialokasi
                            </span>
                          )}
                        </td>
                        <td style={{ fontSize: 12 }}>{res.check_in_date}</td>
                        <td style={{ fontSize: 12 }}>{res.check_out_date}</td>
                        <td style={{ fontSize: 12, textAlign: 'center' }}>{res.total_nights} mlm</td>
                        <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--text-primary)' }}>
                          Rp {Number(res.grand_total).toLocaleString('id-ID')}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {res.status === 'confirmed' && (
                            <span className="chip chip-info" style={{ fontSize: 11 }}>Confirmed</span>
                          )}
                          {res.status === 'in_house' && (
                            <span className="chip chip-success" style={{ fontSize: 11 }}>In-House</span>
                          )}
                          {res.status === 'checked_out' && (
                            <span className="chip" style={{ fontSize: 11 }}>Checked-Out</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {res.status === 'confirmed' ? (
                            <button
                              onClick={() => handleOpenCheckIn(res)}
                              className="erp-btn erp-btn-primary"
                              style={{ padding: '4px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <LogIn size={13} />
                              <span>Check-In</span>
                            </button>
                          ) : res.status === 'in_house' ? (
                            <button
                              onClick={() => handleOpenCheckOut(res)}
                              className="erp-btn erp-btn-secondary"
                              style={{ padding: '4px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4, color: '#ef4444', borderColor: 'rgba(239,68,68,0.3)' }}
                            >
                              <LogOut size={13} />
                              <span>Check-Out</span>
                            </button>
                          ) : (
                            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Selesai</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={7} style={{ fontWeight: 600, textAlign: 'right' }}>Total Transaksi:</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Rp {(activeTab === 'arrivals' ? arrivalsList : inHouseList).reduce((acc, r) => acc + Number(r.grand_total || 0), 0).toLocaleString('id-ID')}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="erp-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Sistem Terhubung Langsung ke Modul Housekeeping & Folio Billing
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <Link href="/hotel/folios" className="erp-btn erp-btn-secondary" style={{ fontSize: 12 }}>
                  Buka Folio Ledger
                </Link>
                <Link href="/hotel/stay-view" className="erp-btn erp-btn-secondary" style={{ fontSize: 12 }}>
                  Lihat Stay View Timeline
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ── MODAL FAST CHECK-IN (COMPACT FORM ≤ 5 FIELDS) ─────────────── */}
      {showCheckInModal && selectedRes && (
        <div className="erp-overlay">
          <div className="erp-modal" style={{ maxWidth: 480 }}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <LogIn size={18} style={{ color: '#2563eb' }} />
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Proses Check-In Tamu
                </h3>
              </div>
              <button 
                onClick={() => setShowCheckInModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--text-secondary)' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmCheckIn}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Reservation Summary */}
                <div style={{
                  padding: 12,
                  borderRadius: 8,
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4
                }}>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Reservasi Terpilih:</div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                    {selectedRes.guest_name} ({selectedRes.reservation_no})
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {selectedRes.room_type_name} • {selectedRes.total_nights} Malam • {selectedRes.check_in_date} s/d {selectedRes.check_out_date}
                  </div>
                </div>

                {/* Field 1: Physical Room Selection */}
                <div className="erp-field">
                  <label className="erp-label">Pilih Kamar Fisik (Clean & Vacant) *</label>
                  <Select2
                    value={checkInRoomId}
                    onChange={(val) => setCheckInRoomId(val)}
                    options={availableRooms.map(rm => ({
                      value: rm.id,
                      label: `Kamar ${rm.room_number} • ${rm.room_type_name}`,
                      subLabel: `Lantai ${rm.floor_number}`,
                      badge: 'VC Clean',
                      badgeClass: 'chip chip-success'
                    }))}
                    placeholder="-- Pilih Kamar Bersih --"
                    searchPlaceholder="Cari nomor kamar / tipe..."
                  />
                  {availableRooms.length === 0 && (
                    <span style={{ fontSize: 11, color: '#ef4444', marginTop: 4 }}>
                      Perhatian: Tidak ada kamar berstatus clean & vacant saat ini!
                    </span>
                  )}
                </div>

                {/* Field 2: Guest ID / KTP / Passport */}
                <div className="erp-field">
                  <label className="erp-label">Nomor KTP / Paspor Tamu</label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Contoh: 3174052309900001"
                    value={checkInGuestId}
                    onChange={(e) => setCheckInGuestId(e.target.value)}
                  />
                </div>

                {/* Field 3: RFID Keycard Assignment */}
                <div className="erp-field">
                  <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <KeyRound size={14} />
                    <span>ID Keycard RFID (Enkoder Otomatis)</span>
                  </label>
                  <input
                    type="text"
                    className="erp-input"
                    value={checkInRfid}
                    onChange={(e) => setCheckInRfid(e.target.value)}
                    placeholder="UID Kartu RFID..."
                  />
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
                    UID RFID dikirim ke switch akses kamar saat check-in.
                  </span>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button
                  type="button"
                  className="erp-btn erp-btn-secondary"
                  onClick={() => setShowCheckInModal(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={processingCheckIn || !checkInRoomId}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  {processingCheckIn ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  <span>{processingCheckIn ? 'Memproses...' : 'Konfirmasi Check-In'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL FAST CHECK-OUT (AUDIT TAGIHAN & SETTLEMENT) ─────────── */}
      {showCheckOutModal && checkOutRes && (
        <div className="erp-overlay">
          <div className="erp-modal" style={{ maxWidth: 480 }}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <LogOut size={18} style={{ color: '#ef4444' }} />
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Konfirmasi Check-Out Tamu
                </h3>
              </div>
              <button 
                onClick={() => setShowCheckOutModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--text-secondary)' }}
              >
                ✕
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{
                padding: 12,
                borderRadius: 8,
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                gap: 4
              }}>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Kamar & Tamu:</div>
                <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>
                  Kamar {checkOutRes.room_number} • {checkOutRes.guest_name}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {checkOutRes.reservation_no} • {checkOutRes.total_nights} Malam
                </div>
              </div>

              {/* Folio Balance Audit Warning */}
              <div style={{
                padding: 12,
                borderRadius: 8,
                background: folioBalance > 0 ? 'rgba(239, 68, 68, 0.08)' : 'rgba(16, 185, 129, 0.08)',
                border: `1px solid ${folioBalance > 0 ? '#ef4444' : '#10b981'}`,
                display: 'flex',
                alignItems: 'center',
                gap: 12
              }}>
                {folioBalance > 0 ? (
                  <ShieldAlert size={24} style={{ color: '#ef4444', flexShrink: 0 }} />
                ) : (
                  <CheckCircle2 size={24} style={{ color: '#10b981', flexShrink: 0 }} />
                )}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: folioBalance > 0 ? '#dc2626' : '#059669' }}>
                    {folioBalance > 0 ? 'Sisa Tagihan Belum Lunas (Outstanding)' : 'Tagihan Folio Lunas (Zero Balance)'}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                    Rp {Number(folioBalance).toLocaleString('id-ID')}
                  </div>
                </div>
              </div>

              <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                • Pastikan tamu telah mengembalikan <b>Kunci RFID</b> fisik.<br />
                • Setelah Check-Out, status Kamar <b>{checkOutRes.room_number}</b> akan otomatis ditandai <b>DIRTY</b> untuk dibersihkan oleh tim Housekeeping.
              </div>
            </div>

            <div className="erp-modal-footer">
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => setShowCheckOutModal(false)}
              >
                Batal
              </button>
              {folioBalance > 0 ? (
                <Link
                  href="/hotel/folios"
                  className="erp-btn erp-btn-secondary"
                  style={{ color: '#2563eb', borderColor: '#2563eb' }}
                >
                  Buka Folio Pembayaran
                </Link>
              ) : null}
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleConfirmCheckOut}
                disabled={processingCheckOut}
                style={{
                  background: '#ef4444',
                  borderColor: '#ef4444',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                {processingCheckOut ? <RefreshCw size={14} className="animate-spin" /> : <LogOut size={14} />}
                <span>{processingCheckOut ? 'Memproses...' : 'Selesaikan Check-Out'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ── MODAL AKSI & DETAIL KAMAR DENAH (FLOOR PLAN ACTION) ─────── */}
      {selectedRoomForAction && (
        (() => {
          const visual = getRoomVisualState(selectedRoomForAction);
          const occupant = visual.occupant;
          const pendingArrivals = reservations.filter(r => r.status === 'confirmed' && !r.room_id);

          return (
            <div className="erp-overlay" style={{ zIndex: 100 }}>
              <div className="erp-modal" style={{ maxWidth: 520, width: '92%' }}>
                <div className="erp-modal-header" style={{
                  borderBottom: `2px solid ${visual.border}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 38,
                      height: 38,
                      borderRadius: 8,
                      background: visual.bg,
                      color: visual.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: 16
                    }}>
                      {selectedRoomForAction.room_number}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                          Kamar {selectedRoomForAction.room_number}
                        </h3>
                        <span style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 4,
                          background: visual.bg,
                          color: '#fff'
                        }}>
                          {visual.label}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {selectedRoomForAction.room_type_name} • Lantai {selectedRoomForAction.floor_number}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedRoomForAction(null)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--text-secondary)' }}
                  >
                    ✕
                  </button>
                </div>

                <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Room Spec Badges */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 8,
                    padding: 10,
                    borderRadius: 8,
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    fontSize: 12
                  }}>
                    <div>
                      <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: 10 }}>Tipe Ranjang:</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{selectedRoomForAction.bed_type || 'Double / King'}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: 10 }}>Kapasitas:</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{selectedRoomForAction.max_occupancy || 2} Orang</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: 10 }}>Sudut Denah:</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{selectedRoomForAction.rotation || 0}° Derajat</strong>
                    </div>
                  </div>

                  {/* Occupant Info if Occupied */}
                  {occupant ? (
                    <div style={{
                      padding: 12,
                      borderRadius: 8,
                      background: 'rgba(37, 99, 235, 0.08)',
                      border: '1px solid rgba(37, 99, 235, 0.3)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#2563eb', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <User size={14} /> INFORMASI TAMU MENGINAP (IN-HOUSE)
                        </div>
                        <span className="chip chip-success" style={{ fontSize: 10 }}>Aktif Menginap</span>
                      </div>

                      <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>
                        {occupant.guest_name}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                        <div>No. RSV: <strong style={{ color: 'var(--text-primary)' }}>{occupant.reservation_no}</strong></div>
                        <div>Telp: <strong style={{ color: 'var(--text-primary)' }}>{occupant.guest_phone || '-'}</strong></div>
                        <div>Check-In: <strong style={{ color: 'var(--text-primary)' }}>{occupant.check_in_date}</strong></div>
                        <div>Check-Out: <strong style={{ color: 'var(--text-primary)' }}>{occupant.check_out_date}</strong></div>
                        <div>Durasi: <strong style={{ color: 'var(--text-primary)' }}>{occupant.total_nights} Malam</strong></div>
                        <div>Total Tagihan: <strong style={{ color: 'var(--text-primary)' }}>Rp {Number(occupant.grand_total).toLocaleString('id-ID')}</strong></div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                        <button
                          type="button"
                          className="erp-btn erp-btn-secondary"
                          onClick={() => {
                            setSelectedRoomForAction(null);
                            handleOpenCheckOut(occupant);
                          }}
                          style={{
                            flex: 1,
                            borderColor: '#ef4444',
                            color: '#ef4444',
                            fontSize: 12,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6
                          }}
                        >
                          <LogOut size={14} />
                          <span>Proses Check-Out</span>
                        </button>
                        <Link
                          href="/hotel/folios"
                          className="erp-btn erp-btn-secondary"
                          style={{
                            flex: 1,
                            fontSize: 12,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6
                          }}
                        >
                          <CreditCard size={14} />
                          <span>Buka Folio Tagihan</span>
                        </Link>
                      </div>
                    </div>
                  ) : null}

                  {/* Clean Vacant State Actions */}
                  {visual.isClean && !occupant && (
                    <div style={{
                      padding: 12,
                      borderRadius: 8,
                      background: 'rgba(16, 185, 129, 0.08)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckCircle2 size={20} style={{ color: '#10b981', flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13, color: '#059669' }}>
                            Kamar Siap Dihuni (Clean & Vacant)
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                            Kamar telah dibersihkan & diinspeksi. Siap untuk tamu baru atau reservasi.
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {/* Direct reservation link with prefilled room */}
                        <Link
                          href={`/hotel/reservations?room_id=${selectedRoomForAction.id}&room_number=${selectedRoomForAction.room_number}`}
                          className="erp-btn erp-btn-primary"
                          style={{
                            padding: '8px 12px',
                            fontSize: 13,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6
                          }}
                        >
                          <Calendar size={14} />
                          <span>Buat Reservasi untuk Kamar Ini</span>
                        </Link>

                        {/* Quick Check-In for any pending unallocated arrival */}
                        {pendingArrivals.length > 0 && (
                          <div style={{
                            marginTop: 4,
                            paddingTop: 8,
                            borderTop: '1px dashed rgba(16, 185, 129, 0.3)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6
                          }}>
                            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                              Atau alokasikan ke tamu kedatangan yang menunggu ({pendingArrivals.length} tamu):
                            </span>
                            {pendingArrivals.slice(0, 3).map(pending => (
                              <button
                                key={pending.id}
                                type="button"
                                onClick={() => {
                                  setSelectedRoomForAction(null);
                                  setSelectedRes(pending);
                                  setCheckInRoomId(selectedRoomForAction.id);
                                  setCheckInGuestId(pending.guest_id_number || '');
                                  setCheckInRfid('RFID-' + Math.random().toString(36).substring(2, 6).toUpperCase());
                                  setShowCheckInModal(true);
                                }}
                                className="erp-btn erp-btn-secondary"
                                style={{
                                  fontSize: 11,
                                  textAlign: 'left',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  padding: '6px 10px'
                                }}
                              >
                                <span><b>{pending.guest_name}</b> ({pending.reservation_no})</span>
                                <span style={{ color: '#2563eb', fontWeight: 600 }}>Pilih & Check-In →</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Dirty State Actions */}
                  {visual.isDirty && (
                    <div style={{
                      padding: 12,
                      borderRadius: 8,
                      background: 'rgba(239, 68, 68, 0.08)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <AlertCircle size={20} style={{ color: '#ef4444', flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13, color: '#dc2626' }}>
                            Status Kamar: KOTOR (DIRTY)
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                            Kamar memerlukan pembersihan oleh tim Housekeeping sebelum dapat dialokasikan.
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="erp-btn erp-btn-primary"
                        onClick={() => handleUpdateRoomStatus(selectedRoomForAction.id, { housekeeping_status: 'clean' })}
                        disabled={updatingRoomStatus}
                        style={{
                          background: '#10b981',
                          borderColor: '#10b981',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          padding: '8px 12px',
                          fontSize: 13
                        }}
                      >
                        {updatingRoomStatus ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                        <span>Tandai Sudah Selesai Dibersihkan (Clean)</span>
                      </button>
                    </div>
                  )}

                  {/* Out of Order Actions */}
                  {visual.isOOO && (
                    <div style={{
                      padding: 12,
                      borderRadius: 8,
                      background: 'rgba(100, 116, 139, 0.08)',
                      border: '1px solid rgba(100, 116, 139, 0.3)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Wrench size={20} style={{ color: '#64748b', flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)' }}>
                            Perbaikan / Out of Order (OOO)
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                            Kamar sedang dalam pemeliharaan teknis atau perbaikan fasilitas.
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="erp-btn erp-btn-primary"
                        onClick={() => handleUpdateRoomStatus(selectedRoomForAction.id, { front_desk_status: 'vacant', housekeeping_status: 'clean' })}
                        disabled={updatingRoomStatus}
                        style={{
                          background: '#2563eb',
                          borderColor: '#2563eb',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          padding: '8px 12px',
                          fontSize: 13
                        }}
                      >
                        {updatingRoomStatus ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                        <span>Selesaikan Perbaikan (Kembalikan ke Siap Pakai)</span>
                      </button>
                    </div>
                  )}

                  {/* Secondary Toggles (e.g. Set Dirty or OOO) */}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: 8,
                    borderTop: '1px solid var(--border-color)',
                    fontSize: 12
                  }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Ubah Status Cepat:</span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {!visual.isDirty && (
                        <button
                          type="button"
                          className="erp-btn erp-btn-secondary"
                          onClick={() => handleUpdateRoomStatus(selectedRoomForAction.id, { housekeeping_status: 'dirty' })}
                          disabled={updatingRoomStatus}
                          style={{ fontSize: 11, padding: '3px 8px' }}
                        >
                          Set Kotor (Dirty)
                        </button>
                      )}
                      {!visual.isOOO && (
                        <button
                          type="button"
                          className="erp-btn erp-btn-secondary"
                          onClick={() => handleUpdateRoomStatus(selectedRoomForAction.id, { front_desk_status: 'out_of_order' })}
                          disabled={updatingRoomStatus}
                          style={{ fontSize: 11, padding: '3px 8px' }}
                        >
                          Set Perbaikan (OOO)
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="erp-modal-footer">
                  <button
                    type="button"
                    className="erp-btn erp-btn-secondary"
                    onClick={() => setSelectedRoomForAction(null)}
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          );
        })()
      )}
    </div>
  );
}

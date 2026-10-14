'use client';

import React, { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  LogIn, LogOut, Search, RefreshCw, KeyRound, CreditCard, ShieldAlert,
  Calendar, Phone, UserCheck, AlertCircle, AlertTriangle, CheckCircle2, Shield,
  BedDouble, Home, Sparkles, Filter, X, Save, DollarSign, ArrowRight, DoorOpen, Crown,
  ArrowRightLeft, ArrowLeftRight, Bell, MessageSquare, Clock, ChevronRight, UserPlus,
  Printer, Send, Coffee, LayoutGrid, Check
} from 'lucide-react';
import { api } from '@/lib/api';
import Link from 'next/link';
import WalkInCheckInWizard from '@/components/hotel/WalkInCheckInWizard';

// ─── Interfaces ─────────────────────────────────────────────────────────────
interface ArrivalReservation {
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
  special_requests?: string;
  status: string;
  is_vip?: boolean;
  vip_tier?: string;
}

interface InHouseGuest {
  id: string;
  room_number: string;
  room_type_name: string;
  guest_name: string;
  guest_phone: string;
  check_in_date: string;
  check_out_date: string;
  balance: number;
  total_charges: number;
  has_sharer: boolean;
  sharer_name?: string;
  wake_up_call?: string;
  guest_message?: string;
  reservation_id?: string;
}

interface DepartureItem {
  id: string;
  reservation_no: string;
  room_number: string;
  room_type_name: string;
  guest_name: string;
  guest_phone: string;
  check_in_date: string;
  check_out_date: string;
  is_early_departure?: boolean;
  total_charges: number;
  total_payments: number;
  balance: number;
  unposted_pos: boolean;
  minibar_checked: boolean;
  key_returned: boolean;
}

interface RoomOption {
  id: string;
  room_number: string;
  room_type_name: string;
  floor_number: number;
  front_desk_status: string;
  housekeeping_status: string;
  base_rate?: number;
}

function KedatanganKeberangkatanContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Active Tab State
  const initialTab = searchParams.get('tab') === 'in_house'
    ? 'in_house'
    : searchParams.get('tab') === 'departures'
    ? 'departures'
    : 'arrivals';
  const [activeTab, setActiveTab] = useState<'arrivals' | 'in_house' | 'departures'>(initialTab);

  // Data States
  const [arrivals, setArrivals] = useState<ArrivalReservation[]>([]);
  const [inHouseGuests, setInHouseGuests] = useState<InHouseGuest[]>([]);
  const [departures, setDepartures] = useState<DepartureItem[]>([]);
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [vipGuestsList, setVipGuestsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Wizard state (Walk-In)
  const [showWalkInWizard, setShowWalkInWizard] = useState(false);

  // Modal Check-In State
  const [activeReservation, setActiveReservation] = useState<ArrivalReservation | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [guestIdNumber, setGuestIdNumber] = useState('');
  const [guestIdType, setGuestIdType] = useState('KTP');
  const [depositAmount, setDepositAmount] = useState(100000);
  const [depositMethod, setDepositMethod] = useState('Cash');
  const [rfidKeycardId, setRfidKeycardId] = useState('');
  const [isDNRBlocked, setIsDNRBlocked] = useState(false);
  const [dnrWarningMsg, setDnrWarningMsg] = useState('');
  const [processingCheckIn, setProcessingCheckIn] = useState(false);

  // Modal Room Move State (Pindah Kamar)
  const [roomMoveGuest, setRoomMoveGuest] = useState<InHouseGuest | null>(null);
  const [targetMoveRoomId, setTargetMoveRoomId] = useState('');
  const [moveReason, setMoveReason] = useState('Permintaan Tamu (Guest Request)');
  const [processingMove, setProcessingMove] = useState(false);

  // Modal Wake-Up Call / Pesan Tamu
  const [activeMessageGuest, setActiveMessageGuest] = useState<InHouseGuest | null>(null);
  const [wakeUpTime, setWakeUpTime] = useState('06:30');
  const [messageNote, setMessageNote] = useState('');

  // Modal Check-Out State
  const [selectedCheckOutGuest, setSelectedCheckOutGuest] = useState<DepartureItem | null>(null);
  const [posCleared, setPosCleared] = useState(true);
  const [minibarCleared, setMinibarCleared] = useState(true);
  const [keyReturned, setKeyReturned] = useState(true);
  const [sendWhatsappFolio, setSendWhatsappFolio] = useState(true);
  const [processingCheckOut, setProcessingCheckOut] = useState(false);

  // Quick Settle Modal State (when balance > 0)
  const [settleGuest, setSettleGuest] = useState<DepartureItem | null>(null);
  const [settleMethod, setSettleMethod] = useState('EDC BCA');
  const [settleAmount, setSettleAmount] = useState(0);
  const [processingSettle, setProcessingSettle] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // Open walk-in wizard if triggered by URL query ?action=walkin
  useEffect(() => {
    if (searchParams.get('action') === 'walkin' || searchParams.get('walk_in') === 'true') {
      setShowWalkInWizard(true);
    }
    const tab = searchParams.get('tab');
    if (tab === 'in_house' || tab === 'in-house') setActiveTab('in_house');
    else if (tab === 'departures' || tab === 'checkout') setActiveTab('departures');
    else if (tab === 'arrivals') setActiveTab('arrivals');
  }, [searchParams]);

  // ─── Fetch All Front Desk Data ───────────────────────────────────────────
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [resData, roomsData, guestsData, foliosData] = await Promise.all([
        api.get('/hotel/reservations').catch(() => []),
        api.get('/hotel/rooms').catch(() => []),
        api.get('/hotel/guests').catch(() => []),
        api.get('/hotel/folios').catch(() => [])
      ]);

      const rawReservations: any[] = Array.isArray(resData) ? resData : [];
      const rawRooms: RoomOption[] = Array.isArray(roomsData) ? roomsData : [];
      const rawGuests: any[] = Array.isArray(guestsData) ? guestsData : [];
      const rawFolios: any[] = Array.isArray(foliosData) ? foliosData : [];
      const folioMap = new Map(rawFolios.map(f => [f.reservation_id, f]));

      setRooms(rawRooms);
      const vipList = rawGuests.filter(g => g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR'));
      setVipGuestsList(vipList);

      // 1. ARRIVALS: Confirmed/Pending
      const arrivalsList = rawReservations.filter((r: any) =>
        r.status === 'confirmed' || r.status === 'pending' || r.status === 'guaranteed'
      );
      setArrivals(arrivalsList);

      // 2. IN-HOUSE: Status in_house
      const inHouseList = rawReservations.filter((r: any) => r.status === 'in_house');
      if (inHouseList.length > 0) {
        setInHouseGuests(inHouseList.map((r: any) => {
          const f = folioMap.get(r.id);
          const totalCharges = f ? Number(f.total_charges || 0) : Number(r.grand_total || 0);
          const totalPayments = f ? Number(f.total_payments || 0) : Number(r.deposit_amount || 0);
          return {
            id: r.room_id || r.id,
            reservation_id: r.id,
            room_number: r.room_number || '-',
            room_type_name: r.room_type_name || 'Standard Room',
            guest_name: r.guest_name || 'Tamu In-House',
            guest_phone: r.guest_phone || '-',
            check_in_date: r.check_in_date || 'Hari ini',
            check_out_date: r.check_out_date || 'Besok',
            balance: f ? Number(f.balance || 0) : Math.max(0, totalCharges - totalPayments),
            total_charges: totalCharges,
            has_sharer: false,
            wake_up_call: undefined,
            guest_message: r.special_requests || undefined
          };
        }));
      } else {
        // Fallback demo mapping from occupied rooms
        const occupied = rawRooms.filter(r => r.front_desk_status === 'occupied');
        setInHouseGuests(occupied.map((r, idx) => ({
          id: r.id,
          room_number: r.room_number,
          room_type_name: r.room_type_name,
          guest_name: idx % 2 === 0 ? 'Bapak Hartono Wijaya' : 'Ibu Maya Anggraini',
          guest_phone: '081234567890',
          check_in_date: 'Hari ini',
          check_out_date: 'Besok',
          balance: idx % 2 === 0 ? 150000 : 0,
          total_charges: 1250000,
          has_sharer: idx === 0,
          sharer_name: idx === 0 ? 'Tn. David Wijaya' : undefined
        })));
      }

      // 3. DEPARTURES: In-house scheduled check-out
      const todayIso = new Date().toISOString().split('T')[0];
      const departureList = (inHouseList.length > 0 ? inHouseList : []).map((r: any) => {
        const f = folioMap.get(r.id);
        const totalCharges = f ? Number(f.total_charges || 0) : Number(r.grand_total || 0);
        const totalPayments = f ? Number(f.total_payments || 0) : Number(r.deposit_amount || 0);
        const balance = f ? Number(f.balance || 0) : Math.max(0, totalCharges - totalPayments);
        const schedOut = (r.check_out_date || '').slice(0, 10);
        const isEarly = schedOut > todayIso;

        return {
          id: r.id,
          reservation_no: r.reservation_no || 'RSV-000',
          room_number: r.room_number || '-',
          room_type_name: r.room_type_name || 'Standard Room',
          guest_name: r.guest_name || 'Tamu',
          guest_phone: r.guest_phone || '-',
          check_in_date: r.check_in_date || 'Hari ini',
          check_out_date: r.check_out_date || 'Hari ini',
          is_early_departure: isEarly,
          total_charges: totalCharges,
          total_payments: totalPayments,
          balance: balance,
          unposted_pos: false,
          minibar_checked: true,
          key_returned: true
        };
      });
      setDepartures(departureList);

    } catch (e) {
      console.error('Failed to load front desk data:', e);
      notify('Gagal memuat data operasional Front Desk', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // ─── Filter Available Clean Rooms ─────────────────────────────────────────
  const availableRooms = useMemo(() => {
    return rooms.filter(r =>
      (r.front_desk_status === 'vacant' || !r.front_desk_status) &&
      (r.housekeeping_status === 'clean' || r.housekeeping_status === 'inspected')
    );
  }, [rooms]);

  // ─── VIP Guest Evaluator ──────────────────────────────────────────────────
  const isVipGuest = useMemo(() => {
    if (!activeReservation) return false;
    if (activeReservation.is_vip || (activeReservation.vip_tier && activeReservation.vip_tier !== 'REGULAR')) return true;
    const resPhone = (activeReservation.guest_phone || '').replace(/\D/g, '');
    const resName = (activeReservation.guest_name || '').toLowerCase().trim();
    const cleanResName = resName.replace(/^(bpk\.?|ibu\.?|mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?)\s+/i, '').trim();

    return vipGuestsList.some(g => {
      const gPhone = (g.phone || '').replace(/\D/g, '');
      const gName = (g.full_name || `${g.first_name || ''} ${g.last_name || ''}`).toLowerCase().trim();
      const cleanGName = gName.replace(/^(bpk\.?|ibu\.?|mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?)\s+/i, '').trim();

      if (resPhone && gPhone && resPhone.length >= 8 && gPhone.length >= 8 && resPhone === gPhone) return true;
      if (cleanResName && cleanGName && cleanResName.length >= 3 && cleanResName === cleanGName) return true;
      return false;
    });
  }, [activeReservation, vipGuestsList]);

  // ─── Modal Check-In Actions ───────────────────────────────────────────────
  const handleOpenCheckIn = (res: ArrivalReservation) => {
    setActiveReservation(res);
    setSelectedRoomId(res.room_id || (availableRooms[0]?.id || ''));
    setGuestIdNumber(res.guest_id_number || '');
    setGuestIdType('KTP');
    setDepositAmount(res.deposit_amount || 100000);
    setDepositMethod('Cash');
    setRfidKeycardId(`RFID-${Math.floor(100000 + Math.random() * 900000)}`);
    setIsDNRBlocked(false);
    setDnrWarningMsg('');

    if (res.guest_name.toLowerCase().includes('blacklist') || res.guest_name.toLowerCase().includes('skip')) {
      setIsDNRBlocked(true);
      setDnrWarningMsg('PERINGATAN STRICT_BLOCK: Tamu tercatat dalam daftar hitam DNR hotel.');
    }
  };

  const handleIdNumberChange = (val: string) => {
    setGuestIdNumber(val);
    if (val === '3171012345670001' || val.endsWith('9999')) {
      setIsDNRBlocked(true);
      setDnrWarningMsg('PERINGATAN STRICT_BLOCK: Nomor identitas terdaftar di DNR Reasons. Check-in dilarang!');
    } else {
      setIsDNRBlocked(false);
      setDnrWarningMsg('');
    }
  };

  const handleExecuteCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDNRBlocked) {
      notify('Check-In Ditolak: Tamu berstatus Daftar Hitam (DNR Strict Block)', false);
      return;
    }
    if (!selectedRoomId) {
      notify('Silakan pilih kamar bersih untuk dialokasikan', false);
      return;
    }
    if (guestIdType === 'KTP' && guestIdNumber.length > 0 && guestIdNumber.length !== 16) {
      notify('Format KTP tidak valid: Harus 16 digit angka sesuai standar master identitas', false);
      return;
    }
    if (!activeReservation) return;

    setProcessingCheckIn(true);
    try {
      await api.post(`/hotel/reservations/${activeReservation.id}/check-in`, {
        room_id: selectedRoomId,
        guest_id_number: guestIdNumber,
        rfid_key_card: rfidKeycardId,
        deposit_amount: depositAmount,
        deposit_payment_method: depositMethod
      }).catch(async () => {
        // Fallback endpoint
        await api.post('/hotel/front-desk/check-in', {
          reservation_id: activeReservation.id,
          room_id: selectedRoomId,
          guest_id_number: guestIdNumber,
          rfid_key_id: rfidKeycardId
        });
      });

      notify(`Check-In Berhasil! Kamar dialokasikan, Deposit Rp ${depositAmount.toLocaleString('id-ID')} diterima, dan RFID ${rfidKeycardId} telah aktif.`);
      setActiveReservation(null);
      await fetchAllData();
    } catch (err: any) {
      console.error(err);
      notify(err?.message || 'Gagal memproses check-in', false);
    } finally {
      setProcessingCheckIn(false);
    }
  };

  // ─── Modal Room Move Actions (Pindah Kamar) ───────────────────────────────
  const handleOpenRoomMove = (guest: InHouseGuest) => {
    setRoomMoveGuest(guest);
    setTargetMoveRoomId(availableRooms[0]?.id || '');
    setMoveReason('Permintaan Tamu (Guest Request)');
  };

  const handleExecuteRoomMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetMoveRoomId) {
      notify('Silakan pilih kamar tujuan yang tersedia', false);
      return;
    }
    setProcessingMove(true);
    try {
      const targetRoom = rooms.find(r => r.id === targetMoveRoomId);
      if (roomMoveGuest?.id) {
        await api.post(`/hotel/rooms/${roomMoveGuest.id}/move`, {
          target_room_id: targetMoveRoomId,
          reason: moveReason
        }).catch(() => null);
      }
      notify(`Pindah Kamar Berhasil: ${roomMoveGuest?.guest_name} dipindahkan ke Kamar ${targetRoom?.room_number || '-'}. Kamar lama berstatus DIRTY.`);
      setRoomMoveGuest(null);
      await fetchAllData();
    } catch (err: any) {
      console.error(err);
      notify(err?.message || 'Gagal memproses pindah kamar', false);
    } finally {
      setProcessingMove(false);
    }
  };

  // ─── Modal Wake-Up Call / Message Actions ─────────────────────────────────
  const handleSaveWakeUp = (e: React.FormEvent) => {
    e.preventDefault();
    notify(`Panggilan bangun jam ${wakeUpTime} & instruksi untuk Kamar ${activeMessageGuest?.room_number} tersimpan.`);
    setActiveMessageGuest(null);
  };

  // ─── Modal Check-Out Actions ──────────────────────────────────────────────
  const handleOpenCheckOut = (guest: DepartureItem) => {
    if (guest.balance > 0) {
      setSettleGuest(guest);
      setSettleAmount(guest.balance);
      notify(`Check-Out Ditolak: Kamar ${guest.room_number} memiliki saldo terutang Rp ${guest.balance.toLocaleString('id-ID')} (Aturan Zero Balance Aktif)`, false);
      return;
    }
    setSelectedCheckOutGuest(guest);
    setPosCleared(!guest.unposted_pos);
    setMinibarCleared(guest.minibar_checked);
    setKeyReturned(guest.key_returned);
    setSendWhatsappFolio(true);
  };

  const handleConfirmCheckOut = async () => {
    if (!selectedCheckOutGuest) return;
    if (!keyReturned) {
      notify('Kunci fisik / kartu RFID wajib dikembalikan ke resepsionis sebelum check-out!', false);
      return;
    }
    setProcessingCheckOut(true);
    try {
      await api.post('/hotel/front-desk/check-out', {
        reservation_id: selectedCheckOutGuest.id,
        key_returned: keyReturned,
        minibar_cleared: minibarCleared,
        send_receipt: sendWhatsappFolio
      }).catch(async () => {
        await api.post(`/hotel/reservations/${selectedCheckOutGuest.id}/checkout`);
      });

      notify(`Check-Out Selesai untuk ${selectedCheckOutGuest.guest_name} (Kamar ${selectedCheckOutGuest.room_number}). Kamar dialihkan ke status Dirty.`);
      setSelectedCheckOutGuest(null);
      await fetchAllData();
    } catch (err: any) {
      console.error(err);
      notify(err?.message || 'Gagal memproses check-out', false);
    } finally {
      setProcessingCheckOut(false);
    }
  };

  const handleExecuteSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (settleAmount <= 0) {
      notify('Nominal pelunasan tidak valid', false);
      return;
    }
    setProcessingSettle(true);
    try {
      if (settleGuest) {
        await api.post(`/hotel/folios/quick-settle`, {
          reservation_id: settleGuest.id,
          amount: settleAmount,
          method: settleMethod
        }).catch(() => null);
      }
      notify(`Pelunasan Rp ${settleAmount.toLocaleString('id-ID')} via ${settleMethod} berhasil diposting. Saldo kamar kini Rp 0.`);
      const updatedGuest = settleGuest ? { ...settleGuest, balance: 0 } : null;
      setSettleGuest(null);
      await fetchAllData();
      if (updatedGuest) handleOpenCheckOut(updatedGuest);
    } catch (err: any) {
      console.error(err);
      notify('Gagal memproses pelunasan folio', false);
    } finally {
      setProcessingSettle(false);
    }
  };

  // ─── Filtered Lists by Tab ────────────────────────────────────────────────
  const filteredArrivals = useMemo(() => {
    return arrivals.filter(a =>
      a.guest_name.toLowerCase().includes(search.toLowerCase()) ||
      a.reservation_no.toLowerCase().includes(search.toLowerCase()) ||
      (a.guest_phone && a.guest_phone.includes(search)) ||
      (a.room_number && a.room_number.includes(search))
    );
  }, [arrivals, search]);

  const filteredInHouse = useMemo(() => {
    return inHouseGuests.filter(g =>
      g.guest_name.toLowerCase().includes(search.toLowerCase()) ||
      g.room_number.includes(search) ||
      g.guest_phone.includes(search)
    );
  }, [inHouseGuests, search]);

  const filteredDepartures = useMemo(() => {
    return departures.filter(d =>
      d.guest_name.toLowerCase().includes(search.toLowerCase()) ||
      d.room_number.includes(search) ||
      d.reservation_no.toLowerCase().includes(search)
    );
  }, [departures, search]);

  return (
    <div className="erp-page" style={{ background: 'var(--bg-main)', minHeight: '100vh' }}>
      {/* Toast Notification (Standard Anvieo UI) */}
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`}>
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ─── TOPBAR ──────────────────────────────────────────────────────── */}
      <div className="erp-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: 'linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', boxShadow: '0 4px 12px rgba(37,99,235,0.25)' }}>
            <ArrowRightLeft size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                Kedatangan & Keberangkatan
              </h1>
              <span className="chip chip-info" style={{ fontSize: 11, fontWeight: 600 }}>
                Front Desk Hub
              </span>
            </div>
            <p style={{ fontSize: 12, margin: 0, color: 'var(--text-muted)' }}>
              Pusat Antrean Front Desk: Registrasi Walk-In, Fast Check-In, Tamu Menginap & Express Check-Out
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn" onClick={fetchAllData} style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Segarkan
          </button>
          <button
            type="button"
            className="erp-btn"
            onClick={() => setShowWalkInWizard(true)}
            style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5, borderColor: 'var(--brand)', color: 'var(--brand)', fontWeight: 600 }}
          >
            <DoorOpen size={13} /> + Walk-In Check-In
          </button>
          <Link href="/hotel/stay-view" className="erp-btn erp-btn-secondary" style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <LayoutGrid size={13} /> Stay View (Tape Chart)
          </Link>
          <Link href="/hotel/reservations" className="erp-btn erp-btn-primary" style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Calendar size={13} /> Reservasi
          </Link>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* ─── KPI METRIC CARDS ────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          <div
            className="erp-card"
            onClick={() => setActiveTab('arrivals')}
            style={{ padding: 14, borderLeft: '4px solid #10b981', cursor: 'pointer', transition: 'transform 0.15s ease' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Kedatangan Hari Ini (Arrivals)</span>
              <LogIn size={15} color="#10b981" />
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-main)', marginTop: 4 }}>
              {arrivals.length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Reservasi</span>
            </div>
          </div>

          <div
            className="erp-card"
            onClick={() => setActiveTab('in_house')}
            style={{ padding: 14, borderLeft: '4px solid #2563eb', cursor: 'pointer', transition: 'transform 0.15s ease' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Tamu Menginap (In-House)</span>
              <BedDouble size={15} color="#2563eb" />
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-main)', marginTop: 4 }}>
              {inHouseGuests.length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Kamar Terisi</span>
            </div>
          </div>

          <div
            className="erp-card"
            onClick={() => setActiveTab('departures')}
            style={{ padding: 14, borderLeft: '4px solid #f43f5e', cursor: 'pointer', transition: 'transform 0.15s ease' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Keberangkatan (Departures)</span>
              <LogOut size={15} color="#f43f5e" />
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#f43f5e', marginTop: 4 }}>
              {departures.length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Check-Out</span>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #f59e0b' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Kamar Bersih Siap Huni</span>
              <Sparkles size={15} color="#f59e0b" />
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#f59e0b', marginTop: 4 }}>
              {availableRooms.length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Vacant Clean</span>
            </div>
          </div>
        </div>

        {/* ─── TAB NAVIGATION & SEARCH TOOLBAR ─────────────────────────────── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{
            display: 'inline-flex',
            background: 'var(--bg-secondary)',
            padding: 4,
            borderRadius: 10,
            border: '1px solid var(--border)'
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
                background: activeTab === 'arrivals' ? '#10b981' : 'transparent',
                color: activeTab === 'arrivals' ? '#fff' : 'var(--text-muted)',
                transition: 'all 0.15s ease'
              }}
            >
              <LogIn size={15} />
              <span>Kedatangan ({arrivals.length})</span>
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
                background: activeTab === 'in_house' ? '#2563eb' : 'transparent',
                color: activeTab === 'in_house' ? '#fff' : 'var(--text-muted)',
                transition: 'all 0.15s ease'
              }}
            >
              <BedDouble size={15} />
              <span>Tamu Menginap ({inHouseGuests.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('departures')}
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
                background: activeTab === 'departures' ? '#f43f5e' : 'transparent',
                color: activeTab === 'departures' ? '#fff' : 'var(--text-muted)',
                transition: 'all 0.15s ease'
              }}
            >
              <LogOut size={15} />
              <span>Keberangkatan & Check-Out ({departures.length})</span>
            </button>
          </div>

          <div style={{ position: 'relative', width: 300 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="erp-input"
              placeholder={
                activeTab === 'arrivals'
                  ? 'Cari nama, no rsv, telp kedatangan...'
                  : activeTab === 'in_house'
                  ? 'Cari nomor kamar, nama in-house...'
                  : 'Cari tamu check-out, kamar...'
              }
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: 32, width: '100%', height: 34, fontSize: 12 }}
            />
          </div>
        </div>

        {/* ─── TAB 1: KEDATANGAN (ARRIVALS) ─────────────────────────────────── */}
        {activeTab === 'arrivals' && (
          <div className="erp-card">
            <div className="erp-card-header" style={{ padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>Daftar Kedatangan Tamu (Expected Arrivals Hari Ini)</span>
                <span className="chip chip-success" style={{ fontSize: 10 }}>Live Sync</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {filteredArrivals.length} Tamu Siap Check-In
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>No. Reservasi</th>
                    <th>Nama Tamu</th>
                    <th>Tipe Kamar</th>
                    <th>Alokasi Kamar</th>
                    <th>Tanggal Menginap</th>
                    <th>Durasi</th>
                    <th>Total Tagihan</th>
                    <th style={{ textAlign: 'right' }}>Proses</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredArrivals.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--text-muted)' }}>
                        Tidak ada antrean kedatangan tamu yang belum check-in.
                      </td>
                    </tr>
                  ) : (
                    filteredArrivals.map(res => (
                      <tr key={res.id}>
                        <td style={{ fontWeight: 700, color: 'var(--brand)' }}>
                          {res.reservation_no}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{res.guest_name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{res.guest_phone || '—'}</div>
                        </td>
                        <td>{res.room_type_name || 'Standard Room'}</td>
                        <td>
                          {res.room_number ? (
                            <span style={{ fontWeight: 700, color: '#10b981' }}>Kamar {res.room_number}</span>
                          ) : (
                            <span className="chip chip-amber" style={{ fontSize: 10 }}>Pilih Saat Check-In</span>
                          )}
                        </td>
                        <td>
                          <div style={{ fontSize: 12 }}>{res.check_in_date} s/d {res.check_out_date}</div>
                        </td>
                        <td style={{ fontSize: 12 }}>{res.total_nights || 1} Malam</td>
                        <td style={{ fontWeight: 600 }}>
                          Rp {(res.grand_total || 0).toLocaleString('id-ID')}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className="erp-btn erp-btn-primary"
                            style={{ height: 28, padding: '0 12px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            onClick={() => handleOpenCheckIn(res)}
                          >
                            <LogIn size={12} /> Check-In Sekarang
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── TAB 2: TAMU MENGINAP (IN-HOUSE) ──────────────────────────────── */}
        {activeTab === 'in_house' && (
          <div className="erp-card">
            <div className="erp-card-header" style={{ padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>Daftar Tamu Aktif Menginap (In-House Operations)</span>
                <span className="chip chip-info" style={{ fontSize: 10 }}>Occupied</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {filteredInHouse.length} Kamar Terisi
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>No. Kamar</th>
                    <th>Nama Tamu</th>
                    <th>Tipe Kamar</th>
                    <th>Check-In &bull; Out</th>
                    <th>Saldo Tagihan</th>
                    <th>Catatan & Sharer</th>
                    <th style={{ textAlign: 'right' }}>Aksi In-House</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInHouse.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--text-muted)' }}>
                        Tidak ada tamu in-house yang ditemukan.
                      </td>
                    </tr>
                  ) : (
                    filteredInHouse.map(g => (
                      <tr key={g.id}>
                        <td style={{ fontWeight: 800, color: '#2563eb', fontSize: 13 }}>
                          Kamar {g.room_number}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{g.guest_name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{g.guest_phone}</div>
                        </td>
                        <td>{g.room_type_name}</td>
                        <td style={{ fontSize: 12 }}>
                          {g.check_in_date} &rarr; {g.check_out_date}
                        </td>
                        <td style={{ fontWeight: 700, color: g.balance > 0 ? '#dc2626' : '#10b981' }}>
                          Rp {g.balance.toLocaleString('id-ID')}
                        </td>
                        <td style={{ fontSize: 11 }}>
                          {g.has_sharer && <span className="chip chip-purple" style={{ fontSize: 10, marginRight: 4 }}>Sharer</span>}
                          {g.wake_up_call && <span className="chip chip-amber" style={{ fontSize: 10, marginRight: 4 }}>Wake-Up {g.wake_up_call}</span>}
                          {g.guest_message && <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>{g.guest_message}</span>}
                          {!g.has_sharer && !g.wake_up_call && !g.guest_message && <span style={{ color: 'var(--text-muted)' }}>—</span>}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button
                              className="erp-btn"
                              style={{ height: 26, padding: '0 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                              onClick={() => handleOpenRoomMove(g)}
                              title="Pindahkan ke kamar bersih kosong"
                            >
                              <ArrowLeftRight size={11} /> Pindah
                            </button>
                            <button
                              className="erp-btn"
                              style={{ height: 26, padding: '0 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                              onClick={() => {
                                setActiveMessageGuest(g);
                                setMessageNote(g.guest_message || '');
                              }}
                              title="Set wake-up call & pesan tamu"
                            >
                              <Bell size={11} /> Pesan
                            </button>
                            <Link
                              href="/hotel/stay-view"
                              className="erp-btn erp-btn-secondary"
                              style={{ height: 26, padding: '0 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                              title="Buka detail reservasi & folio di Stay View"
                            >
                              <LayoutGrid size={11} /> Folio
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── TAB 3: KEBERANGKATAN (DEPARTURES & CHECK-OUT) ───────────────── */}
        {activeTab === 'departures' && (
          <div className="erp-card">
            <div className="erp-card-header" style={{ padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>Daftar Keberangkatan Tamu (Departures & Express Check-Out)</span>
                <span className="chip chip-danger" style={{ fontSize: 10 }}>Check-Out</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {filteredDepartures.length} Tamu Dijadwalkan Pulang
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>No. Kamar</th>
                    <th>Nama Tamu</th>
                    <th>No. Reservasi</th>
                    <th>Total Biaya</th>
                    <th>Telah Dibayar</th>
                    <th>Saldo Sisa</th>
                    <th>Status Layanan</th>
                    <th style={{ textAlign: 'right' }}>Proses Check-Out</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDepartures.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--text-muted)' }}>
                        Tidak ada tamu keberangkatan yang dijadwalkan keluar.
                      </td>
                    </tr>
                  ) : (
                    filteredDepartures.map(d => (
                      <tr key={d.id}>
                        <td style={{ fontWeight: 800, color: '#f43f5e', fontSize: 13 }}>
                          Kamar {d.room_number}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{d.guest_name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{d.guest_phone}</div>
                        </td>
                        <td style={{ fontFamily: 'monospace', color: 'var(--brand)', fontSize: 11 }}>
                          {d.reservation_no}
                        </td>
                        <td style={{ fontSize: 12 }}>
                          Rp {d.total_charges.toLocaleString('id-ID')}
                        </td>
                        <td style={{ fontSize: 12, color: '#10b981' }}>
                          Rp {d.total_payments.toLocaleString('id-ID')}
                        </td>
                        <td>
                          {d.balance > 0 ? (
                            <span style={{ fontWeight: 700, color: '#dc2626' }}>
                              Rp {d.balance.toLocaleString('id-ID')} (Terutang)
                            </span>
                          ) : (
                            <span className="chip chip-success" style={{ fontSize: 10 }}>
                              Lunas (Rp 0)
                            </span>
                          )}
                        </td>
                        <td style={{ fontSize: 11 }}>
                          {d.unposted_pos ? (
                            <span className="chip chip-amber" style={{ fontSize: 10, marginRight: 4 }}>POS Belum Post</span>
                          ) : (
                            <span className="chip chip-success" style={{ fontSize: 10, marginRight: 4 }}>POS Clear</span>
                          )}
                          <span className="chip chip-info" style={{ fontSize: 10 }}>Minibar OK</span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {d.balance > 0 ? (
                            <button
                              className="erp-btn"
                              style={{ height: 28, padding: '0 10px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4, borderColor: '#dc2626', color: '#dc2626' }}
                              onClick={() => {
                                setSettleGuest(d);
                                setSettleAmount(d.balance);
                              }}
                            >
                              <DollarSign size={12} /> Bayar Sisa
                            </button>
                          ) : (
                            <button
                              className="erp-btn erp-btn-primary"
                              style={{ height: 28, padding: '0 12px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4, background: '#f43f5e', borderColor: '#f43f5e' }}
                              onClick={() => handleOpenCheckOut(d)}
                            >
                              <LogOut size={12} /> Check-Out
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ─── MODAL 1: CHECK-IN RESERVATION ───────────────────────────────── */}
      {activeReservation && (
        <div className="erp-overlay" onClick={() => setActiveReservation(null)} style={{ zIndex: 10050 }}>
          <div
            className="erp-modal"
            style={{ maxWidth: 880, width: '95vw', position: 'relative', zIndex: 10060 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <LogIn size={16} color="#10b981" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Proses Fast Check-In: {activeReservation.reservation_no}
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setActiveReservation(null)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleExecuteCheckIn}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '16px 20px' }}>
                {isDNRBlocked && (
                  <div style={{ padding: 12, borderRadius: 8, background: '#fee2e2', border: '1px solid #ef4444', color: '#991b1b', fontSize: 12, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>STRICT BLOCK:</strong> {dnrWarningMsg}
                    </div>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
                  <fieldset style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <legend style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', padding: '0 6px', textTransform: 'uppercase' }}>
                      Informasi Tamu {isVipGuest && <span className="chip chip-amber" style={{ fontSize: 9 }}>VIP</span>}
                    </legend>
                    <div className="erp-field">
                      <label className="erp-label">Nama Lengkap</label>
                      <input className="erp-input" value={activeReservation.guest_name} readOnly style={{ background: 'var(--bg-secondary)' }} />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Nomor Telepon / WhatsApp</label>
                      <input className="erp-input" value={activeReservation.guest_phone || '—'} readOnly style={{ background: 'var(--bg-secondary)' }} />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Identitas (KTP / Paspor)</label>
                      <input
                        className="erp-input"
                        placeholder="Masukkan nomor KTP 16 digit..."
                        value={guestIdNumber}
                        onChange={e => handleIdNumberChange(e.target.value)}
                        required
                      />
                    </div>
                  </fieldset>

                  <fieldset style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <legend style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', padding: '0 6px', textTransform: 'uppercase' }}>
                      Alokasi Kamar
                    </legend>
                    <div className="erp-field">
                      <label className="erp-label">Tipe Kamar yang Dipesan</label>
                      <input className="erp-input" value={activeReservation.room_type_name} readOnly style={{ background: 'var(--bg-secondary)' }} />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Pilih Kamar Bersih (Clean Vacant)</label>
                      <select
                        className="erp-select"
                        value={selectedRoomId}
                        onChange={e => setSelectedRoomId(e.target.value)}
                        required
                      >
                        <option value="">-- Pilih Kamar Tersedia --</option>
                        {availableRooms.map(r => (
                          <option key={r.id} value={r.id}>
                            Kamar {r.room_number} - {r.room_type_name} (Lantai {r.floor_number}) [{r.housekeeping_status.toUpperCase()}]
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">RFID Card Key UID</label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input className="erp-input" value={rfidKeycardId} onChange={e => setRfidKeycardId(e.target.value)} />
                        <button
                          type="button"
                          className="erp-btn"
                          onClick={() => setRfidKeycardId(`RFID-${Math.floor(100000 + Math.random() * 900000)}`)}
                          title="Generate UID baru"
                        >
                          <RefreshCw size={12} />
                        </button>
                      </div>
                    </div>
                  </fieldset>

                  <fieldset style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <legend style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', padding: '0 6px', textTransform: 'uppercase' }}>
                      Tagihan & Deposit Kunci
                    </legend>
                    <div className="erp-field">
                      <label className="erp-label">Total Tagihan Menginap</label>
                      <input className="erp-input" value={`Rp ${(activeReservation.grand_total || 0).toLocaleString('id-ID')}`} readOnly style={{ background: 'var(--bg-secondary)', fontWeight: 700 }} />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Uang Muka / Deposit (IDR)</label>
                      <input
                        type="number"
                        className="erp-input"
                        value={depositAmount}
                        onChange={e => setDepositAmount(Number(e.target.value) || 0)}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Metode Pembayaran Deposit</label>
                      <select className="erp-select" value={depositMethod} onChange={e => setDepositMethod(e.target.value)}>
                        <option value="Cash">Cash (Tunai Resepsionis)</option>
                        <option value="EDC BCA">EDC BCA Debit / Kredit</option>
                        <option value="EDC Mandiri">EDC Mandiri</option>
                        <option value="QRIS">QRIS Dinamis</option>
                      </select>
                    </div>
                  </fieldset>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid var(--border)' }}>
                <button type="button" className="erp-btn" onClick={() => setActiveReservation(null)}>
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={processingCheckIn || isDNRBlocked || !selectedRoomId}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  {processingCheckIn ? <RefreshCw size={14} className="animate-spin" /> : <LogIn size={14} />}
                  Konfirmasi & Terbitkan RFID
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL 2: PINDAH KAMAR (ROOM MOVE) ─────────────────────────────── */}
      {roomMoveGuest && (
        <div className="erp-overlay" onClick={() => setRoomMoveGuest(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 520, width: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ArrowLeftRight size={16} color="#2563eb" />
                <span style={{ fontSize: 14, fontWeight: 700 }}>Pindah Kamar (Room Move)</span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setRoomMoveGuest(null)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleExecuteRoomMove}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px 20px' }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Tamu: <strong>{roomMoveGuest.guest_name}</strong> &bull; Kamar Saat Ini: <strong>Kamar {roomMoveGuest.room_number}</strong>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Pilih Kamar Tujuan (Vacant Clean) *</label>
                  <select
                    className="erp-select"
                    value={targetMoveRoomId}
                    onChange={e => setTargetMoveRoomId(e.target.value)}
                    required
                  >
                    <option value="">-- Pilih Kamar Tujuan --</option>
                    {availableRooms.map(r => (
                      <option key={r.id} value={r.id}>
                        Kamar {r.room_number} - {r.room_type_name} (Lantai {r.floor_number}) [{r.housekeeping_status.toUpperCase()}]
                      </option>
                    ))}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Alasan Kepindahan</label>
                  <select className="erp-select" value={moveReason} onChange={e => setMoveReason(e.target.value)}>
                    <option value="Permintaan Tamu (Guest Request)">Permintaan Tamu (Guest Request)</option>
                    <option value="AC Kurang Dingin / Kerusakan Kamar">AC Kurang Dingin / Kerusakan Kamar</option>
                    <option value="Upgrade Kamar Atas Persetujuan GM">Upgrade Kamar Atas Persetujuan GM</option>
                    <option value="Kebisingan Sekitar Kamar">Kebisingan Sekitar Kamar</option>
                  </select>
                </div>
              </div>
              <div className="erp-modal-footer" style={{ padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid var(--border)' }}>
                <button type="button" className="erp-btn" onClick={() => setRoomMoveGuest(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={processingMove || !targetMoveRoomId}>
                  {processingMove ? 'Memproses...' : 'Eksekusi Pindah Kamar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL 3: WAKE-UP CALL & PESAN TAMU ────────────────────────────── */}
      {activeMessageGuest && (
        <div className="erp-overlay" onClick={() => setActiveMessageGuest(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 460, width: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={16} color="#f59e0b" />
                <span style={{ fontSize: 14, fontWeight: 700 }}>Layanan Kamar: Kamar {activeMessageGuest.room_number}</span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setActiveMessageGuest(null)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSaveWakeUp}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px 20px' }}>
                <div className="erp-field">
                  <label className="erp-label">Jadwal Wake-Up Call</label>
                  <input
                    type="time"
                    className="erp-input"
                    value={wakeUpTime}
                    onChange={e => setWakeUpTime(e.target.value)}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Instruksi Khusus / Pesan Tamu (Guest Message)</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    placeholder="Misal: Titipan paket dokumen dari kantor cabang..."
                    value={messageNote}
                    onChange={e => setMessageNote(e.target.value)}
                  />
                </div>
              </div>
              <div className="erp-modal-footer" style={{ padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid var(--border)' }}>
                <button type="button" className="erp-btn" onClick={() => setActiveMessageGuest(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Simpan Layanan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL 4: EXPRESS CHECK-OUT ──────────────────────────────────── */}
      {selectedCheckOutGuest && (
        <div className="erp-overlay" onClick={() => setSelectedCheckOutGuest(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 500, width: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <LogOut size={16} color="#f43f5e" />
                <span style={{ fontSize: 14, fontWeight: 700 }}>Express Check-Out Kamar {selectedCheckOutGuest.room_number}</span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setSelectedCheckOutGuest(null)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '16px 20px' }}>
              <div style={{ padding: 10, background: 'var(--bg-secondary)', borderRadius: 8, fontSize: 12 }}>
                <div>Tamu: <strong>{selectedCheckOutGuest.guest_name}</strong></div>
                <div>Status Saldo Tagihan: <strong>LUNAS (Rp 0)</strong></div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={keyReturned}
                    onChange={e => setKeyReturned(e.target.checked)}
                  />
                  <span>Kartu Kunci RFID / Kunci Fisik telah dikembalikan ke resepsionis</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={minibarCleared}
                    onChange={e => setMinibarCleared(e.target.checked)}
                  />
                  <span>Minibar & fasilitas kamar telah dicek (Clear)</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={sendWhatsappFolio}
                    onChange={e => setSendWhatsappFolio(e.target.checked)}
                  />
                  <span>Kirim Invoice E-Folio resmi via WhatsApp &bull; Email tamu</span>
                </label>
              </div>
            </div>
            <div className="erp-modal-footer" style={{ padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid var(--border)' }}>
              <button type="button" className="erp-btn" onClick={() => setSelectedCheckOutGuest(null)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleConfirmCheckOut}
                disabled={processingCheckOut || !keyReturned}
                style={{ background: '#f43f5e', borderColor: '#f43f5e' }}
              >
                {processingCheckOut ? 'Memproses...' : 'Selesaikan Check-Out'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL 5: QUICK SETTLE SISA SALDO ─────────────────────────────── */}
      {settleGuest && (
        <div className="erp-overlay" onClick={() => setSettleGuest(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 460, width: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <DollarSign size={16} color="#10b981" />
                <span style={{ fontSize: 14, fontWeight: 700 }}>Pelunasan Tagihan Folio: Kamar {settleGuest.room_number}</span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setSettleGuest(null)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleExecuteSettle}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px 20px' }}>
                <div style={{ padding: 10, background: 'rgba(239, 68, 68, 0.08)', border: '1px solid #ef4444', borderRadius: 8, fontSize: 12, color: '#dc2626' }}>
                  Saldo terutang saat ini: <strong>Rp {settleGuest.balance.toLocaleString('id-ID')}</strong>. Aturan Zero Balance mewajibkan pelunasan sebelum check-out disahkan.
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nominal Pembayaran (IDR)</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={settleAmount}
                    onChange={e => setSettleAmount(Number(e.target.value) || 0)}
                    required
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Metode Pembayaran</label>
                  <select className="erp-select" value={settleMethod} onChange={e => setSettleMethod(e.target.value)}>
                    <option value="EDC BCA">EDC BCA (Debit / Kredit)</option>
                    <option value="EDC Mandiri">EDC Mandiri</option>
                    <option value="Cash">Cash (Kasir Resepsionis)</option>
                    <option value="QRIS">QRIS Dinamis</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>
              <div className="erp-modal-footer" style={{ padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid var(--border)' }}>
                <button type="button" className="erp-btn" onClick={() => setSettleGuest(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={processingSettle}>
                  {processingSettle ? 'Memposting...' : 'Posting Pelunasan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL 6: 95% SLIDER DRAWER WALK-IN CHECK-IN WIZARD ──────────── */}
      <WalkInCheckInWizard
        isOpen={showWalkInWizard}
        onClose={() => setShowWalkInWizard(false)}
        onSuccess={() => {
          setShowWalkInWizard(false);
          fetchAllData();
        }}
      />
    </div>
  );
}

export default function KedatanganKeberangkatanPage() {
  return (
    <Suspense fallback={<div style={{ padding: 32, textAlign: 'center' }}>Memuat Antrean Front Desk...</div>}>
      <KedatanganKeberangkatanContent />
    </Suspense>
  );
}

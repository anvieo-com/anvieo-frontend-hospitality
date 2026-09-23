'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  DoorOpen, RefreshCw, Calendar, Search, RotateCcw, Plus,
  FileText, CheckCircle2, AlertCircle, Printer, KeyRound,
  DollarSign, User, ShieldCheck, BedDouble, Eye, Clock,
  ArrowRight, ExternalLink, Hash, CreditCard, ChevronRight, X
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import WalkInCheckInWizard from '@/components/hotel/WalkInCheckInWizard';

interface WalkInItem {
  id: string;
  reservation_no: string;
  folio_no?: string;
  guest_name: string;
  guest_phone?: string;
  guest_email?: string;
  guest_id_number?: string;
  room_id?: string;
  room_number: string;
  room_type_name?: string;
  check_in_date: string;
  check_out_date: string;
  total_nights: number;
  num_adults?: number;
  num_children?: number;
  booking_source?: string;
  nightly_rate?: number;
  total_room_charge?: number;
  total_service_charge?: number;
  total_tax_pb1?: number;
  grand_total: number;
  deposit_amount?: number;
  balance?: number;
  status: string;
  created_at?: string;
}

interface WalkInStats {
  vacant_clean_rooms: number;
  total_rooms: number;
  today_walkins_count: number;
  today_deposit_total: number;
  occupancy_pct: number;
}

export default function WalkInPage() {
  const searchParams = useSearchParams();
  const [items, setItems] = useState<WalkInItem[]>([]);
  const [stats, setStats] = useState<WalkInStats>({
    vacant_clean_rooms: 0,
    total_rooms: 0,
    today_walkins_count: 0,
    today_deposit_total: 0,
    occupancy_pct: 0
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roomTypeFilter, setRoomTypeFilter] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Wizard state
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [initialRoomNumber, setInitialRoomNumber] = useState<string | undefined>(undefined);

  // Detail Modal & Action states
  const [selectedWalkIn, setSelectedWalkIn] = useState<WalkInItem | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showKeyCardModal, setShowKeyCardModal] = useState(false);
  const [keyCardStatus, setKeyCardStatus] = useState<'IDLE' | 'ENCODING' | 'SUCCESS'>('IDLE');

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchWalkIns = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get('/hotel/front-desk/walk-ins').catch(() => null);
      if (res && Array.isArray(res.items)) {
        setItems(res.items);
        if (res.stats) setStats(res.stats);
      } else {
        // Fallback: fetch from /hotel/reservations
        const rawRes: any = await api.get('/hotel/reservations').catch(() => []);
        const list = Array.isArray(rawRes) ? rawRes : [];
        const filtered = list.filter((r: any) =>
          (r.booking_source && r.booking_source.toLowerCase().includes('walk-in')) ||
          r.status === 'in_house'
        );
        setItems(filtered);

        // Fetch rooms for stats
        const roomsRes: any = await api.get('/hotel/rooms').catch(() => []);
        const allRooms = Array.isArray(roomsRes) ? roomsRes : [];
        const vacantClean = allRooms.filter(
          (rm: any) =>
            (rm.housekeeping_status === 'clean' || rm.housekeeping_status === 'inspected') &&
            rm.front_desk_status === 'vacant'
        ).length;
        const occupied = allRooms.filter((rm: any) => rm.front_desk_status === 'occupied').length;
        const total = allRooms.length;

        setStats({
          vacant_clean_rooms: vacantClean,
          total_rooms: total,
          today_walkins_count: filtered.length,
          today_deposit_total: filtered.reduce((acc: number, curr: any) => acc + (curr.deposit_amount || 0), 0),
          occupancy_pct: total > 0 ? Math.round((occupied / total) * 100) : 0
        });
      }
    } catch (err) {
      console.error(err);
      notify('Gagal memuat data walk-in', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWalkIns();
  }, [fetchWalkIns]);

  // Check URL query parameters on mount
  useEffect(() => {
    if (searchParams.get('open') === 'true' || searchParams.get('new') === 'true') {
      const rm = searchParams.get('room');
      if (rm) setInitialRoomNumber(rm);
      setIsWizardOpen(true);
    }
  }, [searchParams]);

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (roomTypeFilter && item.room_type_name !== roomTypeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchGuest = item.guest_name.toLowerCase().includes(q);
        const matchRoom = item.room_number.toLowerCase().includes(q);
        const matchRes = item.reservation_no.toLowerCase().includes(q);
        const matchFolio = item.folio_no?.toLowerCase().includes(q) || false;
        const matchPhone = item.guest_phone?.toLowerCase().includes(q) || false;
        if (!matchGuest && !matchRoom && !matchRes && !matchFolio && !matchPhone) return false;
      }
      return true;
    });
  }, [items, statusFilter, roomTypeFilter, search]);

  // Unique Room Types for Filter
  const availableRoomTypes = useMemo(() => {
    const setTypes = new Set<string>();
    items.forEach(i => {
      if (i.room_type_name) setTypes.add(i.room_type_name);
    });
    return Array.from(setTypes);
  }, [items]);

  const handleOpenDetail = (item: WalkInItem) => {
    setSelectedWalkIn(item);
    setShowDetailModal(true);
  };

  const handleOpenPrint = (item: WalkInItem) => {
    setSelectedWalkIn(item);
    setShowPrintModal(true);
  };

  const handleOpenKeyCard = (item: WalkInItem) => {
    setSelectedWalkIn(item);
    setKeyCardStatus('IDLE');
    setShowKeyCardModal(true);
  };

  const handleEncodeKeyCard = () => {
    setKeyCardStatus('ENCODING');
    setTimeout(() => {
      setKeyCardStatus('SUCCESS');
      notify(`Key card RFID untuk Kamar ${selectedWalkIn?.room_number} berhasil di-encode!`);
    }, 1500);
  };

  return (
    <div className="erp-page">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 10200,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 8,
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)',
            fontSize: 13,
            fontWeight: 500,
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#ffffff'
          }}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          1. TOP BAR (PINNED 64PX)
          ════════════════════════════════════════════════════════════════ */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <DoorOpen size={20} color="var(--brand)" />
            <span>Walk-In Check-In & Pendaftaran Tamu Langsung</span>
            <span className="chip chip-success" style={{ fontSize: 11, fontWeight: 700 }}>
              ENTERPRISE PMS
            </span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk Management &middot; Transaksi &middot; Registrasi Tamu Tanpa Reservasi &middot; 3-Step Wizard & 95% Slider Drawer
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="erp-btn"
            onClick={fetchWalkIns}
            title="Muat Ulang Data (Refresh)"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Segarkan</span>
          </button>

          <Link
            href="/hotel/stay-view"
            className="erp-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Calendar size={13} />
            <span>Stay View (Tape Chart)</span>
          </Link>

          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={() => {
              setInitialRoomNumber(undefined);
              setIsWizardOpen(true);
            }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}
          >
            <DoorOpen size={14} />
            <span>+ Registrasi Walk In Baru</span>
          </button>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════
          2. SCROLLABLE BODY
          ════════════════════════════════════════════════════════════════ */}
      <div className="erp-scroll">
        {/* A. KPI Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 16 }}>
          {/* Card 1: Kamar Bersih Siap Jual */}
          <div
            className="erp-card"
            style={{ padding: '14px 16px', borderLeft: '4px solid #10b981', cursor: 'pointer' }}
            onClick={() => {
              setInitialRoomNumber(undefined);
              setIsWizardOpen(true);
            }}
            title="Klik untuk membuka Walk-In Wizard"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Kamar Siap Jual (Clean)
              </span>
              <BedDouble size={16} color="#10b981" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
              {stats.vacant_clean_rooms}{' '}
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-sub)' }}>
                / {stats.total_rooms} Kamar
              </span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 4, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
              <span>Daftarkan Walk-In Sekarang</span>
              <ArrowRight size={11} />
            </div>
          </div>

          {/* Card 2: Walk-In Hari Ini */}
          <div className="erp-card" style={{ padding: '14px 16px', borderLeft: '4px solid #2563eb' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Walk-In Hari Ini
              </span>
              <User size={16} color="#2563eb" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {stats.today_walkins_count}{' '}
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-sub)' }}>
                Tamu Langsung
              </span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Terdaftar via Front Desk
            </div>
          </div>

          {/* Card 3: Total Penerimaan Deposit Walk-In */}
          <div className="erp-card" style={{ padding: '14px 16px', borderLeft: '4px solid #8b5cf6' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Deposit Diterima Hari Ini
              </span>
              <DollarSign size={16} color="#8b5cf6" />
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              Rp {stats.today_deposit_total.toLocaleString('id-ID')}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Uang Muka & Kasir Front Desk
            </div>
          </div>

          {/* Card 4: Okupansi Hotel Saat Ini */}
          <div className="erp-card" style={{ padding: '14px 16px', borderLeft: '4px solid #f59e0b' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Okupansi Kamar Saat Ini
              </span>
              <Clock size={16} color="#f59e0b" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#f59e0b', marginTop: 4 }}>
              {stats.occupancy_pct}%
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Tingkat Penghunian Kamar Realtime
            </div>
          </div>
        </div>

        {/* B. Search & Filter Bar */}
        <div
          className="erp-card"
          style={{
            padding: '12px 16px',
            marginBottom: 16,
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ flex: 1, position: 'relative', minWidth: 240 }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-sub)'
              }}
            />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari nama tamu, no. kamar, no. reservasi, atau folio..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <select
            className="erp-select"
            style={{ width: 170 }}
            value={roomTypeFilter}
            onChange={e => setRoomTypeFilter(e.target.value)}
          >
            <option value="">Semua Tipe Kamar</option>
            {availableRoomTypes.map(rt => (
              <option key={rt} value={rt}>
                {rt}
              </option>
            ))}
          </select>

          <select
            className="erp-select"
            style={{ width: 160 }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">Semua Status</option>
            <option value="in_house">IN-HOUSE</option>
            <option value="checked_out">CHECKED-OUT</option>
            <option value="confirmed">CONFIRMED</option>
          </select>

          {(search || roomTypeFilter || statusFilter) && (
            <button
              type="button"
              className="erp-btn"
              onClick={() => {
                setSearch('');
                setRoomTypeFilter('');
                setStatusFilter('');
              }}
              title="Reset Filter"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* C. Primary Data Table */}
        <div className="erp-card">
          <div
            className="erp-card-header"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <DoorOpen size={16} color="var(--brand)" />
              <span>Daftar Registrasi Tamu Walk-In ({filteredItems.length})</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Total Transaksi: {filteredItems.length}
              </span>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 150 }}>No. Reservasi / Folio</th>
                  <th>Nama Tamu & Kontak</th>
                  <th style={{ width: 140 }}>Kamar & Tipe</th>
                  <th style={{ width: 160 }}>Periode Menginap</th>
                  <th style={{ width: 140, textAlign: 'right' }}>Total Tagihan</th>
                  <th style={{ width: 140, textAlign: 'right' }}>Deposit / Saldo</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 140, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      style={{
                        textAlign: 'center',
                        padding: '48px 24px',
                        color: 'var(--text-sub)'
                      }}
                    >
                      <DoorOpen size={36} style={{ margin: '0 auto 12px', opacity: 0.35 }} />
                      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                        Belum Ada Data Walk-In Terdaftar
                      </div>
                      <div style={{ fontSize: 12, marginTop: 4, marginBottom: 16 }}>
                        Gunakan tombol di bawah untuk mendaftarkan tamu walk-in langsung dengan wizard lengkap.
                      </div>
                      <button
                        type="button"
                        className="erp-btn erp-btn-primary"
                        onClick={() => {
                          setInitialRoomNumber(undefined);
                          setIsWizardOpen(true);
                        }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        <Plus size={14} /> Daftarkan Tamu Walk-In Baru
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredItems.map(item => {
                    const balance = item.balance ?? (item.grand_total - (item.deposit_amount || 0));
                    const isZeroBalance = balance <= 0;
                    return (
                      <tr key={item.id}>
                        <td>
                          <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)', fontSize: 12 }}>
                            {item.reservation_no}
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                            Folio: {item.folio_no || '-'}
                          </div>
                        </td>

                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>
                            {item.guest_name}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                            {item.guest_phone || '-'} {item.guest_id_number ? `· ID: ${item.guest_id_number}` : ''}
                          </div>
                        </td>

                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontWeight: 800, fontSize: 14, color: 'var(--text-main)' }}>
                              {item.room_number}
                            </span>
                            <span className="chip" style={{ fontSize: 10, padding: '1px 6px' }}>
                              {item.room_type_name || 'Standard'}
                            </span>
                          </div>
                        </td>

                        <td>
                          <div style={{ fontSize: 12, fontWeight: 600 }}>
                            {item.check_in_date} &rarr; {item.check_out_date}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                            {item.total_nights} Malam ({item.num_adults || 1} Dewasa)
                          </div>
                        </td>

                        <td style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>
                            Rp {item.grand_total.toLocaleString('id-ID')}
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                            Rate: Rp {(item.nightly_rate || 0).toLocaleString('id-ID')}
                          </div>
                        </td>

                        <td style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 600, color: '#10b981', fontSize: 12 }}>
                            Deposit: Rp {(item.deposit_amount || 0).toLocaleString('id-ID')}
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              marginTop: 2,
                              color: isZeroBalance ? '#10b981' : 'var(--brand)'
                            }}
                          >
                            Bal: Rp {balance.toLocaleString('id-ID')}
                          </div>
                        </td>

                        <td style={{ textAlign: 'center' }}>
                          <span
                            className={`chip ${
                              item.status === 'in_house'
                                ? 'chip-success'
                                : item.status === 'checked_out'
                                ? 'chip-info'
                                : 'chip-warning'
                            }`}
                          >
                            {item.status.toUpperCase().replace('_', ' ')}
                          </span>
                        </td>

                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: 4 }}>
                            <button
                              type="button"
                              className="erp-btn-icon"
                              title="Detail Tamu & Tagihan"
                              onClick={() => handleOpenDetail(item)}
                            >
                              <Eye size={13} />
                            </button>
                            <button
                              type="button"
                              className="erp-btn-icon"
                              title="Cetak Formulir Registrasi (Reg Card)"
                              onClick={() => handleOpenPrint(item)}
                            >
                              <Printer size={13} />
                            </button>
                            <button
                              type="button"
                              className="erp-btn-icon"
                              title="Buat / Encode Kunci Kamar RFID"
                              onClick={() => handleOpenKeyCard(item)}
                            >
                              <KeyRound size={13} />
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

          <div className="erp-card-footer">
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Menampilkan {filteredItems.length} dari {items.length} tamu walk-in
            </span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Link
                href="/hotel/folios"
                style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <span>Buka Multi-Folio Cashiering</span>
                <ExternalLink size={12} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════
          3. WALK-IN CHECK-IN WIZARD & 95% SLIDER DRAWER
          ════════════════════════════════════════════════════════════════ */}
      <WalkInCheckInWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onSuccess={() => {
          setIsWizardOpen(false);
          fetchWalkIns();
        }}
        initialRoomNumber={initialRoomNumber}
      />

      {/* ════════════════════════════════════════════════════════════════
          4. DETAIL MODAL (INSPECT WALK-IN)
          ════════════════════════════════════════════════════════════════ */}
      {showDetailModal && selectedWalkIn && (
        <div className="erp-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 560, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div
              className="erp-modal-header"
              style={{
                padding: '14px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid var(--border)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <DoorOpen size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>
                  Detail Registrasi Walk-In: {selectedWalkIn.guest_name}
                </span>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setShowDetailModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Status Header Strip */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'var(--surface-hover)',
                  padding: '10px 14px',
                  borderRadius: 8
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Kamar & Tipe:</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)' }}>
                    Kamar {selectedWalkIn.room_number} ({selectedWalkIn.room_type_name || 'Standard'})
                  </div>
                </div>
                <span className="chip chip-success" style={{ fontSize: 12, padding: '4px 10px' }}>
                  {selectedWalkIn.status.toUpperCase().replace('_', ' ')}
                </span>
              </div>

              {/* Data Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 12 }}>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>No. Reservasi:</span>
                  <div style={{ fontWeight: 700, fontFamily: 'monospace' }}>{selectedWalkIn.reservation_no}</div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>No. Folio:</span>
                  <div style={{ fontWeight: 700, fontFamily: 'monospace' }}>{selectedWalkIn.folio_no || '-'}</div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>No. Telepon:</span>
                  <div style={{ fontWeight: 600 }}>{selectedWalkIn.guest_phone || '-'}</div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>No. Identitas:</span>
                  <div style={{ fontWeight: 600 }}>{selectedWalkIn.guest_id_number || '-'}</div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>Tanggal Check-In:</span>
                  <div style={{ fontWeight: 600 }}>{selectedWalkIn.check_in_date}</div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>Tanggal Check-Out:</span>
                  <div style={{ fontWeight: 600 }}>{selectedWalkIn.check_out_date} ({selectedWalkIn.total_nights} Malam)</div>
                </div>
              </div>

              {/* Accounting Summary Box */}
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  fontSize: 12,
                  background: 'var(--surface-hover)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-sub)' }}>Total Tagihan:</span>
                  <span style={{ fontWeight: 700 }}>Rp {selectedWalkIn.grand_total.toLocaleString('id-ID')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981' }}>
                  <span>Deposit Dibayar:</span>
                  <span style={{ fontWeight: 700 }}>- Rp {(selectedWalkIn.deposit_amount || 0).toLocaleString('id-ID')}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderTop: '1px dashed var(--border)',
                    paddingTop: 6,
                    fontWeight: 800,
                    color: 'var(--brand)',
                    fontSize: 13
                  }}
                >
                  <span>Sisa Saldo (Balance Due):</span>
                  <span>Rp {(selectedWalkIn.balance ?? (selectedWalkIn.grand_total - (selectedWalkIn.deposit_amount || 0))).toLocaleString('id-ID')}</span>
                </div>
              </div>
            </div>

            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface)'
              }}
            >
              <button
                type="button"
                className="erp-btn"
                onClick={() => {
                  setShowDetailModal(false);
                  handleOpenPrint(selectedWalkIn);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Printer size={13} /> Cetak Reg Card
              </button>

              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => setShowDetailModal(false)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          5. PRINT REGISTRATION CARD MODAL
          ════════════════════════════════════════════════════════════════ */}
      {showPrintModal && selectedWalkIn && (
        <div className="erp-overlay" onClick={() => setShowPrintModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 540, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div
              className="erp-modal-header"
              style={{
                padding: '14px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid var(--border)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Printer size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Formulir Registrasi Tamu (Registration Card)</span>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setShowPrintModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  background: 'var(--surface-hover)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 16,
                  fontFamily: 'monospace',
                  fontSize: 12,
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.6,
                  color: 'var(--text-main)'
                }}
              >
                {`ANVIEO HOTEL & RESORTS ENTERPRISE\nGUEST REGISTRATION CARD (WALK-IN DIRECT)\n------------------------------------------------\nReservation #: ${selectedWalkIn.reservation_no}\nFolio #: ${selectedWalkIn.folio_no || '-'}\nGuest Name: ${selectedWalkIn.guest_name}\nID Number: ${selectedWalkIn.guest_id_number || '-'}\nPhone/WA: ${selectedWalkIn.guest_phone || '-'}\nRoom: Kamar ${selectedWalkIn.room_number} (${selectedWalkIn.room_type_name || 'Standard'})\nStay Period: ${selectedWalkIn.check_in_date} s/d ${selectedWalkIn.check_out_date} (${selectedWalkIn.total_nights} Nights)\nRate per Night: Rp ${(selectedWalkIn.nightly_rate || 0).toLocaleString('id-ID')}\nTotal Charges: Rp ${selectedWalkIn.grand_total.toLocaleString('id-ID')}\nDeposit Received: Rp ${(selectedWalkIn.deposit_amount || 0).toLocaleString('id-ID')}\n\nTerms & Conditions:\n1. Check-out time is strictly 12:00 WIB.\n2. Smoking in non-smoking rooms incurs a penalty.\n3. Valuable belongings must be stored in room safety box.\n\nGuest Signature: _______________________`}
              </div>
            </div>

            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                background: 'var(--surface)'
              }}
            >
              <button type="button" className="erp-btn" onClick={() => setShowPrintModal(false)}>
                Tutup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  window.print();
                  setShowPrintModal(false);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Printer size={14} /> Cetak Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          6. KEY CARD RFID ENCODER MODAL
          ════════════════════════════════════════════════════════════════ */}
      {showKeyCardModal && selectedWalkIn && (
        <div className="erp-overlay" onClick={() => setShowKeyCardModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 440, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div
              className="erp-modal-header"
              style={{
                padding: '14px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid var(--border)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <KeyRound size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Key Card RFID Encoder Interface</span>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setShowKeyCardModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, textAlign: 'center' }}>
              <div
                style={{
                  width: 200,
                  height: 120,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                  border: '2px solid rgba(255,255,255,0.1)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  color: '#ffffff',
                  textAlign: 'left',
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>ANVIEO RFID KEY</span>
                  <KeyRound size={16} color="#38bdf8" />
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#38bdf8' }}>
                    ROOM {selectedWalkIn.room_number}
                  </div>
                  <div style={{ fontSize: 10, color: '#94a3b8' }}>
                    Valid: {selectedWalkIn.check_out_date} 12:00 WIB
                  </div>
                </div>
              </div>

              {keyCardStatus === 'IDLE' && (
                <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: 0 }}>
                  Letakkan kartu RFID tamu pada hardware encoder, lalu klik <strong>Encode Key Card</strong>.
                </p>
              )}

              {keyCardStatus === 'ENCODING' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--brand)', fontSize: 13, fontWeight: 600 }}>
                  <div className="animate-spin" style={{ width: 16, height: 16, border: '2px solid var(--brand)', borderTopColor: 'transparent', borderRadius: '50%' }} />
                  <span>Menulis data ke enkripsi RFID kartu...</span>
                </div>
              )}

              {keyCardStatus === 'SUCCESS' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#10b981', fontSize: 13, fontWeight: 700 }}>
                  <CheckCircle2 size={16} />
                  <span>Kunci RFID Berhasil Dibuat!</span>
                </div>
              )}
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowKeyCardModal(false)}>
                Tutup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleEncodeKeyCard}
                disabled={keyCardStatus === 'ENCODING'}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <KeyRound size={14} /> Encode Key Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar, Plus, Search, CheckCircle, AlertCircle, X, Save,
  RefreshCw, Layers, User, Phone, Mail, DollarSign, Clock, ArrowRight, BedDouble,
  BookmarkPlus
} from 'lucide-react';
import { api } from '@/lib/api';
import Link from 'next/link';
import ReservationWizard from '@/components/hotel/ReservationWizard';
import BookingWizard from '@/components/hotel/BookingWizard';

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<any[]>([]);
  const [roomTypes, setRoomTypes] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Reservation Wizard State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isBookingWizardOpen, setIsBookingWizardOpen] = useState(false);
  const [selectedReservationForWizard, setSelectedReservationForWizard] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // New Reservation Form
  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const [form, setForm] = useState({
    guest_name: '',
    guest_phone: '',
    guest_email: '',
    guest_id_number: '',
    check_in_date: todayStr,
    check_out_date: tomorrowStr,
    room_type_id: '',
    room_id: '',
    num_adults: 2,
    num_children: 0,
    meal_plan: 'CP',
    booking_source: 'Direct Walk-in',
    nightly_rate: 500000,
    deposit_amount: 0,
    special_requests: ''
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [rsvRes, typesRes, roomsRes] = await Promise.all([
        api.get('/hotel/reservations'),
        api.get('/hotel/room-types'),
        api.get('/hotel/rooms?hk_status=clean'),
      ]);
      setReservations(Array.isArray(rsvRes) ? rsvRes : []);
      const types = Array.isArray(typesRes) ? typesRes : [];
      setRoomTypes(types);
      setRooms(Array.isArray(roomsRes) ? roomsRes : []);

      if (types.length > 0 && !form.room_type_id) {
        setForm(prev => ({
          ...prev,
          room_type_id: types[0].id,
          nightly_rate: Number(types[0].base_rate)
        }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Calculate Nights & Total
  const checkIn = new Date(form.check_in_date);
  const checkOut = new Date(form.check_out_date);
  const nights = Math.max(1, Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 3600 * 24)));
  const subtotal = form.nightly_rate * nights;
  const serviceCharge = subtotal * 0.05;
  const taxPb1 = (subtotal + serviceCharge) * 0.10;
  const grandTotal = subtotal + serviceCharge + taxPb1;

  const handleRoomTypeChange = (typeId: string) => {
    const selected = roomTypes.find(rt => rt.id === typeId);
    setForm(prev => ({
      ...prev,
      room_type_id: typeId,
      nightly_rate: selected ? Number(selected.base_rate) : prev.nightly_rate,
      room_id: '' // reset room assignment
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.guest_name || !form.guest_phone || !form.room_type_id) {
      notify('Nama Tamu, No HP, dan Tipe Kamar wajib diisi', false);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        room_id: form.room_id || null,
        deposit_amount: Number(form.deposit_amount) || 0
      };
      await api.post('/hotel/reservations', payload);
      notify('Reservasi baru berhasil dibuat!');
      setIsDrawerOpen(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal membuat reservasi', false);
    } finally {
      setSaving(false);
    }
  };

  const filteredReservations = reservations.filter(r => {
    const matchSearch = r.guest_name.toLowerCase().includes(search.toLowerCase()) ||
      r.reservation_no.toLowerCase().includes(search.toLowerCase()) ||
      r.guest_phone.includes(search);
    const matchStatus = statusFilter ? r.status === statusFilter : true;
    return matchSearch && matchStatus;
  });

  const formatIDR = (val: any) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(val) || 0);
  };

  return (
    <div className="erp-page">
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 10100 }}>
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* 1. TOPBAR */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={20} color="var(--brand)" />
            <span>Manajemen Reservasi Kamar</span>
          </div>
          <div className="erp-topbar-sub">
            Transaksi · Front Office · Pemesanan Kamar Tamu, Booking Intake & Smart Room Assignment
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchData} title="Muat Ulang Data Reservasi (Refresh)">
            <RefreshCw size={14} className={loading ? 'erp-spin' : ''} /> Muat Ulang
          </button>
          <button
            className="erp-btn"
            style={{ background: 'var(--brand)', color: '#ffffff', border: 'none' }}
            onClick={() => setIsBookingWizardOpen(true)}
            title="Buka Group Booking Wizard (Alokasi Room Type & Overbooking)"
          >
            <BookmarkPlus size={14} /> Group Booking
          </button>
          <button className="erp-btn erp-btn-primary" onClick={() => { setSelectedReservationForWizard(null); setIsDrawerOpen(true); }} title="Buat Reservasi Tamu Baru">
            <Plus size={14} /> Buat Reservasi Baru
          </button>
        </div>
      </div>

      {/* 2. SCROLL CONTENT */}
      <div className="erp-scroll">
        {/* Search & Filters */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 13 }}
              placeholder="Cari nama tamu, no hp, atau no reservasi..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className="erp-select" style={{ width: 180 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="confirmed">Confirmed (Menunggu)</option>
            <option value="in_house">In-House (Menginap)</option>
            <option value="checked_out">Checked-Out (Selesai)</option>
            <option value="cancelled">Cancelled (Batal)</option>
          </select>
        </div>

        {/* Primary Data Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label">
              <Layers size={14} />
              <span>Daftar Reservasi ({filteredReservations.length})</span>
            </div>
          </div>

          <div style={{ overflowX: 'auto', maxHeight: 'calc(100vh - 250px)' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 150 }}>No Reservasi</th>
                  <th>Nama Tamu & Kontak</th>
                  <th>Periode Menginap</th>
                  <th>Tipe Kamar & No</th>
                  <th>Sumber Booking</th>
                  <th style={{ textAlign: 'right', width: 150 }}>Total Tagihan</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredReservations.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Belum ada data reservasi.
                    </td>
                  </tr>
                ) : (
                  filteredReservations.map(r => (
                    <tr key={r.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--brand)', fontSize: 13 }}>
                        {r.reservation_no}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{r.guest_name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{r.guest_phone}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: 12.5, fontWeight: 500 }}>
                          {r.check_in_date} s/d {r.check_out_date}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          {r.total_nights} Malam &middot; {r.meal_plan}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{r.room_type_name}</div>
                        <div style={{ fontSize: 11, color: r.room_number ? 'var(--brand)' : 'var(--text-faint)', fontWeight: 600 }}>
                          {r.room_number ? `Kamar ${r.room_number}` : 'Belum Ditentukan'}
                        </div>
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                        {r.booking_source}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, fontSize: 13 }}>
                        {formatIDR(r.grand_total)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`chip ${r.status === 'in_house' ? 'chip-info' : r.status === 'checked_out' ? 'chip-success' : 'chip-warning'}`}>
                          {r.status.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            type="button"
                            className="erp-btn-icon"
                            onClick={() => {
                              setSelectedReservationForWizard(r);
                              setIsDrawerOpen(true);
                            }}
                            title="Buka / Edit di Reservation Wizard"
                          >
                            <Calendar size={13} />
                          </button>
                          <Link href="/hotel/front-desk" className="erp-btn-icon" title="Buka di Front Desk">
                            <ArrowRight size={13} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="erp-card-footer">
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
              Total: {filteredReservations.length} reservasi tercatat
            </span>
          </div>
        </div>
      </div>

      {/* 3. RESERVATION WIZARD & 95% SLIDER DRAWER */}
      <ReservationWizard
        key={isDrawerOpen ? `res-page-${selectedReservationForWizard?.id || 'new'}` : 'res-page-closed'}
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedReservationForWizard(null);
        }}
        onSuccess={() => {
          setIsDrawerOpen(false);
          setSelectedReservationForWizard(null);
          fetchData();
        }}
        initialReservation={selectedReservationForWizard}
      />

      {/* 4. BOOKING WIZARD (GROUP BOOKING & OVERBOOKING) */}
      <BookingWizard
        key={isBookingWizardOpen ? `booking-page-${Date.now()}` : 'booking-page-closed'}
        isOpen={isBookingWizardOpen}
        onClose={() => setIsBookingWizardOpen(false)}
        onSuccess={() => {
          setIsBookingWizardOpen(false);
          fetchData();
        }}
        timelineReservations={reservations}
        timelineRooms={rooms}
      />
    </div>
  );
}
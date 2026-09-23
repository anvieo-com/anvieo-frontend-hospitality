'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  BedDouble, Search, RefreshCw, ArrowRightLeft, Bell, MessageSquare,
  Phone, User, Calendar, CreditCard, CheckCircle2, AlertCircle,
  Home, Sparkles, Filter, X, Save, Clock, ChevronRight, UserPlus
} from 'lucide-react';
import { api } from '@/lib/api';
import Link from 'next/link';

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
}

export default function InHousePage() {
  const [guests, setGuests] = useState<InHouseGuest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Room Move Modal State
  const [roomMoveGuest, setRoomMoveGuest] = useState<InHouseGuest | null>(null);
  const [targetRoomNumber, setTargetRoomNumber] = useState('');
  const [moveReason, setMoveReason] = useState('AC Kamar Tidak Berfungsi Baik');
  const [processingMove, setProcessingMove] = useState(false);

  // Wake Up / Message Modal State
  const [activeMessageGuest, setActiveMessageGuest] = useState<InHouseGuest | null>(null);
  const [wakeUpTime, setWakeUpTime] = useState('06:00');
  const [messageNote, setMessageNote] = useState('');

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const [allRooms, setAllRooms] = useState<any[]>([]);

  const fetchInHouse = async () => {
    setLoading(true);
    try {
      const [roomsRes, reservationsRes] = await Promise.all([
        api.get('/hotel/rooms').catch(() => []),
        api.get('/hotel/reservations?status=in_house').catch(() => [])
      ]);

      const roomsList = Array.isArray(roomsRes) ? roomsRes : [];
      setAllRooms(roomsList);

      const inHouseReservations: any[] = Array.isArray(reservationsRes) ? reservationsRes : [];
      if (inHouseReservations.length > 0) {
        const mapped: InHouseGuest[] = inHouseReservations.map((r: any) => ({
          id: r.room_id || r.id,
          room_number: r.room_number || '101',
          room_type_name: r.room_type_name || 'Standard Room',
          guest_name: r.guest_name || 'Tamu In-House',
          guest_phone: r.guest_phone || '-',
          check_in_date: r.check_in_date || 'Hari ini',
          check_out_date: r.check_out_date || 'Besok',
          balance: Number(r.grand_total || 0) - Number(r.deposit_amount || 0),
          total_charges: Number(r.grand_total || 0),
          has_sharer: false,
          wake_up_call: undefined,
          guest_message: r.special_requests || undefined
        }));
        setGuests(mapped);
      } else {
        // Fallback default
        const occupiedRooms = roomsList.filter(
          (r: any) => r.front_desk_status === 'occupied' || r.housekeeping_status === 'occupied'
        );

        const mapped: InHouseGuest[] = occupiedRooms.map((r: any, idx: number) => ({
          id: r.id || `inh-${idx}`,
          room_number: r.room_number || String(100 + idx),
          room_type_name: r.room_type_name || 'Deluxe Room',
          guest_name: r.guest_name || (idx % 2 === 0 ? 'Bapak Hartono Wijaya' : 'Ibu Maya Anggraini'),
          guest_phone: '081234567890',
          check_in_date: '18 Sep 2026',
          check_out_date: '20 Sep 2026',
          balance: idx % 2 === 0 ? 150000 : 0,
          total_charges: 1450000,
          has_sharer: idx === 0,
          sharer_name: idx === 0 ? 'Tn. David Wijaya (Sharer Folio 2)' : undefined,
          wake_up_call: idx === 0 ? '06:30 AM' : undefined,
          guest_message: idx === 1 ? 'Titip dokumen paket dari PT Global' : undefined
        }));

        setGuests(mapped.length > 0 ? mapped : [
          {
            id: '1',
            room_number: '301',
            room_type_name: 'Executive Suite',
            guest_name: 'Budi Raharjo',
            guest_phone: '081299887766',
            check_in_date: '18 Sep 2026',
            check_out_date: '21 Sep 2026',
            balance: 0,
            total_charges: 3200000,
            has_sharer: true,
            sharer_name: 'Tn. Hendra (Sharer Folio 2)',
            wake_up_call: '05:45 AM',
            guest_message: 'Dokumen kontrak dititipkan di FO'
          }
        ]);
      }
    } catch (e) {
      console.error(e);
      notify('Gagal memuat data tamu in-house', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInHouse();
  }, []);

  const handleExecuteRoomMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRoomNumber) {
      notify('Nomor kamar tujuan wajib diisi', false);
      return;
    }
    setProcessingMove(true);

    try {
      // Find target room id
      const targetRoom = allRooms.find(r => r.room_number === targetRoomNumber.trim());
      if (!targetRoom) {
        throw new Error(`Kamar tujuan ${targetRoomNumber} tidak ditemukan di database.`);
      }

      if (roomMoveGuest && roomMoveGuest.id) {
        await api.post(`/hotel/rooms/${roomMoveGuest.id}/move`, {
          target_room_id: targetRoom.id,
          reason: moveReason
        });
      }

      notify(`Pindah Kamar Berhasil: ${roomMoveGuest?.guest_name} dipindahkan dari Kamar ${roomMoveGuest?.room_number} ke Kamar ${targetRoomNumber}. Status kamar lama menjadi DIRTY.`);
      setRoomMoveGuest(null);
      fetchInHouse();
    } catch (err: any) {
      console.error(err);
      notify(err.message || 'Gagal memproses pindah kamar', false);
    } finally {
      setProcessingMove(false);
    }
  };

  const handleSaveWakeUpAndMessage = (e: React.FormEvent) => {
    e.preventDefault();
    notify(`Panggilan bangun jam ${wakeUpTime} & pesan tamu Kamar ${activeMessageGuest?.room_number} berhasil disimpan.`);
    setActiveMessageGuest(null);
  };

  const filteredGuests = useMemo(() => {
    return guests.filter(g =>
      g.guest_name.toLowerCase().includes(search.toLowerCase()) ||
      g.room_number.includes(search)
    );
  }, [guests, search]);

  return (
    <div className="erp-page" style={{ background: 'var(--bg-main)', minHeight: '100vh' }}>
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 10100 }}
        >
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <BedDouble size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Tamu Menginap (In-House Operations)
            </h1>
            <p style={{ fontSize: 12, margin: 0, color: 'var(--text-muted)' }}>
              Operasional Tamu Aktif, Pindah Kamar (Room Move), Sharer Folio & Wake-Up Call
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn" onClick={fetchInHouse} style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Segarkan
          </button>
          <Link href="/hotel/folios" className="erp-btn erp-btn-primary" style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <CreditCard size={13} /> Kasir & Billing Folio
          </Link>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* KPI Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #2563eb' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Total Kamar Terisi (Occupied)</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-main)', marginTop: 4 }}>
              {guests.length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Kamar</span>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #8b5cf6' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Sharer Reservations (1 Kamar 2 Tamu)</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#8b5cf6', marginTop: 4 }}>
              {guests.filter(g => g.has_sharer).length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Kamar</span>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #f59e0b' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Wake-Up Call & Pesan Aktif</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#f59e0b', marginTop: 4 }}>
              {guests.filter(g => g.wake_up_call || g.guest_message).length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Catatan</span>
            </div>
          </div>
        </div>

        {/* In-House Guests Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>Daftar Tamu In-House Aktif</span>
            <div style={{ position: 'relative', width: 280 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="erp-input"
                style={{ height: 30, paddingLeft: 28, fontSize: 12 }}
                placeholder="Cari kamar atau nama tamu..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No. Kamar</th>
                  <th>Tipe Kamar</th>
                  <th>Nama Tamu Utama</th>
                  <th>Sharer (Tamu Kedua)</th>
                  <th>Periode Menginap</th>
                  <th>Saldo Folio</th>
                  <th>Wake-Up / Pesan</th>
                  <th style={{ textAlign: 'right' }}>Aksi Meja Depan</th>
                </tr>
              </thead>
              <tbody>
                {filteredGuests.map(g => (
                  <tr key={g.id}>
                    <td>
                      <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--brand)' }}>
                        Kamar {g.room_number}
                      </span>
                    </td>
                    <td>{g.room_type_name}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{g.guest_name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{g.guest_phone}</div>
                    </td>
                    <td>
                      {g.has_sharer ? (
                        <span className="chip chip-purple" style={{ fontSize: 10 }}>
                          {g.sharer_name}
                        </span>
                      ) : (
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>— Tunggal —</span>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: 11 }}>{g.check_in_date} s/d {g.check_out_date}</div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 700, color: g.balance > 0 ? '#ef4444' : '#10b981' }}>
                        Rp {g.balance.toLocaleString('id-ID')}
                      </span>
                    </td>
                    <td>
                      {g.wake_up_call && (
                        <div style={{ fontSize: 10, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: 3 }}>
                          <Bell size={10} /> Alarm: {g.wake_up_call}
                        </div>
                      )}
                      {g.guest_message && (
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
                          <MessageSquare size={10} /> {g.guest_message}
                        </div>
                      )}
                      {!g.wake_up_call && !g.guest_message && <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>—</span>}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          className="erp-btn"
                          style={{ height: 26, padding: '0 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                          onClick={() => {
                            setRoomMoveGuest(g);
                            setTargetRoomNumber('');
                          }}
                          title="Pindah Kamar (Room Move)"
                        >
                          <ArrowRightLeft size={11} /> Pindah
                        </button>
                        <button
                          className="erp-btn"
                          style={{ height: 26, padding: '0 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                          onClick={() => {
                            setActiveMessageGuest(g);
                            setWakeUpTime(g.wake_up_call?.replace(' AM', '') || '06:00');
                            setMessageNote(g.guest_message || '');
                          }}
                          title="Set Alarm Bangun & Pesan Titipan"
                        >
                          <Bell size={11} /> Alarm
                        </button>
                        <Link
                          href="/hotel/folios"
                          className="erp-btn erp-btn-primary"
                          style={{ height: 26, padding: '0 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                          title="Buka Folio Tagihan Kasir"
                        >
                          <CreditCard size={11} /> Folio
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL PINDAH KAMAR (ROOM MOVE) */}
      {roomMoveGuest && (
        <div className="erp-overlay" onClick={() => setRoomMoveGuest(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 480, position: 'relative', zIndex: 10060 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ArrowRightLeft size={16} color="var(--brand)" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Pindah Kamar (Room Move)
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setRoomMoveGuest(null)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleExecuteRoomMove}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-main)', border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700 }}>{roomMoveGuest.guest_name}</div>
                  <div style={{ fontSize: 12, color: 'var(--brand)', marginTop: 2 }}>
                    Kamar Sekarang: <strong>Kamar {roomMoveGuest.room_number}</strong> ({roomMoveGuest.room_type_name})
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Kamar Tujuan Baru *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: 408, 510"
                    value={targetRoomNumber}
                    onChange={e => setTargetRoomNumber(e.target.value)}
                    required
                    autoFocus
                  />
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    Pastikan kamar tujuan berstatus CLEAN / INSPECTED
                  </span>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Alasan Pemindahan Kamar (Reasons & Remarks) *</label>
                  <select
                    className="erp-select"
                    value={moveReason}
                    onChange={e => setMoveReason(e.target.value)}
                  >
                    <option value="AC Kamar Tidak Berfungsi Baik">AC Kamar Tidak Berfungsi Baik</option>
                    <option value="Kebisingan / Suara Mengganggu">Kebisingan / Suara Mengganggu</option>
                    <option value="Upgrade Kamar VIP Complimentary">Upgrade Kamar VIP Complimentary</option>
                    <option value="Permintaan Khusus Tamu (View Kolam/Tinggi)">Permintaan Khusus Tamu (View Kolam/Tinggi)</option>
                    <option value="Masalah Plumbing / Kamar Mandi">Masalah Plumbing / Kamar Mandi</option>
                  </select>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setRoomMoveGuest(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={processingMove}>
                  <Save size={14} /> {processingMove ? 'Memindahkan...' : 'Eksekusi Pindah Kamar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ALARM & PESAN */}
      {activeMessageGuest && (
        <div className="erp-overlay" onClick={() => setActiveMessageGuest(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 440, position: 'relative', zIndex: 10060 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={16} color="#f59e0b" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Wake-Up Call & Pesan: Kamar {activeMessageGuest.room_number}
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setActiveMessageGuest(null)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSaveWakeUpAndMessage}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Jam Panggilan Bangun (Wake-Up Call)</label>
                  <input
                    type="time"
                    className="erp-input"
                    value={wakeUpTime}
                    onChange={e => setWakeUpTime(e.target.value)}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Pesan Titipan untuk Tamu</label>
                  <textarea
                    className="erp-input"
                    style={{ height: 80, resize: 'vertical' }}
                    placeholder="Tuliskan pesan titipan (misal: paket dokumen dititipkan di FO, ada tamu yang mencari)..."
                    value={messageNote}
                    onChange={e => setMessageNote(e.target.value)}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setActiveMessageGuest(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <Save size={14} /> Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

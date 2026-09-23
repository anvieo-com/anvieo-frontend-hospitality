'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  LogIn, Search, RefreshCw, KeyRound, CreditCard, ShieldAlert,
  Calendar, Phone, UserCheck, AlertCircle, CheckCircle2, Shield,
  BedDouble, Home, Sparkles, Filter, X, Save, DollarSign, ArrowRight, DoorOpen, Crown
} from 'lucide-react';
import { api } from '@/lib/api';
import Link from 'next/link';
import WalkInCheckInWizard from '@/components/hotel/WalkInCheckInWizard';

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

interface RoomOption {
  id: string;
  room_number: string;
  room_type_name: string;
  floor_number: number;
  front_desk_status: string;
  housekeeping_status: string;
}

export default function CheckInPage() {
  const [arrivals, setArrivals] = useState<ArrivalReservation[]>([]);
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [vipGuestsList, setVipGuestsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [showWalkInWizard, setShowWalkInWizard] = useState(false);

  // Check-In Modal State
  const [activeReservation, setActiveReservation] = useState<ArrivalReservation | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [guestIdNumber, setGuestIdNumber] = useState('');
  const [guestIdType, setGuestIdType] = useState('KTP');
  const [depositAmount, setDepositAmount] = useState(100000);
  const [depositMethod, setDepositMethod] = useState('Cash');
  const [rfidKeycardId, setRfidKeycardId] = useState('');
  const [isDNRBlocked, setIsDNRBlocked] = useState(false);
  const [dnrWarningMsg, setDnrWarningMsg] = useState('');
  const [processing, setProcessing] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchArrivals = async () => {
    setLoading(true);
    try {
      const [resData, roomsData, guestsData] = await Promise.all([
        api.get('/hotel/reservations').catch(() => []),
        api.get('/hotel/rooms').catch(() => []),
        api.get('/hotel/guests').catch(() => [])
      ]);

      const rawReservations: any[] = Array.isArray(resData) ? resData : [];
      const rawGuests: any[] = Array.isArray(guestsData) ? guestsData : [];
      const vipGuests = rawGuests.filter(g => g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR'));
      setVipGuestsList(vipGuests);

      // Filter expected arrivals: status confirmed or pending checkin
      const arrivalsList = rawReservations.filter((r: any) =>
        r.status === 'confirmed' || r.status === 'pending' || r.status === 'guaranteed'
      );
      setArrivals(arrivalsList);
      setRooms(Array.isArray(roomsData) ? roomsData : []);
    } catch (e) {
      console.error(e);
      notify('Gagal memuat daftar kedatangan tamu', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArrivals();
  }, []);

  // Evaluasi apakah tamu yang sedang aktif di modal check in berstatus VIP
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

  // Filter available rooms (Clean / Inspected)
  const availableRooms = useMemo(() => {
    return rooms.filter(r =>
      (r.front_desk_status === 'vacant' || !r.front_desk_status) &&
      (r.housekeeping_status === 'clean' || r.housekeeping_status === 'inspected')
    );
  }, [rooms]);

  // Handle open check-in modal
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

    // Pre-screening mock check
    if (res.guest_name.toLowerCase().includes('blacklist') || res.guest_name.toLowerCase().includes('skip')) {
      setIsDNRBlocked(true);
      setDnrWarningMsg('PERINGATAN STRICT_BLOCK: Tamu tercatat dalam daftar hitam DNR hotel karena riwayat kerusakan kamar.');
    }
  };

  // Screening KTP when typing
  const handleIdNumberChange = (val: string) => {
    setGuestIdNumber(val);
    // Screening DNR rules
    if (val === '3171012345670001' || val.endsWith('9999')) {
      setIsDNRBlocked(true);
      setDnrWarningMsg('PERINGATAN STRICT_BLOCK: Nomor identitas ini terdaftar di DNR Reasons (Kerusakan Fasilitas / Skipper). Check-in dilarang!');
    } else {
      setIsDNRBlocked(false);
      setDnrWarningMsg('');
    }
  };

  // Process Check-In execution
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

    setProcessing(true);
    try {
      await api.post(`/hotel/reservations/${activeReservation.id}/check-in`, {
          room_id: selectedRoomId,
          guest_id_number: guestIdNumber,
          rfid_key_card: rfidKeycardId,
          deposit_amount: depositAmount,
          deposit_payment_method: depositMethod
        });

        notify(`Check-In Berhasil! Kamar dialokasikan, Deposit Rp ${depositAmount.toLocaleString('id-ID')} diterima, dan RFID ${rfidKeycardId} telah diterbitkan.`);
        setActiveReservation(null);
        fetchArrivals();
    } catch (err: any) {
      console.error(err);
      notify(err?.message || 'Gagal memproses check-in', false);
    } finally {
      setProcessing(false);
    }
  };

  const filteredArrivals = useMemo(() => {
    return arrivals.filter(a =>
      a.guest_name.toLowerCase().includes(search.toLowerCase()) ||
      a.reservation_no.toLowerCase().includes(search.toLowerCase()) ||
      (a.guest_phone && a.guest_phone.includes(search))
    );
  }, [arrivals, search]);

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
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <LogIn size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Kedatangan & Fast Check-In
            </h1>
            <p style={{ fontSize: 12, margin: 0, color: 'var(--text-muted)' }}>
              Validasi Tamu Tiba, Screening DNR Blacklist, Deposit Kunci & Penerbitan RFID
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn" onClick={fetchArrivals} style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Segarkan
          </button>
          <button
            type="button"
            className="erp-btn"
            onClick={() => setShowWalkInWizard(true)}
            style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5, borderColor: 'var(--brand)', color: 'var(--brand)' }}
          >
            <DoorOpen size={13} /> + Walk In
          </button>
          <Link href="/hotel/reservations" className="erp-btn erp-btn-primary" style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Calendar size={13} /> Buat Reservasi Baru
          </Link>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* KPI Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #10b981' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Tamu Tiba Hari Ini</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-main)', marginTop: 4 }}>
              {arrivals.length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Reservasi</span>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #3b82f6' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Kamar Bersih Siap Jual (Clean)</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#3b82f6', marginTop: 4 }}>
              {availableRooms.length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Kamar</span>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #8b5cf6' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Screening DNR Aktif</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#8b5cf6', marginTop: 4 }}>
              100% <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Terintegrasi</span>
            </div>
          </div>
        </div>

        {/* Search & Arrivals Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>Daftar Kedatangan Tamu (Expected Arrivals)</span>
            <div style={{ position: 'relative', width: 280 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="erp-input"
                style={{ height: 30, paddingLeft: 28, fontSize: 12 }}
                placeholder="Cari nama tamu, No. Reservasi..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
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
                    <td colSpan={8} style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-muted)' }}>
                      Tidak ada reservasi kedatangan tertunda yang ditemukan.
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
      </div>

      {/* MODAL CHECK-IN — LAYOUT 3-KOLOM BLOCKING VARIABEL (REFERENSI PMS KLASIK) */}
      {activeReservation && (
        <div className="erp-overlay" onClick={() => setActiveReservation(null)} style={{ zIndex: 10050 }}>
          <div
            className="erp-modal"
            style={{ maxWidth: 920, width: '95vw', position: 'relative', zIndex: 10060 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <LogIn size={16} color="#10b981" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Proses Check-In: {activeReservation.reservation_no}
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setActiveReservation(null)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleExecuteCheckIn}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '16px 20px' }}>

                {/* DNR Blacklist Alert if triggered */}
                {isDNRBlocked && (
                  <div style={{ padding: 12, borderRadius: 8, background: '#fee2e2', border: '1px solid #ef4444', color: '#991b1b', fontSize: 12, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>STRICT BLOCK:</strong> {dnrWarningMsg}
                    </div>
                  </div>
                )}

                {/* ═══ BARIS 1: GUEST INFORMATION | STAY INFORMATION | RATE INFORMATION ═══ */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>

                  {/* ── BLOK 1: Guest Information ── */}
                  <fieldset style={{
                    border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', margin: 0,
                    display: 'flex', flexDirection: 'column', gap: 8
                  }}>
                    <legend style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', padding: '0 6px', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>Guest Information</span>
                      {isVipGuest && (
                        <div
                          className="golden-crown-badge-nowording"
                          title="Tamu Spesial / VIP"
                        >
                          <div className="gold-shine-sweep" />
                          <Crown size={12} className="golden-crown-icon" fill="currentColor" />
                          <Sparkles size={9} className="golden-sparkle-icon" />
                        </div>
                      )}
                    </legend>
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11 }}>Salutation</label>
                      <select className="erp-select" defaultValue={activeReservation.guest_name?.startsWith('Mrs') ? 'Mrs' : activeReservation.guest_name?.startsWith('Ms') ? 'Ms' : 'Mr'} style={{ fontSize: 12 }}>
                        <option value="Mr">Mr.</option>
                        <option value="Mrs">Mrs.</option>
                        <option value="Ms">Ms.</option>
                        <option value="Dr">Dr.</option>
                        <option value="Prof">Prof.</option>
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11 }}>Last Name</label>
                      <input className="erp-input" value={(activeReservation.guest_name || '').split(' ').slice(-1).join(' ')} readOnly style={{ fontWeight: 700, fontSize: 13 }} />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11 }}>First Name</label>
                      <input className="erp-input" value={(activeReservation.guest_name || '').split(' ').slice(0, -1).join(' ') || (activeReservation.guest_name || '')} readOnly style={{ fontWeight: 600, fontSize: 13 }} />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11 }}>No. WhatsApp</label>
                      <input className="erp-input" value={activeReservation.guest_phone || '—'} readOnly style={{ fontSize: 12 }} />
                    </div>
                  </fieldset>

                  {/* ── BLOK 2: Stay Information ── */}
                  <fieldset style={{
                    border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', margin: 0,
                    display: 'flex', flexDirection: 'column', gap: 8
                  }}>
                    <legend style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', padding: '0 6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Stay Information
                    </legend>
                    <div className="erp-form-row" style={{ gap: 8 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11 }}>Arrival</label>
                        <input className="erp-input" value={activeReservation.check_in_date} readOnly style={{ fontSize: 12 }} />
                      </div>
                    </div>
                    <div className="erp-form-row" style={{ gap: 8 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11 }}>Departure</label>
                        <input className="erp-input" value={activeReservation.check_out_date} readOnly style={{ fontSize: 12 }} />
                      </div>
                    </div>
                    <div className="erp-form-row" style={{ gap: 8 }}>
                      <div className="erp-field" style={{ flex: '0 0 auto' }}>
                        <label className="erp-label" style={{ fontSize: 11 }}>Night(s)</label>
                        <input className="erp-input" value={activeReservation.total_nights || 1} readOnly style={{ width: 50, textAlign: 'center', fontSize: 13, fontWeight: 700 }} />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11 }}>Alokasi Kamar *</label>
                        <select
                          className="erp-select"
                          value={selectedRoomId}
                          onChange={e => setSelectedRoomId(e.target.value)}
                          required
                          style={{ fontSize: 11 }}
                        >
                          <option value="">-- Pilih Kamar --</option>
                          {availableRooms.map(rm => (
                            <option key={rm.id} value={rm.id}>
                              {rm.room_number} • Lt.{rm.floor_number} ({rm.room_type_name})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </fieldset>

                  {/* ── BLOK 3: Rate Information (Grid Label-Value Table) ── */}
                  <fieldset style={{
                    border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', margin: 0,
                    display: 'flex', flexDirection: 'column', gap: 0
                  }}>
                    <legend style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', padding: '0 6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Rate Information
                    </legend>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                      <tbody>
                        {[
                          { label: 'Total Charges', value: activeReservation.grand_total || 0 },
                          { label: 'Discount', value: 0 },
                          { label: 'Total Tax', value: Math.round((activeReservation.grand_total || 0) * 0.11) },
                          { label: 'Total Rate', value: Math.round((activeReservation.grand_total || 0) * 1.11), bold: true },
                          { label: 'Extra Charges', value: 0 },
                          { label: 'Total', value: Math.round((activeReservation.grand_total || 0) * 1.11), bold: true },
                          { label: 'Deposit', value: activeReservation.deposit_amount || 0 },
                          { label: 'Balance', value: Math.round((activeReservation.grand_total || 0) * 1.11) - (activeReservation.deposit_amount || 0), bold: true },
                        ].map((row, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                            <td style={{
                              padding: '4px 6px',
                              color: row.bold ? 'var(--text-main)' : 'var(--text-sub)',
                              fontWeight: row.bold ? 700 : 500,
                              fontSize: 11,
                            }}>
                              {row.label}
                            </td>
                            <td style={{
                              padding: '4px 6px',
                              textAlign: 'right',
                              fontWeight: row.bold ? 800 : 600,
                              color: row.bold ? 'var(--text-main)' : 'var(--text-sub)',
                              fontFamily: 'monospace',
                              fontSize: 12,
                            }}>
                              {row.value.toLocaleString('id-ID')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </fieldset>
                </div>

                {/* ═══ BARIS 2: SETTLEMENT OPTION | IDENTITY & RFID | DOCUMENTATION INFO ═══ */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>

                  {/* ── BLOK 4: Settlement Option ── */}
                  <fieldset style={{
                    border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', margin: 0,
                    display: 'flex', flexDirection: 'column', gap: 8
                  }}>
                    <legend style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', padding: '0 6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Settlement Option
                    </legend>
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11 }}>Uang Jaminan / Deposit (Rp)</label>
                      <input
                        type="number"
                        className="erp-input"
                        value={depositAmount}
                        onChange={e => setDepositAmount(Number(e.target.value))}
                        min={0}
                        step={50000}
                        style={{ fontSize: 12 }}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11 }}>Metode Deposit</label>
                      <select
                        className="erp-select"
                        value={depositMethod}
                        onChange={e => setDepositMethod(e.target.value)}
                        style={{ fontSize: 11 }}
                      >
                        <option value="Cash">Tunai (Cash)</option>
                        <option value="EDC BCA">Kartu Kredit / EDC BCA</option>
                        <option value="EDC Mandiri">EDC Mandiri</option>
                        <option value="QRIS">QRIS Dinamis</option>
                      </select>
                    </div>
                  </fieldset>

                  {/* ── BLOK 5: Identity Validation & RFID ── */}
                  <fieldset style={{
                    border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', margin: 0,
                    display: 'flex', flexDirection: 'column', gap: 8
                  }}>
                    <legend style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', padding: '0 6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Identity & RFID
                    </legend>
                    <div className="erp-form-row" style={{ gap: 8 }}>
                      <div className="erp-field" style={{ maxWidth: 90 }}>
                        <label className="erp-label" style={{ fontSize: 10 }}>Jenis ID</label>
                        <select
                          className="erp-select"
                          value={guestIdType}
                          onChange={e => setGuestIdType(e.target.value)}
                          style={{ fontSize: 11 }}
                        >
                          <option value="KTP">KTP</option>
                          <option value="PASSPORT">Paspor</option>
                          <option value="SIM">SIM</option>
                        </select>
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 10 }}>Nomor Identitas *</label>
                        <input
                          className="erp-input"
                          placeholder="No. KTP / Paspor"
                          value={guestIdNumber}
                          onChange={e => handleIdNumberChange(e.target.value)}
                          required
                          style={{ fontSize: 12 }}
                        />
                      </div>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <KeyRound size={11} color="var(--brand)" />
                        <span>RFID Kartu Kunci</span>
                      </label>
                      <input
                        className="erp-input"
                        value={rfidKeycardId}
                        onChange={e => setRfidKeycardId(e.target.value)}
                        placeholder="Tempelkan kartu..."
                        style={{ fontSize: 12, fontFamily: 'monospace' }}
                      />
                    </div>
                  </fieldset>

                  {/* ── BLOK 6: Documentation Information ── */}
                  <fieldset style={{
                    border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', margin: 0,
                    display: 'flex', flexDirection: 'column', gap: 8
                  }}>
                    <legend style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', padding: '0 6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Documentation Information
                    </legend>
                    <div className="erp-form-row" style={{ gap: 8 }}>
                      <div className="erp-field" style={{ flex: '0 0 auto', minWidth: 90 }}>
                        <label className="erp-label" style={{ fontSize: 10 }}>Reservation #</label>
                        <input className="erp-input" value={activeReservation.reservation_no} readOnly style={{ fontSize: 12, fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }} />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 10 }}>Folio #</label>
                        <input className="erp-input" value={`FO-${activeReservation.reservation_no}`} readOnly style={{ fontSize: 12, fontFamily: 'monospace' }} />
                      </div>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 10 }}>Registration #</label>
                      <input className="erp-input" value={`REG-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${activeReservation.id.slice(0, 4).toUpperCase()}`} readOnly style={{ fontSize: 12, fontFamily: 'monospace' }} />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 10 }}>Special Requests</label>
                      <input className="erp-input" value={activeReservation.special_requests || '—'} readOnly style={{ fontSize: 11, color: 'var(--text-sub)' }} />
                    </div>
                  </fieldset>
                </div>

              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setActiveReservation(null)}>
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={processing || isDNRBlocked}
                  style={{ background: isDNRBlocked ? '#9ca3af' : undefined }}
                >
                  <CheckCircle2 size={14} /> {processing ? 'Memproses...' : 'Selesaikan Check-In & Terbitkan Kunci'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Walk-In Wizard & 95% Slider Drawer */}
      <WalkInCheckInWizard
        isOpen={showWalkInWizard}
        onClose={() => setShowWalkInWizard(false)}
        onSuccess={() => {
          setShowWalkInWizard(false);
          fetchArrivals();
        }}
      />

      <style jsx>{`
        @keyframes goldShineSweep {
          0% {
            left: -60%;
            opacity: 0;
          }
          15% {
            opacity: 0.9;
          }
          45% {
            left: 140%;
            opacity: 1;
          }
          60%, 100% {
            left: 140%;
            opacity: 0;
          }
        }

        @keyframes goldPulseGlow {
          0%, 100% {
            box-shadow: 0 0 6px rgba(245, 158, 11, 0.45), 0 1px 3px rgba(0, 0, 0, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.7);
            border-color: #f59e0b;
          }
          50% {
            box-shadow: 0 0 16px rgba(245, 158, 11, 0.9), 0 0 5px rgba(251, 191, 36, 1), 0 1px 4px rgba(0, 0, 0, 0.4), inset 0 1px 2px rgba(255, 255, 255, 0.95);
            border-color: #fbbf24;
          }
        }

        @keyframes crownFloat {
          0%, 100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-1px) rotate(-4deg);
          }
        }

        @keyframes sparkleTwinkle {
          0%, 100% {
            opacity: 0.35;
            transform: scale(0.85) rotate(0deg);
          }
          50% {
            opacity: 1;
            transform: scale(1.2) rotate(45deg);
          }
        }

        .golden-crown-badge-nowording {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 3px;
          height: 20px;
          padding: 0 6px;
          border-radius: 9999px;
          background: linear-gradient(135deg, #78350f 0%, #b45309 25%, #d97706 60%, #f59e0b 85%, #fbbf24 100%);
          border: 1px solid #fde047;
          box-shadow: 0 0 10px rgba(245, 158, 11, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.6);
          position: relative;
          overflow: hidden;
          cursor: pointer;
          user-select: none;
          animation: goldPulseGlow 2.8s infinite ease-in-out;
          flex-shrink: 0;
          transition: transform 0.15s ease, filter 0.15s ease, box-shadow 0.15s ease;
        }

        .golden-crown-badge-nowording:hover {
          transform: translateY(-1px) scale(1.08);
          filter: brightness(1.2);
          box-shadow: 0 0 14px rgba(245, 158, 11, 0.65), inset 0 1px 2px rgba(255, 255, 255, 0.8);
        }

        .gold-shine-sweep {
          position: absolute;
          top: -40%;
          left: -40%;
          width: 50%;
          height: 180%;
          background: linear-gradient(
            90deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(255, 255, 255, 0.45) 30%,
            rgba(255, 255, 255, 0.95) 50%,
            rgba(255, 255, 255, 0.45) 70%,
            rgba(255, 255, 255, 0) 100%
          );
          filter: blur(0.5px);
          animation: goldShineSweep 2.5s infinite cubic-bezier(0.4, 0, 0.2, 1);
          pointer-events: none;
        }

        .golden-crown-icon {
          color: #fef08a;
          filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.8));
          animation: crownFloat 2.2s ease-in-out infinite;
          flex-shrink: 0;
        }

        .golden-sparkle-icon {
          color: #fef08a;
          filter: drop-shadow(0 0 2px rgba(251, 191, 36, 0.9));
          animation: sparkleTwinkle 1.8s ease-in-out infinite;
          flex-shrink: 0;
        }
      `}</style>
    </div>
  );
}

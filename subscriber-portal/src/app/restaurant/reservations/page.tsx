'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar, Clock, User, Phone, Users, Check, X,
  Plus, Search, AlertCircle, CheckCircle2, ChevronRight,
  Sparkles, RefreshCw, Layers
} from 'lucide-react';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface ReservationItem {
  id: string;
  guest_name: string;
  phone: string;
  pax: number;
  reservation_date: string;
  time_slot: string;
  table_number: string;
  deposit_amount: number;
  status: 'pending' | 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show';
  special_notes?: string;
}

interface WaitlistItem {
  id: string;
  queue_number: string;
  guest_name: string;
  phone: string;
  pax: number;
  estimated_wait_minutes: number;
  joined_at: string;
  status: 'waiting' | 'called' | 'seated' | 'cancelled';
  preferred_zone?: string;
}

const MOCK_RESERVATIONS: ReservationItem[] = [
  {
    id: 'res-1',
    guest_name: 'Bpk. Andy Wibowo',
    phone: '0812-3456-7890',
    pax: 4,
    reservation_date: '2026-11-24',
    time_slot: '19:00',
    table_number: 'T-04',
    deposit_amount: 150000,
    status: 'confirmed',
    special_notes: 'Ulang tahun pernikahan, minta meja dekat jendela'
  },
  {
    id: 'res-2',
    guest_name: 'Ibu Ratna Dewi',
    phone: '0813-9876-5432',
    pax: 8,
    reservation_date: '2026-11-24',
    time_slot: '19:30',
    table_number: 'VIP-01',
    deposit_amount: 500000,
    status: 'confirmed',
    special_notes: 'Meeting korporat, siapkan proyektor'
  },
  {
    id: 'res-3',
    guest_name: 'Dimas Prasetyo',
    phone: '0818-1122-3344',
    pax: 2,
    reservation_date: '2026-11-24',
    time_slot: '20:00',
    table_number: 'ROOF-01',
    deposit_amount: 0,
    status: 'pending',
    special_notes: 'Dinner romantis outdoor'
  }
];

const MOCK_WAITLIST: WaitlistItem[] = [
  {
    id: 'wl-1',
    queue_number: 'Q-01',
    guest_name: 'Keluarga Bpk. Santoso',
    phone: '0812-9988-7766',
    pax: 4,
    estimated_wait_minutes: 15,
    joined_at: new Date(Date.now() - 10 * 60000).toISOString(),
    status: 'waiting',
    preferred_zone: 'Indoor AC'
  },
  {
    id: 'wl-2',
    queue_number: 'Q-02',
    guest_name: 'Nadia & Teman',
    phone: '0857-1122-4455',
    pax: 2,
    estimated_wait_minutes: 25,
    joined_at: new Date(Date.now() - 5 * 60000).toISOString(),
    status: 'waiting',
    preferred_zone: 'Outdoor Smoking'
  }
];

export default function RestaurantReservationsPage() {
  const [activeTab, setActiveTab] = useState<'reservations' | 'waitlist'>('reservations');
  const [reservations, setReservations] = useState<ReservationItem[]>(MOCK_RESERVATIONS);
  const [waitlists, setWaitlists] = useState<WaitlistItem[]>(MOCK_WAITLIST);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // New Reservation modal
  const [showResModal, setShowResModal] = useState(false);
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formPax, setFormPax] = useState(2);
  const [formTime, setFormTime] = useState('19:00');
  const [formTable, setFormTable] = useState('T-01');
  const [formNotes, setFormNotes] = useState('');

  const handleAddReservation = () => {
    if (!formName) return;
    const newItem: ReservationItem = {
      id: `res-${Date.now()}`,
      guest_name: formName,
      phone: formPhone || '-',
      pax: Number(formPax),
      reservation_date: '2026-11-24',
      time_slot: formTime,
      table_number: formTable,
      deposit_amount: 0,
      status: 'confirmed',
      special_notes: formNotes
    };
    setReservations([newItem, ...reservations]);
    setShowResModal(false);
    setFormName('');
    setFormPhone('');
    setFormNotes('');
  };

  const updateResStatus = (id: string, newStatus: ReservationItem['status']) => {
    setReservations(reservations.map(r => r.id === id ? { ...r, status: newStatus } : r));
  };

  const handleSeatWaitlist = (wlId: string) => {
    setWaitlists(waitlists.map(w => w.id === wlId ? { ...w, status: 'seated' } : w));
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg, #f8fafc)', color: 'var(--text-main, #0f172a)' }}>
      <RestaurantNavTabs />

      {/* ── HEADER ── */}
      <header style={{
        background: 'var(--surface, #ffffff)',
        padding: '14px 24px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: 'linear-gradient(135deg, #8b5cf6, #6366f1)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(139, 92, 246, 0.25)'
          }}>
            <Calendar size={18} />
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>Reservasi Meja &amp; Buku Antrean (Waitlist)</h1>
            <p style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)', margin: '2px 0 0 0' }}>
              Manajemen pemesanan meja terjadwal dan antrean tamu walk-in sesuai modul Forkiva
            </p>
          </div>
        </div>

        <button
          type="button"
          className="erp-btn erp-btn-primary"
          onClick={() => setShowResModal(true)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, height: 32 }}
        >
          <Plus size={13} />
          <span>Tambah Reservasi</span>
        </button>
      </header>

      {/* ── TABS (Reservasi vs Waitlist) ── */}
      <div style={{
        background: 'var(--surface, #ffffff)',
        padding: '10px 24px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={() => setActiveTab('reservations')}
            style={{
              border: 'none',
              background: activeTab === 'reservations' ? '#0284c7' : 'var(--bg, #f1f5f9)',
              color: activeTab === 'reservations' ? '#fff' : 'var(--text-sub)',
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Reservasi Terjadwal ({reservations.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('waitlist')}
            style={{
              border: 'none',
              background: activeTab === 'waitlist' ? '#0284c7' : 'var(--bg, #f1f5f9)',
              color: activeTab === 'waitlist' ? '#fff' : 'var(--text-sub)',
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Buku Antrean / Waitlist ({waitlists.filter(w => w.status === 'waiting').length} Tamu)
          </button>
        </div>

        <div style={{ position: 'relative', width: 220 }}>
          <Search size={13} style={{ position: 'absolute', left: 9, top: 9, color: 'var(--text-faint)' }} />
          <input
            type="text"
            placeholder="Cari nama, no. HP, meja..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="erp-input"
            style={{ paddingLeft: 28, height: 30, fontSize: 11.5, width: '100%' }}
          />
        </div>
      </div>

      {/* ── CONTENT AREA ── */}
      <div style={{ padding: '20px 24px' }}>
        {activeTab === 'reservations' ? (
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr>
                  <th style={{ width: 140 }}>Jam &amp; Tanggal</th>
                  <th>Nama Tamu &amp; Kontak</th>
                  <th style={{ width: 100 }}>Jumlah Pax</th>
                  <th style={{ width: 100 }}>Alokasi Meja</th>
                  <th style={{ width: 130 }}>Uang Muka (DP)</th>
                  <th style={{ width: 130 }}>Status</th>
                  <th style={{ width: 160, textAlign: 'center' }}>Ubah Status</th>
                </tr>
              </thead>
              <tbody>
                {reservations.map(res => (
                  <tr key={res.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--brand, #0284c7)' }}>{res.time_slot}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-faint)' }}>{res.reservation_date}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{res.guest_name}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>{res.phone}</div>
                      {res.special_notes && (
                        <div style={{ fontSize: 10, color: '#f59e0b', marginTop: 2 }}>
                          Catatan: {res.special_notes}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Users size={12} />
                        <span>{res.pax} Orang</span>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 700, padding: '2px 6px', background: '#f1f5f9', borderRadius: 4 }}>
                        {res.table_number}
                      </span>
                    </td>
                    <td>
                      {res.deposit_amount > 0 ? (
                        <span style={{ color: '#059669', fontWeight: 600 }}>
                          Rp {res.deposit_amount.toLocaleString('id-ID')}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-faint)' }}>Tanpa DP</span>
                      )}
                    </td>
                    <td>
                      <span className={`chip ${
                        res.status === 'confirmed' ? 'chip-success' :
                        res.status === 'seated' ? 'chip-info' :
                        res.status === 'pending' ? 'chip-warning' : 'chip-danger'
                      }`} style={{ fontSize: 10, textTransform: 'uppercase' }}>
                        {res.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        {res.status !== 'seated' && (
                          <button
                            type="button"
                            className="erp-btn erp-btn-success"
                            onClick={() => updateResStatus(res.id, 'seated')}
                            style={{ padding: '2px 8px', fontSize: 10.5, height: 24 }}
                          >
                            Dudukkan
                          </button>
                        )}
                        {res.status !== 'cancelled' && (
                          <button
                            type="button"
                            className="erp-btn erp-btn-danger"
                            onClick={() => updateResStatus(res.id, 'cancelled')}
                            style={{ padding: '2px 8px', fontSize: 10.5, height: 24 }}
                          >
                            Batal
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
            {waitlists.map(wl => (
              <div key={wl.id} className="erp-card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--brand, #0284c7)' }}>{wl.queue_number}</span>
                  <span className={`chip ${wl.status === 'waiting' ? 'chip-warning' : 'chip-success'}`} style={{ fontSize: 10 }}>
                    {wl.status === 'waiting' ? `Menunggu (~${wl.estimated_wait_minutes}m)` : 'Sudah Duduk'}
                  </span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{wl.guest_name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>{wl.phone} &bull; {wl.pax} Pax</div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>Zona Disukai: {wl.preferred_zone || 'Bebas'}</div>

                {wl.status === 'waiting' && (
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={() => handleSeatWaitlist(wl.id)}
                    style={{ width: '100%', marginTop: 12, height: 28, fontSize: 11.5 }}
                  >
                    Tempatkan Tamu ke Meja
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Tambah Reservasi */}
      {showResModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.4)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20
        }} onClick={() => setShowResModal(false)}>
          <div style={{
            width: '100%',
            maxWidth: 440,
            background: 'var(--surface, #ffffff)',
            borderRadius: 12,
            padding: 24,
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
          }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 14px 0' }}>Form Reservasi Meja Baru</h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>Nama Tamu:</label>
                <input
                  type="text"
                  placeholder="Nama Lengkap Tamu"
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  className="erp-input"
                  style={{ width: '100%', height: 32 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>Nomor Telepon / WhatsApp:</label>
                <input
                  type="text"
                  placeholder="08xxxxxxxxxx"
                  value={formPhone}
                  onChange={e => setFormPhone(e.target.value)}
                  className="erp-input"
                  style={{ width: '100%', height: 32 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>Jumlah Pax:</label>
                  <input
                    type="number"
                    min="1"
                    value={formPax}
                    onChange={e => setFormPax(Number(e.target.value))}
                    className="erp-input"
                    style={{ width: '100%', height: 32 }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>Jam Reservasi:</label>
                  <input
                    type="time"
                    value={formTime}
                    onChange={e => setFormTime(e.target.value)}
                    className="erp-input"
                    style={{ width: '100%', height: 32 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>Alokasi Meja:</label>
                <select
                  value={formTable}
                  onChange={e => setFormTable(e.target.value)}
                  className="erp-select"
                  style={{ width: '100%', height: 32 }}
                >
                  <option value="T-01">T-01 (2 Pax - Indoor)</option>
                  <option value="T-02">T-02 (4 Pax - Indoor)</option>
                  <option value="T-04">T-04 (4 Pax - Indoor)</option>
                  <option value="OUT-01">OUT-01 (4 Pax - Outdoor)</option>
                  <option value="VIP-01">VIP-01 (10 Pax - VIP Room)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>Catatan Khusus:</label>
                <textarea
                  placeholder="Permintaan khusus / alergi / dekorasi meja"
                  value={formNotes}
                  onChange={e => setFormNotes(e.target.value)}
                  className="erp-input"
                  style={{ width: '100%', height: 60, padding: 8 }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setShowResModal(false)}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleAddReservation}
              >
                Simpan Reservasi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

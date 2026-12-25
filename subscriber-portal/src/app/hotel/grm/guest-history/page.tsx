'use client';

import React, { useState, useMemo } from 'react';
import {
  History, Search, Filter, RefreshCw, Calendar, User,
  Building2, Phone, Mail, Award, Clock, DollarSign,
  ArrowRight, FileText, CheckCircle2, ChevronRight, Eye, Edit2, Trash2, X, Save
} from 'lucide-react';
import Link from 'next/link';

interface StayRecord {
  id: string;
  folio_no: string;
  guest_name: string;
  phone: string;
  email: string;
  vip_status: string;
  room_number: string;
  room_type: string;
  check_in_date: string;
  check_out_date: string;
  total_nights: number;
  total_spend: number;
  payment_status: 'PAID' | 'PARTIAL' | 'UNPAID';
  booking_source: 'OTA' | 'DIRECT_WEBSITE' | 'CORPORATE' | 'WALK_IN';
  special_requests: string;
}

interface InquiryRecord {
  id: string;
  inquiry_no: string;
  date: string;
  mode: string;
  subject: string;
  notes: string;
  followup_status: string;
}

interface IncidentRecord {
  id: string;
  incident_no: string;
  date: string;
  room_number: string;
  title: string;
  department: string;
  severity: string;
  status: string;
}

export default function GuestHistoryPage() {
  const [activeTab, setActiveTab] = useState<'stays' | 'inquiries' | 'incidents'>('stays');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modals
  const [viewStay, setViewStay] = useState<StayRecord | null>(null);
  const [editStay, setEditStay] = useState<StayRecord | null>(null);

  const [stays, setStays] = useState<StayRecord[]>([
    {
      id: 'stay-1',
      folio_no: 'FOL-202610-8912',
      guest_name: 'Bpk. Budi Raharjo',
      phone: '+6281299887766',
      email: 'budi.raharjo@investama.co.id',
      vip_status: 'VVIP',
      room_number: '801',
      room_type: 'Executive Suite',
      check_in_date: '2026-10-14',
      check_out_date: '2026-10-17',
      total_nights: 3,
      total_spend: 7850000,
      payment_status: 'PAID',
      booking_source: 'CORPORATE',
      special_requests: 'Bantal bulu angsa, koran Kompas pagi, buah segar lokal, penjemputan Alphard.'
    },
    {
      id: 'stay-2',
      folio_no: 'FOL-202609-7721',
      guest_name: 'Bpk. Budi Raharjo',
      phone: '+6281299887766',
      email: 'budi.raharjo@investama.co.id',
      vip_status: 'VVIP',
      room_number: '705',
      room_type: 'Executive Deluxe',
      check_in_date: '2026-09-02',
      check_out_date: '2026-09-05',
      total_nights: 3,
      total_spend: 5400000,
      payment_status: 'PAID',
      booking_source: 'DIRECT_WEBSITE',
      special_requests: 'Late check-out 14:00 WIB, extra bolster.'
    },
    {
      id: 'stay-3',
      folio_no: 'FOL-202608-6610',
      guest_name: 'Ibu Jessica Tanujaya',
      phone: '+6281122334455',
      email: 'jessica.tan@gmail.com',
      vip_status: 'VIP1',
      room_number: '512',
      room_type: 'Deluxe Corner Room',
      check_in_date: '2026-08-15',
      check_out_date: '2026-08-18',
      total_nights: 3,
      total_spend: 6150000,
      payment_status: 'PAID',
      booking_source: 'OTA',
      special_requests: 'High floor corner room, silent room away from lift.'
    }
  ]);

  const [inquiries, setInquiries] = useState<InquiryRecord[]>([
    {
      id: 'inq-1',
      inquiry_no: 'INQ-202610-0042',
      date: '2026-10-12',
      mode: 'WhatsApp',
      subject: 'Permintaan Airport Transfer VIP Bandara Soetta',
      notes: 'Tamu menanyakan apakah ada layanan airport transfer VIP Alphard.',
      followup_status: 'Completed'
    },
    {
      id: 'inq-2',
      inquiry_no: 'INQ-202607-0019',
      date: '2026-07-18',
      mode: 'Phone',
      subject: 'Reservasi Banquet Meeting Room 10 Pax',
      notes: 'Tamu menanyakan paket Half-Day Meeting untuk tanggal 21 Juli.',
      followup_status: 'Completed'
    }
  ]);

  const [incidents, setIncidents] = useState<IncidentRecord[]>([
    {
      id: 'inc-1',
      incident_no: 'INC-202610-0012',
      date: '2026-10-15',
      room_number: '801',
      title: 'Kekurangan Bantal Bulu Angsa',
      department: 'Housekeeping',
      severity: 'MEDIUM',
      status: 'RESOLVED'
    },
    {
      id: 'inc-2',
      incident_no: 'INC-202609-0018',
      date: '2026-09-06',
      room_number: '304',
      title: 'AC Kamar Kurang Dingin (Bocor)',
      department: 'Maintenance',
      severity: 'HIGH',
      status: 'RESOLVED'
    }
  ]);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const filteredStays = useMemo(() => {
    return stays.filter(
      (s) =>
        s.guest_name.toLowerCase().includes(search.toLowerCase()) ||
        s.folio_no.toLowerCase().includes(search.toLowerCase()) ||
        s.room_number.includes(search) ||
        s.phone.includes(search)
    );
  }, [stays, search]);

  const handleUpdateStay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStay) return;
    setStays(prev => prev.map(s => s.id === editStay.id ? editStay : s));
    setEditStay(null);
    notify(`Riwayat menginap ${editStay.folio_no} berhasil diperbarui!`);
  };

  const handleDeleteStay = (id: string, folio: string) => {
    if (!confirm(`Hapus catatan riwayat menginap ${folio}?`)) return;
    setStays(prev => prev.filter(s => s.id !== id));
    if (viewStay?.id === id) setViewStay(null);
    notify(`Riwayat menginap ${folio} berhasil dihapus.`);
  };

  return (
    <div className="erp-page" style={{ background: 'var(--bg-main)', minHeight: '100vh' }}>
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 10100 }}>
          {toast.msg}
        </div>
      )}

      {/* Topbar Kompak */}
      <div className="erp-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 24px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <History size={16} />
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Riwayat Menginap &amp; Interaksi Tamu (Guest History 360)
            </h1>
            <p style={{ fontSize: 11, margin: 0, color: 'var(--text-muted)' }}>
              Log Kunjungan Historis, Total Belanja LTV, Preferensi Menginap &amp; Interaksi Layanan
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            className="erp-btn"
            style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
            onClick={() => notify('Riwayat data tamu disinkronkan.')}
          >
            <RefreshCw size={12} /> Refresh
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '14px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Navigation Tabs & Search */}
        <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button
              onClick={() => setActiveTab('stays')}
              className={`erp-btn ${activeTab === 'stays' ? 'erp-btn-primary' : ''}`}
              style={{ height: 26, fontSize: 11.5, whiteSpace: 'nowrap' }}
            >
              1. Riwayat Menginap ({filteredStays.length})
            </button>
            <button
              onClick={() => setActiveTab('inquiries')}
              className={`erp-btn ${activeTab === 'inquiries' ? 'erp-btn-primary' : ''}`}
              style={{ height: 26, fontSize: 11.5, whiteSpace: 'nowrap' }}
            >
              2. Inquiry &amp; Follow-Up ({inquiries.length})
            </button>
            <button
              onClick={() => setActiveTab('incidents')}
              className={`erp-btn ${activeTab === 'incidents' ? 'erp-btn-primary' : ''}`}
              style={{ height: 26, fontSize: 11.5, whiteSpace: 'nowrap' }}
            >
              3. Riwayat Insiden ({incidents.length})
            </button>
          </div>

          <div style={{ position: 'relative', width: 260 }}>
            <Search size={12} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              className="erp-input"
              style={{ height: 26, paddingLeft: 27, fontSize: 11 }}
              placeholder="Cari folio, nama tamu, kamar..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Tab 1: Riwayat Menginap dengan Kolom Dimerge & Tombol Lengkap */}
        {activeTab === 'stays' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 140, whiteSpace: 'nowrap' }}>Folio &amp; Periode</th>
                    <th style={{ minWidth: 180, whiteSpace: 'nowrap' }}>Nama Tamu &amp; Kontak</th>
                    <th style={{ minWidth: 180, whiteSpace: 'nowrap' }}>Kamar, Tipe &amp; Sumber</th>
                    <th style={{ width: 160, textAlign: 'right', whiteSpace: 'nowrap' }}>Total LTV &amp; Status</th>
                    <th style={{ width: 120, textAlign: 'right', whiteSpace: 'nowrap' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStays.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '35px 20px', color: 'var(--text-muted)', fontSize: 12 }}>
                        Tidak ada riwayat menginap yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredStays.map((s) => (
                      <tr key={s.id}>
                        {/* Kolom 1: Folio & Periode */}
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--brand)', fontSize: 12 }}>{s.folio_no}</div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
                            {s.check_in_date} &rarr; {s.check_out_date}
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{s.total_nights} Malam</div>
                        </td>

                        {/* Kolom 2: Nama Tamu & Kontak (Merged) */}
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: 12.5 }}>{s.guest_name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                            <Phone size={10} color="var(--brand)" /> {s.phone}
                          </div>
                          <span className="chip" style={{ fontSize: 9.5, padding: '1px 5px', marginTop: 3, background: 'rgba(245, 158, 11, 0.1)', color: '#b45309' }}>
                            ⭐ {s.vip_status}
                          </span>
                        </td>

                        {/* Kolom 3: Kamar, Tipe & Sumber (Merged) */}
                        <td>
                          <div style={{ fontWeight: 600, fontSize: 12 }}>Kamar {s.room_number} &middot; {s.room_type}</div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
                            Sumber: <strong style={{ color: 'var(--text-main)' }}>{s.booking_source}</strong>
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 2, fontStyle: 'italic' }}>
                            {s.special_requests.slice(0, 45)}...
                          </div>
                        </td>

                        {/* Kolom 4: Total LTV & Status (Merged) */}
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 700, color: 'var(--brand)', fontSize: 12.5 }}>
                            Rp {s.total_spend.toLocaleString('id-ID')}
                          </div>
                          <span
                            className="chip"
                            style={{
                              fontSize: 9.5,
                              padding: '1px 6px',
                              background: s.payment_status === 'PAID' ? '#ecfdf5' : '#fef2f2',
                              color: s.payment_status === 'PAID' ? '#047857' : '#b91c1c',
                              border: s.payment_status === 'PAID' ? '1px solid #a7f3d0' : '1px solid #fecaca',
                              marginTop: 4
                            }}
                          >
                            {s.payment_status === 'PAID' ? '✓ Lunas' : 'Belum Lunas'}
                          </span>
                        </td>

                        {/* Kolom 5: Aksi (View, Update, Delete) */}
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <button
                              className="erp-btn"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={() => setViewStay(s)}
                              title="Lihat Detail Riwayat"
                            >
                              <Eye size={12} />
                            </button>
                            <button
                              className="erp-btn"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={() => setEditStay(s)}
                              title="Ubah Catatan Riwayat"
                            >
                              <Edit2 size={12} />
                            </button>
                            <button
                              className="erp-btn erp-btn-danger"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={() => handleDeleteStay(s.id, s.folio_no)}
                              title="Hapus Catatan Riwayat"
                            >
                              <Trash2 size={12} />
                            </button>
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

        {/* Tab 2: Inquiry & Follow-Up */}
        {activeTab === 'inquiries' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 140, whiteSpace: 'nowrap' }}>No. Inquiry &amp; Tanggal</th>
                    <th style={{ width: 120, whiteSpace: 'nowrap' }}>Kanal</th>
                    <th style={{ minWidth: 260 }}>Subjek &amp; Catatan Permintaan</th>
                    <th style={{ width: 120, whiteSpace: 'nowrap' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {inquiries.map(iq => (
                    <tr key={iq.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--brand)', fontSize: 12 }}>{iq.inquiry_no}</div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{iq.date}</div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{iq.mode}</td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 12 }}>{iq.subject}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>{iq.notes}</div>
                      </td>
                      <td>
                        <span className="chip chip-success" style={{ fontSize: 10 }}>{iq.followup_status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Incidents */}
        {activeTab === 'incidents' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 140, whiteSpace: 'nowrap' }}>No. Insiden &amp; Tanggal</th>
                    <th style={{ width: 100, whiteSpace: 'nowrap' }}>Kamar</th>
                    <th style={{ minWidth: 240 }}>Keluhan / Kendala</th>
                    <th style={{ width: 140, whiteSpace: 'nowrap' }}>Departemen</th>
                    <th style={{ width: 110, whiteSpace: 'nowrap' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.map(inc => (
                    <tr key={inc.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#ef4444', fontSize: 12 }}>{inc.incident_no}</div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{inc.date}</div>
                      </td>
                      <td style={{ fontWeight: 700 }}>Kamar {inc.room_number}</td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 12 }}>{inc.title}</div>
                        <span className="chip chip-warning" style={{ fontSize: 9.5, marginTop: 2 }}>Tingkat: {inc.severity}</span>
                      </td>
                      <td style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>{inc.department}</td>
                      <td>
                        <span className="chip chip-success" style={{ fontSize: 10 }}>{inc.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: VIEW STAY DETAIL */}
      {viewStay && (
        <div className="erp-overlay" onClick={() => setViewStay(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Eye size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Rincian Riwayat Menginap: {viewStay.folio_no}
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setViewStay(null)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
              <div style={{ padding: '10px 12px', background: 'var(--surface-hover)', borderRadius: 6, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div><span style={{ color: 'var(--text-muted)' }}>Nama Tamu:</span> <strong>{viewStay.guest_name}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Status VIP:</span> <strong>{viewStay.vip_status}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Kamar:</span> <strong>{viewStay.room_number} ({viewStay.room_type})</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Sumber Booking:</span> <strong>{viewStay.booking_source}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Periode:</span> <strong>{viewStay.check_in_date} - {viewStay.check_out_date} ({viewStay.total_nights} Malam)</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Total Belanja:</span> <strong style={{ color: 'var(--brand)' }}>Rp {viewStay.total_spend.toLocaleString('id-ID')}</strong></div>
              </div>

              <div>
                <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Preferensi &amp; Permintaan Khusus:</span>
                <div style={{ padding: 10, background: 'var(--surface-hover)', borderRadius: 6, lineHeight: 1.5 }}>
                  {viewStay.special_requests}
                </div>
              </div>
            </div>
            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="erp-btn erp-btn-danger"
                style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}
                onClick={() => handleDeleteStay(viewStay.id, viewStay.folio_no)}
              >
                <Trash2 size={12} /> Hapus
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}
                  onClick={() => {
                    setEditStay(viewStay);
                    setViewStay(null);
                  }}
                >
                  <Edit2 size={12} /> Edit Catatan
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}
                  onClick={() => setViewStay(null)}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT STAY RECORD */}
      {editStay && (
        <div className="erp-overlay" onClick={() => setEditStay(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Edit2 size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Perbarui Riwayat Menginap: {editStay.folio_no}
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setEditStay(null)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleUpdateStay}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nomor Kamar</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={editStay.room_number}
                      onChange={e => setEditStay({ ...editStay, room_number: e.target.value })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Status Pembayaran</label>
                    <select
                      className="erp-select"
                      style={{ height: 28, fontSize: 11.5 }}
                      value={editStay.payment_status}
                      onChange={e => setEditStay({ ...editStay, payment_status: e.target.value as any })}
                    >
                      <option value="PAID">Lunas (Paid)</option>
                      <option value="PARTIAL">Sebagian (Partial)</option>
                      <option value="UNPAID">Belum Bayar (Unpaid)</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Catatan Preferensi / Permintaan Khusus</label>
                  <textarea
                    className="erp-input"
                    rows={4}
                    style={{ fontSize: 12, lineHeight: 1.4, resize: 'vertical' }}
                    value={editStay.special_requests}
                    onChange={e => setEditStay({ ...editStay, special_requests: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setEditStay(null)} style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                  <Save size={12} /> Simpan Perubahan (Update)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

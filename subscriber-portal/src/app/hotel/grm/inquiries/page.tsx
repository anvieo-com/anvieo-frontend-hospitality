'use client';

import React, { useState, useMemo } from 'react';
import {
  HelpCircle, Search, Plus, Filter, RefreshCw, Calendar,
  User, Phone, Mail, ArrowRight, CheckCircle2, Clock, X, Save,
  Building2, BedDouble, MessageSquare, ExternalLink, Eye, Edit2, Trash2
} from 'lucide-react';
import Link from 'next/link';

interface GuestInquiry {
  id: string;
  inquiry_no: string;
  guest_name: string;
  phone: string;
  email: string;
  inquiry_date: string;
  mode: 'PHONE' | 'WHATSAPP' | 'EMAIL' | 'WALK_IN' | 'WEBSITE';
  inquiry_type: 'ROOM_STAY' | 'BANQUET_EVENT' | 'WEDDING' | 'LONG_STAY' | 'GENERAL';
  requested_dates?: string;
  estimated_pax?: number;
  notes: string;
  status: 'NEW' | 'FOLLOWING_UP' | 'CONVERTED' | 'CANCELLED';
  assigned_to: string;
}

export default function GuestInquiriesPage() {
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [viewInquiry, setViewInquiry] = useState<GuestInquiry | null>(null);
  const [editInquiry, setEditInquiry] = useState<GuestInquiry | null>(null);

  const [inquiries, setInquiries] = useState<GuestInquiry[]>([
    {
      id: 'inq-1',
      inquiry_no: 'INQ-202610-0042',
      guest_name: 'Dr. Firman Utomo',
      phone: '+6281311223344',
      email: 'firman.utomo@idionline.org',
      inquiry_date: '2026-10-16',
      mode: 'WHATSAPP',
      inquiry_type: 'BANQUET_EVENT',
      requested_dates: '12 - 14 Nov 2026',
      estimated_pax: 80,
      notes: 'Tanya ketersediaan Semanggi Ballroom untuk Simposium Kedokteran 80 dokter, butuh pro forma quote.',
      status: 'NEW',
      assigned_to: 'Rani (Sales Executive)'
    },
    {
      id: 'inq-2',
      inquiry_no: 'INQ-202610-0038',
      guest_name: 'PT Unilever Indonesia',
      phone: '+62818908070',
      email: 'events@unilever.co.id',
      inquiry_date: '2026-10-15',
      mode: 'EMAIL',
      inquiry_type: 'ROOM_STAY',
      requested_dates: '20 - 24 Okt 2026',
      estimated_pax: 15,
      notes: 'Block booking 10 Deluxe Rooms untuk kunjungan tim regional audit.',
      status: 'FOLLOWING_UP',
      assigned_to: 'Doni (FO Supervisor)'
    },
    {
      id: 'inq-3',
      inquiry_no: 'INQ-202610-0031',
      guest_name: 'Jessica Tanuwijaya',
      phone: '+628123456789',
      email: 'jessica.tan@gmail.com',
      inquiry_date: '2026-10-14',
      mode: 'WALK_IN',
      inquiry_type: 'WEDDING',
      requested_dates: '18 Des 2026',
      estimated_pax: 250,
      notes: 'Konsultasi paket Royal Wedding Buffet dan testing menu catering.',
      status: 'CONVERTED',
      assigned_to: 'Rani (Sales Executive)'
    }
  ]);

  const [formData, setFormData] = useState({
    guest_name: '',
    phone: '',
    email: '',
    mode: 'WHATSAPP' as const,
    inquiry_type: 'ROOM_STAY' as const,
    requested_dates: '',
    estimated_pax: 1,
    notes: '',
    assigned_to: 'Duty Manager'
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const filteredInquiries = useMemo(() => {
    return inquiries.filter((iq) => {
      const matchSearch =
        search === '' ||
        iq.guest_name.toLowerCase().includes(search.toLowerCase()) ||
        iq.inquiry_no.toLowerCase().includes(search.toLowerCase()) ||
        iq.phone.includes(search) ||
        iq.notes.toLowerCase().includes(search.toLowerCase());
      const matchMode = modeFilter === 'ALL' || iq.mode === modeFilter;
      const matchStatus = statusFilter === 'ALL' || iq.status === statusFilter;
      return matchSearch && matchMode && matchStatus;
    });
  }, [inquiries, search, modeFilter, statusFilter]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'NEW':
        return { label: 'Baru Masuk', bg: '#eff6ff', color: '#1d4ed8' };
      case 'FOLLOWING_UP':
        return { label: 'Sedang Follow-Up', bg: '#fef3c7', color: '#b45309' };
      case 'CONVERTED':
        return { label: 'Terkonversi', bg: '#ecfdf5', color: '#047857' };
      case 'CANCELLED':
        return { label: 'Dibatalkan', bg: '#fef2f2', color: '#b91c1c' };
      default:
        return { label: status, bg: '#f1f5f9', color: '#475569' };
    }
  };

  const handleCreateInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.guest_name || !formData.phone) {
      notify('Nama calon tamu dan nomor telepon wajib diisi!', false);
      return;
    }

    const created: GuestInquiry = {
      id: `inq-${Date.now()}`,
      inquiry_no: `INQ-202610-${Date.now().toString().slice(-4)}`,
      guest_name: formData.guest_name,
      phone: formData.phone,
      email: formData.email,
      inquiry_date: new Date().toISOString().split('T')[0],
      mode: formData.mode,
      inquiry_type: formData.inquiry_type,
      requested_dates: formData.requested_dates,
      estimated_pax: Number(formData.estimated_pax) || 1,
      notes: formData.notes,
      status: 'NEW',
      assigned_to: formData.assigned_to
    };

    setInquiries([created, ...inquiries]);
    setIsCreateOpen(false);
    notify('Inquiry calon tamu berhasil dicatat!');
    setFormData({
      guest_name: '',
      phone: '',
      email: '',
      mode: 'WHATSAPP',
      inquiry_type: 'ROOM_STAY',
      requested_dates: '',
      estimated_pax: 1,
      notes: '',
      assigned_to: 'Duty Manager'
    });
  };

  const handleUpdateInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editInquiry) return;
    setInquiries(prev => prev.map(item => (item.id === editInquiry.id ? editInquiry : item)));
    setEditInquiry(null);
    notify(`Inquiry ${editInquiry.inquiry_no} berhasil diperbarui!`);
  };

  const handleDeleteInquiry = (id: string, no: string) => {
    if (!confirm(`Hapus catatan inquiry ${no}?`)) return;
    setInquiries(prev => prev.filter(item => item.id !== id));
    if (viewInquiry?.id === id) setViewInquiry(null);
    notify(`Inquiry ${no} berhasil dihapus.`);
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
            <HelpCircle size={16} />
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Inquiry &amp; Prospek Tamu (Guest Inquiries)
            </h1>
            <p style={{ fontSize: 11, margin: 0, color: 'var(--text-muted)' }}>
              Log Pertanyaan Calon Tamu, Reservasi Kamar, Banquet &amp; Pipeline Konversi PMS
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            className="erp-btn"
            style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
            onClick={() => notify('Data inquiry telah diperbarui.')}
          >
            <RefreshCw size={12} /> Refresh
          </button>
          <button
            className="erp-btn erp-btn-primary"
            style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
            onClick={() => setIsCreateOpen(true)}
          >
            <Plus size={13} /> Catat Inquiry Baru
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '14px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Filter Bar */}
        <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 240 }}>
              <Search size={12} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="erp-input"
                style={{ height: 28, paddingLeft: 27, fontSize: 11.5 }}
                placeholder="Cari nama, no. HP, inquiry..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              className="erp-select"
              style={{ height: 28, fontSize: 11.5, width: 130 }}
              value={modeFilter}
              onChange={e => setModeFilter(e.target.value)}
            >
              <option value="ALL">Semua Kanal</option>
              <option value="WHATSAPP">WhatsApp</option>
              <option value="PHONE">Telepon</option>
              <option value="EMAIL">Email</option>
              <option value="WALK_IN">Walk-In</option>
            </select>

            <select
              className="erp-select"
              style={{ height: 28, fontSize: 11.5, width: 140 }}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Semua Status</option>
              <option value="NEW">Baru Masuk</option>
              <option value="FOLLOWING_UP">Sedang Follow-Up</option>
              <option value="CONVERTED">Terkonversi</option>
              <option value="CANCELLED">Dibatalkan</option>
            </select>
          </div>

          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Total <strong>{filteredInquiries.length}</strong> Inquiry
          </span>
        </div>

        {/* Tabel Data Inquiries dengan Penggabungan Kolom yang Rapi */}
        <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 140, whiteSpace: 'nowrap' }}>No. Inquiry &amp; Tanggal</th>
                  <th style={{ minWidth: 180, whiteSpace: 'nowrap' }}>Calon Tamu &amp; Kontak</th>
                  <th style={{ minWidth: 220 }}>Permintaan &amp; Kebutuhan</th>
                  <th style={{ width: 140, whiteSpace: 'nowrap' }}>Kanal &amp; Status</th>
                  <th style={{ width: 130, textAlign: 'right', whiteSpace: 'nowrap' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredInquiries.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '35px 20px', color: 'var(--text-muted)', fontSize: 12 }}>
                      Tidak ada data inquiry yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredInquiries.map((iq) => {
                    const badge = getStatusBadge(iq.status);
                    return (
                      <tr key={iq.id}>
                        {/* Kolom 1: No Inquiry & Tanggal */}
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--brand)', fontSize: 12 }}>{iq.inquiry_no}</div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
                            {iq.inquiry_date}
                          </div>
                        </td>

                        {/* Kolom 2: Calon Tamu & Kontak (Merged) */}
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: 12.5 }}>{iq.guest_name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                            <Phone size={10} color="var(--brand)" /> {iq.phone}
                          </div>
                          {iq.email && (
                            <div style={{ fontSize: 10.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Mail size={10} /> {iq.email}
                            </div>
                          )}
                        </td>

                        {/* Kolom 3: Permintaan & Kebutuhan */}
                        <td>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 6px', borderRadius: 4, background: 'var(--surface-hover)', fontSize: 10.5, fontWeight: 700 }}>
                            {iq.inquiry_type.replace('_', ' ')}
                          </div>
                          {iq.requested_dates && (
                            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                              Jadwal: <strong>{iq.requested_dates}</strong> ({iq.estimated_pax} pax)
                            </div>
                          )}
                          <div style={{ fontSize: 11, color: 'var(--text-main)', marginTop: 2, lineHeight: 1.4 }}>
                            {iq.notes}
                          </div>
                        </td>

                        {/* Kolom 4: Kanal & Status (Merged) */}
                        <td>
                          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-main)' }}>{iq.mode}</div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>PIC: {iq.assigned_to}</div>
                          <span style={{ display: 'inline-block', padding: '2px 7px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: badge.bg, color: badge.color }}>
                            {badge.label}
                          </span>
                        </td>

                        {/* Kolom 5: Aksi (View, Update, Delete, Konversi) */}
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <button
                              className="erp-btn"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={() => setViewInquiry(iq)}
                              title="Lihat Detail Inquiry"
                            >
                              <Eye size={12} />
                            </button>
                            <button
                              className="erp-btn"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={() => setEditInquiry(iq)}
                              title="Ubah Data Inquiry"
                            >
                              <Edit2 size={12} />
                            </button>
                            <button
                              className="erp-btn erp-btn-danger"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={() => handleDeleteInquiry(iq.id, iq.inquiry_no)}
                              title="Hapus Data Inquiry"
                            >
                              <Trash2 size={12} />
                            </button>
                            <Link
                              href="/hotel/reservations"
                              className="erp-btn erp-btn-primary"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
                              title="Konversi ke Reservasi"
                            >
                              <ArrowRight size={12} />
                            </Link>
                          </div>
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

      {/* MODAL 1: CREATE INQUIRY */}
      {isCreateOpen && (
        <div className="erp-overlay" onClick={() => setIsCreateOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Plus size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>Catat Inquiry Calon Tamu Baru</span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setIsCreateOpen(false)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleCreateInquiry}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Calon Tamu *</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={formData.guest_name}
                      onChange={e => setFormData({ ...formData, guest_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">No. Telepon / WhatsApp *</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Alamat Email</label>
                    <input
                      type="email"
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Kanal Kontak</label>
                    <select
                      className="erp-select"
                      style={{ height: 28, fontSize: 11.5 }}
                      value={formData.mode}
                      onChange={e => setFormData({ ...formData, mode: e.target.value as any })}
                    >
                      <option value="WHATSAPP">WhatsApp</option>
                      <option value="PHONE">Telepon</option>
                      <option value="EMAIL">Email</option>
                      <option value="WALK_IN">Walk-In</option>
                      <option value="WEBSITE">Website</option>
                    </select>
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Tipe Kebutuhan</label>
                    <select
                      className="erp-select"
                      style={{ height: 28, fontSize: 11.5 }}
                      value={formData.inquiry_type}
                      onChange={e => setFormData({ ...formData, inquiry_type: e.target.value as any })}
                    >
                      <option value="ROOM_STAY">Menginap Kamar (Room Stay)</option>
                      <option value="BANQUET_EVENT">Banquet / Meeting Event</option>
                      <option value="WEDDING">Pernikahan (Wedding)</option>
                      <option value="LONG_STAY">Long Stay / Bulanan</option>
                      <option value="GENERAL">Informasi Umum</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Estimasi Tanggal &amp; Pax</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      placeholder="Contoh: 14-16 Nov 2026 (50 pax)"
                      value={formData.requested_dates}
                      onChange={e => setFormData({ ...formData, requested_dates: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Catatan Kebutuhan Calon Tamu</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    style={{ fontSize: 12, lineHeight: 1.4, resize: 'vertical' }}
                    value={formData.notes}
                    onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setIsCreateOpen(false)} style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                  <Save size={12} /> Simpan Inquiry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: VIEW INQUIRY DETAIL */}
      {viewInquiry && (
        <div className="erp-overlay" onClick={() => setViewInquiry(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Eye size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Detail Inquiry: {viewInquiry.inquiry_no}
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setViewInquiry(null)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
              <div style={{ padding: '10px 12px', background: 'var(--surface-hover)', borderRadius: 6, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div><span style={{ color: 'var(--text-muted)' }}>Nama Tamu:</span> <strong>{viewInquiry.guest_name}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Status:</span> <strong>{viewInquiry.status}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>No. Telepon:</span> <strong>{viewInquiry.phone}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Kanal Kontak:</span> <strong>{viewInquiry.mode}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Email:</span> <strong>{viewInquiry.email || '-'}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>PIC Bertugas:</span> <strong>{viewInquiry.assigned_to}</strong></div>
              </div>

              <div>
                <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Tipe Permintaan:</span>
                <div style={{ fontWeight: 600 }}>{viewInquiry.inquiry_type.replace('_', ' ')} &middot; Jadwal: {viewInquiry.requested_dates || '-'} ({viewInquiry.estimated_pax} pax)</div>
              </div>

              <div>
                <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Catatan / Detail Kebutuhan:</span>
                <div style={{ padding: 10, background: 'var(--surface-hover)', borderRadius: 6, lineHeight: 1.5 }}>
                  {viewInquiry.notes}
                </div>
              </div>
            </div>
            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="erp-btn erp-btn-danger"
                style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}
                onClick={() => handleDeleteInquiry(viewInquiry.id, viewInquiry.inquiry_no)}
              >
                <Trash2 size={12} /> Hapus
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}
                  onClick={() => {
                    setEditInquiry(viewInquiry);
                    setViewInquiry(null);
                  }}
                >
                  <Edit2 size={12} /> Edit Data
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}
                  onClick={() => setViewInquiry(null)}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: UPDATE / EDIT INQUIRY */}
      {editInquiry && (
        <div className="erp-overlay" onClick={() => setEditInquiry(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Edit2 size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Perbarui Inquiry: {editInquiry.inquiry_no}
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setEditInquiry(null)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleUpdateInquiry}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Calon Tamu *</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={editInquiry.guest_name}
                      onChange={e => setEditInquiry({ ...editInquiry, guest_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">No. Telepon / WhatsApp *</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={editInquiry.phone}
                      onChange={e => setEditInquiry({ ...editInquiry, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Status Follow-Up</label>
                    <select
                      className="erp-select"
                      style={{ height: 28, fontSize: 11.5 }}
                      value={editInquiry.status}
                      onChange={e => setEditInquiry({ ...editInquiry, status: e.target.value as any })}
                    >
                      <option value="NEW">Baru Masuk (New)</option>
                      <option value="FOLLOWING_UP">Sedang Follow-Up</option>
                      <option value="CONVERTED">Terkonversi ke Reservasi</option>
                      <option value="CANCELLED">Dibatalkan</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">PIC Penanggung Jawab</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={editInquiry.assigned_to}
                      onChange={e => setEditInquiry({ ...editInquiry, assigned_to: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Catatan Follow-Up Terkini</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    style={{ fontSize: 12, lineHeight: 1.4, resize: 'vertical' }}
                    value={editInquiry.notes}
                    onChange={e => setEditInquiry({ ...editInquiry, notes: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setEditInquiry(null)} style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}>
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

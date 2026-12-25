'use client';

import React, { useState, useMemo } from 'react';
import {
  MessageSquare, Search, Plus, Filter, RefreshCw, Calendar,
  User, CheckCircle2, Clock, AlertTriangle, X, Save,
  Building2, BedDouble, Wrench, Coffee, Home, ThumbsUp, Eye, Edit2, Trash2
} from 'lucide-react';

interface IncidentResponse {
  id: string;
  incident_id: string;
  ticket_no: string;
  guest_name: string;
  room_number: string;
  department: 'FRONT_OFFICE' | 'HOUSEKEEPING' | 'MAINTENANCE' | 'FNB';
  response_date: string;
  response_time: string;
  responder_name: string;
  action_summary: string;
  status: 'COMPLETED' | 'IN_PROGRESS';
  guest_satisfaction: 'SATISFIED' | 'NEUTRAL' | 'UNSATISFIED';
  compensation_offered?: string;
  notes?: string;
}

export default function IncidentResponsesPage() {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewResponse, setViewResponse] = useState<IncidentResponse | null>(null);
  const [editResponse, setEditResponse] = useState<IncidentResponse | null>(null);

  const [responses, setResponses] = useState<IncidentResponse[]>([
    {
      id: 'resp-1',
      incident_id: 'inc-101',
      ticket_no: 'INC-202610-0012',
      guest_name: 'Bpk. Budi Raharjo',
      room_number: '801 (Executive Suite)',
      department: 'HOUSEKEEPING',
      response_date: '2026-10-15',
      response_time: '14:20',
      responder_name: 'Agus Santoso (HK Supervisor)',
      action_summary: 'Mengirimkan 2 bantal bulu angsa (goose feather) tambahan sesuai preferensi VIP dalam waktu 8 menit.',
      status: 'COMPLETED',
      guest_satisfaction: 'SATISFIED',
      compensation_offered: 'Complimentary Afternoon High Tea Voucher',
      notes: 'Tamu sangat mengapresiasi kecepatan tanggap dan keramahan staf.'
    },
    {
      id: 'resp-2',
      incident_id: 'inc-102',
      ticket_no: 'INC-202610-0008',
      guest_name: 'Ibu Jessica Tanujaya',
      room_number: '512 (Deluxe Corner)',
      department: 'MAINTENANCE',
      response_date: '2026-10-15',
      response_time: '19:40',
      responder_name: 'Rudi Pratama (Chief Engineer)',
      action_summary: 'Perbaikan sensor thermostat AC yang terlalu dingin dan pembersihan filter indoor unit.',
      status: 'COMPLETED',
      guest_satisfaction: 'SATISFIED',
      compensation_offered: 'Complimentary Fruit Basket & Dessert',
      notes: 'Suhu kembali stabil 23 derajat celsius dalam 15 menit.'
    },
    {
      id: 'resp-3',
      incident_id: 'inc-103',
      ticket_no: 'INC-202610-0004',
      guest_name: 'Mr. John Davies',
      room_number: '304 (Superior King)',
      department: 'FNB',
      response_date: '2026-10-16',
      response_time: '08:15',
      responder_name: 'Chef Hendra (Executive Chef)',
      action_summary: 'Klarifikasi keterlambatan pesanan Room Service saat breakfast rush hour. Mengganti pesanan baru yang hangat.',
      status: 'IN_PROGRESS',
      guest_satisfaction: 'NEUTRAL',
      compensation_offered: '100% Free Breakfast Waiver',
      notes: 'Sedang menunggu follow-up duty manager saat check-out.'
    }
  ]);

  const [newResponse, setNewResponse] = useState({
    ticket_no: '',
    guest_name: '',
    room_number: '',
    department: 'FRONT_OFFICE' as const,
    responder_name: 'Duty Manager',
    action_summary: '',
    status: 'COMPLETED' as const,
    guest_satisfaction: 'SATISFIED' as const,
    compensation_offered: '',
    notes: ''
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const filteredResponses = useMemo(() => {
    return responses.filter((r) => {
      const matchSearch =
        search === '' ||
        r.guest_name.toLowerCase().includes(search.toLowerCase()) ||
        r.room_number.toLowerCase().includes(search.toLowerCase()) ||
        r.ticket_no.toLowerCase().includes(search.toLowerCase()) ||
        r.action_summary.toLowerCase().includes(search.toLowerCase());

      const matchDept = deptFilter === 'ALL' || r.department === deptFilter;
      const matchStatus = statusFilter === 'ALL' || r.status === statusFilter;

      return matchSearch && matchDept && matchStatus;
    });
  }, [responses, search, deptFilter, statusFilter]);

  const handleCreateResponse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newResponse.guest_name || !newResponse.action_summary) {
      notify('Nama tamu dan ringkasan tindakan wajib diisi!', false);
      return;
    }

    const created: IncidentResponse = {
      id: `resp-${Date.now()}`,
      incident_id: `inc-${Date.now()}`,
      ticket_no: newResponse.ticket_no || `INC-202610-${Date.now().toString().slice(-4)}`,
      guest_name: newResponse.guest_name,
      room_number: newResponse.room_number || '-',
      department: newResponse.department,
      response_date: new Date().toISOString().split('T')[0],
      response_time: new Date().toTimeString().slice(0, 5),
      responder_name: newResponse.responder_name,
      action_summary: newResponse.action_summary,
      status: newResponse.status,
      guest_satisfaction: newResponse.guest_satisfaction,
      compensation_offered: newResponse.compensation_offered,
      notes: newResponse.notes,
    };

    setResponses([created, ...responses]);
    setIsModalOpen(false);
    notify('Respon penanganan insiden berhasil dicatat!');
    setNewResponse({
      ticket_no: '',
      guest_name: '',
      room_number: '',
      department: 'FRONT_OFFICE',
      responder_name: 'Duty Manager',
      action_summary: '',
      status: 'COMPLETED',
      guest_satisfaction: 'SATISFIED',
      compensation_offered: '',
      notes: ''
    });
  };

  const handleUpdateResponse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editResponse) return;
    setResponses(prev => prev.map(item => (item.id === editResponse.id ? editResponse : item)));
    setEditResponse(null);
    notify(`Respon tiket ${editResponse.ticket_no} berhasil diperbarui!`);
  };

  const handleDeleteResponse = (id: string, ticket: string) => {
    if (!confirm(`Hapus catatan respon penanganan tiket ${ticket}?`)) return;
    setResponses(prev => prev.filter(item => item.id !== id));
    if (viewResponse?.id === id) setViewResponse(null);
    notify(`Catatan tiket ${ticket} berhasil dihapus.`);
  };

  const getDeptBadge = (dept: string) => {
    switch (dept) {
      case 'FRONT_OFFICE':
        return { label: 'Front Office', bg: '#e0e7ff', color: '#4338ca', icon: BedDouble };
      case 'HOUSEKEEPING':
        return { label: 'Housekeeping', bg: '#ecfdf5', color: '#047857', icon: Home };
      case 'MAINTENANCE':
        return { label: 'Maintenance', bg: '#fffbeb', color: '#b45309', icon: Wrench };
      case 'FNB':
        return { label: 'F&B Service', bg: '#fef2f2', color: '#b91c1c', icon: Coffee };
      default:
        return { label: dept, bg: '#f1f5f9', color: '#475569', icon: Building2 };
    }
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
            <MessageSquare size={16} />
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Respon &amp; Penanganan Insiden (Incident Responses)
            </h1>
            <p style={{ fontSize: 11, margin: 0, color: 'var(--text-muted)' }}>
              Resolusi Komplain Tamu, Kompensasi Layanan, SLA Departemen &amp; Guest Recovery GRM
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            className="erp-btn"
            style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
            onClick={() => notify('Data respon insiden disinkronkan.')}
          >
            <RefreshCw size={12} /> Refresh
          </button>
          <button
            className="erp-btn erp-btn-primary"
            style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
            onClick={() => setIsModalOpen(true)}
          >
            <Plus size={13} /> Catat Respon Baru
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '14px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Filter Bar */}
        <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 250 }}>
              <Search size={12} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="erp-input"
                style={{ height: 28, paddingLeft: 27, fontSize: 11.5 }}
                placeholder="Cari tiket, tamu, resolusi..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              className="erp-select"
              style={{ height: 28, fontSize: 11.5, width: 140 }}
              value={deptFilter}
              onChange={e => setDeptFilter(e.target.value)}
            >
              <option value="ALL">Semua Departemen</option>
              <option value="FRONT_OFFICE">Front Office</option>
              <option value="HOUSEKEEPING">Housekeeping</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="FNB">Food &amp; Beverage</option>
            </select>

            <select
              className="erp-select"
              style={{ height: 28, fontSize: 11.5, width: 140 }}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Semua Status</option>
              <option value="COMPLETED">Selesai (Completed)</option>
              <option value="IN_PROGRESS">Sedang Ditangani</option>
            </select>
          </div>

          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Total <strong>{filteredResponses.length}</strong> Respon Dicatat
          </span>
        </div>

        {/* Tabel Data Respon dengan Kolom Merged & Kolom Aksi Lengkap (View, Edit, Delete) */}
        <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 140, whiteSpace: 'nowrap' }}>Tiket &amp; Waktu</th>
                  <th style={{ minWidth: 160, whiteSpace: 'nowrap' }}>Tamu &amp; Kamar</th>
                  <th style={{ minWidth: 240 }}>Departemen &amp; Tindakan Resolusi</th>
                  <th style={{ width: 170, whiteSpace: 'nowrap' }}>Kompensasi &amp; Status</th>
                  <th style={{ width: 120, textAlign: 'right', whiteSpace: 'nowrap' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredResponses.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '35px 20px', color: 'var(--text-muted)', fontSize: 12 }}>
                      Tidak ada respon penanganan insiden yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredResponses.map((r) => {
                    const badge = getDeptBadge(r.department);
                    const DeptIcon = badge.icon;
                    return (
                      <tr key={r.id}>
                        {/* Kolom 1: Tiket & Waktu */}
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--brand)', fontSize: 12 }}>{r.ticket_no}</div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
                            {r.response_date} {r.response_time}
                          </div>
                        </td>

                        {/* Kolom 2: Tamu & Kamar (Merged) */}
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: 12.5 }}>{r.guest_name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                            Kamar: <strong>{r.room_number}</strong>
                          </div>
                        </td>

                        {/* Kolom 3: Departemen & Tindakan Resolusi (Merged) */}
                        <td>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 6px', borderRadius: 4, background: badge.bg, color: badge.color, fontSize: 10.5, fontWeight: 700, marginBottom: 3 }}>
                            <DeptIcon size={11} /> {badge.label} &middot; PIC: {r.responder_name}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-main)', lineHeight: 1.4 }}>
                            {r.action_summary}
                          </div>
                        </td>

                        {/* Kolom 4: Kompensasi & Status (Merged) */}
                        <td>
                          {r.compensation_offered ? (
                            <div style={{ fontSize: 10.5, color: '#b45309', fontWeight: 700, marginBottom: 3 }}>
                              🎁 {r.compensation_offered}
                            </div>
                          ) : (
                            <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 3 }}>- Tanpa Kompensasi -</div>
                          )}
                          <span
                            className="chip"
                            style={{
                              fontSize: 9.5,
                              padding: '1px 6px',
                              background: r.status === 'COMPLETED' ? '#ecfdf5' : '#fffbeb',
                              color: r.status === 'COMPLETED' ? '#047857' : '#b45309',
                              border: r.status === 'COMPLETED' ? '1px solid #a7f3d0' : '1px solid #fde68a',
                              fontWeight: 700
                            }}
                          >
                            {r.status === 'COMPLETED' ? '✓ Selesai' : '⏳ Sedang Ditangani'}
                          </span>
                        </td>

                        {/* Kolom 5: Aksi (View, Update, Delete) */}
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <button
                              className="erp-btn"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={() => setViewResponse(r)}
                              title="Lihat Detail Respon"
                            >
                              <Eye size={12} />
                            </button>
                            <button
                              className="erp-btn"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={() => setEditResponse(r)}
                              title="Ubah Data Respon"
                            >
                              <Edit2 size={12} />
                            </button>
                            <button
                              className="erp-btn erp-btn-danger"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={() => handleDeleteResponse(r.id, r.ticket_no)}
                              title="Hapus Data Respon"
                            >
                              <Trash2 size={12} />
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
        </div>
      </div>

      {/* MODAL 1: CATAT RESPON BARU */}
      {isModalOpen && (
        <div className="erp-overlay" onClick={() => setIsModalOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Plus size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>Catat Respon Penanganan Baru</span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setIsModalOpen(false)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleCreateResponse}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">No. Tiket Insiden *</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      placeholder="INC-202610-0015"
                      value={newResponse.ticket_no}
                      onChange={e => setNewResponse({ ...newResponse, ticket_no: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nama Tamu *</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={newResponse.guest_name}
                      onChange={e => setNewResponse({ ...newResponse, guest_name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nomor Kamar</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      placeholder="Contoh: 801 (Executive Suite)"
                      value={newResponse.room_number}
                      onChange={e => setNewResponse({ ...newResponse, room_number: e.target.value })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Departemen Penanggung Jawab</label>
                    <select
                      className="erp-select"
                      style={{ height: 28, fontSize: 11.5 }}
                      value={newResponse.department}
                      onChange={e => setNewResponse({ ...newResponse, department: e.target.value as any })}
                    >
                      <option value="FRONT_OFFICE">Front Office</option>
                      <option value="HOUSEKEEPING">Housekeeping</option>
                      <option value="MAINTENANCE">Maintenance</option>
                      <option value="FNB">Food &amp; Beverage</option>
                    </select>
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Petugas (Responder)</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={newResponse.responder_name}
                      onChange={e => setNewResponse({ ...newResponse, responder_name: e.target.value })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Status Penanganan</label>
                    <select
                      className="erp-select"
                      style={{ height: 28, fontSize: 11.5 }}
                      value={newResponse.status}
                      onChange={e => setNewResponse({ ...newResponse, status: e.target.value as any })}
                    >
                      <option value="COMPLETED">Selesai (Completed)</option>
                      <option value="IN_PROGRESS">Sedang Ditangani</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Tindakan Resolusi yang Diambil *</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    style={{ fontSize: 12, lineHeight: 1.4, resize: 'vertical' }}
                    placeholder="Tuliskan tindakan korektif dan perbaikan layanan..."
                    value={newResponse.action_summary}
                    onChange={e => setNewResponse({ ...newResponse, action_summary: e.target.value })}
                    required
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Kompensasi / Recovery Diserahkan</label>
                  <input
                    className="erp-input"
                    style={{ height: 28, fontSize: 12 }}
                    placeholder="Contoh: Complimentary Afternoon Tea Voucher / Fruit Basket"
                    value={newResponse.compensation_offered}
                    onChange={e => setNewResponse({ ...newResponse, compensation_offered: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setIsModalOpen(false)} style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                  <Save size={12} /> Simpan Respon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: VIEW DETAIL RESPON */}
      {viewResponse && (
        <div className="erp-overlay" onClick={() => setViewResponse(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Eye size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Detail Penanganan: {viewResponse.ticket_no}
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setViewResponse(null)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
              <div style={{ padding: '10px 12px', background: 'var(--surface-hover)', borderRadius: 6, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div><span style={{ color: 'var(--text-muted)' }}>Nama Tamu:</span> <strong>{viewResponse.guest_name}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Kamar:</span> <strong>{viewResponse.room_number}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Departemen:</span> <strong>{viewResponse.department}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Petugas:</span> <strong>{viewResponse.responder_name}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Waktu Respon:</span> <strong>{viewResponse.response_date} {viewResponse.response_time}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Status:</span> <strong>{viewResponse.status}</strong></div>
              </div>

              <div>
                <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Tindakan Resolusi:</span>
                <div style={{ padding: 10, background: 'var(--surface-hover)', borderRadius: 6, lineHeight: 1.5 }}>
                  {viewResponse.action_summary}
                </div>
              </div>

              {viewResponse.compensation_offered && (
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Kompensasi Diserahkan:</span>
                  <div style={{ fontWeight: 700, color: '#b45309' }}>🎁 {viewResponse.compensation_offered}</div>
                </div>
              )}
            </div>
            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="erp-btn erp-btn-danger"
                style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}
                onClick={() => handleDeleteResponse(viewResponse.id, viewResponse.ticket_no)}
              >
                <Trash2 size={12} /> Hapus
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}
                  onClick={() => {
                    setEditResponse(viewResponse);
                    setViewResponse(null);
                  }}
                >
                  <Edit2 size={12} /> Edit Data
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}
                  onClick={() => setViewResponse(null)}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: UPDATE / EDIT RESPON */}
      {editResponse && (
        <div className="erp-overlay" onClick={() => setEditResponse(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Edit2 size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Perbarui Respon Tiket: {editResponse.ticket_no}
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setEditResponse(null)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleUpdateResponse}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Tamu *</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={editResponse.guest_name}
                      onChange={e => setEditResponse({ ...editResponse, guest_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Kamar</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={editResponse.room_number}
                      onChange={e => setEditResponse({ ...editResponse, room_number: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Status Penanganan</label>
                    <select
                      className="erp-select"
                      style={{ height: 28, fontSize: 11.5 }}
                      value={editResponse.status}
                      onChange={e => setEditResponse({ ...editResponse, status: e.target.value as any })}
                    >
                      <option value="COMPLETED">Selesai (Completed)</option>
                      <option value="IN_PROGRESS">Sedang Ditangani</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Petugas Penanggung Jawab</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={editResponse.responder_name}
                      onChange={e => setEditResponse({ ...editResponse, responder_name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Tindakan Resolusi *</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    style={{ fontSize: 12, lineHeight: 1.4, resize: 'vertical' }}
                    value={editResponse.action_summary}
                    onChange={e => setEditResponse({ ...editResponse, action_summary: e.target.value })}
                    required
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Kompensasi / Recovery Diserahkan</label>
                  <input
                    className="erp-input"
                    style={{ height: 28, fontSize: 12 }}
                    value={editResponse.compensation_offered || ''}
                    onChange={e => setEditResponse({ ...editResponse, compensation_offered: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setEditResponse(null)} style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}>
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

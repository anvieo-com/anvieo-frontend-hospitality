'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle, Plus, Search, RefreshCw, Clock, CheckCircle2,
  AlertCircle, ShieldAlert, User, Home, Sparkles, Filter, X, Save,
  MessageSquare, Gift, ArrowRight, Wrench, Coffee, Utensils, Trash2, Eye
} from 'lucide-react';
import { api } from '@/lib/api';

interface Incident {
  id: string;
  ticket_no: string;
  room_number: string;
  guest_name: string;
  guest_phone: string;
  department: 'FRONT_OFFICE' | 'HOUSEKEEPING' | 'FNB' | 'MAINTENANCE';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  sla_minutes_left: number;
  created_at: string;
  action_taken?: string;
  compensation_offered?: string;
  guest_response?: 'SATISFIED' | 'DISSATISFIED' | 'PENDING';
}

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // New Incident Modal
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newIncident, setNewIncident] = useState({
    room_number: '',
    guest_name: '',
    department: 'MAINTENANCE' as any,
    severity: 'HIGH' as any,
    title: '',
    description: ''
  });

  // Resolve Modal
  const [resolveIncident, setResolveIncident] = useState<Incident | null>(null);
  const [actionTaken, setActionTaken] = useState('');
  const [compensation, setCompensation] = useState('Fruit Basket VIP');
  const [guestResponse, setGuestResponse] = useState<'SATISFIED' | 'DISSATISFIED'>('SATISFIED');

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchIncidents = async () => {
    setLoading(true);
    try {
      const res = await api.get('/hotel/incidents');
      if (res && Array.isArray(res) && res.length > 0) {
        const mapped = res.map((i: any) => ({
          id: i.id,
          ticket_no: i.incident_no || 'INC-' + i.id.slice(0, 6),
          room_number: i.room_number || '-',
          guest_name: i.guest_name || 'Tamu',
          guest_phone: '—',
          department: (i.category || 'MAINTENANCE') as any,
          severity: (i.priority || 'HIGH') as any,
          title: i.title || 'Insiden Kamar',
          description: i.description || '',
          status: (i.status || 'OPEN') as any,
          sla_minutes_left: i.status === 'RESOLVED' ? 0 : 20,
          created_at: i.reported_at ? new Date(i.reported_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Hari ini',
          action_taken: i.resolution_notes || '',
          compensation_offered: i.compensation_type || '',
          guest_response: (i.status === 'RESOLVED' ? 'SATISFIED' : 'PENDING') as 'SATISFIED' | 'PENDING'
        }));
        setIncidents(mapped);
      } else {
        // Fallback default demo data
        setIncidents([
          {
            id: 'inc-101',
            ticket_no: 'INC-202609-001',
            room_number: '801',
            guest_name: 'Budi Raharjo',
            guest_phone: '081299887766',
            department: 'MAINTENANCE',
            severity: 'CRITICAL',
            title: 'AC Kamar Rusak / Panas',
            description: 'Suhu ruangan tidak turun di bawah 26 derajat Celsius. Tamu mengeluh gerah saat tidur malam.',
            status: 'IN_PROGRESS',
            sla_minutes_left: 11,
            created_at: '15 menit yang lalu'
          },
          {
            id: 'inc-102',
            ticket_no: 'INC-202609-002',
            room_number: '412',
            guest_name: 'Anita Wijaya',
            guest_phone: '081233445566',
            department: 'HOUSEKEEPING',
            severity: 'MEDIUM',
            title: 'Handuk Tambahan Belum Tiba',
            description: 'Permintaan 2 handuk mandi ekstra sejak pukul 14.00 belum diantarkan oleh staf lantai.',
            status: 'OPEN',
            sla_minutes_left: 38,
            created_at: '30 menit yang lalu'
          },
          {
            id: 'inc-103',
            ticket_no: 'INC-202609-003',
            room_number: '305',
            guest_name: 'Rian Pratama',
            guest_phone: '081987654321',
            department: 'FNB',
            severity: 'HIGH',
            title: 'Pesanan Room Service Terlambat',
            description: 'Nasi goreng dan jus alpukat terlambat lebih dari 45 menit dari waktu perkiraan.',
            status: 'OPEN',
            sla_minutes_left: 6,
            created_at: '40 menit yang lalu'
          },
          {
            id: 'inc-104',
            ticket_no: 'INC-202609-004',
            room_number: '202',
            guest_name: 'Maya Anggraini',
            guest_phone: '081199228833',
            department: 'FRONT_OFFICE',
            severity: 'LOW',
            title: 'Kunci RFID Drop / Tidak Terbaca',
            description: 'Kartu kamar mengalami demagnetisasi saat ditaruh dekat handphone.',
            status: 'RESOLVED',
            sla_minutes_left: 0,
            created_at: '2 jam yang lalu',
            action_taken: 'Kartu diganti baru & diantar oleh staf resepsionis.',
            compensation_offered: 'Complimentary Coffee Voucher',
            guest_response: 'SATISFIED'
          }
        ]);
      }
    } catch (e) {
      console.error(e);
      notify('Gagal memuat tiket insiden dari server, menampilkan data lokal', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIncident.title || !newIncident.room_number) {
      notify('Nomor kamar dan uraian insiden wajib diisi', false);
      return;
    }

    try {
      const res = await api.post('/hotel/incidents', {
        room_number: newIncident.room_number,
        guest_name: newIncident.guest_name || 'Tamu Kamar ' + newIncident.room_number,
        category: newIncident.department,
        priority: newIncident.severity,
        title: newIncident.title,
        description: newIncident.description,
        status: 'OPEN'
      });

      notify(`Tiket ${res.incident_no || 'Insiden'} berhasil dibuat dan otomatis diteruskan ke ${newIncident.department}!`);
      setIsNewModalOpen(false);
      setNewIncident({
        room_number: '',
        guest_name: '',
        department: 'MAINTENANCE',
        severity: 'HIGH',
        title: '',
        description: ''
      });
      fetchIncidents();
    } catch (err: any) {
      console.error(err);
      notify(err.message || 'Gagal membuat tiket insiden', false);
    }
  };

  const handleExecuteResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveIncident) return;

    try {
      await api.put(`/hotel/incidents/${resolveIncident.id}/resolve`, {
        resolved_by: 'Duty Manager / Front Office',
        resolution_notes: actionTaken,
        compensation_type: compensation
      });

      notify(`Tiket ${resolveIncident.ticket_no} berhasil diselesaikan. Kompensasi ${compensation} dicatat.`);
      setResolveIncident(null);
      fetchIncidents();
    } catch (err: any) {
      console.error(err);
      notify(err.message || 'Gagal menyelesaikan tiket insiden', false);
    }
  };

  const handleDeleteIncident = async (id: string) => {
    if (!confirm('Hapus catatan insiden ini?')) return;
    try {
      await api.delete(`/hotel/incidents/${id}`);
      notify('Insiden berhasil dihapus!');
      fetchIncidents();
    } catch (err: any) {
      console.error(err);
      notify(err.message || 'Gagal menghapus insiden', false);
    }
  };

  const filteredIncidents = useMemo(() => {
    return incidents.filter(i => {
      const matchSearch =
        i.title.toLowerCase().includes(search.toLowerCase()) ||
        i.guest_name.toLowerCase().includes(search.toLowerCase()) ||
        i.room_number.includes(search) ||
        i.ticket_no.toLowerCase().includes(search.toLowerCase());
      const matchDept = deptFilter === 'all' || i.department === deptFilter;
      const matchStatus = statusFilter === 'all' || i.status === statusFilter;
      return matchSearch && matchDept && matchStatus;
    });
  }, [incidents, search, deptFilter, statusFilter]);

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
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Manajemen Insiden & Komplain Tamu (GRM)
            </h1>
            <p style={{ fontSize: 12, margin: 0, color: 'var(--text-muted)' }}>
              Tiket Keluhan Operasional, SLA Countdown, Log Kompensasi & Rekam Jejak Profil Tamu
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn" onClick={fetchIncidents} style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Segarkan
          </button>
          <button
            className="erp-btn erp-btn-primary"
            style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={() => setIsNewModalOpen(true)}
          >
            <Plus size={13} /> Buat Tiket Insiden
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* KPI Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #ef4444' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Insiden Aktif (Open/In-Progress)</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#ef4444', marginTop: 4 }}>
              {incidents.filter(i => i.status !== 'RESOLVED' && i.status !== 'CLOSED').length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Kasus</span>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #f59e0b' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Tingkat Kritis (SLA &lt; 15 Mnt)</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#f59e0b', marginTop: 4 }}>
              {incidents.filter(i => i.severity === 'CRITICAL' && i.status !== 'RESOLVED').length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Tiket</span>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #10b981' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Insiden Terselesaikan Hari Ini</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#10b981', marginTop: 4 }}>
              {incidents.filter(i => i.status === 'RESOLVED').length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Kasus</span>
            </div>
          </div>
        </div>

        {/* Incidents Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>Daftar Tiket Keluhan Tamu</span>
              <select
                className="erp-select"
                style={{ height: 30, fontSize: 12, width: 140 }}
                value={deptFilter}
                onChange={e => setDeptFilter(e.target.value)}
              >
                <option value="all">Semua Departemen</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="HOUSEKEEPING">Housekeeping</option>
                <option value="FNB">F&B Service</option>
                <option value="FRONT_OFFICE">Front Office</option>
              </select>

              <select
                className="erp-select"
                style={{ height: 30, fontSize: 12, width: 120 }}
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="all">Semua Status</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>

            <div style={{ position: 'relative', width: 280 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="erp-input"
                style={{ height: 30, paddingLeft: 28, fontSize: 12 }}
                placeholder="Cari tiket, kamar, tamu..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No. Tiket</th>
                  <th>Keparahan</th>
                  <th>Dept</th>
                  <th>Kamar & Tamu</th>
                  <th>Masalah / Komplain</th>
                  <th>Sisa SLA</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right', width: 90 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredIncidents.map(inc => (
                  <tr key={inc.id}>
                    <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{inc.ticket_no}</td>
                    <td>
                      <span className={`chip ${inc.severity === 'CRITICAL' ? 'chip-red' : inc.severity === 'HIGH' ? 'chip-amber' : 'chip-blue'}`} style={{ fontWeight: 700, fontSize: 10 }}>
                        {inc.severity}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, fontSize: 11 }}>{inc.department}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>Kamar {inc.room_number}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{inc.guest_name}</div>
                    </td>
                    <td style={{ maxWidth: 260 }}>
                      <div style={{ fontWeight: 600, fontSize: 12 }}>{inc.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {inc.description}
                      </div>
                    </td>
                    <td>
                      {inc.status === 'RESOLVED' ? (
                        <span style={{ fontSize: 11, color: '#10b981', fontWeight: 600 }}>Selesai Tepat Waktu</span>
                      ) : (
                        <span style={{ fontWeight: 700, color: inc.sla_minutes_left <= 15 ? '#ef4444' : '#f59e0b', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                          <Clock size={11} /> {inc.sla_minutes_left} Menit
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`chip ${inc.status === 'OPEN' ? 'chip-amber' : inc.status === 'IN_PROGRESS' ? 'chip-blue' : 'chip-green'}`} style={{ fontSize: 10 }}>
                        {inc.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        {inc.status !== 'RESOLVED' && (
                          <button
                            className="erp-btn erp-btn-primary"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            title="Selesaikan Tiket Insiden"
                            onClick={() => {
                              setResolveIncident(inc);
                              setActionTaken('');
                              setCompensation('Fruit Basket VIP');
                              setGuestResponse('SATISFIED');
                            }}
                          >
                            <CheckCircle2 size={13} />
                          </button>
                        )}
                        <button
                          className="erp-btn erp-btn-danger"
                          style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          title="Hapus Tiket Insiden"
                          onClick={() => handleDeleteIncident(inc.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL BUAT TIKET INSIDEN BARU */}
      {isNewModalOpen && (
        <div className="erp-overlay" onClick={() => setIsNewModalOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 500, position: 'relative', zIndex: 10060 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={16} color="#ef4444" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Buat Tiket Insiden / Keluhan Tamu
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setIsNewModalOpen(false)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleCreateIncident}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-form-row">
                  <div className="erp-field" style={{ maxWidth: 120 }}>
                    <label className="erp-label">No. Kamar *</label>
                    <input
                      className="erp-input"
                      placeholder="801"
                      value={newIncident.room_number}
                      onChange={e => setNewIncident({ ...newIncident, room_number: e.target.value })}
                      required
                      autoFocus
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nama Tamu</label>
                    <input
                      className="erp-input"
                      placeholder="Nama Tamu"
                      value={newIncident.guest_name}
                      onChange={e => setNewIncident({ ...newIncident, guest_name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Departemen Terkait</label>
                    <select
                      className="erp-select"
                      value={newIncident.department}
                      onChange={e => setNewIncident({ ...newIncident, department: e.target.value as any })}
                    >
                      <option value="MAINTENANCE">Engineering / Maintenance</option>
                      <option value="HOUSEKEEPING">Housekeeping</option>
                      <option value="FNB">Food & Beverage</option>
                      <option value="FRONT_OFFICE">Front Office</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Tingkat Keparahan (SLA)</label>
                    <select
                      className="erp-select"
                      value={newIncident.severity}
                      onChange={e => setNewIncident({ ...newIncident, severity: e.target.value as any })}
                    >
                      <option value="CRITICAL">Critical (SLA 15 Menit)</option>
                      <option value="HIGH">High (SLA 30 Menit)</option>
                      <option value="MEDIUM">Medium (SLA 60 Menit)</option>
                      <option value="LOW">Low (SLA 120 Menit)</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Judul Keluhan *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: AC tidak dingin, Handuk belum tiba"
                    value={newIncident.title}
                    onChange={e => setNewIncident({ ...newIncident, title: e.target.value })}
                    required
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Detail Uraian Keluhan</label>
                  <textarea
                    className="erp-input"
                    style={{ height: 70, resize: 'vertical' }}
                    placeholder="Jelaskan kronologi dan kondisi spesifik keluhan..."
                    value={newIncident.description}
                    onChange={e => setNewIncident({ ...newIncident, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsNewModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <Save size={14} /> Terbitkan Tiket & Peringatkan Dept
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PENYELESAIAN INSIDEN & KOMPENSASI */}
      {resolveIncident && (
        <div className="erp-overlay" onClick={() => setResolveIncident(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 500, position: 'relative', zIndex: 10060 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} color="#10b981" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Selesaikan Tiket: {resolveIncident.ticket_no}
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setResolveIncident(null)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleExecuteResolve}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-main)', border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700 }}>Kamar {resolveIncident.room_number} • {resolveIncident.guest_name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{resolveIncident.title}</div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Tindakan Perbaikan yang Dilakukan *</label>
                  <textarea
                    className="erp-input"
                    style={{ height: 60, resize: 'vertical' }}
                    placeholder="Contoh: Teknisi telah membersihkan filter AC & mengganti freon..."
                    value={actionTaken}
                    onChange={e => setActionTaken(e.target.value)}
                    required
                  />
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Kompensasi yang Diberikan</label>
                    <select
                      className="erp-select"
                      value={compensation}
                      onChange={e => setCompensation(e.target.value)}
                    >
                      <option value="Fruit Basket VIP">Fruit Basket VIP</option>
                      <option value="Complimentary Breakfast Voucher">Complimentary Breakfast</option>
                      <option value="Late Check-Out s/d 16:00">Bebas Late Check-Out (16:00)</option>
                      <option value="Diskon 20% F&B Restaurant">Diskon 20% Resto</option>
                      <option value="Tanpa Kompensasi (Permintaan Maaf Lisan)">Tanpa Kompensasi</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Respon Tamu</label>
                    <select
                      className="erp-select"
                      value={guestResponse}
                      onChange={e => setGuestResponse(e.target.value as any)}
                    >
                      <option value="SATISFIED">Puas (Satisfied)</option>
                      <option value="DISSATISFIED">Masih Kecewa (Dissatisfied)</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setResolveIncident(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <CheckCircle2 size={14} /> Tutup Tiket & Simpan Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

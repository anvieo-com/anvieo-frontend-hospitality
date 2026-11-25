'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Wrench, 
  Calendar, 
  Plus, 
  RefreshCw, 
  Search, 
  CheckCircle2, 
  X, 
  Loader2, 
  DollarSign
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import RentalNavTabs from '../components/RentalNavTabs';

interface MaintenanceTicket {
  id: string;
  rental_item_id: string;
  item_name?: string;
  item_code?: string;
  title: string;
  description?: string | null;
  maintenance_type: 'preventive' | 'corrective' | 'inspection';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  start_date?: string | null;
  end_date?: string | null;
  cost?: number | null;
  created_at?: string;
}

const FALLBACK_TICKETS: MaintenanceTicket[] = [
  {
    id: 'mnt-001',
    rental_item_id: 'item-krk-03',
    item_name: 'Ruang Karaoke Standar 3',
    item_code: 'KRK-STD-03',
    title: 'Penggantian Housing & Part Mikrofon Nirkabel',
    description: 'Housing mic retak akibat terjatuh saat sewa sebelumnya. Perlu penggantian spare part pelindung dan kalibrasi frekuensi UHF.',
    maintenance_type: 'corrective',
    priority: 'high',
    status: 'in_progress',
    start_date: new Date(Date.now() - 7200000).toISOString(),
    end_date: new Date(Date.now() + 14400000).toISOString(),
    cost: 150000,
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'mnt-002',
    rental_item_id: 'item-krk-02',
    item_name: 'Ruang Karaoke Standar 2',
    item_code: 'KRK-STD-02',
    title: 'Pembersihan Filter Udara AC & Deep Cleaning Sofa',
    description: 'Jadwal preventive maintenance bulanan untuk menjaga kebersihan dan sirkulasi udara ruang karaoke.',
    maintenance_type: 'preventive',
    priority: 'medium',
    status: 'scheduled',
    start_date: new Date(Date.now() + 86400000).toISOString(),
    end_date: new Date(Date.now() + 86400000 + 10800000).toISOString(),
    cost: 75000,
    created_at: new Date(Date.now() - 43200000).toISOString(),
  },
  {
    id: 'mnt-003',
    rental_item_id: 'item-gym-01',
    item_name: 'Studio Gym & Yoga Private',
    item_code: 'GYM-STD-01',
    title: 'Pelumasan Belt Treadmill & Kalibrasi Display Console',
    description: 'Kalibrasi rutin sensor detak jantung dan sabuk lari treadmill guna mencegah aus.',
    maintenance_type: 'preventive',
    priority: 'medium',
    status: 'completed',
    start_date: new Date(Date.now() - 259200000).toISOString(),
    end_date: new Date(Date.now() - 248400000).toISOString(),
    cost: 120000,
    created_at: new Date(Date.now() - 345600000).toISOString(),
  },
  {
    id: 'mnt-004',
    rental_item_id: 'item-krk-01',
    item_name: 'Ruang Karaoke VIP 1',
    item_code: 'KRK-VIP-01',
    title: 'Audit Sistem Audio & Penggantian Kabel HDMI 4K',
    description: 'Pemeriksaan berkala impedansi subwoofer dan jack connector layar proyektor.',
    maintenance_type: 'inspection',
    priority: 'low',
    status: 'completed',
    start_date: new Date(Date.now() - 432000000).toISOString(),
    end_date: new Date(Date.now() - 421200000).toISOString(),
    cost: 50000,
    created_at: new Date(Date.now() - 518400000).toISOString(),
  },
];

export default function RentalMaintenancePage() {
  const [tickets, setTickets] = useState<MaintenanceTicket[]>(FALLBACK_TICKETS);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [itemCodeInput, setItemCodeInput] = useState<string>('KRK-VIP-01');
  const [itemNameInput, setItemNameInput] = useState<string>('Ruang Karaoke VIP 1');
  const [titleInput, setTitleInput] = useState<string>('');
  const [descInput, setDescInput] = useState<string>('');
  const [typeInput, setTypeInput] = useState<MaintenanceTicket['maintenance_type']>('preventive');
  const [priorityInput, setPriorityInput] = useState<MaintenanceTicket['priority']>('medium');
  const [startDateInput, setStartDateInput] = useState<string>(new Date().toISOString().split('T')[0]);
  const [costInput, setCostInput] = useState<number>(50000);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchTickets = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/rental/maintenance');
      const list = Array.isArray(res) ? res : res?.data || [];
      if (list.length > 0) {
        setTickets(list);
      }
    } catch {
      // Keep fallback
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const formatRupiah = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = t.title.toLowerCase().includes(q);
        const matchItem = (t.item_name || '').toLowerCase().includes(q);
        const matchCode = (t.item_code || '').toLowerCase().includes(q);
        if (!matchTitle && !matchItem && !matchCode) return false;
      }
      return true;
    });
  }, [tickets, statusFilter, priorityFilter, searchQuery]);

  // Metrics
  const metrics = useMemo(() => {
    const total = tickets.length;
    const inProgress = tickets.filter((t) => t.status === 'in_progress').length;
    const scheduled = tickets.filter((t) => t.status === 'scheduled').length;
    const completed = tickets.filter((t) => t.status === 'completed').length;
    const totalCost = tickets.reduce((acc, curr) => acc + Number(curr.cost || 0), 0);
    return { total, inProgress, scheduled, completed, totalCost };
  }, [tickets]);

  const handleUpdateStatus = async (ticketId: string, nextStatus: MaintenanceTicket['status']) => {
    try {
      await api.put(`/rental/maintenance/${ticketId}`, { status: nextStatus });
    } catch {}
    setTickets((prev) =>
      prev.map((t) => (t.id === ticketId ? { ...t, status: nextStatus } : t))
    );
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleInput.trim()) {
      setErrorMessage('Judul pemeliharaan wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const payload = {
        rental_item_id: 'b8180631-ec7b-4040-97f4-d53fbe988941',
        title: titleInput.trim(),
        description: descInput.trim() || undefined,
        maintenance_type: typeInput,
        priority: priorityInput,
        status: 'scheduled',
        cost: costInput,
        start_date: `${startDateInput}T09:00:00Z`,
        end_date: `${startDateInput}T17:00:00Z`,
      };

      await api.post('/rental/maintenance', payload);

      const newTkt: MaintenanceTicket = {
        id: `mnt-${Date.now()}`,
        rental_item_id: payload.rental_item_id,
        item_name: itemNameInput,
        item_code: itemCodeInput,
        title: titleInput.trim(),
        description: descInput.trim(),
        maintenance_type: typeInput,
        priority: priorityInput,
        status: 'scheduled',
        cost: costInput,
        start_date: payload.start_date,
        end_date: payload.end_date,
        created_at: new Date().toISOString(),
      };

      setTickets((prev) => [newTkt, ...prev]);
      setIsCreateModalOpen(false);
      setTitleInput('');
      setDescInput('');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal menyimpan tiket pemeliharaan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="erp-page">
      {/* Top Header */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wrench size={18} color="var(--brand, #2563eb)" />
            <span>Pemeliharaan &amp; Servis Fasilitas</span>
          </div>
          <div className="erp-topbar-sub">
            Facility Operations &middot; Preventive Servicing, Kalibrasi Perangkat Audio &amp; Perbaikan Aset Fasilitas
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn erp-btn-secondary"
            onClick={() => fetchTickets()}
            disabled={isLoading}
            title="Perbarui Tiket"
          >
            <RefreshCw size={14} className={isLoading ? 'erp-spin' : ''} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={() => setIsCreateModalOpen(true)}
          >
            <Plus size={14} />
            <span>Jadwalkan Servis Baru</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="erp-scroll">
        <RentalNavTabs />

        {/* KPI Cards Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Sedang Dikerjakan (In Progress)
              </span>
              <div style={{ padding: 6, borderRadius: 8, background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
                <Wrench size={16} />
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'monospace', color: '#f59e0b' }}>
                {metrics.inProgress} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-sub)' }}>unit</span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                Fasilitas ditutup sementara untuk servis
              </div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Servis Terjadwal Mendatang
              </span>
              <div style={{ padding: 6, borderRadius: 8, background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                <Calendar size={16} />
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'monospace', color: '#3b82f6' }}>
                {metrics.scheduled} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-sub)' }}>jadwal</span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                Perawatan preventif terjadwal
              </div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Selesai Diperbaiki
              </span>
              <div style={{ padding: 6, borderRadius: 8, background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                <CheckCircle2 size={16} />
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'monospace', color: '#10b981' }}>
                {metrics.completed} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-sub)' }}>tiket</span>
              </div>
              <div style={{ fontSize: 11, color: '#10b981', marginTop: 2, fontWeight: 600 }}>
                Unit telah siap disewa kembali
              </div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Total Biaya Perbaikan
              </span>
              <div style={{ padding: 6, borderRadius: 8, background: 'rgba(100, 116, 139, 0.1)', color: 'var(--text-sub)' }}>
                <DollarSign size={16} />
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'monospace', color: 'var(--text-main)' }}>
                {formatRupiah(metrics.totalCost)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                Akumulasi suku cadang &amp; teknisi
              </div>
            </div>
          </div>
        </div>

        {/* Filters Toolbar */}
        <div 
          className="erp-card" 
          style={{ 
            padding: '12px 16px', 
            display: 'flex', 
            flexWrap: 'wrap', 
            gap: 12, 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: 16 
          }}
        >
          {/* Status Tabs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto' }}>
            {[
              { id: 'all', label: 'Semua Status' },
              { id: 'in_progress', label: 'Sedang Pengerjaan' },
              { id: 'scheduled', label: 'Terjadwal' },
              { id: 'completed', label: 'Selesai' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={statusFilter === st.id ? 'erp-btn erp-btn-primary erp-btn-sm' : 'erp-btn erp-btn-secondary erp-btn-sm'}
                style={{ whiteSpace: 'nowrap' }}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', minWidth: 260, maxWidth: 360, flex: 1 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-sub)' }} />
            <input
              type="text"
              placeholder="Cari tiket, nama unit, atau keluhan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="erp-input"
              style={{ paddingLeft: 32 }}
            />
          </div>
        </div>

        {/* Maintenance Tickets Table */}
        <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 180 }}>Unit Fasilitas</th>
                  <th>Judul Pemeliharaan &amp; Deskripsi</th>
                  <th style={{ width: 140 }}>Tipe &amp; Prioritas</th>
                  <th style={{ width: 140 }}>Jadwal Servis</th>
                  <th style={{ width: 130 }}>Estimasi Biaya</th>
                  <th style={{ width: 130 }}>Status</th>
                  <th style={{ width: 140, textAlign: 'right' }}>Ubah Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--text-sub)' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                        <Wrench size={32} style={{ opacity: 0.4 }} />
                        <span style={{ fontSize: 13, fontWeight: 500 }}>Tidak ada tiket pemeliharaan.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map((ticket) => (
                    <tr key={ticket.id}>
                      {/* Unit Item */}
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                          {ticket.item_name || 'Unit Fasilitas'}
                        </div>
                        <div style={{ fontFamily: 'monospace', fontSize: 10, color: 'var(--brand)', marginTop: 2 }}>
                          {ticket.item_code || 'FAS-ITEM'}
                        </div>
                      </td>

                      {/* Title & Desc */}
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                          {ticket.title}
                        </div>
                        {ticket.description && (
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2, maxWidth: 360, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {ticket.description}
                          </div>
                        )}
                      </td>

                      {/* Type & Priority */}
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <span className="chip" style={{ fontSize: 10, textTransform: 'uppercase', width: 'fit-content' }}>
                            {ticket.maintenance_type}
                          </span>
                          <span
                            className={
                              ticket.priority === 'urgent'
                                ? 'chip chip-danger'
                                : ticket.priority === 'high'
                                ? 'chip chip-warning'
                                : 'chip'
                            }
                            style={{ fontSize: 10, textTransform: 'uppercase', width: 'fit-content' }}
                          >
                            Prio: {ticket.priority}
                          </span>
                        </div>
                      </td>

                      {/* Schedule */}
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-sub)' }}>
                        {ticket.start_date ? new Date(ticket.start_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) : '-'}
                        {ticket.end_date && ` - ${new Date(ticket.end_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}`}
                      </td>

                      {/* Cost */}
                      <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-main)' }}>
                        {formatRupiah(ticket.cost || 0)}
                      </td>

                      {/* Status */}
                      <td>
                        <span
                          className={
                            ticket.status === 'completed'
                              ? 'chip chip-success'
                              : ticket.status === 'in_progress'
                              ? 'chip chip-warning'
                              : 'chip chip-info'
                          }
                          style={{ textTransform: 'uppercase', fontSize: 10 }}
                        >
                          {ticket.status === 'completed'
                            ? 'Selesai'
                            : ticket.status === 'in_progress'
                            ? 'Pengerjaan'
                            : 'Terjadwal'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                          {ticket.status === 'scheduled' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(ticket.id, 'in_progress')}
                              className="erp-btn erp-btn-secondary erp-btn-sm"
                              style={{ color: '#f59e0b', borderColor: '#f59e0b', fontSize: 11, padding: '2px 8px' }}
                            >
                              Mulai Servis
                            </button>
                          )}
                          {ticket.status === 'in_progress' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(ticket.id, 'completed')}
                              className="erp-btn erp-btn-primary erp-btn-sm"
                              style={{ background: '#10b981', borderColor: '#10b981', fontSize: 11, padding: '2px 8px' }}
                            >
                              Tandai Selesai
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Maintenance Modal */}
      {isCreateModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 520 }}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Wrench size={18} color="var(--brand)" />
                <span className="erp-modal-title">
                  Jadwalkan Pemeliharaan Fasilitas Baru
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="erp-modal-close"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateTicket}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {errorMessage && (
                  <div style={{ padding: '10px 12px', borderRadius: 8, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', fontSize: 12 }}>
                    {errorMessage}
                  </div>
                )}

                <div className="erp-field">
                  <label className="erp-label">
                    Pilih Fasilitas yang Diservis *
                  </label>
                  <select
                    value={itemCodeInput}
                    onChange={(e) => {
                      setItemCodeInput(e.target.value);
                      if (e.target.value === 'KRK-VIP-01') setItemNameInput('Ruang Karaoke VIP 1');
                      else if (e.target.value === 'KRK-STD-02') setItemNameInput('Ruang Karaoke Standar 2');
                      else if (e.target.value === 'GYM-STD-01') setItemNameInput('Studio Gym & Yoga Private');
                      else setItemNameInput('Sound System JBL');
                    }}
                    className="erp-select"
                  >
                    <option value="KRK-VIP-01">Ruang Karaoke VIP 1 (KRK-VIP-01)</option>
                    <option value="KRK-STD-02">Ruang Karaoke Standar 2 (KRK-STD-02)</option>
                    <option value="GYM-STD-01">Studio Gym &amp; Yoga Private (GYM-STD-01)</option>
                    <option value="SND-JBL-01">Sound System JBL PartyBox (SND-JBL-01)</option>
                  </select>
                </div>

                <div className="erp-field">
                  <label className="erp-label">
                    Judul Pemeliharaan / Keluhan *
                  </label>
                  <input
                    type="text"
                    required
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    placeholder="Contoh: Pembersihan filter AC & cek remote"
                    className="erp-input"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">
                      Jenis Servis *
                    </label>
                    <select
                      value={typeInput}
                      onChange={(e) => setTypeInput(e.target.value as any)}
                      className="erp-select"
                    >
                      <option value="preventive">Preventive (Perawatan Rutin)</option>
                      <option value="corrective">Corrective (Perbaikan Rusak)</option>
                      <option value="inspection">Inspection (Audit Berkala)</option>
                    </select>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">
                      Prioritas *
                    </label>
                    <select
                      value={priorityInput}
                      onChange={(e) => setPriorityInput(e.target.value as any)}
                      className="erp-select"
                    >
                      <option value="low">Rendah (Low)</option>
                      <option value="medium">Sedang (Medium)</option>
                      <option value="high">Tinggi (High)</option>
                      <option value="urgent">Mendesak (Urgent)</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">
                      Tanggal Pengerjaan *
                    </label>
                    <input
                      type="date"
                      value={startDateInput}
                      onChange={(e) => setStartDateInput(e.target.value)}
                      className="erp-input"
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">
                      Estimasi Biaya (Rp)
                    </label>
                    <input
                      type="number"
                      step="10000"
                      value={costInput}
                      onChange={(e) => setCostInput(Number(e.target.value))}
                      className="erp-input"
                      style={{ fontFamily: 'monospace' }}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">
                    Catatan Tambahan
                  </label>
                  <textarea
                    rows={2}
                    value={descInput}
                    onChange={(e) => setDescInput(e.target.value)}
                    placeholder="Keterangan keluhan atau teknisi vendor yang ditugaskan..."
                    className="erp-textarea"
                  />
                </div>
              </div>

              <div className="erp-modal-footer">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="erp-btn erp-btn-secondary"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="erp-btn erp-btn-primary"
                >
                  {isSubmitting ? <Loader2 size={14} className="erp-spin" /> : null}
                  <span>Simpan Jadwal Servis</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

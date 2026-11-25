'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Wrench, 
  Calendar, 
  Clock, 
  AlertTriangle, 
  Plus, 
  RefreshCw, 
  Search, 
  Filter, 
  CheckCircle2, 
  Building2, 
  X, 
  Loader2, 
  DollarSign, 
  FileText, 
  Layers, 
  ShieldAlert,
  ArrowRight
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
    item_name: 'Ruang Karaoke Standar 2 (6 Pax)',
    item_code: 'KRK-STD-02',
    title: 'Servis Rutin AC & Sterilisasi Spons Mic',
    description: 'Pembersihan filter AC split 2 PK, pembersihan kisi ducting, dan sterilisasi UV spons pelindung mikrofon.',
    maintenance_type: 'preventive',
    priority: 'medium',
    status: 'scheduled',
    start_date: new Date(Date.now() + 86400000).toISOString(),
    end_date: new Date(Date.now() + 93600000).toISOString(),
    cost: 200000,
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'mnt-003',
    rental_item_id: 'item-gym-01',
    item_name: 'Studio Gym & Yoga Private',
    item_code: 'GYM-STD-01',
    title: 'Pelumasan Mekanisme Kabel Treadmill & Cek Baut Dumbbell',
    description: 'Pengecekan belt treadmill LifeFitness, pengencangan baut rak dumbbell, dan disinfeksi permukaan matras vinyl.',
    maintenance_type: 'inspection',
    priority: 'low',
    status: 'completed',
    start_date: new Date(Date.now() - 172800000).toISOString(),
    end_date: new Date(Date.now() - 165600000).toISOString(),
    cost: 100000,
    created_at: new Date(Date.now() - 259200000).toISOString(),
  },
  {
    id: 'mnt-004',
    rental_item_id: 'item-snd-01',
    item_name: 'Sound System JBL PartyBox 1000W',
    item_code: 'SND-JBL-01',
    title: 'Pengecekan Jack Audio & Baterai Backup',
    description: 'Pemeriksaan impedansi woofer dan jack audio 6.5mm sebelum penyewaan event akhir pekan.',
    maintenance_type: 'preventive',
    priority: 'medium',
    status: 'completed',
    start_date: new Date(Date.now() - 86400000).toISOString(),
    end_date: new Date(Date.now() - 79200000).toISOString(),
    cost: 50000,
    created_at: new Date(Date.now() - 90000000).toISOString(),
  },
];

export default function RentalMaintenancePage() {
  const [tickets, setTickets] = useState<MaintenanceTicket[]>(FALLBACK_TICKETS);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Modal Create state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [itemCodeInput, setItemCodeInput] = useState<string>('KRK-STD-02');
  const [itemNameInput, setItemNameInput] = useState<string>('Ruang Karaoke Standar 2');
  const [titleInput, setTitleInput] = useState<string>('');
  const [descInput, setDescInput] = useState<string>('');
  const [typeInput, setTypeInput] = useState<'preventive' | 'corrective' | 'inspection'>('preventive');
  const [priorityInput, setPriorityInput] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [costInput, setCostInput] = useState<number>(150000);
  const [startDateInput, setStartDateInput] = useState<string>(new Date().toISOString().slice(0, 10));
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
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white pb-16">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Facility & Asset Maintenance
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Preventive Servicing & Repair Operations
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              Pemeliharaan & Servis Fasilitas
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Jadwal pembersihan berkala, kalibrasi sistem karaoke, servis berkala alat fitness gym, dan perbaikan perangkat rusak.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => fetchTickets()}
              disabled={isLoading}
              title="Perbarui Tiket"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shadow-xs"
            >
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            </button>

            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
            >
              <Plus size={16} />
              <span>Jadwalkan Servis Baru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Nav Tabs Bar */}
      <RentalNavTabs />

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* KPI Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Sedang Dikerjakan (In Progress)
              </span>
              <div className="p-2 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
                <Wrench size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                {metrics.inProgress} <span className="text-xs font-normal text-slate-500">unit</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Fasilitas ditutup sementara untuk servis
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Servis Terjadwal Mendatang
              </span>
              <div className="p-2 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400">
                <Calendar size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-blue-600 dark:text-blue-400">
                {metrics.scheduled} <span className="text-xs font-normal text-slate-500">jadwal</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Perawatan preventif terjadwal
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Selesai Diperbaiki
              </span>
              <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                <CheckCircle2 size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {metrics.completed} <span className="text-xs font-normal text-slate-500">tiket</span>
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                Unit telah siap disewa kembali
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Biaya Perbaikan
              </span>
              <div className="p-2 rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <DollarSign size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {formatRupiah(metrics.totalCost)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Akumulasi biaya suku cadang & teknisi
              </div>
            </div>
          </div>
        </div>

        {/* Filters Toolbar */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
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
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === st.id
                    ? 'bg-slate-900 text-white dark:bg-emerald-600 dark:text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari tiket, nama unit, atau keluhan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Maintenance Tickets Table */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Unit Fasilitas</th>
                  <th className="px-4 py-3">Judul Pemeliharaan & Deskripsi</th>
                  <th className="px-4 py-3">Tipe & Prioritas</th>
                  <th className="px-4 py-3">Jadwal Servis</th>
                  <th className="px-4 py-3">Estimasi Biaya</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Ubah Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <Wrench size={32} className="text-slate-300 dark:text-slate-600" />
                        <span className="text-sm font-medium">Tidak ada tiket pemeliharaan.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map((ticket) => (
                    <tr
                      key={ticket.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Unit Item */}
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {ticket.item_name || 'Unit Fasilitas'}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                          {ticket.item_code || 'FAS-ITEM'}
                        </div>
                      </td>

                      {/* Title & Desc */}
                      <td className="px-4 py-3.5 max-w-xs">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {ticket.title}
                        </div>
                        {ticket.description && (
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {ticket.description}
                          </div>
                        )}
                      </td>

                      {/* Type & Priority */}
                      <td className="px-4 py-3.5 space-y-1">
                        <div>
                          <span className="inline-block text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {ticket.maintenance_type}
                          </span>
                        </div>
                        <div>
                          <span
                            className={`inline-block text-[9px] uppercase font-bold px-1.5 py-0.2 rounded ${
                              ticket.priority === 'urgent'
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                : ticket.priority === 'high'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            Prio: {ticket.priority}
                          </span>
                        </div>
                      </td>

                      {/* Schedule */}
                      <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        {ticket.start_date ? new Date(ticket.start_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) : '-'}
                        {ticket.end_date && ` - ${new Date(ticket.end_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}`}
                      </td>

                      {/* Cost */}
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-900 dark:text-white">
                        {formatRupiah(ticket.cost || 0)}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                            ticket.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : ticket.status === 'in_progress'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 animate-pulse'
                              : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                          }`}
                        >
                          {ticket.status === 'completed'
                            ? 'Selesai'
                            : ticket.status === 'in_progress'
                            ? 'Pengerjaan'
                            : 'Terjadwal'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {ticket.status === 'scheduled' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(ticket.id, 'in_progress')}
                              className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-200 dark:border-amber-900 transition-colors"
                            >
                              Mulai Servis
                            </button>
                          )}
                          {ticket.status === 'in_progress' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(ticket.id, 'completed')}
                              className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 transition-colors"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <Wrench size={18} className="text-emerald-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Jadwalkan Pemeliharaan Fasilitas Baru
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="p-6 space-y-4 text-xs">
              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:border-rose-900 text-xs">
                  {errorMessage}
                </div>
              )}

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Pilih Fasilitas yang Diservis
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
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="KRK-VIP-01">Ruang Karaoke VIP 1 (KRK-VIP-01)</option>
                  <option value="KRK-STD-02">Ruang Karaoke Standar 2 (KRK-STD-02)</option>
                  <option value="GYM-STD-01">Studio Gym & Yoga Private (GYM-STD-01)</option>
                  <option value="SND-JBL-01">Sound System JBL PartyBox (SND-JBL-01)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Judul Pemeliharaan / Keluhan
                </label>
                <input
                  type="text"
                  required
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Contoh: Pembersihan filter AC & cek remote"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    Jenis Servis
                  </label>
                  <select
                    value={typeInput}
                    onChange={(e) => setTypeInput(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="preventive">Preventive (Perawatan Rutin)</option>
                    <option value="corrective">Corrective (Perbaikan Rusak)</option>
                    <option value="inspection">Inspection (Audit Berkala)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    Prioritas
                  </label>
                  <select
                    value={priorityInput}
                    onChange={(e) => setPriorityInput(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="low">Rendah (Low)</option>
                    <option value="medium">Sedang (Medium)</option>
                    <option value="high">Tinggi (High)</option>
                    <option value="urgent">Mendesak (Urgent)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    Tanggal Pengerjaan
                  </label>
                  <input
                    type="date"
                    value={startDateInput}
                    onChange={(e) => setStartDateInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    Estimasi Biaya (Rp)
                  </label>
                  <input
                    type="number"
                    step="10000"
                    value={costInput}
                    onChange={(e) => setCostInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Catatan Tambahan
                </label>
                <textarea
                  rows={2}
                  value={descInput}
                  onChange={(e) => setDescInput(e.target.value)}
                  placeholder="Keterangan keluhan atau teknisi vendor yang ditugaskan..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : null}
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

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Clock,
  Search,
  Filter,
  RefreshCw,
  Download,
  BedDouble,
  CheckCircle2,
  LogOut,
  LogIn,
  Layers,
  FileText,
  User,
  Phone,
  CreditCard,
  Building,
  AlertCircle,
  Eye,
  ArrowRight,
  ShieldCheck,
  Tag,
  ChevronRight,
  Sparkles,
  Database
} from 'lucide-react';
import { api } from '@/lib/api';

interface StayHistoryRecord {
  id: string;
  reservation_id: string | null;
  room_id: string;
  room_number: string;
  room_type_name: string;
  guest_name: string;
  guest_phone: string;
  guest_id_number: string;
  scheduled_check_in: string;
  scheduled_check_out: string;
  check_in_time: string | null;
  check_out_time: string | null;
  total_nights: number;
  nightly_rate: number;
  total_revenue: number;
  status: 'IN_HOUSE' | 'CHECKED_OUT' | 'ROOM_MOVED' | 'SCHEDULED' | 'CANCELLED';
  housekeeping_status: string;
  remarks: string;
  created_by_staff: string;
  created_at: string;
}

interface RoomItem {
  id: string;
  room_number: string;
  room_type_id: string | null;
  room_type_name: string;
  front_desk_status: string;
  housekeeping_status: string;
  is_active: boolean;
  active_guest_name: string | null;
  stay_history_count: number;
  stays: StayHistoryRecord[];
}

interface ScheduleItem {
  id: string;
  reservation_no: string;
  room_id: string | null;
  room_number: string | null;
  guest_name: string;
  guest_phone: string;
  check_in_date: string;
  check_out_date: string;
  total_nights: number;
  status: string;
  grand_total: number;
}

interface SummaryStats {
  total_rooms: number;
  in_house_count: number;
  checked_out_count: number;
  scheduled_count: number;
  occupancy_rate: number;
}

export default function RoomScheduleHistoryPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_house' | 'checked_out' | 'scheduled'>('all');
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'rooms'>('table');

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [datesReady, setDatesReady] = useState(false);

  const [summary, setSummary] = useState<SummaryStats>({
    total_rooms: 0,
    in_house_count: 0,
    checked_out_count: 0,
    scheduled_count: 0,
    occupancy_rate: 0
  });
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [history, setHistory] = useState<StayHistoryRecord[]>([]);
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);

  // Selected Record for Detail Modal
  const [selectedRecord, setSelectedRecord] = useState<StayHistoryRecord | null>(null);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch business date and set default date range
  useEffect(() => {
    const initDates = async () => {
      try {
        const bdData: any = await api.get('/hotel/business-date');
        if (bdData?.current_business_date) {
          const bdate = bdData.current_business_date;
          const baseDate = new Date(bdate + 'T00:00:00');
          const sDate = new Date(baseDate);
          sDate.setDate(sDate.getDate() - 7);
          const eDate = new Date(baseDate);
          eDate.setDate(eDate.getDate() + 14);
          setStartDate(sDate.toISOString().split('T')[0]);
          setEndDate(eDate.toISOString().split('T')[0]);
        } else {
          throw new Error('No bdate');
        }
      } catch {
        const now = new Date();
        const sDate = new Date(now);
        sDate.setDate(sDate.getDate() - 7);
        const eDate = new Date(now);
        eDate.setDate(eDate.getDate() + 14);
        setStartDate(sDate.toISOString().split('T')[0]);
        setEndDate(eDate.toISOString().split('T')[0]);
      } finally {
        setDatesReady(true);
      }
    };
    initDates();
  }, []);

  const fetchData = async () => {
    if (!startDate || !endDate) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set('start_date', startDate);
      if (endDate) params.set('end_date', endDate);
      if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
      if (searchTerm && searchTerm.trim()) params.set('search', searchTerm.trim());

      const data: any = await api.get(`/hotel/rooms/schedule-history?${params.toString()}`);
      if (data && data.ok) {
        setSummary(data.summary || {});
        setRooms(data.rooms || []);
        setHistory(data.history || []);
        setSchedule(data.schedule || []);
      }
    } catch (err: any) {
      showToast(err.message || 'Terjadi kesalahan sistem', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (datesReady) fetchData();
  }, [startDate, endDate, statusFilter, datesReady]);

  const handleSyncExisting = async () => {
    setSyncing(true);
    try {
      const data: any = await api.post('/hotel/rooms/history/sync-existing', {});
      if (data && data.ok) {
        showToast(data.message || 'Sinkronisasi riwayat kamar berhasil!', true);
        fetchData();
      } else {
        showToast(data?.detail || 'Gagal sinkronisasi', false);
      }
    } catch (err: any) {
      showToast(err.message || 'Gagal sinkronisasi data', false);
    } finally {
      setSyncing(false);
    }
  };

  // Quick Date Presets
  const applyDatePreset = (preset: 'today' | '7days' | 'this_month' | 'next_14days') => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    if (preset === 'today') {
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === '7days') {
      const past = new Date();
      past.setDate(today.getDate() - 7);
      setStartDate(past.toISOString().split('T')[0]);
      setEndDate(todayStr);
    } else if (preset === 'this_month') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
      const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
      setStartDate(firstDay);
      setEndDate(lastDay);
    } else if (preset === 'next_14days') {
      const future = new Date();
      future.setDate(today.getDate() + 14);
      setStartDate(todayStr);
      setEndDate(future.toISOString().split('T')[0]);
    }
  };

  // Unique room types list for dropdown filter
  const roomTypesList = useMemo(() => {
    const setTypes = new Set<string>();
    rooms.forEach(r => {
      if (r.room_type_name) setTypes.add(r.room_type_name);
    });
    return Array.from(setTypes);
  }, [rooms]);

  // Filtered History for Table View
  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      if (roomTypeFilter !== 'all' && item.room_type_name !== roomTypeFilter) {
        return false;
      }
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const matchRoom = item.room_number.toLowerCase().includes(q);
        const matchGuest = item.guest_name.toLowerCase().includes(q);
        const matchPhone = (item.guest_phone || '').toLowerCase().includes(q);
        const matchId = (item.guest_id_number || '').toLowerCase().includes(q);
        if (!matchRoom && !matchGuest && !matchPhone && !matchId) return false;
      }
      return true;
    });
  }, [history, roomTypeFilter, searchTerm]);

  // Filtered Rooms for Matrix View
  const filteredRooms = useMemo(() => {
    return rooms.filter(r => {
      if (roomTypeFilter !== 'all' && r.room_type_name !== roomTypeFilter) {
        return false;
      }
      if (statusFilter === 'in_house' && r.front_desk_status !== 'occupied') {
        return false;
      }
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const matchRoom = r.room_number.toLowerCase().includes(q);
        const matchGuest = (r.active_guest_name || '').toLowerCase().includes(q);
        if (!matchRoom && !matchGuest) return false;
      }
      return true;
    });
  }, [rooms, roomTypeFilter, statusFilter, searchTerm]);

  const exportCSV = () => {
    if (filteredHistory.length === 0) {
      showToast('Tidak ada data riwayat untuk diekspor', false);
      return;
    }
    const headers = [
      'No Kamar',
      'Tipe Kamar',
      'Nama Tamu',
      'No Telp',
      'No KTP/Paspor',
      'Status',
      'Jadwal Check-In',
      'Jadwal Check-Out',
      'Waktu Check-In Aktual',
      'Waktu Check-Out Aktual',
      'Total Malam',
      'Total Revenue',
      'Housekeeping',
      'Catatan',
      'Petugas'
    ];
    const rows = filteredHistory.map(h => [
      `"${h.room_number}"`,
      `"${h.room_type_name}"`,
      `"${h.guest_name}"`,
      `"${h.guest_phone}"`,
      `"${h.guest_id_number}"`,
      `"${h.status}"`,
      `"${h.scheduled_check_in}"`,
      `"${h.scheduled_check_out}"`,
      `"${h.check_in_time ? new Date(h.check_in_time).toLocaleString('id-ID') : '-'}"`,
      `"${h.check_out_time ? new Date(h.check_out_time).toLocaleString('id-ID') : '-'}"`,
      h.total_nights,
      h.total_revenue,
      `"${h.housekeeping_status}"`,
      `"${(h.remarks || '').replace(/"/g, '""')}"`,
      `"${h.created_by_staff}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `riwayat_kamar_${startDate}_sd_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Laporan riwayat kamar berhasil diekspor ke CSV');
  };

  return (
    <div className="erp-page">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 18px',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            backgroundColor: toast.ok ? '#065f46' : '#991b1b',
            color: '#fff',
            fontSize: 13,
            fontWeight: 600
          }}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Topbar Navigation */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Calendar size={20} color="var(--brand)" />
            <span>Jadwal & Riwayat Kamar</span>
            <span
              style={{
                fontSize: 11,
                padding: '2px 8px',
                borderRadius: 12,
                backgroundColor: 'rgba(37, 99, 235, 0.12)',
                color: 'var(--brand)',
                fontWeight: 700,
                border: '1px solid rgba(37, 99, 235, 0.25)'
              }}
            >
              Dedicated History Log
            </span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Monitoring Okupansi &middot; Log audit kamar in-house, histori checkout & schedule operasional terpisah
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className="erp-btn"
            onClick={handleSyncExisting}
            disabled={syncing}
            title="Sinkronisasi data reservasi lama ke tabel log riwayat terpisah"
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <Database size={14} className={syncing ? 'animate-spin' : ''} />
            <span>{syncing ? 'Menyinkronkan...' : 'Sinkronisasi Data'}</span>
          </button>
          <button
            className="erp-btn"
            onClick={fetchData}
            disabled={loading}
            title="Refresh Data"
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            className="erp-btn"
            onClick={exportCSV}
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Scrollable Main Area */}
      <div className="erp-scroll">
        {/* KPI Cards Header */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 14,
            marginBottom: 16
          }}
        >
          {/* Card 1: In-House Active */}
          <div className="erp-card" style={{ padding: '14px 18px', position: 'relative', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Masih Check-In (In-House)
              </span>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  backgroundColor: 'rgba(16, 185, 129, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#10b981'
                }}
              >
                <LogIn size={15} />
              </div>
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {summary.in_house_count} <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-sub)' }}>Kamar</span>
            </div>
            <div style={{ fontSize: 11, color: '#10b981', marginTop: 4, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#10b981' }} />
              Tamu aktif menempati kamar saat ini
            </div>
          </div>

          {/* Card 2: Checked Out */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Sudah Check-Out
              </span>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  backgroundColor: 'rgba(99, 102, 241, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#6366f1'
                }}
              >
                <LogOut size={15} />
              </div>
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {summary.checked_out_count} <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-sub)' }}>Kamar</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4, fontWeight: 500 }}>
              Audit checkout dalam periode terpilih
            </div>
          </div>

          {/* Card 3: Scheduled / Upcoming */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Jadwal Kedatangan
              </span>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  backgroundColor: 'rgba(245, 158, 11, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#f59e0b'
                }}
              >
                <Calendar size={15} />
              </div>
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {summary.scheduled_count} <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-sub)' }}>Reservasi</span>
            </div>
            <div style={{ fontSize: 11, color: '#f59e0b', marginTop: 4, fontWeight: 600 }}>
              Terjadwal masuk dalam rentang tanggal
            </div>
          </div>

          {/* Card 4: Occupancy Rate */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Tingkat Okupansi Kamar
              </span>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  backgroundColor: 'rgba(37, 99, 235, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--brand)'
                }}
              >
                <BedDouble size={15} />
              </div>
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {summary.occupancy_rate}%
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Dari total {summary.total_rooms} kamar fisik hotel
            </div>
          </div>
        </div>

        {/* Filter Control Bar */}
        <div className="erp-card" style={{ padding: '14px 18px', marginBottom: 16 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 12,
              paddingBottom: 12,
              borderBottom: '1px solid var(--border-subtle)'
            }}
          >
            {/* Date Range Inputs */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-sub)' }}>Dari:</span>
                <input
                  type="date"
                  className="erp-input"
                  style={{ width: 145, fontSize: 12 }}
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-sub)' }}>Sampai:</span>
                <input
                  type="date"
                  className="erp-input"
                  style={{ width: 145, fontSize: 12 }}
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                />
              </div>

              {/* Quick Presets */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 4 }}>
                <button
                  className="erp-btn"
                  style={{ fontSize: 11, padding: '4px 8px' }}
                  onClick={() => applyDatePreset('today')}
                >
                  Hari Ini
                </button>
                <button
                  className="erp-btn"
                  style={{ fontSize: 11, padding: '4px 8px' }}
                  onClick={() => applyDatePreset('7days')}
                >
                  7 Hari Lalu
                </button>
                <button
                  className="erp-btn"
                  style={{ fontSize: 11, padding: '4px 8px' }}
                  onClick={() => applyDatePreset('this_month')}
                >
                  Bulan Ini
                </button>
                <button
                  className="erp-btn"
                  style={{ fontSize: 11, padding: '4px 8px' }}
                  onClick={() => applyDatePreset('next_14days')}
                >
                  14 Hari Depan
                </button>
              </div>
            </div>

            {/* View Mode Toggle Switch */}
            <div
              style={{
                display: 'inline-flex',
                padding: 3,
                borderRadius: 8,
                backgroundColor: 'var(--bg-muted)',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode('table')}
                style={{
                  padding: '5px 12px',
                  borderRadius: 6,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: viewMode === 'table' ? 'var(--bg-surface)' : 'transparent',
                  color: viewMode === 'table' ? 'var(--brand)' : 'var(--text-sub)',
                  boxShadow: viewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <FileText size={13} />
                <span>Tabel Histori</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('rooms')}
                style={{
                  padding: '5px 12px',
                  borderRadius: 6,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: viewMode === 'rooms' ? 'var(--bg-surface)' : 'transparent',
                  color: viewMode === 'rooms' ? 'var(--brand)' : 'var(--text-sub)',
                  boxShadow: viewMode === 'rooms' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <BedDouble size={13} />
                <span>Jadwal Kamar</span>
              </button>
            </div>
          </div>

          {/* Secondary Filters: Status Pills & Search */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            {/* Status Tabs */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <button
                className={`erp-btn ${statusFilter === 'all' ? 'erp-btn-primary' : ''}`}
                style={{ fontSize: 12, padding: '5px 12px' }}
                onClick={() => setStatusFilter('all')}
              >
                Semua Status ({history.length})
              </button>
              <button
                className={`erp-btn ${statusFilter === 'in_house' ? 'erp-btn-primary' : ''}`}
                style={{ fontSize: 12, padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 5 }}
                onClick={() => setStatusFilter('in_house')}
              >
                <LogIn size={13} />
                <span>Masih Check-In ({summary.in_house_count})</span>
              </button>
              <button
                className={`erp-btn ${statusFilter === 'checked_out' ? 'erp-btn-primary' : ''}`}
                style={{ fontSize: 12, padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 5 }}
                onClick={() => setStatusFilter('checked_out')}
              >
                <LogOut size={13} />
                <span>Sudah Check-Out ({summary.checked_out_count})</span>
              </button>
            </div>

            {/* Room Type & Search Input */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, justifyContent: 'flex-end', minWidth: 260 }}>
              {roomTypesList.length > 0 && (
                <select
                  className="erp-select"
                  style={{ width: 170, fontSize: 12 }}
                  value={roomTypeFilter}
                  onChange={e => setRoomTypeFilter(e.target.value)}
                >
                  <option value="all">Semua Tipe Kamar</option>
                  {roomTypesList.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              )}

              <div style={{ position: 'relative', width: 230 }}>
                <Search
                  size={13}
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-faint)'
                  }}
                />
                <input
                  type="text"
                  className="erp-input"
                  style={{ paddingLeft: 30, fontSize: 12, width: '100%' }}
                  placeholder="Cari kamar / nama tamu..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* View Mode 1: Table of Stay History Records */}
        {viewMode === 'table' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={15} color="var(--brand)" />
                <span>Riwayat Menginap & Audit Log Kamar ({filteredHistory.length} Record)</span>
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Tabel database terpisah: <code style={{ fontSize: 10, padding: '2px 4px', background: 'var(--bg-muted)', borderRadius: 4 }}>hotel_room_stay_history</code>
              </span>
            </div>

            {loading ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-sub)' }}>
                <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 12px' }} />
                <div>Memuat log riwayat kamar...</div>
              </div>
            ) : filteredHistory.length === 0 ? (
              <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-sub)' }}>
                <BedDouble size={36} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-main)' }}>Tidak ada data riwayat kamar</div>
                <div style={{ fontSize: 12, marginTop: 4 }}>
                  Cobalah ubah filter rentang tanggal atau klik tombol &quot;Sinkronisasi Data&quot; di bagian atas.
                </div>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 140 }}>Kamar & Tipe</th>
                      <th style={{ minWidth: 170 }}>Tamu & Kontak</th>
                      <th style={{ width: 150 }}>Status Operasional</th>
                      <th style={{ minWidth: 220 }}>Periode & Waktu Menginap</th>
                      <th style={{ width: 140, textAlign: 'right' }}>Pendapatan / Tarif</th>
                      <th style={{ width: 80, textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHistory.map((item) => {
                      const isInHouse = item.status === 'IN_HOUSE';
                      const isCheckedOut = item.status === 'CHECKED_OUT';
                      const isMoved = item.status === 'ROOM_MOVED';
                      const isScheduled = item.status === 'SCHEDULED';

                      return (
                        <tr key={item.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedRecord(item)}>
                          {/* 1. Kamar & Tipe */}
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span
                                  style={{
                                    fontSize: 12.5,
                                    fontWeight: 800,
                                    color: 'var(--brand)',
                                    backgroundColor: 'var(--surface-hover)',
                                    padding: '2px 8px',
                                    borderRadius: 6,
                                    border: '1px solid var(--border)',
                                    fontFamily: 'monospace',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4
                                  }}
                                >
                                  <BedDouble size={12} style={{ opacity: 0.8 }} />
                                  <span>{item.room_number}</span>
                                </span>
                                {item.remarks && (
                                  <span style={{ fontSize: 11, cursor: 'help' }} title={`Catatan: ${item.remarks}`}>
                                    💬
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 500, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                                {item.room_type_name || 'Standard Room'}
                              </div>
                            </div>
                          </td>

                          {/* 2. Tamu & Kontak */}
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                              <div style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 5 }}>
                                <User size={12} style={{ opacity: 0.6, color: 'var(--brand)', flexShrink: 0 }} />
                                <span>{item.guest_name}</span>
                              </div>
                              <div style={{ fontSize: 10.5, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                {item.guest_phone && (
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                    <Phone size={10} style={{ opacity: 0.7 }} />
                                    <span>{item.guest_phone}</span>
                                  </span>
                                )}
                                {item.guest_id_number && (
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                    <CreditCard size={10} style={{ opacity: 0.7 }} />
                                    <span>{item.guest_id_number}</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* 3. Status Operasional (Menginap + Housekeeping) */}
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                              {isInHouse && (
                                <span
                                  className="chip"
                                  data-keep-color="true"
                                  style={{
                                    backgroundColor: 'rgba(16, 185, 129, 0.14)',
                                    color: '#10b981',
                                    border: '1px solid rgba(16, 185, 129, 0.28)',
                                    fontWeight: 700,
                                    fontSize: 10.5,
                                    padding: '2px 7px',
                                    borderRadius: 5,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5
                                  }}
                                >
                                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#10b981' }} />
                                  Masih Check-In
                                </span>
                              )}
                              {isCheckedOut && (
                                <span
                                  className="chip"
                                  data-keep-color="true"
                                  style={{
                                    backgroundColor: 'rgba(99, 102, 241, 0.14)',
                                    color: '#6366f1',
                                    border: '1px solid rgba(99, 102, 241, 0.28)',
                                    fontWeight: 700,
                                    fontSize: 10.5,
                                    padding: '2px 7px',
                                    borderRadius: 5,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5
                                  }}
                                >
                                  <LogOut size={10} />
                                  Sudah Check-Out
                                </span>
                              )}
                              {isMoved && (
                                <span
                                  className="chip"
                                  data-keep-color="true"
                                  style={{
                                    backgroundColor: 'rgba(245, 158, 11, 0.14)',
                                    color: '#f59e0b',
                                    border: '1px solid rgba(245, 158, 11, 0.28)',
                                    fontWeight: 700,
                                    fontSize: 10.5,
                                    padding: '2px 7px',
                                    borderRadius: 5
                                  }}
                                >
                                  Room Moved
                                </span>
                              )}
                              {isScheduled && (
                                <span
                                  className="chip"
                                  data-keep-color="true"
                                  style={{
                                    backgroundColor: 'rgba(59, 130, 246, 0.14)',
                                    color: '#3b82f6',
                                    border: '1px solid rgba(59, 130, 246, 0.28)',
                                    fontWeight: 700,
                                    fontSize: 10.5,
                                    padding: '2px 7px',
                                    borderRadius: 5
                                  }}
                                >
                                  Terjadwal
                                </span>
                              )}
                              {!isInHouse && !isCheckedOut && !isMoved && !isScheduled && (
                                <span className="chip" style={{ fontSize: 10.5, padding: '2px 7px', borderRadius: 5, fontWeight: 600 }}>
                                  {item.status}
                                </span>
                              )}

                              {/* Status Housekeeping */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                                <span style={{ fontSize: 9.5, color: 'var(--text-sub)', fontWeight: 600 }}>HK:</span>
                                <span
                                  data-keep-color="true"
                                  style={{
                                    fontSize: 9.5,
                                    textTransform: 'uppercase',
                                    padding: '1px 5px',
                                    borderRadius: 4,
                                    fontWeight: 800,
                                    letterSpacing: 0.3,
                                    backgroundColor: item.housekeeping_status === 'CLEAN' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                                    color: item.housekeeping_status === 'CLEAN' ? '#10b981' : '#ef4444',
                                    border: `1px solid ${item.housekeeping_status === 'CLEAN' ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'}`
                                  }}
                                >
                                  {item.housekeeping_status || 'CLEAN'}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* 4. Periode & Waktu Menginap (Jadwal + Aktual + Durasi Malam) */}
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  <Calendar size={11} style={{ color: 'var(--brand)', opacity: 0.85 }} />
                                  <span>{item.scheduled_check_in}</span>
                                  <ArrowRight size={10} style={{ opacity: 0.5 }} />
                                  <span>{item.scheduled_check_out}</span>
                                </div>
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 700,
                                    background: 'var(--surface-hover)',
                                    color: 'var(--text-sub)',
                                    padding: '1px 6px',
                                    borderRadius: 4,
                                    border: '1px solid var(--border)'
                                  }}
                                >
                                  {item.total_nights} Malam
                                </span>
                              </div>
                              <div style={{ fontSize: 10.5, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                  <LogIn size={10} style={{ color: '#10b981' }} />
                                  <span>In:</span>
                                  <strong style={{ color: 'var(--text-main)' }}>
                                    {item.check_in_time ? new Date(item.check_in_time).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : '-'}
                                  </strong>
                                </span>
                                {item.check_out_time ? (
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                    <LogOut size={10} style={{ color: '#6366f1' }} />
                                    <span>Out:</span>
                                    <strong style={{ color: 'var(--text-main)' }}>
                                      {new Date(item.check_out_time).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}
                                    </strong>
                                  </span>
                                ) : isInHouse ? (
                                  <span style={{ fontSize: 10, color: '#10b981', fontStyle: 'italic' }}>
                                    • Sedang menginap
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </td>

                          {/* 5. Pendapatan & Tarif */}
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'flex-end' }}>
                              <span style={{ fontWeight: 800, fontSize: 12.5, color: 'var(--brand)', fontFamily: 'monospace' }}>
                                Rp {Number(item.total_revenue || 0).toLocaleString('id-ID')}
                              </span>
                              {item.nightly_rate ? (
                                <span style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                                  Rp {Number(item.nightly_rate).toLocaleString('id-ID')}/mlm
                                </span>
                              ) : null}
                            </div>
                          </td>

                          {/* 6. Aksi */}
                          <td style={{ textAlign: 'center' }}>
                            <button
                              className="erp-btn"
                              style={{
                                padding: '4px 8px',
                                fontSize: 11,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRecord(item);
                              }}
                              title="Lihat Detail Audit Log"
                            >
                              <Eye size={12} />
                              <span>Detail</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* View Mode 2: Room Grid & Stay Timeline */}
        {viewMode === 'rooms' && (
          <div>
            <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                Matriks Kamar & Aktivitas ({filteredRooms.length} Kamar Terdaftar)
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Menampilkan status fisik live & log riwayat kamar dalam rentang {startDate} s/d {endDate}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: 14
              }}
            >
              {filteredRooms.map((room) => {
                const isOccupied = room.front_desk_status === 'occupied';
                const isDirty = room.housekeeping_status.toLowerCase() === 'dirty';

                return (
                  <div
                    key={room.id}
                    className="erp-card"
                    style={{
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                      borderLeft: isOccupied ? '4px solid #10b981' : isDirty ? '4px solid #f59e0b' : '4px solid var(--border-subtle)'
                    }}
                  >
                    {/* Header Room Info */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 16, fontWeight: 900, color: 'var(--text-main)' }}>
                          {room.room_number}
                        </span>
                        <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                          {room.room_type_name}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            fontSize: 10,
                            padding: '2px 6px',
                            borderRadius: 4,
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            backgroundColor: isOccupied ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                            color: isOccupied ? '#10b981' : 'var(--text-sub)'
                          }}
                        >
                          {isOccupied ? 'Terisi (In-House)' : 'Kosong'}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            padding: '2px 6px',
                            borderRadius: 4,
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            backgroundColor: isDirty ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)',
                            color: isDirty ? '#ef4444' : '#10b981'
                          }}
                        >
                          {room.housekeeping_status}
                        </span>
                      </div>
                    </div>

                    {/* Active In-House Guest if any */}
                    {room.active_guest_name ? (
                      <div
                        style={{
                          backgroundColor: 'rgba(16, 185, 129, 0.06)',
                          borderRadius: 6,
                          padding: '8px 10px',
                          border: '1px solid rgba(16, 185, 129, 0.2)'
                        }}
                      >
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#10b981', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <User size={12} /> Tamu Sedang Menginap:
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', marginTop: 2 }}>
                          {room.active_guest_name}
                        </div>
                      </div>
                    ) : (
                      <div style={{ fontSize: 11, color: 'var(--text-faint)', fontStyle: 'italic', padding: '4px 0' }}>
                        Tidak ada tamu menginap saat ini
                      </div>
                    )}

                    {/* Stay History Logs for this Room */}
                    <div style={{ marginTop: 'auto', paddingTop: 8, borderTop: '1px dashed var(--border-subtle)' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 6, display: 'flex', justifyContent: 'space-between' }}>
                        <span>Riwayat Menginap di Periode Ini:</span>
                        <span>{room.stays.length} Riwayat</span>
                      </div>

                      {room.stays.length === 0 ? (
                        <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                          Belum ada rekam jejak checkout di rentang ini.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {room.stays.slice(0, 3).map((st) => (
                            <div
                              key={st.id}
                              onClick={() => setSelectedRecord(st)}
                              style={{
                                padding: '6px 8px',
                                borderRadius: 6,
                                backgroundColor: 'var(--bg-muted)',
                                cursor: 'pointer',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                fontSize: 11
                              }}
                            >
                              <div>
                                <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{st.guest_name}</span>
                                <span style={{ color: 'var(--text-sub)', marginLeft: 6 }}>
                                  ({st.scheduled_check_in} - {st.scheduled_check_out})
                                </span>
                              </div>
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  color: st.status === 'IN_HOUSE' ? '#10b981' : '#6366f1'
                                }}
                              >
                                {st.status === 'IN_HOUSE' ? 'IN-HOUSE' : 'CHECKOUT'}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Detail Audit Log Modal */}
      {selectedRecord && (
        <div className="erp-modal-overlay" onClick={() => setSelectedRecord(null)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 580, width: '90%' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calendar size={18} color="var(--brand)" />
                <span style={{ fontWeight: 700, fontSize: 16 }}>
                  Detail Riwayat Kamar {selectedRecord.room_number}
                </span>
              </div>
              <button
                className="erp-modal-close"
                onClick={() => setSelectedRecord(null)}
              >
                &times;
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Status Banner */}
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 8,
                  backgroundColor:
                    selectedRecord.status === 'IN_HOUSE'
                      ? 'rgba(16, 185, 129, 0.12)'
                      : 'rgba(99, 102, 241, 0.12)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 800,
                      color: selectedRecord.status === 'IN_HOUSE' ? '#10b981' : '#6366f1'
                    }}
                  >
                    {selectedRecord.status === 'IN_HOUSE' ? 'TAMU MASIH CHECK-IN (IN-HOUSE)' : 'SUDAH CHECK-OUT (HISTORIS)'}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                    ID Log: {selectedRecord.id}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--brand)' }}>
                    Rp {Number(selectedRecord.total_revenue || 0).toLocaleString('id-ID')}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                    Tarif: Rp {Number(selectedRecord.nightly_rate || 0).toLocaleString('id-ID')}/malam
                  </div>
                </div>
              </div>

              {/* Guest Information Section */}
              <div className="erp-card" style={{ padding: '12px 14px' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 8, textTransform: 'uppercase' }}>
                  Identitas Tamu Menginap
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Nama Lengkap</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                      {selectedRecord.guest_name}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>No. Handphone</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-main)' }}>
                      {selectedRecord.guest_phone || '-'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>No. KTP / Identitas</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-main)' }}>
                      {selectedRecord.guest_id_number || '-'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>ID Reservasi</div>
                    <div style={{ fontSize: 12, color: 'var(--text-sub)', fontFamily: 'monospace' }}>
                      {selectedRecord.reservation_id ? selectedRecord.reservation_id.slice(0, 13) + '...' : 'Direct Walk-in'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Timing Audit Section */}
              <div className="erp-card" style={{ padding: '12px 14px' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 8, textTransform: 'uppercase' }}>
                  Stempel Waktu & Durasi Operasional
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Jadwal Kedatangan</div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{selectedRecord.scheduled_check_in}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Jadwal Keberangkatan</div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{selectedRecord.scheduled_check_out}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Waktu Check-In Aktual</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#10b981' }}>
                      {selectedRecord.check_in_time ? new Date(selectedRecord.check_in_time).toLocaleString('id-ID') : '-'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Waktu Check-Out Aktual</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#6366f1' }}>
                      {selectedRecord.check_out_time ? new Date(selectedRecord.check_out_time).toLocaleString('id-ID') : '- (Masih Menginap)'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Total Malam</div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{selectedRecord.total_nights} Malam</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Status Housekeeping</div>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>{selectedRecord.housekeeping_status}</div>
                  </div>
                </div>
              </div>

              {/* Remarks and Staff */}
              <div className="erp-card" style={{ padding: '12px 14px' }}>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Catatan Operasional / Remarks:</div>
                <div style={{ fontSize: 12, color: 'var(--text-main)', marginTop: 4, fontStyle: selectedRecord.remarks ? 'normal' : 'italic' }}>
                  {selectedRecord.remarks || 'Tidak ada catatan tambahan.'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 8 }}>
                  Diproses oleh: <strong>{selectedRecord.created_by_staff}</strong> &middot; Waktu pencatatan log: {new Date(selectedRecord.created_at).toLocaleString('id-ID')}
                </div>
              </div>
            </div>

            <div className="erp-modal-footer">
              <button
                className="erp-btn"
                onClick={() => setSelectedRecord(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

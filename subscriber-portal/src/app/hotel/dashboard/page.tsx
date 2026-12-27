'use client';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Building2, BedDouble, Calendar, ArrowRight, RefreshCw, CheckCircle,
  AlertCircle, DollarSign, TrendingUp, UserCheck, LogOut, Clock,
  ShieldAlert, Sparkles, Layers, Eye, Bell, Wrench, Compass, Flame,
  ExternalLink, Phone, User, Search, Check
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { fmtDate } from '@/lib/styles';
import Link from 'next/link';
import DashboardSliderDrawer from '@/components/dashboard/DashboardSliderDrawer';

type Period = 'today' | '7d' | 'mtd' | 'ytd' | 'custom';

const PERIOD_LABELS: Record<Period, string> = { today: 'Hari ini', '7d': '7 hari', mtd: 'Bulan ini', ytd: 'Tahun ini', custom: 'Rentang pilihan' };

/** Awal periode, dihitung mundur dari tanggal bisnis hotel */
const periodStart = (period: Period, today: string) => {
  if (period === 'mtd') return `${today.slice(0, 8)}01`;
  if (period === 'ytd') return `${today.slice(0, 5)}01-01`;
  if (period !== '7d') return today;
  const day = new Date(`${today}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - 6);
  return day.toISOString().slice(0, 10);
};

export default function HotelDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [arrivals, setArrivals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [businessDate, setBusinessDate] = useState<string>('');
  const [isAuditNeeded, setIsAuditNeeded] = useState(false);
  const [timeFilter, setTimeFilter] = useState<Period>('today');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [range, setRange] = useState({ start: '', end: '' });
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  const handleApplyCustom = () => {
    if (!customStartDate || !customEndDate) return notify('Isi tanggal mulai dan tanggal akhir.', false);
    if (customEndDate < customStartDate) return notify('Tanggal akhir harus sama atau setelah tanggal mulai.', false);
    setRange({ start: customStartDate, end: customEndDate });
    setTimeFilter('custom');
  };
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [rackSearch, setRackSearch] = useState('');
  const [rackFloorFilter, setRackFloorFilter] = useState<string>('all');

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [roomsRes, rsvRes, bdateRes] = await Promise.all([
        api.get('/hotel/rooms'),
        api.get('/hotel/reservations?status=confirmed'),
        api.get('/hotel/business-date'),
      ]);
      const today: string = bdateRes.current_business_date;
      const [from, to] = timeFilter === 'custom' ? [range.start, range.end] : [periodStart(timeFilter, today), today];
      setStats(await api.get(`/hotel/dashboard/stats?date_from=${from}&date_to=${to}`));
      setRooms(Array.isArray(roomsRes) ? roomsRes : []);
      // Tamu yang terlambat datang tetap ditampilkan sampai diputuskan saat Night Audit
      setArrivals((Array.isArray(rsvRes) ? rsvRes : []).filter((r: any) => String(r.check_in_date).slice(0, 10) <= today));
      setBusinessDate(fmtDate(`${today}T00:00:00`));
      setIsAuditNeeded(bdateRes.is_audit_needed || false);
    } catch (e) {
      notify(apiErrorMessage(e, 'Dashboard belum bisa dimuat'), false);
    } finally {
      setLoading(false);
    }
  }, [timeFilter, range]);

  useEffect(() => {
    void fetchDashboardData();
  }, [fetchDashboardData]);

  const radar = stats?.radar;
  const performance = stats?.performance;
  const periodNote = stats && (stats.date_from === stats.date_to
    ? fmtDate(`${stats.date_from}T00:00:00`)
    : `${fmtDate(`${stats.date_from}T00:00:00`)} - ${fmtDate(`${stats.date_to}T00:00:00`)}, ${performance.days_counted} hari tercatat`);
  const watched = radar
    ? radar.upcoming_bookings + radar.pending_checkins + radar.dirty_rooms + radar.reminders + radar.banquets + radar.blocked_rooms + radar.open_incidents
    : 0;

  // Group rooms by floor
  const roomsByFloor = rooms.reduce((acc: any, r: any) => {
    const fl = r.floor_number || 1;
    if (!acc[fl]) acc[fl] = [];
    acc[fl].push(r);
    return acc;
  }, {});

  const formatIDR = (val: any) => {
    const num = Number(val) || 0;
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  };

  return (
    <div className="erp-page">
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}
      <LoadingOverlay loading={loading} />
      {/* 1. TOPBAR */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">
            Hotel Management & Operations Dashboard
          </div>
          <div className="erp-topbar-sub">
            Status Real-Time & Metrik Operasional Hotel
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Time View Filter Buttons */}
          <div className="erp-time-filter-group">
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'today' ? 'active' : ''}`}
              onClick={() => setTimeFilter('today')}
            >
              Hari Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === '7d' ? 'active' : ''}`}
              onClick={() => setTimeFilter('7d')}
            >
              7 Hari
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'mtd' ? 'active' : ''}`}
              onClick={() => setTimeFilter('mtd')}
            >
              Bulan Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'ytd' ? 'active' : ''}`}
              onClick={() => setTimeFilter('ytd')}
            >
              Tahun Ini
            </button>
          </div>

          {/* Separator */}
          <div className="erp-filter-separator" />

          {/* Direct Date Range with Icon Apply Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              className="erp-input"
              type="date"
              value={customStartDate}
              onChange={e => setCustomStartDate(e.target.value)}
              style={{ height: 28, fontSize: 11 }}
              title="Tanggal Mulai"
            />
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>–</span>
            <input
              className="erp-input"
              type="date"
              value={customEndDate}
              onChange={e => setCustomEndDate(e.target.value)}
              style={{ height: 28, fontSize: 11 }}
              title="Tanggal Akhir"
            />
            <button
              type="button"
              className={`erp-btn-icon-apply ${timeFilter === 'custom' ? 'applied' : ''}`}
              style={{ height: 28, width: 28 }}
              onClick={handleApplyCustom}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>

          {businessDate && (
            <span
              className={`chip ${isAuditNeeded ? 'chip-amber' : 'chip-blue'}`}
              style={{ fontSize: 11, padding: '4px 10px' }}
              title={isAuditNeeded ? 'Night Audit perlu dijalankan' : 'Tanggal Operasional Hotel'}
            >
              Tgl Operasional: {businessDate}
              {isAuditNeeded && ' (Audit Diperlukan)'}
            </span>
          )}
          <button type="button" className="erp-btn" onClick={fetchDashboardData} title="Refresh data">
            Refresh
          </button>
          <Link href="/hotel/stay-view" className="erp-btn erp-btn-primary">
            Buka Stay View
          </Link>
        </div>
      </div>

      {/* 2. SCROLL CONTENT */}
      <div className="erp-scroll">
        {/* A. KPI SUMMARY CARDS */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)' }}>OKUPANSI, ADR, DAN REVPAR: {PERIOD_LABELS[timeFilter].toUpperCase()}{periodNote && ` (${periodNote})`}</span>
          <button
            type="button"
            className="erp-btn"
            onClick={() => setExpandedSection('kpi')}
            style={{ height: 24, fontSize: 11, padding: '0 8px', fontWeight: 600 }}
            title="Perbesar Ringkasan Metrik (Slider 95%)"
          >
            Perbesar 95%
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
          {/* Card 1: Okupansi */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Tingkat Okupansi</span>
              <TrendingUp size={16} color="var(--brand)" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-main)', marginTop: 6 }}>
              {performance?.occupancy_rate_pct ?? 0}%
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              {performance?.rooms_sold ?? 0} dari {performance?.rooms_available ?? 0} malam kamar terjual
            </div>
          </div>

          {/* Card 2: Vacant Clean */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Kamar Siap Jual</span>
              <CheckCircle size={16} color="#10b981" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#10b981', marginTop: 6 }}>
              {stats?.vacant_clean_rooms ?? 0}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Vacant Clean / Inspected
            </div>
          </div>

          {/* Card 3: Vacant Dirty */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Perlu Pembersihan</span>
              <Sparkles size={16} color="#f59e0b" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#f59e0b', marginTop: 6 }}>
              {stats?.vacant_dirty_rooms ?? 0}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Tugas Staf Housekeeping
            </div>
          </div>

          {/* Card 4: ADR */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Average Daily Rate (ADR)</span>
              <DollarSign size={16} color="var(--brand)" />
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-main)', marginTop: 8 }}>
              {formatIDR(performance?.adr)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Pendapatan kamar per malam terjual
            </div>
          </div>

          {/* Card 5: RevPAR */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>RevPAR</span>
              <DollarSign size={16} color="#8b5cf6" />
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#8b5cf6', marginTop: 8 }}>
              {formatIDR(performance?.revpar)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Revenue Per Available Room
            </div>
          </div>
        </div>

        {/* B. RADAR PEMANTAUAN OPERASIONAL TERPADU (6 KATEGORI UTAMA) */}
        <div className="erp-card" style={{ marginBottom: 20 }}>
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 700 }}>Radar Pemantauan Operasional Hotel (Real-Time)</span>
              <span
                className={`chip ${(radar?.urgent ?? 0) > 0 ? 'chip-danger' : 'chip-info'}`}
                style={{ fontSize: 10, padding: '2px 8px' }}
              >
                {(radar?.urgent ?? 0) > 0
                  ? `${radar?.urgent} Butuh Tindakan Segera`
                  : `● ${watched} Item Dalam Pantauan`}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setExpandedSection('radar')}
                style={{ height: 26, fontSize: 11, padding: '0 10px', fontWeight: 600 }}
                title="Perbesar Radar Pemantauan (Slider 95%)"
              >
                Perbesar 95%
              </button>
              <button
                type="button"
                className="erp-btn"
                onClick={fetchDashboardData}
                style={{ height: 26, fontSize: 11, padding: '0 8px' }}
                title="Refresh pantauan operasional"
              >
                Refresh
              </button>
            </div>
          </div>

          <div style={{ padding: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
              {/* 1. Booking & Alokasi Kamar */}
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderLeft: '4px solid #3b82f6',
                  borderRadius: 8,
                  padding: '12px 14px',
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <BedDouble size={13} color="#3b82f6" /> Booking & Alokasi Kamar
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
                      {radar?.upcoming_bookings ?? 0}
                    </div>
                  </div>
                  {(radar?.unassigned_bookings ?? 0) > 0 && (
                    <span className="chip chip-danger" style={{ fontSize: 9.5 }}>
                      {radar?.unassigned_bookings} Belum Ada Kamar
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  Reservasi baru & booking yang belum teralokasi ke nomor kamar fisik.
                </div>
                <Link
                  href="/hotel/stay-view"
                  className="erp-btn"
                  style={{ fontSize: 11, height: 28, justifyContent: 'space-between', marginTop: 4, width: '100%' }}
                >
                  <span>Buka Stay View (Alokasi)</span>
                  <ArrowRight size={12} />
                </Link>
              </div>

              {/* 2. Reservasi Belum Check-In */}
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderLeft: '4px solid #ef4444',
                  borderRadius: 8,
                  padding: '12px 14px',
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={13} color="#ef4444" /> Tamu Belum Check-In
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: (radar?.pending_checkins ?? 0) > 0 ? '#ef4444' : 'var(--text-main)', marginTop: 4 }}>
                      {radar?.pending_checkins ?? 0}
                    </div>
                  </div>
                  {(radar?.pending_checkins ?? 0) > 0 && (
                    <span className="chip chip-warning" style={{ fontSize: 9.5 }}>
                      Expected Arrivals
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  Tamu yang dijadwalkan tiba sampai hari ini dan belum check-in. {radar?.late_checkins ?? 0} lewat tanggal, {radar?.overdue_checkouts ?? 0} tamu lewat tanggal check-out.
                </div>
                <Link
                  href="/hotel/front-desk"
                  className="erp-btn"
                  style={{ fontSize: 11, height: 28, justifyContent: 'space-between', marginTop: 4, width: '100%' }}
                >
                  <span>Proses di Front Desk</span>
                  <ArrowRight size={12} />
                </Link>
              </div>

              {/* 3. Kamar Kotor (Housekeeping) */}
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderLeft: '4px solid #f97316',
                  borderRadius: 8,
                  padding: '12px 14px',
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Sparkles size={13} color="#f97316" /> Kamar Kotor (HK)
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: '#f97316', marginTop: 4 }}>
                      {radar?.dirty_rooms ?? 0}
                    </div>
                  </div>
                  {(radar?.dirty_vacant ?? 0) > 0 && (
                    <span className="chip chip-danger" style={{ fontSize: 9.5 }}>
                      {radar?.dirty_vacant} Vacant Dirty
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  {radar?.dirty_vacant ?? 0} Kamar Kosong Kotor · {radar?.dirty_occupied ?? 0} Make-Up Kamar Terisi.
                </div>
                <Link
                  href="/hotel/housekeeping/rooms"
                  className="erp-btn"
                  style={{ fontSize: 11, height: 28, justifyContent: 'space-between', marginTop: 4, width: '100%' }}
                >
                  <span>Tugaskan Pembersihan</span>
                  <ArrowRight size={12} />
                </Link>
              </div>

              {/* 4. Pesan & Reminder Operasional */}
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderLeft: '4px solid #8b5cf6',
                  borderRadius: 8,
                  padding: '12px 14px',
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Bell size={13} color="#8b5cf6" /> Pesan & Pengingat
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: '#8b5cf6', marginTop: 4 }}>
                      {radar?.reminders ?? 0}
                    </div>
                  </div>
                  {(radar?.reminders ?? 0) > 0 && (
                    <span className="chip chip-purple" style={{ fontSize: 9.5 }}>
                      Aktif Hari Ini
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  Pengingat tugas staf, pesan internal FO, wake-up call, dan follow-up tamu.
                </div>
                <Link
                  href="/hotel/tools/reminders"
                  className="erp-btn"
                  style={{ fontSize: 11, height: 28, justifyContent: 'space-between', marginTop: 4, width: '100%' }}
                >
                  <span>Buka Reminder & Pesan</span>
                  <ArrowRight size={12} />
                </Link>
              </div>

              {/* 5. Banquet & Acara Hari Ini */}
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderLeft: '4px solid #06b6d4',
                  borderRadius: 8,
                  padding: '12px 14px',
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Building2 size={13} color="#06b6d4" /> Banquet & Acara
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: '#06b6d4', marginTop: 4 }}>
                      {radar?.banquets ?? 0}
                    </div>
                  </div>
                  {(radar?.banquets ?? 0) > 0 && (
                    <span className="chip chip-info" style={{ fontSize: 9.5 }}>
                      Event Terjadwal
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  Acara dalam tujuh hari ke depan, mulai hari ini.
                </div>
                <Link
                  href="/hotel/banquet/bookings"
                  className="erp-btn"
                  style={{ fontSize: 11, height: 28, justifyContent: 'space-between', marginTop: 4, width: '100%' }}
                >
                  <span>Buka Banquet Diary</span>
                  <ArrowRight size={12} />
                </Link>
              </div>

              {/* 6. Status Kamar Khusus (OOO / Maintenance) */}
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderLeft: '4px solid #dc2626',
                  borderRadius: 8,
                  padding: '12px 14px',
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Wrench size={13} color="#dc2626" /> Status Kamar & OOO
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: ((radar?.blocked_rooms ?? 0) + (radar?.open_incidents ?? 0)) > 0 ? '#dc2626' : 'var(--text-main)', marginTop: 4 }}>
                      {(radar?.blocked_rooms ?? 0) + (radar?.open_incidents ?? 0)}
                    </div>
                  </div>
                  {((radar?.blocked_rooms ?? 0) + (radar?.open_incidents ?? 0)) > 0 && (
                    <span className="chip chip-danger" style={{ fontSize: 9.5 }}>
                      Perlu Atensi
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  {radar?.blocked_rooms ?? 0} kamar diblokir (OOO/OOS) · {radar?.open_incidents ?? 0} insiden tamu belum selesai.
                </div>
                <Link
                  href="/hotel/maintenance/room-status"
                  className="erp-btn"
                  style={{ fontSize: 11, height: 28, justifyContent: 'space-between', marginTop: 4, width: '100%' }}
                >
                  <span>Buka Status Kamar</span>
                  <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* C. QUICK ACTION & OPERATIONAL HIGHLIGHTS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 20 }}>
          {/* Box 1: Today Arrivals */}
          <div className="erp-card">
            <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="erp-card-label">
                <span>Tamu Belum Check-In ({arrivals.length})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setExpandedSection('arrivals')}
                  style={{ height: 24, fontSize: 11, padding: '0 8px', fontWeight: 600 }}
                  title="Perbesar Tampilan Kedatangan (Slider 95%)"
                >
                  Perbesar 95%
                </button>
                <Link href="/hotel/front-desk" style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 600 }}>
                  Front Desk Check-In &rarr;
                </Link>
              </div>
            </div>
            <div style={{ padding: 12 }}>
              {arrivals.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)', fontSize: 12 }}>
                  Tidak ada jadwal check-in pending hari ini.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {arrivals.slice(0, 4).map((arr: any) => (
                    <div key={arr.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--surface-hover)', borderRadius: 6 }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{arr.guest_name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{arr.reservation_no} &middot; {arr.room_type_name}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span className="chip chip-info">{arr.total_nights} Malam</span>
                        <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>{formatIDR(arr.grand_total)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Box 2: Quick Links */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 0 12px', background: 'transparent', borderBottom: '1px solid var(--border)' }}>
              <div className="erp-card-label">
                <span>Akses Cepat Modul Perhotelan</span>
              </div>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setExpandedSection('quicklinks')}
                style={{ height: 24, fontSize: 11, padding: '0 8px', fontWeight: 600 }}
                title="Perbesar Tampilan Akses Cepat (Slider 95%)"
              >
                Perbesar 95%
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
              <Link href="/hotel/stay-view?action=reservation" className="erp-btn" style={{ justifyContent: 'flex-start', height: 42 }}>
                Stay View (Reservasi)
              </Link>
              <Link href="/hotel/stay-view" className="erp-btn" style={{ justifyContent: 'flex-start', height: 42 }}>
                Stay View (Tape Chart)
              </Link>
              <Link href="/hotel/stay-view?action=folio" className="erp-btn" style={{ justifyContent: 'flex-start', height: 42 }}>
                Stay View (Kasir & Folio)
              </Link>
              <Link href="/hotel/master/rooms" className="erp-btn" style={{ justifyContent: 'flex-start', height: 42 }}>
                Master Kamar
              </Link>
            </div>
          </div>
        </div>

        {/* C. ROOM STATUS MATRIX GRID */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontWeight: 700 }}>Matriks Status Kamar (Room Rack by Floor)</span>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setExpandedSection('room_rack')}
                style={{ height: 24, fontSize: 11, padding: '0 8px', fontWeight: 600 }}
                title="Perbesar Matriks Kamar (Slider 95%)"
              >
                Perbesar 95%
              </button>
            </div>
            <div style={{ display: 'flex', gap: 12, fontSize: 11, alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }}></span> Vacant Clean
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b' }}></span> Vacant Dirty
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#3b82f6' }}></span> Occupied
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }}></span> Out of Order
              </span>
            </div>
          </div>

          <div style={{ padding: 18 }}>
            {Object.keys(roomsByFloor).length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                Belum ada kamar yang terdaftar.
              </div>
            ) : (
              Object.keys(roomsByFloor).sort().map(floorNum => (
                <div key={floorNum} style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 8, textTransform: 'uppercase' }}>
                    Lantai {floorNum}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
                    {roomsByFloor[floorNum].map((r: any) => {
                      let badgeColor = '#10b981';
                      let statusText = 'Clean';
                      if (r.front_desk_status === 'occupied') {
                        badgeColor = '#3b82f6';
                        statusText = 'Occupied';
                      } else if (['out_of_order', 'out_of_service'].includes(r.front_desk_status)) {
                        badgeColor = '#ef4444';
                        statusText = 'OOO';
                      } else if (r.housekeeping_status === 'dirty') {
                        badgeColor = '#f59e0b';
                        statusText = 'Dirty';
                      }

                      return (
                        <div
                          key={r.id}
                          style={{
                            padding: '10px 12px',
                            background: 'var(--surface)',
                            border: `1.5px solid ${badgeColor}`,
                            borderRadius: 8,
                            boxShadow: 'var(--shadow-sm)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            height: 76
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)' }}>{r.room_number}</span>
                            <span style={{ fontSize: 9, fontWeight: 700, color: badgeColor, textTransform: 'uppercase' }}>{statusText}</span>
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-sub)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {r.room_type_name || 'Standard'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 3. SLIDER DRAWER 95% UNTUK MELIHAT SECARA BESAR */}
      <DashboardSliderDrawer
        isOpen={Boolean(expandedSection)}
        onClose={() => setExpandedSection(null)}
        title={
          expandedSection === 'room_rack'
            ? 'Matriks Status Kamar (Room Rack by Floor)'
            : expandedSection === 'radar'
            ? 'Radar Pemantauan Operasional Hotel (Real-Time)'
            : expandedSection === 'arrivals'
            ? 'Tamu Belum Check-In'
            : expandedSection === 'quicklinks'
            ? 'Akses Cepat Modul Perhotelan'
            : 'Ringkasan Metrik Kinerja Hotel'
        }
        subtitle={
          expandedSection === 'room_rack'
            ? 'Visualisasi layout seluruh kamar hotel per lantai dengan status terkini secara menyeluruh'
            : expandedSection === 'radar'
            ? 'Pemantauan terpadu seluruh aspek operasional front office, housekeeping, banquet, dan engineering'
            : expandedSection === 'arrivals'
            ? 'Informasi seluruh tamu dengan estimasi waktu tiba, tipe kamar, durasi menginap, dan tindakan check-in'
            : undefined
        }
      >
        {expandedSection === 'room_rack' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Filter bar in expanded drawer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`erp-btn ${rackFloorFilter === 'all' ? 'erp-btn-primary' : ''}`}
                  style={{ height: 30, fontSize: 12 }}
                  onClick={() => setRackFloorFilter('all')}
                >
                  Semua Lantai
                </button>
                {Object.keys(roomsByFloor).sort().map(fl => (
                  <button
                    key={fl}
                    type="button"
                    className={`erp-btn ${rackFloorFilter === fl ? 'erp-btn-primary' : ''}`}
                    style={{ height: 30, fontSize: 12 }}
                    onClick={() => setRackFloorFilter(fl)}
                  >
                    Lantai {fl} ({roomsByFloor[fl].length})
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input
                  type="text"
                  className="erp-input"
                  style={{ height: 32, fontSize: 12, width: 220 }}
                  placeholder="Cari no kamar / tipe..."
                  value={rackSearch}
                  onChange={e => setRackSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Room Rack Large Grid */}
            {Object.keys(roomsByFloor)
              .filter(fl => rackFloorFilter === 'all' || rackFloorFilter === fl)
              .sort()
              .map(floorNum => {
                const floorRooms = roomsByFloor[floorNum].filter((r: any) =>
                  !rackSearch ||
                  r.room_number?.toLowerCase().includes(rackSearch.toLowerCase()) ||
                  r.room_type_name?.toLowerCase().includes(rackSearch.toLowerCase())
                );
                if (floorRooms.length === 0) return null;

                return (
                  <div key={`exp-${floorNum}`} className="erp-card" style={{ padding: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
                      <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-main)' }}>
                        LANTAI {floorNum}
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                        {floorRooms.length} Kamar
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14 }}>
                      {floorRooms.map((r: any) => {
                        let badgeColor = '#10b981';
                        let statusText = 'Clean';
                        let statusDesc = 'Siap Jual';
                        if (r.front_desk_status === 'occupied') {
                          badgeColor = '#3b82f6';
                          statusText = 'Occupied';
                          statusDesc = 'Terisi Tamu';
                        } else if (['out_of_order', 'out_of_service'].includes(r.front_desk_status)) {
                          badgeColor = '#ef4444';
                          statusText = 'OOO';
                          statusDesc = 'Out of Order';
                        } else if (r.housekeeping_status === 'dirty') {
                          badgeColor = '#f59e0b';
                          statusText = 'Dirty';
                          statusDesc = 'Perlu Bersih';
                        }

                        return (
                          <div
                            key={`rack-${r.id}`}
                            style={{
                              padding: '14px 16px',
                              background: 'var(--surface)',
                              border: `2px solid ${badgeColor}`,
                              borderRadius: 10,
                              boxShadow: 'var(--shadow-sm)',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                              height: 110
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: 20, fontWeight: 900, color: 'var(--text-main)' }}>{r.room_number}</span>
                              <span style={{ fontSize: 10, fontWeight: 800, color: badgeColor, textTransform: 'uppercase', padding: '2px 8px', borderRadius: 4, background: `${badgeColor}15` }}>
                                {statusText}
                              </span>
                            </div>
                            <div>
                              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                                {r.room_type_name || 'Standard'}
                              </div>
                              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                                {statusDesc}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {expandedSection === 'radar' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 18 }}>
            <div className="erp-card" style={{ padding: 20, borderLeft: '5px solid #3b82f6' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: 'var(--text-main)' }}>Booking & Alokasi Kamar</h3>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', margin: '0 0 14px' }}>Seluruh reservasi aktif yang masuk dari berbagai sumber penjualan serta status penempatan kamar fisik.</p>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#3b82f6', marginBottom: 16 }}>{radar?.upcoming_bookings ?? 0} Booking</div>
              <Link href="/hotel/stay-view" className="erp-btn erp-btn-primary" style={{ width: '100%', height: 36, justifyContent: 'center' }}>
                Buka Stay View (Alokasi & Matriks)
              </Link>
            </div>

            <div className="erp-card" style={{ padding: 20, borderLeft: '5px solid #ef4444' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: 'var(--text-main)' }}>Tamu Belum Check-In</h3>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', margin: '0 0 14px' }}>Daftar tamu dengan jadwal kedatangan hari ini yang menunggu proses registrasi di Front Desk.</p>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#ef4444', marginBottom: 16 }}>{radar?.pending_checkins ?? 0} Tamu</div>
              <Link href="/hotel/front-desk" className="erp-btn erp-btn-primary" style={{ width: '100%', height: 36, justifyContent: 'center' }}>
                Proses di Front Desk
              </Link>
            </div>

            <div className="erp-card" style={{ padding: 20, borderLeft: '5px solid #f97316' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: 'var(--text-main)' }}>Housekeeping & Pembersihan Kamar</h3>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', margin: '0 0 14px' }}>Kamar kotor kosong (Vacant Dirty) dan jadwal make-up kamar terisi yang siap ditugaskan ke staf.</p>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#f97316', marginBottom: 16 }}>{radar?.dirty_rooms ?? 0} Kamar Kotor</div>
              <Link href="/hotel/housekeeping/rooms" className="erp-btn erp-btn-primary" style={{ width: '100%', height: 36, justifyContent: 'center' }}>
                Tugaskan Pembersihan Staf
              </Link>
            </div>

            <div className="erp-card" style={{ padding: 20, borderLeft: '5px solid #8b5cf6' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: 'var(--text-main)' }}>Pesan & Pengingat Operasional</h3>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', margin: '0 0 14px' }}>Instruksi serah terima shift FO, wake-up calls, memo manajemen, dan request khusus tamu.</p>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#8b5cf6', marginBottom: 16 }}>{radar?.reminders ?? 0} Pengingat Aktif</div>
              <Link href="/hotel/tools/reminders" className="erp-btn erp-btn-primary" style={{ width: '100%', height: 36, justifyContent: 'center' }}>
                Kelola Pesan & Reminder
              </Link>
            </div>

            <div className="erp-card" style={{ padding: 20, borderLeft: '5px solid #06b6d4' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: 'var(--text-main)' }}>Banquet & Acara (Function Space)</h3>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', margin: '0 0 14px' }}>Penyewaan ruang pertemuan, ballroom, pesta pernikahan, dan paket meeting dalam tujuh hari ke depan.</p>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#06b6d4', marginBottom: 16 }}>{radar?.banquets ?? 0} Event Terjadwal</div>
              <Link href="/hotel/banquet/bookings" className="erp-btn erp-btn-primary" style={{ width: '100%', height: 36, justifyContent: 'center' }}>
                Buka Banquet Diary
              </Link>
            </div>

            <div className="erp-card" style={{ padding: 20, borderLeft: '5px solid #dc2626' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: 'var(--text-main)' }}>Status Kamar OOO & Maintenance</h3>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', margin: '0 0 14px' }}>Kamar yang diblokir (Out of Order / Out of Service) dan insiden tamu yang belum selesai.</p>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#dc2626', marginBottom: 16 }}>{(radar?.blocked_rooms ?? 0) + (radar?.open_incidents ?? 0)} Perlu Atensi</div>
              <Link href="/hotel/maintenance/room-status" className="erp-btn erp-btn-primary" style={{ width: '100%', height: 36, justifyContent: 'center' }}>
                Buka Status Kamar
              </Link>
            </div>
          </div>
        )}

        {expandedSection === 'arrivals' && (
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
                Tamu Belum Check-In ({arrivals.length})
              </span>
              <Link href="/hotel/front-desk" className="erp-btn erp-btn-primary" style={{ height: 32, padding: '0 14px', fontSize: 12 }}>
                Buka Front Desk
              </Link>
            </div>

            {arrivals.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-faint)' }}>
                Tidak ada jadwal kedatangan tamu pending hari ini.
              </div>
            ) : (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>No. Reservasi</th>
                    <th>Nama Tamu</th>
                    <th>Tipe Kamar</th>
                    <th>No. Kamar</th>
                    <th>Durasi</th>
                    <th style={{ textAlign: 'right' }}>Total Tagihan</th>
                    <th style={{ textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {arrivals.map((arr: any) => (
                    <tr key={arr.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{arr.reservation_no}</td>
                      <td style={{ fontWeight: 600 }}>{arr.guest_name}</td>
                      <td>{arr.room_type_name || 'Standard'}</td>
                      <td>{arr.room_number || <span className="chip chip-warning">Belum dialokasi</span>}</td>
                      <td><span className="chip chip-info">{arr.total_nights} Malam</span></td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatIDR(arr.grand_total)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <Link href="/hotel/front-desk" className="erp-btn erp-btn-primary" style={{ height: 26, fontSize: 11, padding: '0 10px' }}>
                          Check-In
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {expandedSection === 'kpi' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            <div className="erp-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-sub)' }}>TINGKAT OKUPANSI</div>
              <div style={{ fontSize: 40, fontWeight: 900, color: 'var(--brand)', marginTop: 8 }}>{performance?.occupancy_rate_pct ?? 0}%</div>
              <div style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 6 }}>{performance?.rooms_sold ?? 0} dari {performance?.rooms_available ?? 0} malam kamar terjual</div>
            </div>
            <div className="erp-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-sub)' }}>KAMAR SIAP JUAL (VACANT CLEAN)</div>
              <div style={{ fontSize: 40, fontWeight: 900, color: '#10b981', marginTop: 8 }}>{stats?.vacant_clean_rooms ?? 0}</div>
              <div style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 6 }}>Kamar bersih yang telah diinspeksi dan siap menerima tamu baru</div>
            </div>
            <div className="erp-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-sub)' }}>PERLU PEMBERSIHAN (VACANT DIRTY)</div>
              <div style={{ fontSize: 40, fontWeight: 900, color: '#f59e0b', marginTop: 8 }}>{stats?.vacant_dirty_rooms ?? 0}</div>
              <div style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 6 }}>Kamar kotor setelah checkout atau maintenance yang menunggu dibersihkan</div>
            </div>
            <div className="erp-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-sub)' }}>AVERAGE DAILY RATE (ADR)</div>
              <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--text-main)', marginTop: 8 }}>{formatIDR(performance?.adr)}</div>
              <div style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 6 }}>Pendapatan kamar dibagi malam kamar terjual</div>
            </div>
            <div className="erp-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-sub)' }}>RevPAR (REVENUE PER AVAILABLE ROOM)</div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#8b5cf6', marginTop: 8 }}>{formatIDR(performance?.revpar)}</div>
              <div style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 6 }}>Pendapatan kamar dibagi seluruh malam kamar tersedia</div>
            </div>
          </div>
        )}

        {expandedSection === 'quicklinks' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            <Link href="/hotel/stay-view?action=reservation" className="erp-card" style={{ padding: 24, textDecoration: 'none' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--brand)', marginBottom: 8 }}>Stay View (Reservasi Baru)</div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Input booking tamu perorangan, grup, corporate, atau OTA via tape chart.</div>
            </Link>
            <Link href="/hotel/stay-view" className="erp-card" style={{ padding: 24, textDecoration: 'none' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--brand)', marginBottom: 8 }}>Stay View (Front Desk & Check-In)</div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Registrasi kedatangan tamu, check-in, dan denah alokasi kamar interaktif.</div>
            </Link>
            <Link href="/hotel/stay-view?action=folio" className="erp-card" style={{ padding: 24, textDecoration: 'none' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--brand)', marginBottom: 8 }}>Stay View (Kasir & Folio Billing)</div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Manajemen tagihan kamar, posting transaksi ekstra, dan pelunasan checkout.</div>
            </Link>
            <Link href="/hotel/master/rooms" className="erp-card" style={{ padding: 24, textDecoration: 'none' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--brand)', marginBottom: 8 }}>Master & Konfigurasi Kamar</div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Pengaturan nomor kamar fisik, tipe kamar, lantai, dan fasilitas.</div>
            </Link>
          </div>
        )}
      </DashboardSliderDrawer>
    </div>
  );
}

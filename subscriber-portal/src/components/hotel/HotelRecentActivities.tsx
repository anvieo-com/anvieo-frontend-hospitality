'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Clock, CheckCircle, RefreshCw, X, ChevronLeft, ChevronRight,
  Search, Calendar, User, FileText, ArrowRight, Activity, LogIn, LogOut,
  CreditCard, Sparkles, AlertTriangle, ShieldCheck
} from 'lucide-react';
import { api } from '@/lib/api';
import styles from './HotelRecentActivities.module.css';

export interface AuditActivityItem {
  id: string;
  reservation_id?: string;
  folio_no?: string;
  room_number?: string;
  action: string;
  action_label: string;
  details: string;
  old_value?: string;
  new_value?: string;
  performed_by?: string;
  performed_at?: string;
  is_system?: boolean;
}

export interface DateOption {
  date: string;
  count: number;
}

export default function HotelRecentActivities() {
  const [isOpen, setIsOpen] = useState(false);
  const [activities, setActivities] = useState<AuditActivityItem[]>([]);
  const [availableDates, setAvailableDates] = useState<DateOption[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [search, setSearch] = useState<string>('');
  const drawerRef = useRef<HTMLDivElement>(null);

  // Load activities for the current page & date
  const loadActivities = useCallback(async (targetDate?: string, targetPage = 1) => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      queryParams.set('page', String(targetPage));
      queryParams.set('limit', '20');
      if (targetDate) {
        queryParams.set('log_date', targetDate);
      }

      const res = await api.get(`/hotel/stay-audit-logs?${queryParams.toString()}`);
      if (res && res.success) {
        setActivities(res.data || []);
        setTotalCount(res.total || 0);
        setTotalPages(res.total_pages || 1);
        setPage(res.page || targetPage);

        if (res.available_dates && res.available_dates.length > 0) {
          setAvailableDates(res.available_dates);
          // If no date currently selected, default to the most recent date available
          if (!targetDate && !selectedDate) {
            setSelectedDate(res.available_dates[0].date);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch recent activities:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  // Initial load
  useEffect(() => {
    loadActivities();
  }, []);

  // When selected date changes, reset page to 1 and reload
  const handleSelectDate = (d: string) => {
    setSelectedDate(d);
    setPage(1);
    loadActivities(d, 1);
  };

  // Pagination navigation
  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setPage(newPage);
    loadActivities(selectedDate, newPage);
  };

  // Filter activities locally by search keyword
  const filteredActivities = useMemo(() => {
    if (!search.trim()) return activities;
    const q = search.toLowerCase().trim();
    return activities.filter(item => {
      const act = (item.action_label || item.action || '').toLowerCase();
      const det = (item.details || '').toLowerCase();
      const by = (item.performed_by || '').toLowerCase();
      const rm = (item.room_number || '').toLowerCase();
      const fol = (item.folio_no || '').toLowerCase();
      return act.includes(q) || det.includes(q) || by.includes(q) || rm.includes(q) || fol.includes(q);
    });
  }, [activities, search]);

  // Format date readable
  const formatFriendlyDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        return d.toLocaleDateString('id-ID', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        });
      }
    } catch {}
    return dateStr;
  };

  // Format time readable from ISO string
  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
    } catch {
      return isoString;
    }
  };

  return (
    <div className={styles.centerWrap}>
      {/* ── 1. TOPBAR ICON BUTTON (AKTIVITAS TERBARU) ── */}
      <button
        type="button"
        className={`${styles.iconBtn} ${isOpen ? styles.iconBtnActive : ''}`}
        onClick={() => setIsOpen(prev => !prev)}
        title="Aktivitas Operasional Terbaru"
        aria-label="Aktivitas Operasional Terbaru"
      >
        <Clock size={18} />
        {totalCount > 0 && (
          <span className={styles.badge}>
            {totalCount > 99 ? '99+' : totalCount}
          </span>
        )}
      </button>

      {/* ── 2. RIGHT SLIDER DRAWER (40% WIDTH) ── */}
      {isOpen && (
        <>
          <div className={styles.drawerBackdrop} onClick={() => setIsOpen(false)} />
          <div className={styles.drawer} ref={drawerRef}>
            {/* Drawer Header */}
            <div className={styles.drawerHeader}>
              <div className={styles.drawerTitleWrap}>
                <span className={styles.pulseDot} />
                <span className={styles.drawerTitle}>Aktivitas Operasional Terbaru</span>
                {totalCount > 0 && (
                  <span className="chip chip-info" style={{ fontSize: 9.5, padding: '2px 7px' }}>
                    {totalCount} Log
                  </span>
                )}
              </div>

              <div className={styles.drawerActions}>
                {/* Refresh */}
                <button
                  type="button"
                  className={styles.actionIconBtn}
                  onClick={() => loadActivities(selectedDate, page)}
                  title="Segarkan Log Aktivitas"
                >
                  <RefreshCw size={13} className={loading ? 'erp-spin' : ''} />
                </button>

                {/* Close Drawer */}
                <button
                  type="button"
                  className={styles.actionIconBtn}
                  onClick={() => setIsOpen(false)}
                  title="Tutup Panel"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Daily Tabs Strip (Menampilkan per hari) */}
            <div className={styles.dateStrip}>
              <button
                type="button"
                className={`${styles.dateChip} ${selectedDate === '' ? styles.dateChipActive : ''}`}
                onClick={() => handleSelectDate('')}
              >
                <span>Semua Hari</span>
              </button>

              {availableDates.map(d => (
                <button
                  key={d.date}
                  type="button"
                  className={`${styles.dateChip} ${selectedDate === d.date ? styles.dateChipActive : ''}`}
                  onClick={() => handleSelectDate(d.date)}
                  title={`Tampilkan aktivitas tanggal ${d.date}`}
                >
                  <span>{formatFriendlyDate(d.date)}</span>
                  <span className={styles.dateChipCount}>{d.count}</span>
                </button>
              ))}
            </div>

            {/* Search and Quick Filter */}
            <div className={styles.filterRow}>
              <div className={styles.searchWrap}>
                <Search size={13} className={styles.searchIcon} />
                <input
                  type="text"
                  className={styles.searchInput}
                  placeholder="Cari aktivitas, nama tamu, kamar, staf..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    style={{ position: 'absolute', right: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)' }}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Activities List (Scrollable Area) */}
            <div className={styles.scrollContent}>
              {loading && activities.length === 0 ? (
                <div className={styles.emptyState}>
                  <RefreshCw size={24} className="erp-spin" color="var(--brand)" />
                  <p style={{ fontSize: 11.5, marginTop: 4 }}>Memuat riwayat aktivitas...</p>
                </div>
              ) : filteredActivities.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>
                    <CheckCircle size={22} />
                  </div>
                  <p style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                    Belum Ada Aktivitas Terdaftar
                  </p>
                  <p style={{ fontSize: 11, maxWidth: 280, color: 'var(--text-sub)' }}>
                    {search 
                      ? 'Tidak ditemukan aktivitas yang cocok dengan kata kunci pencarian.'
                      : 'Tidak ada catatan aktivitas operasional untuk tanggal yang dipilih.'}
                  </p>
                </div>
              ) : (
                filteredActivities.map((item, idx) => {
                  const act = (item.action || '').toUpperCase();
                  const isCheckin = act.includes('CHECK_IN') || act.includes('CHECKIN');
                  const isCheckout = act.includes('CHECK_OUT') || act.includes('CHECKOUT');
                  const isFolio = act.includes('FOLIO') || act.includes('CHARGE') || act.includes('PAYMENT');
                  const isRoom = act.includes('ROOM') || act.includes('MOVE');

                  let cardClass = styles.activityCard;
                  if (isCheckin) cardClass += ` ${styles.activityCardCheckin}`;
                  else if (isCheckout) cardClass += ` ${styles.activityCardCheckout}`;
                  else if (isFolio) cardClass += ` ${styles.activityCardFolio}`;
                  else if (isRoom) cardClass += ` ${styles.activityCardRoom}`;

                  return (
                    <div key={item.id || idx} className={cardClass}>
                      <div className={styles.activityIconWrap}>
                        {isCheckin && <LogIn size={15} color="#10b981" />}
                        {isCheckout && <LogOut size={15} color="#ef4444" />}
                        {isFolio && <CreditCard size={15} color="#f59e0b" />}
                        {isRoom && <Activity size={15} color="#8b5cf6" />}
                        {!isCheckin && !isCheckout && !isFolio && !isRoom && <FileText size={15} color="#3b82f6" />}
                      </div>

                      <div className={styles.activityBody}>
                        <div className={styles.activityTopRow}>
                          <span className={styles.activityTitle}>
                            {item.action_label || item.action}
                          </span>
                          <span className={styles.activityTime}>
                            {formatTime(item.performed_at)}
                          </span>
                        </div>

                        <p className={styles.activityDesc}>
                          {item.details || 'Aktivitas operasional tercatat pada sistem hotel.'}
                        </p>

                        <div className={styles.activityMetaRow}>
                          {item.room_number && item.room_number !== '-' && (
                            <span className={styles.roomBadge}>
                              🚪 Kamar {item.room_number}
                            </span>
                          )}

                          {item.folio_no && (
                            <span className="chip chip-info" style={{ fontSize: 9.5 }}>
                              {item.folio_no}
                            </span>
                          )}

                          {item.performed_by && (
                            <span className="chip" style={{ fontSize: 9.5, gap: 3 }}>
                              <User size={10} /> {item.performed_by}
                            </span>
                          )}

                          {item.is_system && (
                            <span className="chip chip-purple" style={{ fontSize: 9.5 }}>
                              Otomasi Sistem
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* ── STICKY BOTTOM NAV BAR FOOTER (MENAMPILKAN PER HALAMAN PER HARI) ── */}
            <div className={styles.stickyFooter}>
              <div className={styles.footerInfo}>
                <Calendar size={13} color="var(--brand)" />
                <span>
                  {selectedDate ? formatFriendlyDate(selectedDate) : 'Semua Tanggal'} • Total {totalCount} Aksi
                </span>
              </div>

              <div className={styles.pageControls}>
                <button
                  type="button"
                  className={styles.pageBtn}
                  disabled={page <= 1 || loading}
                  onClick={() => handlePageChange(page - 1)}
                  title="Halaman Sebelumnya"
                >
                  <ChevronLeft size={14} />
                  <span>Prev</span>
                </button>

                <span className={styles.pageText}>
                  Hal {page} / {totalPages}
                </span>

                <button
                  type="button"
                  className={styles.pageBtn}
                  disabled={page >= totalPages || loading}
                  onClick={() => handlePageChange(page + 1)}
                  title="Halaman Selanjutnya"
                >
                  <span>Next</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Activity, X, RefreshCw, Search, CheckCircle, Clock,
  BedDouble, User, Shield, LogIn, LogOut, CreditCard,
  History, Sparkles, ChevronLeft, ChevronRight, Calendar, RotateCcw
} from 'lucide-react';
import { api } from '@/lib/api';
import styles from './ActivityFeedDrawer.module.css';

export interface UnifiedActivityItem {
  id: string;
  source: 'hotel' | 'system';
  action: string;
  action_label: string;
  details: string;
  performed_by: string;
  timestamp: string;
  room_number?: string;
  folio_no?: string;
  module_id?: string;
  color?: string;
}

export type DateScope = 'today' | 'h-1' | 'h-2' | 'h-older' | 'all';

export default function ActivityFeedDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'hotel' | 'system'>('all');
  const [dateScope, setDateScope] = useState<DateScope>('today');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [activities, setActivities] = useState<UnifiedActivityItem[]>([]);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Calculate day difference (0 = Hari ini, 1 = H-1 / Kemarin, 2 = H-2, dsb)
  const getDayDiff = (ts: string) => {
    if (!ts) return 999;
    try {
      const d = new Date(ts);
      if (isNaN(d.getTime())) return 999;
      const now = new Date();
      const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const d1 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      return Math.round((d0 - d1) / (24 * 60 * 60 * 1000));
    } catch {
      return 999;
    }
  };

  // Format relative or friendly time
  const formatTime = (ts: string) => {
    if (!ts) return '';
    try {
      const d = new Date(ts);
      if (isNaN(d.getTime())) return ts;
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);

      if (diffMins < 1) return 'Baru saja';
      if (diffMins < 60) return `${diffMins}m lalu`;
      if (diffHours < 24) {
        return `${diffHours}j lalu (${d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })})`;
      }
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return ts;
    }
  };

  // Fetch activities from Stay Audit Logs and System Audit Logs
  const fetchActivities = useCallback(async () => {
    setLoading(true);
    const combined: UnifiedActivityItem[] = [];

    // 1. Fetch Stay Audit Logs (Hotel Operations)
    try {
      const stayRes: any = await api.get('/hotel/stay-audit-logs?limit=150');
      const stayData = Array.isArray(stayRes?.data) ? stayRes.data : Array.isArray(stayRes) ? stayRes : [];
      stayData.forEach((item: any) => {
        const action = (item.action || '').toUpperCase();
        combined.push({
          id: `hotel-${item.id || Math.random()}`,
          source: 'hotel',
          action: action || 'HOTEL_ACTION',
          action_label: item.action_label || item.action || 'Operasional Kamar',
          details: item.details || `Aksi pada kamar ${item.room_number || '-'}`,
          performed_by: item.performed_by || 'Staf Hotel',
          timestamp: item.performed_at || item.created_at || new Date().toISOString(),
          room_number: item.room_number,
          folio_no: item.folio_no,
          color: action.includes('CHECK_IN') ? '#10b981' :
                 action.includes('CHECK_OUT') ? '#ef4444' :
                 action.includes('ROOM') ? '#0284c7' :
                 action.includes('SETTLEMENT') || action.includes('CHARGE') ? '#f59e0b' : '#6366f1'
        });
      });
    } catch (err) {
      // Ignore if hotel module isn't active
    }

    // 2. Fetch System Audit Logs
    try {
      const auditRes: any = await api.get('/audit?limit=100');
      const auditData = Array.isArray(auditRes) ? auditRes : Array.isArray(auditRes?.data) ? auditRes.data : [];
      auditData.forEach((item: any) => {
        const action = (item.action || '').toLowerCase();
        combined.push({
          id: `sys-${item.id || Math.random()}`,
          source: 'system',
          action: item.action || 'SYSTEM',
          action_label: action === 'create' ? 'Tambah Data' :
                        action === 'update' ? 'Perbarui Data' :
                        action === 'delete' ? 'Hapus Data' :
                        action === 'login' ? 'Masuk Sistem' : 'Aktivitas Sistem',
          details: item.action_desc || `${item.action} pada ${item.entity_type || item.module_id || 'sistem'}`,
          performed_by: item.user_email || 'Pengguna',
          timestamp: item.created_at || new Date().toISOString(),
          module_id: item.module_id,
          color: action === 'create' ? '#10b981' :
                 action === 'delete' ? '#ef4444' :
                 action === 'update' ? '#3b82f6' :
                 action === 'login' ? '#8b5cf6' : '#64748b'
        });
      });
    } catch (err) {
      // Ignore if audit log is inaccessible
    }

    // Sort descending by timestamp
    combined.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    setActivities(combined);
    setLoading(false);
  }, []);

  // Fetch when opened or mount
  useEffect(() => {
    if (isOpen) {
      fetchActivities();
    }
  }, [isOpen, fetchActivities]);

  // Initial count load
  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  // Activity counts grouped by date scope
  const countsByDate = useMemo(() => {
    let today = 0;
    let h1 = 0;
    let h2 = 0;
    let hOlder = 0;

    activities.forEach(act => {
      const diff = getDayDiff(act.timestamp);
      if (diff <= 0) today++;
      else if (diff === 1) h1++;
      else if (diff === 2) h2++;
      else hOlder++;
    });

    return {
      today,
      h1,
      h2,
      hOlder,
      allPast: h1 + h2 + hOlder,
      total: activities.length,
    };
  }, [activities]);

  // Filter activities by Category Tab, Date Scope, and Search
  const filteredActivities = useMemo(() => {
    return activities.filter(item => {
      if (activeTab === 'hotel' && item.source !== 'hotel') return false;
      if (activeTab === 'system' && item.source !== 'system') return false;

      const diff = getDayDiff(item.timestamp);
      if (dateScope === 'today' && diff > 0) return false;
      if (dateScope === 'h-1' && diff !== 1) return false;
      if (dateScope === 'h-2' && diff !== 2) return false;
      if (dateScope === 'h-older' && diff <= 0) return false;

      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        item.action_label.toLowerCase().includes(q) ||
        item.details.toLowerCase().includes(q) ||
        item.performed_by.toLowerCase().includes(q) ||
        (item.room_number && item.room_number.toLowerCase().includes(q)) ||
        (item.folio_no && item.folio_no.toLowerCase().includes(q))
      );
    });
  }, [activities, activeTab, dateScope, search]);

  const hotelCount = activities.filter(a => a.source === 'hotel').length;
  const sysCount = activities.filter(a => a.source === 'system').length;

  const handleNavPrevDay = () => {
    if (dateScope === 'today') setDateScope('h-1');
    else if (dateScope === 'h-1') setDateScope('h-2');
    else if (dateScope === 'h-2') setDateScope('h-older');
  };

  const handleNavNextDay = () => {
    if (dateScope === 'h-older') setDateScope('h-2');
    else if (dateScope === 'h-2') setDateScope('h-1');
    else if (dateScope === 'h-1') setDateScope('today');
  };

  return (
    <div className={styles.centerWrap}>
      {/* ── 1. TOPBAR BUTTON (SEMUA AKTIFITAS) ── */}
      <button
        type="button"
        className={`${styles.iconBtn} ${isOpen ? styles.iconBtnActive : ''}`}
        onClick={() => {
          // Selalu mulai awal dari 'today' saat panel dibuka
          if (!isOpen) setDateScope('today');
          setIsOpen(prev => !prev);
        }}
        title="Aktifitas Terbaru (Log & Riwayat)"
        aria-label="Aktifitas Terbaru"
        data-keep-color="true"
        data-header-icon="true"
        style={{ background: 'transparent', border: 'none' }}
      >
        <Activity size={20} strokeWidth={1.9} />
        {countsByDate.today > 0 ? (
          <span className={styles.badge} data-keep-color="true">
            {countsByDate.today > 99 ? '99+' : countsByDate.today}
          </span>
        ) : activities.length > 0 ? (
          <span className={styles.badge} data-keep-color="true" title={`${activities.length} riwayat lampau tersedia`}>
            {activities.length > 99 ? '99+' : activities.length}
          </span>
        ) : null}
      </button>

      {/* ── 2. 40% RIGHT SLIDER DRAWER ── */}
      {isOpen && (
        <>
          <div className={styles.drawerBackdrop} onClick={() => setIsOpen(false)} />
          <div className={styles.drawer} ref={drawerRef}>
            {/* Drawer Header */}
            <div className={styles.drawerHeader}>
              <div className={styles.drawerTitleWrap}>
                <span className={styles.pulseDot} />
                <span className={styles.drawerTitle}>Aktifitas Terbaru</span>
                <span className="chip chip-info" style={{ fontSize: 10, padding: '2px 8px' }}>
                  {dateScope === 'today'
                    ? `${filteredActivities.length} Riwayat Hari Ini (H)`
                    : dateScope === 'h-1'
                    ? `${filteredActivities.length} Riwayat Kemarin (H-1)`
                    : dateScope === 'h-2'
                    ? `${filteredActivities.length} Riwayat H-2`
                    : `${filteredActivities.length} Riwayat Lampau (H<)`}
                </span>
              </div>

              <div className={styles.drawerActions}>
                <button
                  type="button"
                  className={styles.actionIconBtn}
                  onClick={() => fetchActivities()}
                  title="Segarkan data aktifitas"
                >
                  <RefreshCw size={13} className={loading ? 'erp-spin' : ''} />
                </button>

                <button
                  type="button"
                  className={styles.actionIconBtn}
                  onClick={() => setIsOpen(false)}
                  title="Tutup Panel Aktifitas"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className={styles.tabsBar}>
              <button
                type="button"
                className={`${styles.tabBtn} ${activeTab === 'all' ? styles.tabBtnActive : ''}`}
                onClick={() => setActiveTab('all')}
              >
                <span>Semua</span>
                <span className={styles.tabBadge}>{activities.length}</span>
              </button>

              <button
                type="button"
                className={`${styles.tabBtn} ${activeTab === 'hotel' ? styles.tabBtnActive : ''}`}
                onClick={() => setActiveTab('hotel')}
              >
                <BedDouble size={12} />
                <span>Operasional Hotel</span>
                <span className={styles.tabBadge}>{hotelCount}</span>
              </button>

              <button
                type="button"
                className={`${styles.tabBtn} ${activeTab === 'system' ? styles.tabBtnActive : ''}`}
                onClick={() => setActiveTab('system')}
              >
                <Shield size={12} />
                <span>Sistem & User</span>
                <span className={styles.tabBadge}>{sysCount}</span>
              </button>
            </div>

            {/* ── 2b. DATE NAVIGATION BAR (Hari Ini vs Log H<) ── */}
            <div className={styles.dateNavBar}>
              <div className={styles.dateNavLeft}>
                <button
                  type="button"
                  className={styles.dateNavBtn}
                  onClick={handleNavPrevDay}
                  disabled={dateScope === 'h-older'}
                  title="Navigasi ke riwayat hari sebelumnya (H<)"
                >
                  <ChevronLeft size={13} />
                  <span>H&lt; Sebelumnya</span>
                </button>
              </div>

              <div className={styles.dateNavCenter}>
                <Calendar size={13} className={styles.calendarIcon} />
                <span className={styles.dateScopeText}>
                  {dateScope === 'today' && 'Hari Ini (H)'}
                  {dateScope === 'h-1' && 'Kemarin (H-1)'}
                  {dateScope === 'h-2' && '2 Hari Lalu (H-2)'}
                  {dateScope === 'h-older' && 'Semua Riwayat Lampau (H<)'}
                  {dateScope === 'all' && 'Semua Log Riwayat'}
                </span>
                <span
                  className={`${styles.scopeTag} ${
                    dateScope === 'today' ? styles.scopeTagToday : styles.scopeTagPast
                  }`}
                >
                  {dateScope === 'today' ? 'H' : dateScope === 'h-1' ? 'H-1' : dateScope === 'h-2' ? 'H-2' : 'H<'}
                </span>
              </div>

              <div className={styles.dateNavRight}>
                <button
                  type="button"
                  className={styles.dateNavBtn}
                  onClick={handleNavNextDay}
                  disabled={dateScope === 'today'}
                  title="Navigasi ke hari setelahnya (H+)"
                >
                  <span>Selanjutnya H+</span>
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>

            {/* ── 2c. QUICK DATE SELECTOR CHIPS ── */}
            <div className={styles.dateChipRow}>
              <button
                type="button"
                className={`${styles.dateChip} ${dateScope === 'today' ? styles.dateChipActive : ''}`}
                onClick={() => setDateScope('today')}
              >
                <span>📍 Hari Ini (H)</span>
                <span className={styles.dateChipBadge}>{countsByDate.today}</span>
              </button>

              <button
                type="button"
                className={`${styles.dateChip} ${dateScope === 'h-1' ? styles.dateChipActive : ''}`}
                onClick={() => setDateScope('h-1')}
              >
                <span>Kemarin (H-1)</span>
                <span className={styles.dateChipBadge}>{countsByDate.h1}</span>
              </button>

              <button
                type="button"
                className={`${styles.dateChip} ${dateScope === 'h-2' ? styles.dateChipActive : ''}`}
                onClick={() => setDateScope('h-2')}
              >
                <span>H-2</span>
                <span className={styles.dateChipBadge}>{countsByDate.h2}</span>
              </button>

              <button
                type="button"
                className={`${styles.dateChip} ${dateScope === 'h-older' ? styles.dateChipActive : ''}`}
                onClick={() => setDateScope('h-older')}
              >
                <span>Semua Log H&lt;</span>
                <span className={styles.dateChipBadge}>{countsByDate.allPast}</span>
              </button>
            </div>

            {/* Search Input Bar */}
            <div className={styles.filterStrip}>
              <div className={styles.searchInputWrap}>
                <Search size={13} className={styles.searchIcon} />
                <input
                  type="text"
                  className={styles.searchInput}
                  placeholder="Cari aktivitas, kamar, staf, atau catatan..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    style={{ position: 'absolute', right: 8, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)' }}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Timeline Activities Feed List (Scrollable Area) */}
            <div className={styles.scrollContent}>
              {loading && activities.length === 0 ? (
                <div className={styles.emptyState}>
                  <RefreshCw size={22} className="erp-spin" color="var(--brand)" />
                  <p style={{ fontSize: 11.5 }}>Memuat riwayat aktifitas...</p>
                </div>
              ) : filteredActivities.length === 0 ? (
                <div className={styles.emptyState}>
                  <CheckCircle size={26} color="#10b981" />
                  <p style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)', margin: 0 }}>
                    {dateScope === 'today' ? 'Belum Ada Log Aktifitas Hari Ini (H)' : 'Tidak Ada Aktifitas'}
                  </p>
                  <p style={{ fontSize: 11.5, color: 'var(--text-sub)', margin: 0, maxWidth: 300, textAlign: 'center' }}>
                    {search
                      ? 'Tidak ada hasil yang sesuai dengan kata kunci pencarian.'
                      : dateScope === 'today'
                      ? `Belum ada operasional kamar atau aktivitas sistem yang tercatat pada hari ini (${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}).`
                      : 'Belum ada log aktivitas untuk periode tanggal yang dipilih.'}
                  </p>

                  {/* Quick Action to Navigate to Past Logs if Today has 0 */}
                  {dateScope === 'today' && countsByDate.allPast > 0 && (
                    <button
                      type="button"
                      className={styles.emptyActionBtn}
                      onClick={() => setDateScope('h-1')}
                    >
                      <span>Navigasi Selanjutnya: Tampilkan Log H&lt; ({countsByDate.allPast} Riwayat)</span>
                      <ChevronRight size={14} />
                    </button>
                  )}
                </div>
              ) : (
                <div className={styles.timelineWrapper}>
                  {/* Vertical Spine Line */}
                  <div className={styles.timelineSpine} />

                  {/* Timeline Items */}
                  {filteredActivities.map((act) => {
                    const itemColor = act.color || '#3b82f6';

                    return (
                      <div key={act.id} className={styles.timelineItem}>
                        {/* Circular Node on Timeline */}
                        <div
                          className={styles.timelineNode}
                          style={{
                            borderColor: itemColor,
                            background: 'var(--bg-surface, #ffffff)'
                          }}
                        >
                          <div
                            className={styles.timelineNodeDot}
                            style={{ background: itemColor }}
                          />
                        </div>

                        {/* Content Card along Timeline */}
                        <div className={styles.timelineCard}>
                          <div className={styles.timelineTopRow}>
                            <span className={styles.timelineTitle} style={{ color: itemColor }}>
                              {act.action_label}
                            </span>
                            <span className={styles.timelineTime}>
                              {formatTime(act.timestamp)}
                            </span>
                          </div>

                          <p className={styles.timelineDesc}>
                            {act.details}
                          </p>

                          <div className={styles.timelineMetaRow}>
                            <span className={styles.metaChip}>
                              <User size={10} /> {act.performed_by}
                            </span>

                            {act.room_number && (
                              <span className={styles.metaChip} style={{ fontWeight: 600, color: 'var(--brand)' }}>
                                🚪 Kamar {act.room_number}
                              </span>
                            )}

                            {act.folio_no && (
                              <span className={styles.metaChip}>
                                📄 Folio {act.folio_no}
                              </span>
                            )}

                            {act.module_id && (
                              <span className={styles.metaChip} style={{ textTransform: 'uppercase', fontSize: 9 }}>
                                {act.module_id}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* ── 2d. IN-TIMELINE NEXT NAVIGATION CARD ── */}
                  {dateScope === 'today' && (
                    <div className={styles.nextDayNavBox}>
                      <div className={styles.nextDayNavInfo}>
                        <span className={styles.nextDayNavTitle}>Selesai Menampilkan Log Hari Ini (H)</span>
                        <span className={styles.nextDayNavDesc}>
                          Tersedia {countsByDate.allPast} riwayat log pada hari-hari sebelumnya (H&lt;).
                        </span>
                      </div>
                      <button
                        type="button"
                        className={styles.nextDayNavBtn}
                        onClick={() => setDateScope('h-1')}
                      >
                        <span>Navigasi Selanjutnya: Log H-1 (Kemarin)</span>
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  )}

                  {dateScope === 'h-1' && (
                    <div className={styles.nextDayNavBox}>
                      <div className={styles.nextDayNavInfo}>
                        <span className={styles.nextDayNavTitle}>Selesai Menampilkan Log Kemarin (H-1)</span>
                      </div>
                      <div className={styles.navBtnRow}>
                        <button
                          type="button"
                          className={styles.prevDayNavBtn}
                          onClick={() => setDateScope('today')}
                        >
                          <ChevronLeft size={13} />
                          <span>Kembali ke Hari Ini (H)</span>
                        </button>
                        <button
                          type="button"
                          className={styles.nextDayNavBtn}
                          onClick={() => setDateScope('h-2')}
                        >
                          <span>Navigasi Selanjutnya: Log H-2</span>
                          <ChevronRight size={13} />
                        </button>
                      </div>
                    </div>
                  )}

                  {dateScope === 'h-2' && (
                    <div className={styles.nextDayNavBox}>
                      <div className={styles.nextDayNavInfo}>
                        <span className={styles.nextDayNavTitle}>Selesai Menampilkan Log H-2</span>
                      </div>
                      <div className={styles.navBtnRow}>
                        <button
                          type="button"
                          className={styles.prevDayNavBtn}
                          onClick={() => setDateScope('h-1')}
                        >
                          <ChevronLeft size={13} />
                          <span>Kembali ke H-1</span>
                        </button>
                        <button
                          type="button"
                          className={styles.nextDayNavBtn}
                          onClick={() => setDateScope('h-older')}
                        >
                          <span>Navigasi Selanjutnya: Semua Log H&lt;</span>
                          <ChevronRight size={13} />
                        </button>
                      </div>
                    </div>
                  )}

                  {dateScope === 'h-older' && (
                    <div className={styles.nextDayNavBox}>
                      <div className={styles.nextDayNavInfo}>
                        <span className={styles.nextDayNavTitle}>Menampilkan Semua Riwayat Lampau (H&lt;)</span>
                      </div>
                      <button
                        type="button"
                        className={styles.prevDayNavBtn}
                        onClick={() => setDateScope('today')}
                      >
                        <RotateCcw size={13} />
                        <span>Kembali ke Log Hari Ini (H)</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── 3. STICKY BOTTOM NAVIGATION ── */}
            <div className={styles.stickyBottomNav}>
              <div className={styles.bottomNavLinks}>
                <Link
                  href="/hotel/stay-view"
                  className={styles.bottomNavLink}
                  onClick={() => setIsOpen(false)}
                >
                  <BedDouble size={12} />
                  <span>Stay View</span>
                </Link>

                <Link
                  href="/hotel/check-in"
                  className={styles.bottomNavLink}
                  onClick={() => setIsOpen(false)}
                >
                  <Clock size={12} />
                  <span>Check-In</span>
                </Link>

                <Link
                  href="/hotel/housekeeping/rooms"
                  className={styles.bottomNavLink}
                  onClick={() => setIsOpen(false)}
                >
                  <Sparkles size={12} />
                  <span>Housekeeping</span>
                </Link>
              </div>

              <span className={styles.bottomNavStatus}>
                {dateScope === 'today' ? '⚡ Realtime Hari Ini' : '📚 Riwayat H<'}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

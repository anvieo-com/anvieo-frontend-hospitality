'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Activity, RefreshCw, Search, CheckCircle, Clock,
  BedDouble, Shield, ChevronLeft, ChevronRight, X,
  ChevronDown, ChevronUp, AlertCircle, Calendar,
  User, CheckSquare, Layers, FileText
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePermission } from '@/components/PermissionProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import styles from './audit.module.css';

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
  entity_type?: string;
  entity_id?: string;
  before_state?: any;
  after_state?: any;
  changed_fields?: string[];
  ip_address?: string;
}

export type DateScope = 'today' | 'h-1' | 'h-2' | 'h-older' | 'all';

export default function AuditLogsPage() {
  const { hasPermission, isAdmin } = usePermission();
  const canRead = isAdmin || hasPermission('settings_audit', 'read');

  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<UnifiedActivityItem[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'hotel' | 'system'>('all');
  const [dateScope, setDateScope] = useState<DateScope>('today');
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Auto-refresh state (every 30s)
  const [autoRefresh, setAutoRefresh] = useState(false);

  // Calculate day difference (0 = Hari ini, 1 = Kemarin / H-1, 2 = H-2, dsb)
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

  // Format relative time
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
      if (diffHours < 24) return `${diffHours}j lalu`;
      return `${Math.floor(diffHours / 24)}h lalu`;
    } catch {
      return '';
    }
  };

  // Fetch activities from Stay Audit Logs and System Audit Logs
  const fetchActivities = useCallback(async () => {
    setLoading(true);
    const combined: UnifiedActivityItem[] = [];

    // 1. Fetch Stay Audit Logs (Operasional Hotel)
    try {
      const stayRes: any = await api.get('/hotel/stay-audit-logs?limit=200');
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
    } catch {
      // Hotel module optional
    }

    // 2. Fetch System Audit Logs
    try {
      const auditRes: any = await api.get('/audit?limit=200');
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
          entity_type: item.entity_type,
          entity_id: item.entity_id ? String(item.entity_id) : undefined,
          before_state: item.before_state,
          after_state: item.after_state,
          changed_fields: item.changed_fields,
          ip_address: item.ip_address,
          color: action === 'create' ? '#10b981' :
                 action === 'delete' ? '#ef4444' :
                 action === 'update' ? '#3b82f6' :
                 action === 'login' ? '#8b5cf6' : '#64748b'
        });
      });
    } catch {
      // Audit log optional
    }

    // Sort descending by timestamp
    combined.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    setActivities(combined);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  // Auto-refresh interval
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchActivities();
    }, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchActivities]);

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

  const hotelCount = activities.filter(a => a.source === 'hotel').length;
  const sysCount = activities.filter(a => a.source === 'system').length;

  // Filter activities
  const filteredActivities = useMemo(() => {
    return activities.filter(item => {
      // Category Tab filter
      if (activeTab === 'hotel' && item.source !== 'hotel') return false;
      if (activeTab === 'system' && item.source !== 'system') return false;

      // Date Scope filter
      const diff = getDayDiff(item.timestamp);
      if (dateScope === 'today' && diff > 0) return false;
      if (dateScope === 'h-1' && diff !== 1) return false;
      if (dateScope === 'h-2' && diff !== 2) return false;
      if (dateScope === 'h-older' && diff <= 0) return false;

      // Action Filter
      if (actionFilter !== 'all') {
        const actLower = (item.action || '').toLowerCase();
        if (!actLower.includes(actionFilter.toLowerCase())) return false;
      }

      // Search keyword filter
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        item.action_label.toLowerCase().includes(q) ||
        item.action.toLowerCase().includes(q) ||
        item.details.toLowerCase().includes(q) ||
        item.performed_by.toLowerCase().includes(q) ||
        (item.room_number && item.room_number.toLowerCase().includes(q)) ||
        (item.folio_no && item.folio_no.toLowerCase().includes(q)) ||
        (item.entity_type && item.entity_type.toLowerCase().includes(q))
      );
    });
  }, [activities, activeTab, dateScope, actionFilter, search]);

  // Reset page on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, dateScope, actionFilter, search]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredActivities.length / pageSize));
  const paginatedActivities = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredActivities.slice(start, start + pageSize);
  }, [filteredActivities, currentPage, pageSize]);

  return (
    <div className={styles.container}>
      <LoadingOverlay loading={loading && activities.length === 0} text="Memuat riwayat aktifitas..." />

      {/* ── 1. STICKY HEADER ── */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.headerIcon}>
            <Activity size={18} />
          </div>
          <div>
            <h1>Aktifitas Terbaru</h1>
            <p>Rekam jejak real-time aktivitas operasional hotel, audit sistem, dan transaksi pengguna</p>
          </div>
        </div>

        {/* KPI Metrics */}
        <div className={styles.kpiRow}>
          <div className={styles.kpiCard}>
            <span className={styles.kpiVal}>{activities.length}</span>
            <span className={styles.kpiLbl}>Total Log</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiVal} style={{ color: '#0284c7' }}>{countsByDate.today}</span>
            <span className={styles.kpiLbl}>Hari Ini</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiVal} style={{ color: '#059669' }}>{hotelCount}</span>
            <span className={styles.kpiLbl}>Hotel</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiVal} style={{ color: '#4f46e5' }}>{sysCount}</span>
            <span className={styles.kpiLbl}>Sistem</span>
          </div>
        </div>

        {/* Actions */}
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => setAutoRefresh(v => !v)}
            title={autoRefresh ? 'Matikan Auto-Refresh 30s' : 'Aktifkan Auto-Refresh setiap 30 detik'}
            style={{ fontSize: 11.5 }}
          >
            <Clock size={13} color={autoRefresh ? '#10b981' : undefined} />
            <span>{autoRefresh ? 'Live (30s)' : 'Auto-Refresh'}</span>
          </button>

          <button
            type="button"
            className={styles.btnPrimary}
            onClick={fetchActivities}
            title="Segarkan riwayat sekarang"
          >
            <RefreshCw size={13} className={loading ? 'erp-spin' : ''} />
            <span>Segarkan</span>
          </button>
        </div>
      </header>

      {/* ── 2. CONTROLS & FILTER BAR ── */}
      <div className={styles.controlsBar}>
        {/* Category Tabs */}
        <div className={styles.tabGroup}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'all' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('all')}
          >
            <Layers size={13} />
            <span>Semua</span>
            <span className={styles.tabBadge}>{activities.length}</span>
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'hotel' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('hotel')}
          >
            <BedDouble size={13} />
            <span>Operasional Hotel</span>
            <span className={styles.tabBadge}>{hotelCount}</span>
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'system' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('system')}
          >
            <Shield size={13} />
            <span>Sistem &amp; User</span>
            <span className={styles.tabBadge}>{sysCount}</span>
          </button>
        </div>

        {/* Date Scope Quick Chips */}
        <div className={styles.dateScopeRow}>
          <button
            type="button"
            className={`${styles.dateChip} ${dateScope === 'today' ? styles.dateChipActive : ''}`}
            onClick={() => setDateScope('today')}
          >
            <span>📍 Hari Ini (H)</span>
            <span className={styles.dateChipCount}>{countsByDate.today}</span>
          </button>

          <button
            type="button"
            className={`${styles.dateChip} ${dateScope === 'h-1' ? styles.dateChipActive : ''}`}
            onClick={() => setDateScope('h-1')}
          >
            <span>📅 Kemarin (H-1)</span>
            <span className={styles.dateChipCount}>{countsByDate.h1}</span>
          </button>

          <button
            type="button"
            className={`${styles.dateChip} ${dateScope === 'h-2' ? styles.dateChipActive : ''}`}
            onClick={() => setDateScope('h-2')}
          >
            <span>⏳ H-2</span>
            <span className={styles.dateChipCount}>{countsByDate.h2}</span>
          </button>

          <button
            type="button"
            className={`${styles.dateChip} ${dateScope === 'h-older' ? styles.dateChipActive : ''}`}
            onClick={() => setDateScope('h-older')}
          >
            <span>🗄️ Lampau (H&lt;)</span>
            <span className={styles.dateChipCount}>{countsByDate.allPast}</span>
          </button>

          <button
            type="button"
            className={`${styles.dateChip} ${dateScope === 'all' ? styles.dateChipActive : ''}`}
            onClick={() => setDateScope('all')}
          >
            <span>🌐 Semua Tanggal</span>
          </button>
        </div>

        {/* Search Input Box */}
        <div className={styles.searchBox}>
          <Search size={14} color="var(--text-faint)" />
          <input
            placeholder="Cari aktivitas, kamar, staf, email, atau catatan..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', color: 'var(--text-faint)' }}
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* ── 3. SCROLLABLE TABLE AREA ── */}
      <div className={styles.tableContainer}>
        <div className={styles.tableCard}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th style={{ width: 170 }}>Waktu &amp; Tanggal</th>
                <th style={{ width: 110 }}>Kategori</th>
                <th>Aksi &amp; Rincian Aktivitas</th>
                <th style={{ width: 180 }}>Pelaku (User)</th>
                <th style={{ width: 50, textAlign: 'center' }}>Detail</th>
              </tr>
            </thead>
            <tbody>
              {filteredActivities.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className={styles.emptyState}>
                      <CheckCircle size={32} color="#10b981" />
                      <p style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)', margin: 0 }}>
                        {dateScope === 'today' ? 'Belum Ada Log Aktifitas Hari Ini (H)' : 'Tidak Ada Aktifitas Ditemukan'}
                      </p>
                      <p style={{ fontSize: 11.5, color: 'var(--text-sub)', margin: 0, maxWidth: 360 }}>
                        {search
                          ? 'Tidak ada riwayat aktivitas yang sesuai dengan kata kunci pencarian.'
                          : 'Belum ada catatan aktivitas pada rentang waktu atau filter yang dipilih.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedActivities.map(act => {
                  const isExpanded = expandedId === act.id;
                  const dateObj = new Date(act.timestamp);
                  const formattedDate = !isNaN(dateObj.getTime())
                    ? dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                    : '-';
                  const formattedClock = !isNaN(dateObj.getTime())
                    ? dateObj.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                    : '';
                  const relativeStr = formatTime(act.timestamp);

                  return (
                    <React.Fragment key={act.id}>
                      <tr
                        className={`${styles.tableRow} ${isExpanded ? styles.tableRowExpanded : ''}`}
                        onClick={() => setExpandedId(isExpanded ? null : act.id)}
                      >
                        {/* Waktu */}
                        <td>
                          <div className={styles.timeWrap}>
                            <div className={styles.timeMain}>
                              <Clock size={11} color="var(--text-sub)" />
                              <span>{formattedClock}</span>
                            </div>
                            <div className={styles.timeRelative}>
                              {formattedDate} &bull; {relativeStr}
                            </div>
                          </div>
                        </td>

                        {/* Kategori / Sumber */}
                        <td>
                          {act.source === 'hotel' ? (
                            <span className={styles.sourceBadgeHotel}>
                              <BedDouble size={10} />
                              <span>HOTEL</span>
                            </span>
                          ) : (
                            <span className={styles.sourceBadgeSystem}>
                              <Shield size={10} />
                              <span>SISTEM</span>
                            </span>
                          )}
                        </td>

                        {/* Aksi & Deskripsi */}
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span
                                className={styles.actionBadge}
                                style={{
                                  background: `${act.color || '#6366f1'}15`,
                                  color: act.color || '#6366f1',
                                  border: `1px solid ${act.color || '#6366f1'}30`
                                }}
                              >
                                {act.action_label || act.action}
                              </span>

                              {act.room_number && (
                                <span className={styles.roomChip}>
                                  Kamar {act.room_number}
                                </span>
                              )}

                              {act.folio_no && (
                                <span className={styles.folioChip}>
                                  #{act.folio_no}
                                </span>
                              )}

                              {act.module_id && (
                                <span
                                  className="chip"
                                  style={{ fontSize: 9.5, textTransform: 'uppercase', padding: '1px 5px' }}
                                >
                                  {act.module_id}
                                </span>
                              )}
                            </div>

                            <div style={{ fontSize: 12, color: 'var(--text-main)', lineHeight: 1.4 }}>
                              {act.details}
                            </div>
                          </div>
                        </td>

                        {/* Pelaku */}
                        <td>
                          <div className={styles.userWrap}>
                            <div className={styles.userAvatar}>
                              {act.performed_by ? act.performed_by.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <span className={styles.userName} title={act.performed_by}>
                              {act.performed_by}
                            </span>
                          </div>
                        </td>

                        {/* Expand Chevron */}
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ padding: 4, height: 26, width: 26, border: 'none', background: 'transparent' }}
                            title={isExpanded ? 'Sembunyikan detail teknis' : 'Lihat detail teknis'}
                          >
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>
                        </td>
                      </tr>

                      {/* Expanded Technical Details */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={5} style={{ padding: 0 }}>
                            <div className={styles.expandedBox}>
                              {act.source === 'system' && (act.before_state || act.after_state) ? (
                                <div className={styles.diffGrid}>
                                  <div className={styles.diffCol}>
                                    <div className={styles.diffTitle} style={{ color: 'var(--text-sub)' }}>
                                      <AlertCircle size={12} />
                                      <span>DATA SEBELUMNYA</span>
                                    </div>
                                    <pre className={styles.diffPre}>
                                      {act.before_state ? JSON.stringify(act.before_state, null, 2) : '— Tidak ada data sebelum —'}
                                    </pre>
                                  </div>

                                  <div className={styles.diffCol}>
                                    <div className={styles.diffTitle} style={{ color: 'var(--brand)' }}>
                                      <CheckCircle size={12} />
                                      <span>DATA SESUDAH</span>
                                    </div>
                                    <pre className={styles.diffPre}>
                                      {act.after_state ? JSON.stringify(act.after_state, null, 2) : '— Tidak ada data sesudah —'}
                                    </pre>
                                  </div>
                                </div>
                              ) : (
                                <div style={{ fontSize: 12, color: 'var(--text-sub)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                  <div><strong>Deskripsi Aktivitas:</strong> {act.details}</div>
                                  <div><strong>Aksi / Kode:</strong> <code>{act.action}</code></div>
                                  {act.room_number && <div><strong>Nomor Kamar:</strong> {act.room_number}</div>}
                                  {act.folio_no && <div><strong>Nomor Folio:</strong> {act.folio_no}</div>}
                                  <div><strong>Waktu Tercatat:</strong> {new Date(act.timestamp).toLocaleString('id-ID')}</div>
                                </div>
                              )}

                              <div className={styles.diffMeta}>
                                {act.entity_type && <span><strong>Tipe Entitas:</strong> {act.entity_type}</span>}
                                {act.entity_id && <span><strong>Entity ID:</strong> {act.entity_id}</span>}
                                {act.ip_address && <span><strong>IP Address:</strong> {act.ip_address}</span>}
                                {act.changed_fields && act.changed_fields.length > 0 && (
                                  <span><strong>Kolom Berubah:</strong> {act.changed_fields.join(', ')}</span>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 4. STICKY PAGINATION BAR ── */}
      <footer className={styles.paginationBar}>
        <div>
          Menampilkan <strong>{filteredActivities.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}</strong> &ndash; <strong>{Math.min(currentPage * pageSize, filteredActivities.length)}</strong> dari <strong>{filteredActivities.length}</strong> aktivitas
        </div>

        <div className={styles.pageControls}>
          <span style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>
            Halaman {currentPage} dari {totalPages}
          </span>

          <select
            className="erp-select"
            style={{ height: 26, fontSize: 11, padding: '0 6px', width: 85 }}
            value={pageSize}
            onChange={e => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
          >
            <option value={15}>15 baris</option>
            <option value={25}>25 baris</option>
            <option value={50}>50 baris</option>
            <option value={100}>100 baris</option>
          </select>

          <button
            type="button"
            className={styles.pageBtn}
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
          >
            <ChevronLeft size={12} />
            <span>Prev</span>
          </button>

          <button
            type="button"
            className={styles.pageBtn}
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
          >
            <span>Next</span>
            <ChevronRight size={12} />
          </button>
        </div>
      </footer>
    </div>
  );
}

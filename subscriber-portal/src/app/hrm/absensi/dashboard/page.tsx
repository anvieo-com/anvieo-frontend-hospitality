'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactDOM from 'react-dom';
import {
  Users, UserCheck, UserX, Clock, ShieldAlert, TrendingUp,
  RefreshCw, Loader2, AlertTriangle,
  PieChart, Activity, Building2, Eye, Smartphone, MapPin,
  Camera, ChevronLeft, ChevronRight, Calendar, Check
} from 'lucide-react';
import { api } from '@/lib/api';
import { fmt } from '@/lib/styles';
import LoadingOverlay from '@/components/LoadingOverlay';
import styles from './dashboard.module.css';

interface DashboardData {
  today: {
    total_employees: number;
    checked_in: number;
    checked_out: number;
    late: number;
    absent: number;
    present: number;
    fake_gps: number;
    outside_radius: number;
    attendance_rate: number;
  };
  monthly: {
    total_records: number;
    checked_in: number;
    late: number;
    attendance_rate: number;
  };
  weekly_trend: {
    date: string;
    day_name: string;
    total: number;
    checked_in: number;
    late: number;
    absent: number;
    not_activated: number;
  }[];
  branch_comparison: {
    id: string;
    name: string;
    code: string;
    jenis_bisnis: string;
    total_employees: number;
    checked_in: number;
    late: number;
    absent: number;
    attendance_rate: number;
  }[];
  top_late_employees: {
    employee_id: string;
    name: string;
    nik: string;
    late_count: number;
    total_late_minutes: number;
  }[];
}

interface Branch {
  id: string;
  name: string;
  code: string;
  jenis_bisnis?: string;
}

interface FraudEmployee {
  employee_id: string;
  name: string;
  nik: string;
  work: string;
  foto?: string;
  organisasi?: string;
  wilayah?: string;
  cabang?: string;
  gudang?: string;
  location_full?: string;
  yearly_count?: number;
  monthly_count?: number;
  yearly_days?: number;
  monthly_days?: number;
  last_date?: string;
  last_end_date?: string;
  photo_fraud?: number;
  fake_gps?: number;
  outside_radius?: number;
  total_fraud?: number;
  total_records?: number;
  late_count?: number;
  total_late_minutes?: number;
  avg_late_minutes?: number;
  absent_days?: number;
  quotas?: { leave_type: string; total_days: number; used_days: number; carry_forward_days: number; remaining_days: number }[];
}

interface FraudAnalytics {
  period: { year: number; month: number };
  available_years: number[];
  totals: {
    photo_fraud_yearly: number;
    photo_fraud_monthly: number;
    fake_gps_yearly: number;
    fake_gps_monthly: number;
    combined_fraud: number;
    inactive_app: number;
    no_attendance_today: number;
    total_latecomers: number;
    total_ijin_yearly: number;
    total_ijin_monthly: number;
    total_cuti_yearly: number;
    total_cuti_monthly: number;
    total_cuti_quota_unused: number;
    total_employees: number;
  };
  photo_fraud_ranking: FraudEmployee[];
  fake_gps_ranking: FraudEmployee[];
  combined_fraud_ranking: FraudEmployee[];
  inactive_app_users: FraudEmployee[];
  no_attendance_today: FraudEmployee[];
  ijin_list: FraudEmployee[];
  cuti_list: FraudEmployee[];
  cuti_quota_unused: FraudEmployee[];
  latecomers: {
    items: FraudEmployee[];
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

interface Select2Option {
  value: string | number;
  label: string;
}

const Select2: React.FC<{
  value: string;
  onChange: (value: string) => void;
  options: Select2Option[];
  placeholder?: string;
  style?: React.CSSProperties;
}> = ({ value, onChange, options, placeholder = 'Semua...', style }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const triggerRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });

  const selectedOption = options.find(opt => String(opt.value) === String(value));

  const updateCoords = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setCoords({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX, width: rect.width });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updateCoords();
      window.addEventListener('scroll', updateCoords, true);
      window.addEventListener('resize', updateCoords, true);
    }
    return () => {
      window.removeEventListener('scroll', updateCoords, true);
      window.removeEventListener('resize', updateCoords, true);
    };
  }, [isOpen]);

  const filtered = options.filter(opt =>
    opt.label.toLowerCase().includes(search.toLowerCase()) ||
    String(opt.value).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <div
        ref={triggerRef}
        onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
        style={{
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          minHeight: '34px', backgroundColor: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: '6px', padding: '5px 10px', fontSize: '12px', color: selectedOption ? 'var(--text-main)' : 'var(--text-faint)',
          position: 'relative', userSelect: 'none', minWidth: '200px', ...style,
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span style={{ fontSize: '8px', color: 'var(--text-faint)', marginLeft: 4 }}>▼</span>
      </div>

      {isOpen && typeof document !== 'undefined' && ReactDOM.createPortal(
        <>
          <div onClick={() => setIsOpen(false)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, background: 'transparent' }} />
          <div style={{
            position: 'absolute', top: `${coords.top + 4}px`, left: `${coords.left}px`, width: `${coords.width}px`,
            backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px',
            boxShadow: 'var(--shadow-md)', zIndex: 100000,
            display: 'flex', flexDirection: 'column', maxHeight: '240px', overflow: 'hidden'
          }}>
            <div style={{ padding: '6px', borderBottom: '1px solid var(--border)' }} onClick={e => e.stopPropagation()}>
              <input type="text" autoFocus placeholder="Cari cabang..." value={search} onChange={e => setSearch(e.target.value)}
                style={{ width: '100%', padding: '5px 8px', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '12px', outline: 'none', color: 'var(--text-main)', boxSizing: 'border-box', background: 'var(--surface-hover)' }}
              />
            </div>
            <div style={{ overflowY: 'auto', flex: 1 }}>
              <div
                onClick={() => { onChange(''); setIsOpen(false); setSearch(''); }}
                style={{
                  padding: '6px 10px', fontSize: '12px', cursor: 'pointer', color: !value ? 'var(--brand)' : 'var(--text-sub)',
                  backgroundColor: !value ? 'var(--brand-light)' : 'transparent', fontWeight: !value ? 600 : 400,
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--surface-hover)'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = !value ? 'var(--brand-light)' : 'transparent'}
              >
                {placeholder}
              </div>
              {filtered.map((opt, idx) => (
                <div key={`${opt.value}-${idx}`}
                  onClick={() => { onChange(String(opt.value)); setIsOpen(false); setSearch(''); }}
                  style={{
                    padding: '6px 10px', fontSize: '12px', cursor: 'pointer',
                    color: String(opt.value) === String(value) ? 'var(--brand)' : 'var(--text-main)',
                    backgroundColor: String(opt.value) === String(value) ? 'var(--brand-light)' : 'transparent',
                    fontWeight: String(opt.value) === String(value) ? 600 : 400,
                  }}
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--surface-hover)'}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = String(opt.value) === String(value) ? 'var(--brand-light)' : 'transparent'}
                >
                  {opt.label}
                </div>
              ))}
              {filtered.length === 0 && (
                <div style={{ padding: '10px', textAlign: 'center', fontSize: '11px', color: 'var(--text-faint)' }}>Tidak ada data</div>
              )}
            </div>
          </div>
        </>,
        document.body
      )}
    </>
  );
};

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

const PAGE_SIZE = 15;

function GridTable({ title, subtitle, icon, color, data, badgeKey, badgeLabel, badgeColor, monthlyBadgeKey, monthlyBadgeColor, emptyMessage, extraInfo, pagination }: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  color: string;
  data: FraudEmployee[];
  badgeKey: string;
  badgeLabel: string;
  badgeColor: string;
  monthlyBadgeKey?: string;
  monthlyBadgeColor?: string;
  emptyMessage: string;
  extraInfo?: (emp: FraudEmployee) => string;
  pagination?: { page: number; totalPages: number; onPageChange: (p: number) => void };
}) {
  const [localPage, setLocalPage] = useState(1);
  const isPaginated = !!pagination;
  const currentPage = isPaginated ? pagination.page : localPage;
  const totalPages = isPaginated ? pagination.totalPages : Math.max(1, Math.ceil(data.length / PAGE_SIZE));
  const pagedData = isPaginated ? data : data.slice((localPage - 1) * PAGE_SIZE, localPage * PAGE_SIZE);

  return (
    <div style={{
      background: 'var(--surface)', borderRadius: 10, border: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
      boxShadow: 'var(--shadow-sm)'
    }}>
      {/* Header */}
      <div style={{
        padding: '10px 14px', borderBottom: '1px solid var(--border)',
        background: `${color}06`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color }}>{icon}</span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>{title}</div>
            <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{subtitle}</div>
          </div>
        </div>
        {data.length > 0 && (
          <span style={{
            background: 'var(--surface-hover)', color: badgeColor, fontSize: 10, fontWeight: 700,
            padding: '2px 8px', borderRadius: 10
          }}>{data.length}</span>
        )}
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', maxHeight: 420 }}>
        {pagedData.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)', fontSize: 12 }}>{emptyMessage}</div>
        ) : (
          pagedData.map((emp, i) => (
            <div key={emp.employee_id} style={{
              padding: '8px 14px', borderBottom: '1px solid var(--border)',
              display: 'flex', alignItems: 'flex-start', gap: 10,
              background: i % 2 === 0 ? 'transparent' : 'var(--surface-hover)',
              transition: 'background 0.1s'
            }}>
              {/* Rank */}
              <span style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                width: 20, height: 20, borderRadius: '50%', fontSize: 9, fontWeight: 700, flexShrink: 0, marginTop: 2,
                background: (currentPage - 1) * (isPaginated ? 15 : PAGE_SIZE) + i < 3 ? 'var(--danger-light)' : 'var(--surface-hover)',
                color: (currentPage - 1) * (isPaginated ? 15 : PAGE_SIZE) + i < 3 ? 'var(--danger)' : 'var(--text-faint)'
              }}>{(currentPage - 1) * (isPaginated ? 15 : PAGE_SIZE) + i + 1}</span>

              {/* Avatar */}
              <div style={{
                width: 32, height: 32, borderRadius: '50%', overflow: 'hidden',
                background: 'var(--border)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                {emp.foto ? <img src={emp.foto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Users size={14} color="var(--text-faint)" />}
              </div>

              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{emp.name}</span>
                  {monthlyBadgeKey && (emp as any)[monthlyBadgeKey] > 0 && (
                    <span style={{
                      background: 'var(--surface-hover)', color: monthlyBadgeColor || '#10b981', fontSize: 9, fontWeight: 700,
                      padding: '1px 6px', borderRadius: 8, flexShrink: 0
                    }}>{(emp as any)[monthlyBadgeKey]}x bln ini</span>
                  )}
                  {badgeKey && (emp as any)[badgeKey] > 0 && (
                    <span style={{
                      background: 'var(--surface-hover)', color: badgeColor, fontSize: 9, fontWeight: 700,
                      padding: '1px 6px', borderRadius: 8, flexShrink: 0
                    }}>{(emp as any)[badgeKey]}{badgeLabel}</span>
                  )}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 1 }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{emp.nik}</span>
                  {emp.work && emp.work !== '-' && <span> · {emp.work}</span>}
                </div>
                {(emp.organisasi || emp.wilayah || emp.cabang || emp.gudang) ? (
                  <div style={{ fontSize: 9, color: 'var(--text-faint)', marginTop: 2, display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                    {emp.organisasi && <span style={{ background: 'var(--brand-light)', color: '#2563eb', padding: '0 4px', borderRadius: 3, fontWeight: 600 }}>{emp.organisasi}</span>}
                    {emp.wilayah && <span style={{ background: 'var(--success-light)', color: '#16a34a', padding: '0 4px', borderRadius: 3, fontWeight: 600 }}>{emp.wilayah}</span>}
                    {emp.cabang && <span style={{ background: 'var(--warning-light)', color: '#d97706', padding: '0 4px', borderRadius: 3, fontWeight: 600 }}>{emp.cabang}</span>}
                    {emp.gudang && <span style={{ background: 'var(--brand-light)', color: '#7c3aed', padding: '0 4px', borderRadius: 3, fontWeight: 600 }}>{emp.gudang}</span>}
                  </div>
                ) : emp.location_full && emp.location_full !== '-' ? (
                  <div style={{ fontSize: 9, color: 'var(--text-faint)', marginTop: 2 }}>{emp.location_full}</div>
                ) : null}
                {extraInfo && extraInfo(emp) && (
                  <div style={{ fontSize: 9, color: 'var(--warning)', fontWeight: 600, marginTop: 2 }}>{extraInfo(emp)}</div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{
          display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6,
          padding: '6px 12px', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)',
          position: 'sticky', bottom: 0
        }}>
          <button onClick={() => isPaginated ? pagination.onPageChange(Math.max(1, currentPage - 1)) : setLocalPage(p => Math.max(1, p - 1))} disabled={currentPage <= 1}
            style={{ padding: '3px 6px', border: '1px solid var(--border)', borderRadius: 4, fontSize: 10, background: currentPage <= 1 ? 'var(--surface-hover)' : 'var(--surface)', cursor: currentPage <= 1 ? 'default' : 'pointer', display: 'flex', alignItems: 'center', gap: 1, color: 'var(--text-main)' }}>
            <ChevronLeft size={10} />
          </button>
          <span style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 600 }}>{currentPage}/{totalPages}</span>
          <button onClick={() => isPaginated ? pagination.onPageChange(Math.min(totalPages, currentPage + 1)) : setLocalPage(p => Math.min(totalPages, p + 1))} disabled={currentPage >= totalPages}
            style={{ padding: '3px 6px', border: '1px solid var(--border)', borderRadius: 4, fontSize: 10, background: currentPage >= totalPages ? 'var(--surface-hover)' : 'var(--surface)', cursor: currentPage >= totalPages ? 'default' : 'pointer', display: 'flex', alignItems: 'center', gap: 1, color: 'var(--text-main)' }}>
            <ChevronRight size={10} />
          </button>
        </div>
      )}
    </div>
  );
}

function getDateInfo() {
  const now = new Date();
  return {
    day: DAYS_ID[now.getDay()],
    date: now.getDate(),
    month: MONTHS_ID[now.getMonth()],
    year: now.getFullYear(),
  };
}

function buildDashboardUrl(selectedBranch: string): string {
  let url = '/hrm/attendance/dashboard';
  if (selectedBranch) {
    url += `?branch_id=${encodeURIComponent(selectedBranch)}`;
  }
  return url;
}

export default function AttendanceDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [timeFilter, setTimeFilter] = useState<'today' | '7d' | 'mtd' | 'custom'>('today');
  const [customStartDate, setCustomStartDate] = useState('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-23');
  const dateInfo = getDateInfo();

  const [fraudData, setFraudData] = useState<FraudAnalytics | null>(null);
  const [fraudLoading, setFraudLoading] = useState(true);
  const [fraudYear, setFraudYear] = useState<number>(new Date().getFullYear());
  const [fraudMonth, setFraudMonth] = useState<number>(new Date().getMonth() + 1);
  const [latePage, setLatePage] = useState(1);

  useEffect(() => {
    api.get('/workspace/config')
      .then((config: { user?: { allowed_branches?: Branch[] } }) => {
        if (config?.user?.allowed_branches) {
          setBranches(config.user.allowed_branches);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const url = buildDashboardUrl(selectedBranch);
    (async () => {
      try {
        const result = await api.get(url);
        if (!cancelled) setData(result as DashboardData);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedBranch]);

  useEffect(() => {
    let cancelled = false;
    setFraudLoading(true);
    let url = `/hrm/attendance/fraud-analytics?year=${fraudYear}&month=${fraudMonth}&page=${latePage}&limit=15`;
    if (selectedBranch) url += `&branch_id=${encodeURIComponent(selectedBranch)}`;
    api.get(url)
      .then(result => { if (!cancelled) setFraudData(result as FraudAnalytics); })
      .catch(console.error)
      .finally(() => { if (!cancelled) setFraudLoading(false); });
    return () => { cancelled = true; };
  }, [selectedBranch, fraudYear, fraudMonth, latePage]);

  const handleRefresh = () => {
    setRefreshing(true);
    api.get(buildDashboardUrl(selectedBranch))
      .then(result => setData(result as DashboardData))
      .catch(console.error)
      .finally(() => setRefreshing(false));
  };

  if (loading && !data) {
    return <LoadingOverlay loading text="Memuat Dashboard Kehadiran..." fullScreen />;
  }

  const today = data?.today;
  const weeklyTrend = data?.weekly_trend || [];
  const branchComp = data?.branch_comparison || [];
  const topLate = data?.top_late_employees || [];
  const monthly = data?.monthly;
  const maxBarValue = Math.max(1, ...weeklyTrend.map(d => Math.max(d.checked_in, d.late, d.absent, d.not_activated || 0)));

  return (
    <div className={styles.container}>
      {/* ── HEADER ── */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.headerTitle}>
            <h1>Dashboard Kehadiran</h1>
            <p>Analitik & Monitoring Kehadiran Karyawan Real-Time</p>
          </div>
        </div>
        <div className={styles.headerRight} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="erp-time-filter-group">
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'today' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('today'); handleRefresh(); }}
            >
              Hari Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === '7d' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('7d'); handleRefresh(); }}
            >
              7 Hari
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'mtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('mtd'); handleRefresh(); }}
            >
              Bulan Ini
            </button>
          </div>

          <div className="erp-filter-separator" />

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
              className="erp-btn-icon-apply"
              style={{ height: 28, width: 28 }}
              onClick={() => {
                setTimeFilter('custom');
                handleRefresh();
              }}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>
          <div className={styles.branchSelector}>
            <label>Cabang:</label>
            <Select2
              value={selectedBranch}
              onChange={setSelectedBranch}
              placeholder="Semua Cabang"
              options={branches.map(b => ({ value: b.id, label: `${b.name}${b.jenis_bisnis ? ` (${b.jenis_bisnis})` : ''}` }))}
              style={{ minWidth: '220px' }}
            />
          </div>
          <button type="button" className={styles.refreshBtn} onClick={handleRefresh} disabled={refreshing}>
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ── BODY ── */}
      <div className={styles.body}>

        {/* ── ROW 1: Stats Cards ── */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: 'var(--brand-light)' }}><Users size={22} style={{ color: '#2563eb' }} /></div>
            <div className={styles.statInfo}>
              <h3>Total Karyawan</h3>
              <p className={styles.statNumber}>{fmt(today?.total_employees || 0)}</p>
              <p className={styles.statSub}>Karyawan aktif</p>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: 'var(--success-light)' }}><UserCheck size={22} style={{ color: '#16a34a' }} /></div>
            <div className={styles.statInfo}>
              <h3>Hadir</h3>
              <p className={styles.statNumber}>{fmt(today?.checked_in || 0)}</p>
              <p className={styles.statSub}>{today?.attendance_rate || 0}% kehadiran</p>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: 'var(--warning-light)' }}><Clock size={22} style={{ color: '#d97706' }} /></div>
            <div className={styles.statInfo}>
              <h3>Terlambat</h3>
              <p className={styles.statNumber}>{fmt(today?.late || 0)}</p>
              <p className={styles.statSub}>{today?.checked_in ? Math.round((today.late / today.checked_in) * 100) : 0}% dari hadir</p>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: 'var(--danger-light)' }}><UserX size={22} style={{ color: '#dc2626' }} /></div>
            <div className={styles.statInfo}>
              <h3>Tidak Hadir</h3>
              <p className={styles.statNumber}>{fmt(today?.absent || 0)}</p>
              <p className={styles.statSub}>Belum check-in</p>
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: 'var(--danger-light)' }}><ShieldAlert size={22} style={{ color: '#b91c1c' }} /></div>
            <div className={styles.statInfo}>
              <h3>GPS Fraud</h3>
              <p className={styles.statNumber}>{fmt(today?.fake_gps || 0)}</p>
              <p className={styles.statSub}>{today?.outside_radius || 0} luar radius</p>
            </div>
          </div>
        </div>

        {/* ── ROW 2: Donut + Bar Chart ── */}
        <div className={styles.twoCol}>
          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h3><PieChart size={14} /> Komposisi Kehadiran</h3>
                <p>Distribusi status kehadiran hari ini</p>
              </div>
            </div>
            <div className={styles.panelBody}>
              <div className={styles.donutContainer}>
                <div className={styles.donutRing}>
                  <svg viewBox="0 0 160 160" width="150" height="150">
                    {(() => {
                      const total = today?.total_employees || 1;
                      const r = 60;
                      const circ = 2 * Math.PI * r;
                      const segs = [
                        { v: today?.present || 0, c: '#16a34a' },
                        { v: today?.late || 0, c: '#d97706' },
                        { v: today?.absent || 0, c: '#dc2626' },
                      ];
                      let off = 0;
                      return segs.map((s, i) => {
                        const dash = (s.v / total) * circ;
                        const el = <circle key={i} cx="80" cy="80" r={r} fill="none" stroke={s.c} strokeWidth="20" strokeDasharray={`${dash} ${circ - dash}`} strokeDashoffset={-off} />;
                        off += dash;
                        return el;
                      });
                    })()}
                  </svg>
                  <div className={styles.donutCenter}>
                    <div className={styles.donutPct}>{today?.attendance_rate || 0}%</div>
                    <div className={styles.donutLabel}>Kehadiran</div>
                  </div>
                </div>
                <div className={styles.donutLegend}>
                  <div className={styles.legendItem}><span className={styles.legendDot} style={{ background: '#16a34a' }} /><span className={styles.legendText}>Tepat Waktu</span><span className={styles.legendValue}>{today?.present || 0}</span></div>
                  <div className={styles.legendItem}><span className={styles.legendDot} style={{ background: '#d97706' }} /><span className={styles.legendText}>Terlambat</span><span className={styles.legendValue}>{today?.late || 0}</span></div>
                  <div className={styles.legendItem}><span className={styles.legendDot} style={{ background: '#dc2626' }} /><span className={styles.legendText}>Tidak Hadir</span><span className={styles.legendValue}>{today?.absent || 0}</span></div>
                  <div className={styles.legendItem}><span className={styles.legendDot} style={{ background: 'var(--border)' }} /><span className={styles.legendText}>Total</span><span className={styles.legendValue}>{today?.total_employees || 0}</span></div>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h3><TrendingUp size={14} /> Tren 7 Hari Terakhir</h3>
                <p>Check-in, terlambat, belum absen & belum aktivasi</p>
              </div>
              <span className={`${styles.badge} ${styles.badgeBlue}`}>Mingguan</span>
            </div>
            <div className={styles.panelBody}>
              {(() => {
                const W = 520, H = 200, PL = 40, PR = 16, PT = 12, PB = 36;
                const cw = W - PL - PR, ch = H - PT - PB;
                const n = weeklyTrend.length;
                if (n === 0) return <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data</div>;
                const xStep = n > 1 ? cw / (n - 1) : cw / 2;
                const yMax = Math.max(1, maxBarValue);
                const yScale = (v: number) => PT + ch - (v / yMax) * ch;
                const xScale = (i: number) => PL + (n > 1 ? i * xStep : cw / 2);

                const lines = [
                  { key: 'checked_in', color: '#2563eb', label: 'Check-in' },
                  { key: 'late', color: '#f59e0b', label: 'Terlambat' },
                  { key: 'absent', color: '#dc2626', label: 'Belum Absen' },
                  { key: 'not_activated', color: '#94a3b8', label: 'Belum Aktivasi' },
                ];

                const buildPath = (key: string) =>
                  weeklyTrend.map((d, i) => {
                    const v = (d as any)[key] || 0;
                    return `${i === 0 ? 'M' : 'L'}${xScale(i).toFixed(1)},${yScale(v).toFixed(1)}`;
                  }).join(' ');

                const buildArea = (key: string) => {
                  const pts = weeklyTrend.map((d, i) => {
                    const v = (d as any)[key] || 0;
                    return `${xScale(i).toFixed(1)},${yScale(v).toFixed(1)}`;
                  });
                  return `M${xScale(0).toFixed(1)},${(PT + ch).toFixed(1)} ${pts.map((p, i) => `L${p}`).join(' ')} L${xScale(n - 1).toFixed(1)},${(PT + ch).toFixed(1)} Z`;
                };

                const yTicks = 4;
                const yTickVals = Array.from({ length: yTicks + 1 }, (_, i) => Math.round((yMax / yTicks) * i));

                return (
                  <div style={{ overflowX: 'auto' }}>
                    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: 'block', minWidth: 360 }}>
                      {/* Grid lines */}
                      {yTickVals.map((v, i) => (
                        <g key={i}>
                          <line x1={PL} y1={yScale(v)} x2={W - PR} y2={yScale(v)} stroke="var(--border)" strokeWidth={1} />
                          <text x={PL - 6} y={yScale(v) + 3} textAnchor="end" fontSize={9} fill="var(--text-faint)">{v}</text>
                        </g>
                      ))}
                      {/* X labels */}
                      {weeklyTrend.map((d, i) => (
                        <g key={i}>
                          <text x={xScale(i)} y={H - 18} textAnchor="middle" fontSize={9} fill="var(--text-sub)" fontWeight={600}>{d.day_name.slice(0, 3)}</text>
                          <text x={xScale(i)} y={H - 6} textAnchor="middle" fontSize={8} fill="var(--text-faint)">{d.date.split('-')[2]}</text>
                        </g>
                      ))}
                      {/* Area fills + Lines + Dots */}
                      {lines.map(({ key, color }) => (
                        <g key={key}>
                          <path d={buildArea(key)} fill={color} opacity={0.06} />
                          <path d={buildPath(key)} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
                          {weeklyTrend.map((d, i) => {
                            const v = (d as any)[key] || 0;
                            return (
                              <g key={i}>
                                <circle cx={xScale(i)} cy={yScale(v)} r={3.5} fill="var(--surface)" stroke={color} strokeWidth={2} />
                                {v > 0 && <text x={xScale(i)} y={yScale(v) - 8} textAnchor="middle" fontSize={8} fill={color} fontWeight={700}>{v}</text>}
                              </g>
                            );
                          })}
                        </g>
                      ))}
                    </svg>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginTop: 6, flexWrap: 'wrap' }}>
                      {lines.map(({ color, label }) => (
                        <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span style={{ width: 10, height: 3, borderRadius: 2, background: color, display: 'inline-block' }} />
                          <span style={{ fontSize: 10, color: 'var(--text-sub)' }}>{label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        {/* ── ROW 3: Branch Comparison + Top Late ── */}
        <div className={styles.bottomRow}>
          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h3><Building2 size={14} /> Perbandingan Per Cabang</h3>
                <p>Tingkat kehadiran cabang aktif hari ini</p>
              </div>
            </div>
            <div className={styles.panelBody}>
              {branchComp.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)', fontSize: 13 }}>Tidak ada data cabang</div>
              ) : (
                branchComp.slice(0, 10).map(br => (
                  <div key={br.id} className={styles.progressRow}>
                    <div className={styles.progressLabel} title={br.name}>{br.code || br.name}</div>
                    <div className={styles.progressTrack}>
                      <div className={styles.progressFill} style={{
                        width: `${br.attendance_rate}%`,
                        background: br.attendance_rate >= 80 ? '#16a34a' : br.attendance_rate >= 50 ? '#d97706' : '#dc2626'
                      }} />
                    </div>
                    <div className={styles.progressValue}>{br.attendance_rate}%</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h3><AlertTriangle size={14} style={{ color: '#d97706' }} /> Top Keterlambatan</h3>
                <p>Bulan ini</p>
              </div>
              <span className={`${styles.badge} ${styles.badgeAmber}`}><Activity size={10} /> Bulanan</span>
            </div>
            <div className={styles.panelBodyCompact}>
              {topLate.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)', fontSize: 13 }}>Tidak ada data</div>
              ) : (
                <table className={styles.table}>
                  <thead>
                    <tr><th>#</th><th>Karyawan</th><th style={{ textAlign: 'center' }}>Jumlah</th><th style={{ textAlign: 'right' }}>Menit</th></tr>
                  </thead>
                  <tbody>
                    {topLate.map((emp, i) => (
                      <tr key={emp.employee_id}>
                        <td><span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 20, height: 20, borderRadius: '50%', fontSize: 10, fontWeight: 700, background: i < 3 ? 'var(--warning-light)' : 'var(--surface-hover)', color: i < 3 ? 'var(--warning)' : 'var(--text-sub)' }}>{i + 1}</span></td>
                        <td><div style={{ fontWeight: 600, fontSize: 12 }}>{emp.name}</div><div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{emp.nik}</div></td>
                        <td style={{ textAlign: 'center' }}><span className={`${styles.badge} ${styles.badgeAmber}`}>{emp.late_count}x</span></td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--warning)', fontSize: 12 }}>{emp.total_late_minutes}m</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* ── ROW 4: Monthly Summary ── */}
        {monthly && (
          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h3><TrendingUp size={14} /> Ringkasan Bulanan</h3>
                <p>Statistik kumulatif {dateInfo.month} {dateInfo.year}</p>
              </div>
            </div>
            <div className={styles.panelBody}>
              <div className={styles.monthlyGrid}>
                <div className={styles.monthlyCard} style={{ background: 'var(--surface-hover)' }}>
                  <div className={styles.monthlyCardLabel} style={{ color: 'var(--text-sub)' }}>Total Record</div>
                  <div className={styles.monthlyCardValue} style={{ color: 'var(--text-main)' }}>{fmt(monthly.total_records)}</div>
                </div>
                <div className={styles.monthlyCard} style={{ background: 'var(--success-light)', borderColor: 'var(--success)' }}>
                  <div className={styles.monthlyCardLabel} style={{ color: '#16a34a' }}>Check-in</div>
                  <div className={styles.monthlyCardValue} style={{ color: '#16a34a' }}>{fmt(monthly.checked_in)}</div>
                </div>
                <div className={styles.monthlyCard} style={{ background: 'var(--warning-light)', borderColor: 'var(--warning)' }}>
                  <div className={styles.monthlyCardLabel} style={{ color: '#d97706' }}>Terlambat</div>
                  <div className={styles.monthlyCardValue} style={{ color: '#d97706' }}>{fmt(monthly.late)}</div>
                </div>
                <div className={styles.monthlyCard} style={{ background: 'var(--brand-light)', borderColor: 'var(--brand)' }}>
                  <div className={styles.monthlyCardLabel} style={{ color: '#2563eb' }}>Rata-rata</div>
                  <div className={styles.monthlyCardValue} style={{ color: '#2563eb' }}>{monthly.attendance_rate}%</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/* FRAUD ANALYTICS & ANOMALI SECTION                         */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {fraudData && (
          <>
            {/* Period selector + Summary cards */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 4, flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldAlert size={18} color="#dc2626" /> Deteksi Fraud & Anomali
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calendar size={14} color="var(--text-faint)" />
                <select value={fraudYear} onChange={e => { setFraudYear(Number(e.target.value)); setLatePage(1); }}
                  style={{ padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12, background: 'var(--surface)', color: 'var(--text-main)' }}>
                  {(fraudData.available_years.length > 0 ? fraudData.available_years : [new Date().getFullYear()]).map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <select value={fraudMonth} onChange={e => { setFraudMonth(Number(e.target.value)); setLatePage(1); }}
                  style={{ padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12, background: 'var(--surface)', color: 'var(--text-main)' }}>
                  {MONTHS_ID.map((m, i) => (
                    <option key={i + 1} value={i + 1}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Fraud Summary Cards */}
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: 'var(--danger-light)' }}><Camera size={22} style={{ color: '#dc2626' }} /></div>
                <div className={styles.statInfo}>
                  <h3>Foto Mencurigakan</h3>
                  <p className={styles.statNumber}>{fraudData.totals.photo_fraud_yearly}</p>
                  <p className={styles.statSub}>{fraudData.totals.photo_fraud_monthly} bulan ini</p>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: 'var(--warning-light)' }}><MapPin size={22} style={{ color: '#f59e0b' }} /></div>
                <div className={styles.statInfo}>
                  <h3>Fake GPS</h3>
                  <p className={styles.statNumber}>{fraudData.totals.fake_gps_yearly}</p>
                  <p className={styles.statSub}>{fraudData.totals.fake_gps_monthly} bulan ini</p>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: 'var(--brand-light)' }}><Eye size={22} style={{ color: '#7c3aed' }} /></div>
                <div className={styles.statInfo}>
                  <h3>Total Fraud</h3>
                  <p className={styles.statNumber}>{fraudData.totals.combined_fraud}</p>
                  <p className={styles.statSub}>karyawan terdeteksi</p>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: 'var(--surface-hover)' }}><Smartphone size={22} style={{ color: '#64748b' }} /></div>
                <div className={styles.statInfo}>
                  <h3>Belum Aktifkan App</h3>
                  <p className={styles.statNumber}>{fraudData.totals.inactive_app}</p>
                  <p className={styles.statSub}>dari {fraudData.totals.total_employees} karyawan</p>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: 'var(--brand-light)' }}><UserX size={22} style={{ color: '#0ea5e9' }} /></div>
                <div className={styles.statInfo}>
                  <h3>Belum Absen Hari Ini</h3>
                  <p className={styles.statNumber}>{fraudData.totals.no_attendance_today}</p>
                  <p className={styles.statSub}>aktif tapi belum absen</p>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: 'var(--warning-light)' }}><Clock size={22} style={{ color: '#d97706' }} /></div>
                <div className={styles.statInfo}>
                  <h3>Ijin</h3>
                  <p className={styles.statNumber}>{fraudData.totals.total_ijin_yearly}</p>
                  <p className={styles.statSub}>{fraudData.totals.total_ijin_monthly} bulan ini</p>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statIcon} style={{ background: 'var(--success-light)' }}><Calendar size={22} style={{ color: '#16a34a' }} /></div>
                <div className={styles.statInfo}>
                  <h3>Cuti</h3>
                  <p className={styles.statNumber}>{fraudData.totals.total_cuti_yearly}</p>
                  <p className={styles.statSub}>{fraudData.totals.total_cuti_monthly} bulan ini</p>
                </div>
              </div>
            </div>

            {/* 3-Column Grid: Fraud Tables */}
            {fraudLoading ? (
              <div style={{ textAlign: 'center', padding: 40 }}><Loader2 size={24} className={styles.spin} /><p style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 8 }}>Memuat data fraud...</p></div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                {/* 1. Foto Mencurigakan */}
                <GridTable
                  title="Foto Mencurigakan"
                  subtitle={`Ranking ${MONTHS_ID[fraudMonth - 1]} ${fraudYear}`}
                  icon={<Camera size={14} />}
                  color="#dc2626"
                  data={fraudData.photo_fraud_ranking}
                  badgeKey="yearly_count"
                  badgeLabel={`x ${fraudYear}`}
                  badgeColor="#dc2626"
                  monthlyBadgeKey="monthly_count"
                  monthlyBadgeColor="#ef4444"
                  emptyMessage="Tidak ada foto mencurigakan"
                />

                {/* 2. Fake GPS */}
                <GridTable
                  title="Fake GPS"
                  subtitle={`Ranking ${MONTHS_ID[fraudMonth - 1]} ${fraudYear}`}
                  icon={<MapPin size={14} />}
                  color="#f59e0b"
                  data={fraudData.fake_gps_ranking}
                  badgeKey="yearly_count"
                  badgeLabel={`x ${fraudYear}`}
                  badgeColor="#f59e0b"
                  monthlyBadgeKey="monthly_count"
                  monthlyBadgeColor="#f59e0b"
                  emptyMessage="Tidak ada fake GPS"
                />

                {/* 3. Semua Fraud */}
                <GridTable
                  title="Semua Fraud"
                  subtitle="Gabungan foto + GPS + radius"
                  icon={<ShieldAlert size={14} />}
                  color="#7c3aed"
                  data={fraudData.combined_fraud_ranking}
                  badgeKey="total_fraud"
                  badgeLabel=" total"
                  badgeColor="#7c3aed"
                  monthlyBadgeKey="monthly_count"
                  monthlyBadgeColor="#8b5cf6"
                  emptyMessage="Tidak ada fraud terdeteksi"
                />

                {/* 4. Belum Aktif App */}
                <GridTable
                  title="Belum Aktifkan App"
                  subtitle={`${fraudData.totals.inactive_app} karyawan belum pernah absen`}
                  icon={<Smartphone size={14} />}
                  color="#64748b"
                  data={fraudData.inactive_app_users}
                  badgeKey=""
                  badgeLabel=""
                  badgeColor="#64748b"
                  emptyMessage="Semua karyawan sudah aktif"
                />

                {/* 5. Belum Absen Hari Ini */}
                <GridTable
                  title="Belum Absen"
                  subtitle="Karyawan aktif belum check-in hari ini"
                  icon={<UserX size={14} />}
                  color="#0ea5e9"
                  data={fraudData.no_attendance_today}
                  badgeKey="absent_days"
                  badgeLabel=" hari"
                  badgeColor="#0ea5e9"
                  emptyMessage="Semua sudah absen"
                />

                {/* 6. Terlambat */}
                <GridTable
                  title="Terlambat"
                  subtitle={`Ranking keterlambatan ${fraudYear}`}
                  icon={<Clock size={14} />}
                  color="#d97706"
                  data={fraudData.latecomers.items}
                  badgeKey="late_count"
                  badgeLabel={`x ${fraudYear}`}
                  badgeColor="#d97706"
                  monthlyBadgeKey="monthly_count"
                  monthlyBadgeColor="#f59e0b"
                  emptyMessage="Tidak ada data keterlambatan"
                  extraInfo={(emp) => emp.total_late_minutes ? `${emp.total_late_minutes}m total` : ''}
                  pagination={fraudData.latecomers.total_pages > 1 ? {
                    page: fraudData.latecomers.page,
                    totalPages: fraudData.latecomers.total_pages,
                    onPageChange: setLatePage
                  } : undefined}
                />

                {/* 7. Ijin */}
                <GridTable
                  title="Ijin"
                  subtitle={`${MONTHS_ID[fraudMonth - 1]} ${fraudYear} · ${fraudData.totals.total_ijin_yearly} total tahun ini`}
                  icon={<Calendar size={14} />}
                  color="#0d9488"
                  data={fraudData.ijin_list}
                  badgeKey="yearly_count"
                  badgeLabel={`x ${fraudYear}`}
                  badgeColor="#0d9488"
                  monthlyBadgeKey="monthly_count"
                  monthlyBadgeColor="#14b8a6"
                  emptyMessage="Tidak ada ijin tahun ini"
                  extraInfo={(emp) => emp.last_date ? `Terakhir: ${new Date(emp.last_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}` : ''}
                />

                {/* 8. Cuti */}
                <GridTable
                  title="Cuti"
                  subtitle={`${MONTHS_ID[fraudMonth - 1]} ${fraudYear} · ${fraudData.totals.total_cuti_yearly} total tahun ini`}
                  icon={<Calendar size={14} />}
                  color="#16a34a"
                  data={fraudData.cuti_list}
                  badgeKey="yearly_count"
                  badgeLabel={`x ${fraudYear}`}
                  badgeColor="#16a34a"
                  monthlyBadgeKey="monthly_count"
                  monthlyBadgeColor="#22c55e"
                  emptyMessage="Tidak ada cuti tahun ini"
                  extraInfo={(emp) => {
                    const parts = [];
                    if (emp.last_end_date) parts.push(`Sampai: ${new Date(emp.last_end_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}`);
                    if (emp.quotas && emp.quotas.length > 0) {
                      const q = emp.quotas[0];
                      parts.push(`Sisa: ${q.remaining_days}/${q.total_days + q.carry_forward_days} hari`);
                    }
                    return parts.join(' · ');
                  }}
                />

                {/* 9. Kuota Cuti Belum Dipakai */}
                <GridTable
                  title="Sisa Kuota Cuti"
                  subtitle={`${fraudData.totals.total_cuti_quota_unused} karyawan belum ambil cuti`}
                  icon={<Calendar size={14} />}
                  color="#6366f1"
                  data={fraudData.cuti_quota_unused}
                  badgeKey=""
                  badgeLabel=""
                  badgeColor="#6366f1"
                  emptyMessage="Semua karyawan sudah ambil cuti"
                  extraInfo={(emp) => {
                    if (emp.quotas && emp.quotas.length > 0) {
                      return emp.quotas.map(q => `${q.leave_type}: ${q.remaining_days}/${q.total_days + q.carry_forward_days} hari`).join(' · ');
                    }
                    return '';
                  }}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

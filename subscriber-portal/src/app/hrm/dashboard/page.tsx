'use client';

import LoadingOverlay from "@/components/LoadingOverlay";
import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { usePermission } from '@/components/PermissionProvider';
import styles from './dashboard.module.css';
import {
  Users, Calendar, Clock, Phone, AlertTriangle,
  Cake, Briefcase, TrendingUp, TrendingDown, BarChart3, Activity,
  RefreshCw, Download, ChevronDown, ChevronRight, ChevronLeft,
  CheckCircle, XCircle, AlertCircle, Info,
  ShieldAlert, FileText, UserX, Building2, BadgeAlert,
  Plane, Timer, Landmark, UserMinus, BookOpen,
  Target, ArrowUp, ArrowDown, Minus, Check
} from 'lucide-react';

interface DashboardOverview {
  today: {
    date: string;
    total_employees: number;
    checked_in: number;
    checked_out: number;
    late: number;
    absent: number;
    fake_gps: number;
  };
  month: {
    year: number;
    month: number;
    checked_in: number;
    late: number;
    fake_gps: number;
  };
  year: {
    year: number;
    checked_in: number;
    late: number;
    fake_gps: number;
  };
  birthdays_this_month: Array<{
    id: string;
    name: string;
    birthday: string | null;
    age: number | null;
    emp_number: string;
    foto: string | null;
  }>;
  retirements_this_month: Array<{
    id: string;
    name: string;
    termination_date: string | null;
    emp_number: string;
    foto: string | null;
    tenure_years: number | null;
  }>;
  active_branch?: {
    id: string;
    name: string;
  } | null;
  daily_trend: Array<{
    date: string;
    day_name: string;
    checked_in: number;
    late: number;
    fake_gps: number;
  }>;
}

interface WilayahAnalytics {
  wilayah_name: string;
  total_employees: number;
  summary: {
    total_violations: number;
    total_permissions: number;
    total_leaves: number;
    total_warnings: number;
    total_overtime: number;
    total_resignations: number;
  };
  permission_types: Record<string, number>;
  leave_types: Record<string, number>;
  top_gudang_violations: Array<{
    gudang_id: string;
    gudang_name: string;
    violation_count: number;
  }>;
  top_employee_violations: Array<{
    employee_id: string;
    name: string;
    emp_number: string;
    foto: string | null;
    violation_count: number;
    gudang_name: string;
  }>;
  top_employee_permissions: Array<{
    employee_id: string;
    name: string;
    emp_number: string;
    foto: string | null;
    total: number;
    by_type: Record<string, number>;
  }>;
  top_employee_leaves: Array<{
    employee_id: string;
    name: string;
    emp_number: string;
    foto: string | null;
    total: number;
    by_type: Record<string, number>;
  }>;
  top_employee_warnings: Array<{
    employee_id: string;
    name: string;
    emp_number: string;
    foto: string | null;
    warning_count: number;
  }>;
}

interface KpiItem {
  name: string;
  unit: string;
  target: number;
  actual: number;
  gap: number;
  status: 'on_track' | 'at_risk' | 'off_track';
  description: string;
  icon: string;
  color: string;
}

interface GudangKpi {
  gudang_id: string;
  gudang_name: string;
  total_employees: number;
  attendance_rate: number;
  attendance_status: 'on_track' | 'at_risk' | 'off_track';
  punctuality_rate: number;
  punctuality_status: 'on_track' | 'at_risk' | 'off_track';
}

interface KpiData {
  wilayah_name: string;
  total_employees: number;
  kpis: KpiItem[];
  gudang_kpis: GudangKpi[];
}

const fmtNum = (v?: number) => (v || 0).toLocaleString('id-ID');
const fmtPct = (v?: number, total?: number) => {
  if (!total || total === 0) return '0%';
  return ((v || 0) / total * 100).toFixed(1) + '%';
};

const badgeColor = (type: string) => {
  const map: Record<string, string> = {
    'Late': '#ef4444',
    'Early Out': '#f97316',
    'Personal': '#8b5cf6',
    'Medical': '#06b6d4',
    'Annual': '#3b82f6',
    'Sick': '#f59e0b',
    'Special': '#8b5cf6',
    'Other': '#64748b',
  };
  return map[type] || '#64748b';
};

interface Branch {
  id: string;
  name: string;
  code: string;
  jenis_bisnis?: string;
}

export default function HrmDashboardPage() {
  const { loading: permLoading } = usePermission();
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [analytics, setAnalytics] = useState<WilayahAnalytics | null>(null);
  const [error, setError] = useState('');
  const [analyticsError, setAnalyticsError] = useState('');
  const [activeTab, setActiveTab] = useState<'violations' | 'permissions' | 'leaves' | 'warnings'>('violations');
  const [kpiData, setKpiData] = useState<KpiData | null>(null);
  const [kpiLoading, setKpiLoading] = useState(true);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [timeFilter, setTimeFilter] = useState<'today' | 'mtd' | 'ytd' | 'custom'>('today');
  const [customStartDate, setCustomStartDate] = useState('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-23');

  useEffect(() => {
    api.get('/workspace/config')
      .then((config: { user?: { allowed_branches?: Branch[] } }) => {
        if (config?.user?.allowed_branches) {
          setBranches(config.user.allowed_branches);
        }
      })
      .catch(() => {});
  }, []);

  const buildUrl = (base: string) => {
    if (!selectedBranch) return base;
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}branch_id=${encodeURIComponent(selectedBranch)}`;
  };

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(buildUrl('/hrm/dashboard/overview'));
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data dashboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    setAnalyticsError('');
    try {
      const res = await api.get(buildUrl('/hrm/dashboard/wilayah-analytics'));
      setAnalytics(res);
    } catch (err: any) {
      setAnalyticsError(err.message || 'Gagal memuat analisa wilayah');
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const fetchKpi = async () => {
    setKpiLoading(true);
    try {
      const res = await api.get(buildUrl('/hrm/dashboard/kpi'));
      setKpiData(res);
    } catch {} finally { setKpiLoading(false); }
  };

  useEffect(() => {
    fetchData();
    fetchAnalytics();
    fetchKpi();
  }, [selectedBranch]);

  const today = data?.today;

  if (permLoading || loading) {
    return <LoadingOverlay loading text="Memuat dashboard..." fullScreen />;
  }

  if (error) {
    return (
      <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8 }}>
        <p style={{ fontWeight: 600, color: '#dc2626' }}>Gagal Memuat Data</p>
        <p style={{ fontSize: 12, color: '#64748b' }}>{error}</p>
        <button onClick={fetchData} style={{ padding: '6px 16px', borderRadius: 6, background: '#3b82f6', color: 'white', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
          Coba Lagi
        </button>
      </div>
    );
  }

  if (!data) return null;

  const summary = analytics?.summary;

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Dashboard HR Overview</h1>
          <p className={styles.subtitle}>
            {selectedBranch ? `${branches.find(b => b.id === selectedBranch)?.name || 'Cabang'} · ` : ''}Monitoring Kepegawaian & Kinerja HR
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="erp-time-filter-group">
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'today' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('today'); fetchData(); fetchAnalytics(); fetchKpi(); }}
            >
              Hari Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'mtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('mtd'); fetchData(); fetchAnalytics(); fetchKpi(); }}
            >
              Bulan Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'ytd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('ytd'); fetchData(); fetchAnalytics(); fetchKpi(); }}
            >
              Tahun Ini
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
                fetchData();
                fetchAnalytics();
                fetchKpi();
              }}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>
          <button onClick={() => { fetchData(); fetchAnalytics(); fetchKpi(); }} className={styles.btnSecondary}>
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 20 }}>
        <StatCard label="Total Karyawan" value={fmtNum(today?.total_employees)} bg="var(--brand-light)" color="#2563eb" icon={<Users size={16} />} />
        <StatCard label="Hadir Hari Ini" value={fmtNum(today?.checked_in)} bg="var(--success-light)" color="#16a34a" icon={<CheckCircle size={16} />} />
        <StatCard label="Terlambat" value={fmtNum(today?.late)} bg="var(--danger-light)" color="#dc2626" icon={<AlertTriangle size={16} />} />
        <StatCard label="Absen" value={fmtNum(today?.absent)} bg="var(--brand-light)" color="#7c3aed" icon={<XCircle size={16} />} />
        <StatCard label="Fake GPS Hari Ini" value={fmtNum(today?.fake_gps)} bg="var(--warning-light)" color="#ea580c" icon={<AlertCircle size={16} />} />
      </div>

      {/* ═══════════════ KPI SECTION ═══════════════ */}
      {kpiData && kpiData.kpis.length > 0 && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div className="dark-keep-bg" style={{ width: 4, height: 24, borderRadius: 2, background: 'linear-gradient(180deg, #22c55e, #3b82f6)' }} />
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                KPI {kpiData.wilayah_name}
              </h2>
              <p style={{ fontSize: 11, color: 'var(--text-sub)', margin: '2px 0 0' }}>
                {kpiData.total_employees} karyawan aktif &middot; Target bulan ini
              </p>
            </div>
            <button onClick={fetchKpi} className={styles.btnSecondary} style={{ marginLeft: 'auto', padding: '4px 10px', fontSize: 10 }}>
              <RefreshCw size={10} />
            </button>
          </div>

          {/* KPI Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
            {kpiData.kpis.map((kpi, i) => {
              const statusColor = kpi.status === 'on_track' ? '#22c55e' : kpi.status === 'at_risk' ? '#f59e0b' : '#ef4444';
              const statusBg = kpi.status === 'on_track' ? 'var(--success-light)' : kpi.status === 'at_risk' ? 'var(--warning-light)' : 'var(--danger-light)';
              const statusLabel = kpi.status === 'on_track' ? 'Tercapai' : kpi.status === 'at_risk' ? 'Risiko' : 'Belum Tercapai';
              const gapIcon = kpi.gap >= 0 ? <ArrowUp size={10} /> : <ArrowDown size={10} />;
              const gapColor = kpi.name.includes('Fake GPS') || kpi.name.includes('Pelanggaran') || kpi.name.includes('Turnover') || kpi.name.includes('Cuti')
                ? (kpi.gap <= 0 ? '#22c55e' : '#ef4444')
                : (kpi.gap >= 0 ? '#22c55e' : '#ef4444');

              return (
                <div key={i} className={styles.card} style={{ borderRadius: 10, padding: '14px 16px', borderLeft: `3px solid ${statusColor}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)' }}>{kpi.name}</span>
                    <span style={{ fontSize: 9, fontWeight: 700, color: statusColor, background: statusBg, padding: '2px 8px', borderRadius: 10 }}>{statusLabel}</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, marginBottom: 8 }}>
                    <span style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>{kpi.actual}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-faint)', marginBottom: 2 }}>{kpi.unit}</span>
                  </div>

                  {/* Target bar */}
                  <div style={{ marginBottom: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-faint)', marginBottom: 3 }}>
                      <span>Target: {kpi.target}{kpi.unit}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 2, color: gapColor, fontWeight: 600 }}>
                        {gapIcon} {Math.abs(kpi.gap)}{kpi.unit}
                      </span>
                    </div>
                    <div style={{ height: 4, background: 'var(--surface-hover)', borderRadius: 2 }}>
                      <div style={{
                        width: `${Math.min(100, Math.max(2, (kpi.actual / Math.max(kpi.target, kpi.actual, 1)) * 100))}%`,
                        height: '100%', borderRadius: 2,
                        background: `linear-gradient(90deg, ${statusColor}, ${statusColor}cc)`,
                      }} />
                    </div>
                  </div>

                  <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{kpi.description}</div>
                </div>
              );
            })}
          </div>

          {/* Per-Gudang KPI Breakdown */}
          {kpiData.gudang_kpis.length > 0 && (
            <div className={styles.card} style={{ marginBottom: 20, overflow: 'hidden' }}>
              <div className={styles.cardHeader}>
                <Building2 size={14} color="#3b82f6" />
                <span className={styles.cardTitle}>KPI per Gudang</span>
                <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-faint)', background: 'var(--surface-hover)', padding: '2px 8px', borderRadius: 10 }}>{kpiData.gudang_kpis.length} gudang</span>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left' }}>Gudang</th>
                      <th style={{ textAlign: 'center' }}>Karyawan</th>
                      <th style={{ textAlign: 'center' }}>Kehadiran</th>
                      <th style={{ textAlign: 'center' }}>Target</th>
                      <th style={{ textAlign: 'center' }}>Ketepatan</th>
                      <th style={{ textAlign: 'center' }}>Target</th>
                      <th style={{ textAlign: 'left', width: '25%' }}>Progress</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kpiData.gudang_kpis.map((g, i) => {
                      const attColor = g.attendance_status === 'on_track' ? '#22c55e' : g.attendance_status === 'at_risk' ? '#f59e0b' : '#ef4444';
                      const puncColor = g.punctuality_status === 'on_track' ? '#22c55e' : g.punctuality_status === 'at_risk' ? '#f59e0b' : '#ef4444';
                      return (
                        <tr key={g.gudang_id} className={i % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd}>
                          <td style={{ padding: '8px 12px', fontWeight: 600, color: 'var(--text-main)' }}>{g.gudang_name}</td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', color: 'var(--text-sub)' }}>{g.total_employees}</td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700, color: attColor }}>{g.attendance_rate}%</td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', color: 'var(--text-faint)' }}>95%</td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700, color: puncColor }}>{g.punctuality_rate}%</td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', color: 'var(--text-faint)' }}>90%</td>
                          <td style={{ padding: '8px 12px' }}>
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                              <div style={{ flex: 1, height: 6, background: 'var(--surface-hover)', borderRadius: 3 }}>
                                <div style={{ width: `${g.attendance_rate}%`, height: '100%', borderRadius: 3, background: attColor }} />
                              </div>
                              <div style={{ flex: 1, height: 6, background: 'var(--surface-hover)', borderRadius: 3 }}>
                                <div style={{ width: `${g.punctuality_rate}%`, height: '100%', borderRadius: 3, background: puncColor }} />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Daily Trend + Fake GPS Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        {/* Daily Trend */}
        <div className={styles.card} style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <TrendingUp size={14} color="#3b82f6" />
            <span className={styles.cardTitle}>Tren Absensi 7 Hari</span>
          </div>
          <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: 120 }}>
            {data.daily_trend.map((d, i) => {
              const maxVal = Math.max(...data.daily_trend.map(t => t.checked_in), 1);
              return (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                  <div style={{ display: 'flex', gap: 1, alignItems: 'flex-end', height: 80, width: '100%' }}>
                    <div className="dark-keep-bg" style={{ flex: 1, background: '#3b82f6', borderRadius: '2px 2px 0 0', height: `${(d.checked_in / maxVal) * 80}%`, minHeight: d.checked_in > 0 ? 2 : 0 }} title={`Hadir: ${d.checked_in}`} />
                    <div className="dark-keep-bg" style={{ flex: 1, background: '#ef4444', borderRadius: '2px 2px 0 0', height: `${(d.late / maxVal) * 80}%`, minHeight: d.late > 0 ? 2 : 0 }} title={`Terlambat: ${d.late}`} />
                  </div>
                  <div style={{ fontSize: 8, color: 'var(--text-faint)', textAlign: 'center' }}>{d.day_name.slice(0, 3)}</div>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 16, marginTop: 8, justifyContent: 'center', fontSize: 10, color: 'var(--text-sub)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span className="dark-keep-bg" style={{ width: 8, height: 8, borderRadius: 2, background: '#3b82f6' }} /> Hadir</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span className="dark-keep-bg" style={{ width: 8, height: 8, borderRadius: 2, background: '#ef4444' }} /> Terlambat</span>
          </div>
        </div>

        {/* Fake GPS Stats */}
        <div className={styles.card} style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <AlertTriangle size={14} color="#ef4444" />
            <span className={styles.cardTitle}>Statistik Fake GPS</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <div style={{ background: 'var(--danger-light)', borderRadius: 8, padding: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#dc2626' }}>{fmtNum(today?.fake_gps)}</div>
              <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>Hari Ini</div>
            </div>
            <div style={{ background: 'var(--warning-light)', borderRadius: 8, padding: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#ea580c' }}>{fmtNum(data.month.fake_gps)}</div>
              <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>Bulan Ini</div>
            </div>
            <div style={{ background: 'var(--warning-light)', borderRadius: 8, padding: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#ca8a04' }}>{fmtNum(data.year.fake_gps)}</div>
              <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>Tahun Ini</div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════ WILAYAH ANALYTICS SECTION ═══════════════ */}
      {analytics && (
        <>
          {/* Wilayah Section Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '28px 0 16px' }}>
            <div className="dark-keep-bg" style={{ width: 4, height: 24, borderRadius: 2, background: 'linear-gradient(180deg, #3b82f6, #8b5cf6)' }} />
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                Analisa Wilayah: {analytics.wilayah_name}
              </h2>
              <p style={{ fontSize: 11, color: 'var(--text-sub)', margin: '2px 0 0' }}>
                {fmtNum(analytics.total_employees)} karyawan aktif &middot; Data historis keseluruhan
              </p>
            </div>
          </div>

          {/* Wilayah Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12, marginBottom: 20 }}>
            <AnalyticsSummaryCard label="Pelanggaran" value={fmtNum(summary?.total_violations)} color="#dc2626" bg="var(--danger-light)" icon={<ShieldAlert size={16} />} />
            <AnalyticsSummaryCard label="Ijin/Permission" value={fmtNum(summary?.total_permissions)} color="#8b5cf6" bg="var(--brand-light)" icon={<FileText size={16} />} />
            <AnalyticsSummaryCard label="Cuti" value={fmtNum(summary?.total_leaves)} color="#3b82f6" bg="var(--brand-light)" icon={<Plane size={16} />} />
            <AnalyticsSummaryCard label="Surat Peringatan" value={fmtNum(summary?.total_warnings)} color="#f97316" bg="var(--warning-light)" icon={<BadgeAlert size={16} />} />
            <AnalyticsSummaryCard label="Lembur" value={fmtNum(summary?.total_overtime)} color="#06b6d4" bg="var(--brand-light)" icon={<Timer size={16} />} />
            <AnalyticsSummaryCard label="Resign" value={fmtNum(summary?.total_resignations)} color="var(--text-sub)" bg="var(--surface-hover)" icon={<UserMinus size={16} />} />
          </div>

          {/* Permission & Leave Type Breakdown */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            {/* Permission Types */}
            <div className={styles.card} style={{ padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <FileText size={14} color="#8b5cf6" />
                <span className={styles.cardTitle}>Breakdown Ijin per Tipe</span>
              </div>
              {Object.keys(analytics.permission_types).length === 0 ? (
                <div style={{ fontSize: 11, color: 'var(--text-faint)', textAlign: 'center', padding: 12 }}>Belum ada data ijin</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {Object.entries(analytics.permission_types).sort((a, b) => b[1] - a[1]).map(([type, count]) => (
                    <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, color: 'white', background: badgeColor(type), padding: '2px 8px', borderRadius: 10, minWidth: 80, textAlign: 'center' }}>{type}</span>
                      <div style={{ flex: 1, height: 6, background: 'var(--surface-hover)', borderRadius: 3 }}>
                        <div style={{ width: `${Math.min(100, (count / Math.max(...Object.values(analytics.permission_types))) * 100)}%`, height: '100%', background: badgeColor(type), borderRadius: 3 }} />
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)', minWidth: 30, textAlign: 'right' }}>{fmtNum(count)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Leave Types */}
            <div className={styles.card} style={{ padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Plane size={14} color="#3b82f6" />
                <span className={styles.cardTitle}>Breakdown Cuti per Tipe</span>
              </div>
              {Object.keys(analytics.leave_types).length === 0 ? (
                <div style={{ fontSize: 11, color: 'var(--text-faint)', textAlign: 'center', padding: 12 }}>Belum ada data cuti</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {Object.entries(analytics.leave_types).sort((a, b) => b[1] - a[1]).map(([type, count]) => (
                    <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, color: 'white', background: badgeColor(type), padding: '2px 8px', borderRadius: 10, minWidth: 80, textAlign: 'center' }}>{type}</span>
                      <div style={{ flex: 1, height: 6, background: 'var(--surface-hover)', borderRadius: 3 }}>
                        <div style={{ width: `${Math.min(100, (count / Math.max(...Object.values(analytics.leave_types))) * 100)}%`, height: '100%', background: badgeColor(type), borderRadius: 3 }} />
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)', minWidth: 30, textAlign: 'right' }}>{fmtNum(count)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          {/* Gudang Violations Ranking */}
          <div className={styles.card} style={{ marginBottom: 20, overflow: 'hidden' }}>
            <div className={styles.cardHeader}>
              <Building2 size={14} color="#dc2626" />
              <span className={styles.cardTitle}>Gudang dengan Pelanggaran Terbanyak</span>
              <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-faint)', background: 'var(--danger-light)', padding: '2px 8px', borderRadius: 10 }}>{analytics.top_gudang_violations.length} gudang</span>
            </div>
            {analytics.top_gudang_violations.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-faint)', fontSize: 11 }}>Tidak ada data pelanggaran gudang</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'center', width: 40 }}>#</th>
                      <th style={{ textAlign: 'left' }}>Nama Gudang</th>
                      <th style={{ textAlign: 'center' }}>Jumlah Pelanggaran</th>
                      <th style={{ textAlign: 'left', width: '40%' }}>Bar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.top_gudang_violations.map((g, i) => {
                      const maxVal = analytics.top_gudang_violations[0]?.violation_count || 1;
                      return (
                        <tr key={g.gudang_id} className={i % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd}>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700, color: i < 3 ? '#dc2626' : 'var(--text-faint)' }}>{i + 1}</td>
                          <td style={{ padding: '8px 12px', fontWeight: 600, color: 'var(--text-main)' }}>
                            {i < 3 && <span className="dark-keep-bg" style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: '#dc2626', marginRight: 6 }} />}
                            {g.gudang_name}
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 800, color: '#dc2626', fontSize: 13 }}>{fmtNum(g.violation_count)}</td>
                          <td style={{ padding: '8px 12px' }}>
                            <div style={{ height: 8, background: 'var(--danger-light)', borderRadius: 4 }}>
                              <div className="dark-keep-bg" style={{ width: `${(g.violation_count / maxVal) * 100}%`, height: '100%', background: 'linear-gradient(90deg, #ef4444, #dc2626)', borderRadius: 4 }} />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Employee Rankings - Tabbed Section */}
          <div className={styles.card} style={{ marginBottom: 20, overflow: 'hidden' }}>
            {/* Tab Header */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
              {[
                { key: 'violations', label: 'Pelanggaran', icon: <ShieldAlert size={13} />, color: '#dc2626', count: analytics.top_employee_violations.length },
                { key: 'permissions', label: 'Ijin', icon: <FileText size={13} />, color: '#8b5cf6', count: analytics.top_employee_permissions.length },
                { key: 'leaves', label: 'Cuti', icon: <Plane size={13} />, color: '#3b82f6', count: analytics.top_employee_leaves.length },
                { key: 'warnings', label: 'SP', icon: <BadgeAlert size={13} />, color: '#f97316', count: analytics.top_employee_warnings.length },
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as any)}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    border: 'none',
                    background: activeTab === tab.key ? 'var(--surface)' : 'var(--surface-hover)',
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: activeTab === tab.key ? 700 : 500,
                    color: activeTab === tab.key ? tab.color : 'var(--text-sub)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    borderBottom: activeTab === tab.key ? `2px solid ${tab.color}` : '2px solid transparent',
                    transition: 'all 0.15s',
                  }}
                >
                  {tab.icon}
                  {tab.label}
                  <span style={{
                    fontSize: 9,
                    background: activeTab === tab.key ? tab.color : 'var(--border)',
                    color: activeTab === tab.key ? 'white' : 'var(--text-sub)',
                    padding: '1px 6px',
                    borderRadius: 10,
                    fontWeight: 700,
                  }}>{tab.count}</span>
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div style={{ maxHeight: 400, overflowY: 'auto' }}>
              {/* Violations Tab */}
              {activeTab === 'violations' && (
                analytics.top_employee_violations.length === 0 ? (
                  <EmptyState text="Tidak ada data pelanggaran karyawan" />
                ) : (
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'center', width: 40 }}>#</th>
                        <th style={{ textAlign: 'left' }}>Karyawan</th>
                        <th style={{ textAlign: 'left' }}>Gudang</th>
                        <th style={{ textAlign: 'center' }}>Pelanggaran</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.top_employee_violations.map((e, i) => (
                        <tr key={e.employee_id} className={i % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd}>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700, color: i < 3 ? '#dc2626' : 'var(--text-faint)' }}>{i + 1}</td>
                          <td style={{ padding: '8px 12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <Avatar name={e.name} color="#dc2626" bg="var(--danger-light)" />
                              <div>
                                <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{e.name}</div>
                                <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{e.emp_number}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text-sub)', fontSize: 10 }}>{e.gudang_name}</td>
                          <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                            <span style={{ fontWeight: 800, fontSize: 14, color: '#dc2626' }}>{fmtNum(e.violation_count)}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}

              {/* Permissions Tab */}
              {activeTab === 'permissions' && (
                analytics.top_employee_permissions.length === 0 ? (
                  <EmptyState text="Tidak ada data ijin karyawan" />
                ) : (
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'center', width: 40 }}>#</th>
                        <th style={{ textAlign: 'left' }}>Karyawan</th>
                        <th style={{ textAlign: 'left' }}>Tipe Ijin</th>
                        <th style={{ textAlign: 'center' }}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.top_employee_permissions.map((e, i) => (
                        <tr key={e.employee_id} className={i % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd}>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700, color: i < 3 ? '#8b5cf6' : 'var(--text-faint)' }}>{i + 1}</td>
                          <td style={{ padding: '8px 12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <Avatar name={e.name} color="#8b5cf6" bg="var(--brand-light)" />
                              <div>
                                <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{e.name}</div>
                                <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{e.emp_number}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px' }}>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                              {Object.entries(e.by_type).map(([type, count]) => (
                                <span key={type} style={{ fontSize: 9, fontWeight: 600, color: 'white', background: badgeColor(type), padding: '2px 6px', borderRadius: 8 }}>
                                  {type}: {count}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                            <span style={{ fontWeight: 800, fontSize: 14, color: '#8b5cf6' }}>{fmtNum(e.total)}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}

              {/* Leaves Tab */}
              {activeTab === 'leaves' && (
                analytics.top_employee_leaves.length === 0 ? (
                  <EmptyState text="Tidak ada data cuti karyawan" />
                ) : (
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'center', width: 40 }}>#</th>
                        <th style={{ textAlign: 'left' }}>Karyawan</th>
                        <th style={{ textAlign: 'left' }}>Tipe Cuti</th>
                        <th style={{ textAlign: 'center' }}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.top_employee_leaves.map((e, i) => (
                        <tr key={e.employee_id} className={i % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd}>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700, color: i < 3 ? '#3b82f6' : 'var(--text-faint)' }}>{i + 1}</td>
                          <td style={{ padding: '8px 12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <Avatar name={e.name} color="#3b82f6" bg="var(--brand-light)" />
                              <div>
                                <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{e.name}</div>
                                <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{e.emp_number}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px' }}>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                              {Object.entries(e.by_type).map(([type, count]) => (
                                <span key={type} style={{ fontSize: 9, fontWeight: 600, color: 'white', background: badgeColor(type), padding: '2px 6px', borderRadius: 8 }}>
                                  {type}: {count}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                            <span style={{ fontWeight: 800, fontSize: 14, color: '#3b82f6' }}>{fmtNum(e.total)}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}

              {/* Warnings Tab */}
              {activeTab === 'warnings' && (
                analytics.top_employee_warnings.length === 0 ? (
                  <EmptyState text="Tidak ada data surat peringatan" />
                ) : (
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'center', width: 40 }}>#</th>
                        <th style={{ textAlign: 'left' }}>Karyawan</th>
                        <th style={{ textAlign: 'center' }}>Jumlah SP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.top_employee_warnings.map((e, i) => (
                        <tr key={e.employee_id} className={i % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd}>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700, color: i < 3 ? '#f97316' : 'var(--text-faint)' }}>{i + 1}</td>
                          <td style={{ padding: '8px 12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <Avatar name={e.name} color="#f97316" bg="var(--warning-light)" />
                              <div>
                                <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{e.name}</div>
                                <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{e.emp_number}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                            <span style={{ fontWeight: 800, fontSize: 14, color: '#f97316' }}>{fmtNum(e.warning_count)}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}
            </div>
          </div>
        </>
      )}

      {/* Analytics Loading / Error State */}
      {analyticsLoading && (
        <div className={styles.card} style={{ padding: 24, textAlign: 'center', marginBottom: 20 }}>
          <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Memuat analisa wilayah...</div>
        </div>
      )}
      {analyticsError && !analyticsLoading && (
        <div style={{ background: 'var(--danger-light)', borderRadius: 8, border: '1px solid var(--danger)', padding: 16, textAlign: 'center', marginBottom: 20 }}>
          <div style={{ fontSize: 12, color: 'var(--danger)', fontWeight: 600 }}>{analyticsError}</div>
          <button onClick={fetchAnalytics} style={{ marginTop: 8, padding: '4px 12px', borderRadius: 4, background: '#dc2626', color: 'white', border: 'none', cursor: 'pointer', fontSize: 10, fontWeight: 600 }}>
            Coba Lagi
          </button>
        </div>
      )}

      {/* Birthdays & Retirements */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        {/* Birthdays */}
        <div className={styles.card} style={{ overflow: 'hidden' }}>
          <div className={styles.cardHeader}>
            <Cake size={14} color="#ec4899" />
            <span className={styles.cardTitle}>Ultah Bulan Ini</span>
            <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-faint)', background: 'var(--surface-hover)', padding: '2px 8px', borderRadius: 10 }}>{data.birthdays_this_month.length}</span>
          </div>
          <div style={{ maxHeight: 250, overflowY: 'auto' }}>
            {data.birthdays_this_month.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-faint)', fontSize: 11 }}>Tidak ada ultah bulan ini</div>
            ) : data.birthdays_this_month.map((b, i) => (
              <div key={b.id} style={{ padding: '8px 16px', borderBottom: i < data.birthdays_this_month.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--brand-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#db2777', flexShrink: 0 }}>
                  {b.name.charAt(0)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.name}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{b.emp_number} &middot; {b.age} tahun</div>
                </div>
                <div style={{ fontSize: 10, color: '#ec4899', fontWeight: 600, flexShrink: 0 }}>
                  {b.birthday ? new Date(b.birthday).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '-'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Retirements */}
        <div className={styles.card} style={{ overflow: 'hidden' }}>
          <div className={styles.cardHeader}>
            <Briefcase size={14} color="#f59e0b" />
            <span className={styles.cardTitle}>Pensiun Bulan Ini</span>
            <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-faint)', background: 'var(--warning-light)', padding: '2px 8px', borderRadius: 10 }}>{data.retirements_this_month.length}</span>
          </div>
          <div style={{ maxHeight: 250, overflowY: 'auto' }}>
            {data.retirements_this_month.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-faint)', fontSize: 11 }}>Tidak ada pensiun bulan ini</div>
            ) : data.retirements_this_month.map((r, i) => (
              <div key={r.id} style={{ padding: '8px 16px', borderBottom: i < data.retirements_this_month.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--warning-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#d97706', flexShrink: 0 }}>
                  {r.name.charAt(0)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{r.emp_number} &middot; {r.tenure_years} tahun</div>
                </div>
                <div style={{ fontSize: 10, color: '#f59e0b', fontWeight: 600, flexShrink: 0 }}>
                  {r.termination_date ? new Date(r.termination_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '-'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Monthly & Yearly Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className={styles.card} style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Calendar size={14} color="#3b82f6" />
            <span className={styles.cardTitle}>Ringkasan Bulan Ini</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <div style={{ background: 'var(--brand-light)', borderRadius: 6, padding: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#1d4ed8' }}>{fmtNum(data.month.checked_in)}</div>
              <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Hadir</div>
            </div>
            <div style={{ background: 'var(--danger-light)', borderRadius: 6, padding: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#dc2626' }}>{fmtNum(data.month.late)}</div>
              <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Terlambat</div>
            </div>
            <div style={{ background: 'var(--warning-light)', borderRadius: 6, padding: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#ea580c' }}>{fmtNum(data.month.fake_gps)}</div>
              <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Fake GPS</div>
            </div>
          </div>
        </div>

        <div className={styles.card} style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Activity size={14} color="#22c55e" />
            <span className={styles.cardTitle}>Ringkasan Tahun Ini</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <div style={{ background: 'var(--brand-light)', borderRadius: 6, padding: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#1d4ed8' }}>{fmtNum(data.year.checked_in)}</div>
              <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Hadir</div>
            </div>
            <div style={{ background: 'var(--danger-light)', borderRadius: 6, padding: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#dc2626' }}>{fmtNum(data.year.late)}</div>
              <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Terlambat</div>
            </div>
            <div style={{ background: 'var(--warning-light)', borderRadius: 6, padding: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#ea580c' }}>{fmtNum(data.year.fake_gps)}</div>
              <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Fake GPS</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, bg, icon, color }: { label: string; value: string | number; bg: string; icon: React.ReactNode; color?: string }) {
  return (
    <div className={styles.statCard}>
      <div style={{ width: 36, height: 36, borderRadius: 8, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: color || '#3b82f6' }}>
        {icon}
      </div>
      <div>
        <div className={styles.statValue}>{value}</div>
        <div className={styles.statLabel}>{label}</div>
      </div>
    </div>
  );
}

function AnalyticsSummaryCard({ label, value, color, bg, icon }: { label: string; value: string | number; color: string; bg: string; icon: React.ReactNode }) {
  return (
    <div className={styles.analyticsCard} style={{ borderLeft: `3px solid ${color}` }}>
      <div style={{ width: 32, height: 32, borderRadius: 6, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color, flexShrink: 0 }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 16, fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 9, color: 'var(--text-sub)', marginTop: 2 }}>{label}</div>
      </div>
    </div>
  );
}

function Avatar({ name, color, bg }: { name: string; color: string; bg: string }) {
  return (
    <div style={{ width: 28, height: 28, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color, flexShrink: 0 }}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-faint)', fontSize: 11 }}>
      {text}
    </div>
  );
}



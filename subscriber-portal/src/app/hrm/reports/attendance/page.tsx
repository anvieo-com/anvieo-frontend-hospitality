"use client";

import React, { useState, useMemo, useCallback } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Download,
  Printer,
  Search,
  RefreshCw,
  FileSpreadsheet,
  Users,
  MapPin,
  AlertCircle,
  X,
  Loader2,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import styles from './page.module.css';
import LoadingOverlay from "@/components/LoadingOverlay";
import PlacementFilter from '@/components/PlacementFilter';
import { addPlacementParams, NO_PLACEMENT } from '@/lib/placement';
import { usePerm } from '@/components/PermissionGate';

interface AttendanceLog {
  attendance_date: string;
  status: string;
  /** Cabang absen masuk; tidak ada untuk absensi sebelum cabang dicatat. */
  branch_name?: string;
  is_away?: boolean;
}

interface HolidayInfo {
  date: string;
  name: string;
}

interface EmployeeAttendance {
  id: string;
  name: string;
  emp_number: string;
  id_gudang: string;
  nama_gudang: string;
  org_name: string;
  wilayah_name: string;
  cabang_name: string;
  gudang_name: string;
  shift_list: string[];
  attendance_logs: AttendanceLog[];
}

/** Jumlah hari absen per cabang, terbanyak lebih dulu. */
function branchDays(logs: AttendanceLog[]): string {
  const days = new Map<string, number>();
  logs.forEach(log => {
    if (log.branch_name) days.set(log.branch_name, (days.get(log.branch_name) || 0) + 1);
  });
  return [...days].sort((a, b) => b[1] - a[1]).map(([name, count]) => `${name}: ${count} hari`).join(', ');
}

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default function AttendanceReportPage() {
  const { canPrint } = usePerm('/hrm/reports/attendance');
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const formatDateString = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const [fromDate, setFromDate] = useState<string>(formatDateString(firstDayOfMonth));
  const [toDate, setToDate] = useState<string>(formatDateString(today));
  const [place, setPlace] = useState(NO_PLACEMENT);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [reportData, setReportData] = useState<EmployeeAttendance[]>([]);
  const [holidays, setHolidays] = useState<HolidayInfo[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [penanggungJawab, setPenanggungJawab] = useState<string>('');
  const [modalValidationError, setModalValidationError] = useState<string>('');

  const handleFetchReport = async () => {
    setLoading(true);
    setError(null);
    setHasSearched(true);
    try {
      const params = new URLSearchParams();
      if (fromDate) params.set('from_date', fromDate);
      if (toDate) params.set('to_date', toDate);
      addPlacementParams(params, place);
      const qs = params.toString();
      const url = `/hrm/reports/attendance-matrix${qs ? '?' + qs : ''}`;
      const res = await apiRequest(url);
      if (res && res.status === 'success' && Array.isArray(res.data)) {
        setReportData(res.data);
        setHolidays(Array.isArray(res.holidays) ? res.holidays : []);
        const uniqueGroups = Array.from(new Set(res.data.map((emp: EmployeeAttendance) => emp.nama_gudang))) as string[];
        const initialExpanded: Record<string, boolean> = {};
        uniqueGroups.forEach(g => {
          initialExpanded[g] = true;
        });
        setExpandedGroups(initialExpanded);
      } else {
        setReportData([]);
        setHolidays([]);
        setError(res?.message || 'Gagal memproses data absensi.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Koneksi ke server terputus. Silakan coba beberapa saat lagi.');
    } finally {
      setLoading(false);
    }
  };

  const dateRange = useMemo(() => {
    if (!fromDate || !toDate) return [];
    const dates: { fullDate: string; dateNum: number; dayName: string; isWeekend: boolean; isHoliday: boolean; holidayName: string }[] = [];
    const start = new Date(fromDate);
    const end = new Date(toDate);
    const holidayMap = new Map(holidays.map(h => [h.date, h.name]));

    const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    let current = new Date(start);
    while (current <= end) {
      const dateStr = formatDateString(current);
      const dayIndex = current.getDay();
      dates.push({
        fullDate: dateStr,
        dateNum: current.getDate(),
        dayName: dayNames[dayIndex],
        isWeekend: dayIndex === 0 || dayIndex === 6,
        isHoliday: holidayMap.has(dateStr),
        holidayName: holidayMap.get(dateStr) || '',
      });
      current.setDate(current.getDate() + 1);
    }
    return dates;
  }, [fromDate, toDate, holidays]);

  const headerMeta = useMemo(() => {
    if (dateRange.length === 0) return { years: [], months: [], weeks: [] };

    const years: { label: string; span: number }[] = [];
    const months: { label: string; span: number }[] = [];
    const weeks: { label: string; span: number }[] = [];

    const monthNames = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];

    let currentYear = '';
    let currentMonth = '';
    let yearSpan = 0;
    let monthSpan = 0;

    dateRange.forEach((d, index) => {
      const dt = new Date(d.fullDate);
      const yStr = String(dt.getFullYear());
      const mStr = `${monthNames[dt.getMonth()]} ${dt.getFullYear()}`;

      if (yStr !== currentYear) {
        if (currentYear !== '') {
          years.push({ label: currentYear, span: yearSpan });
        }
        currentYear = yStr;
        yearSpan = 1;
      } else {
        yearSpan++;
      }

      if (mStr !== currentMonth) {
        if (currentMonth !== '') {
          months.push({ label: currentMonth, span: monthSpan });
        }
        currentMonth = mStr;
        monthSpan = 1;
      } else {
        monthSpan++;
      }

      if (index === dateRange.length - 1) {
        years.push({ label: currentYear, span: yearSpan });
        months.push({ label: currentMonth, span: monthSpan });
      }
    });

    let weekIndex = 1;
    for (let i = 0; i < dateRange.length; i += 7) {
      const remaining = dateRange.length - i;
      const span = remaining >= 7 ? 7 : remaining;
      weeks.push({ label: `Mgu ${weekIndex++}`, span });
    }

    return { years, months, weeks };
  }, [dateRange]);

  const getGroupKey = useCallback((emp: EmployeeAttendance): string => {
    if (place.gudang) return emp.gudang_name || 'LAINNYA';
    if (place.cabang) return emp.cabang_name || 'LAINNYA';
    if (place.wilayah) return emp.wilayah_name || 'LAINNYA';
    return emp.org_name || 'LAINNYA';
  }, [place]);

  const groupedEmployees = useMemo(() => {
    const groups: Record<string, EmployeeAttendance[]> = {};

    const query = searchQuery.trim().toLowerCase();
    const filtered = reportData.filter(emp => {
      if (!query) return true;
      return (
        emp.name.toLowerCase().includes(query) ||
        emp.emp_number.toLowerCase().includes(query) ||
        emp.nama_gudang.toLowerCase().includes(query)
      );
    });

    filtered.forEach(emp => {
      const gName = getGroupKey(emp);
      if (!groups[gName]) {
        groups[gName] = [];
      }
      groups[gName].push(emp);
    });

    return groups;
  }, [reportData, searchQuery, getGroupKey]);

  const groupMetrics = useMemo(() => {
    const metrics: Record<string, {
      totalS: number;
      totalC: number;
      totalA: number;
      totalM: number;
      dailyCounts: Record<string, { S: number; C: number; A: number; M: number }>;
    }> = {};

    Object.entries(groupedEmployees).forEach(([gName, emps]) => {
      let totalS = 0;
      let totalC = 0;
      let totalA = 0;
      let totalM = 0;
      const dailyCounts: Record<string, { S: number; C: number; A: number; M: number }> = {};

      dateRange.forEach(d => {
        dailyCounts[d.fullDate] = { S: 0, C: 0, A: 0, M: 0 };
      });

      emps.forEach(emp => {
        emp.attendance_logs.forEach(log => {
          const dateStr = log.attendance_date;
          if (!dailyCounts[dateStr]) return;

          const st = log.status;
          if (st === 'S') {
            totalS++;
            dailyCounts[dateStr].S++;
          } else if (st === 'C') {
            totalC++;
            dailyCounts[dateStr].C++;
          } else if (st === 'A') {
            totalA++;
            dailyCounts[dateStr].A++;
          } else if (st === 'M') {
            totalM++;
            dailyCounts[dateStr].M++;
          }
        });
      });

      metrics[gName] = { totalS, totalC, totalA, totalM, dailyCounts };
    });

    return metrics;
  }, [groupedEmployees, dateRange]);

  const globalMetrics = useMemo(() => {
    let grandS = 0;
    let grandC = 0;
    let grandA = 0;
    let grandM = 0;
    const dailyCounts: Record<string, { S: number; C: number; A: number; M: number }> = {};

    dateRange.forEach(d => {
      dailyCounts[d.fullDate] = { S: 0, C: 0, A: 0, M: 0 };
    });

    Object.values(groupedEmployees).flat().forEach(emp => {
      emp.attendance_logs.forEach(log => {
        const dateStr = log.attendance_date;
        if (!dailyCounts[dateStr]) return;

        const st = log.status;
        if (st === 'S') {
          grandS++;
          dailyCounts[dateStr].S++;
        } else if (st === 'C') {
          grandC++;
          dailyCounts[dateStr].C++;
        } else if (st === 'A') {
          grandA++;
          dailyCounts[dateStr].A++;
        } else if (st === 'M') {
          grandM++;
          dailyCounts[dateStr].M++;
        }
      });
    });

    return { grandS, grandC, grandA, grandM, dailyCounts };
  }, [groupedEmployees, dateRange]);

  const handleResetFilters = () => {
    setFromDate(formatDateString(firstDayOfMonth));
    setToDate(formatDateString(today));
    setPlace(NO_PLACEMENT);
    setSearchQuery('');
    setReportData([]);
    setHolidays([]);
    setHasSearched(false);
    setError(null);
  };

  const toggleGroup = (gName: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [gName]: !prev[gName]
    }));
  };

  const handleExportExcel = () => {
    if (!penanggungJawab.trim()) {
      setModalValidationError('Nama Penanggung Jawab wajib diisi.');
      return;
    }
    setModalValidationError('');
    setIsExportModalOpen(false);

    let html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta http-equiv="content-type" content="application/vnd.ms-excel; charset=UTF-8">
        <style>
          table { border-collapse: collapse; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; font-size: 11px; }
          th { border: 1px solid #94a3b8; background-color: #0f172a; color: #ffffff; text-align: center; font-weight: bold; padding: 6px; }
          td { border: 1px solid #cbd5e1; text-align: center; padding: 5px; }
          .title { font-size: 16px; font-weight: bold; text-align: left; color: #0f172a; }
          .meta { font-size: 11px; text-align: left; color: #475569; }
          .group-row { background-color: #e2e8f0; font-weight: bold; text-align: left; color: #0f172a; }
          .emp-cell { text-align: left; font-weight: bold; }
          .badge-m { background-color: #22c55e; color: white; font-weight: bold; border-radius: 50%; }
          .badge-s { background-color: #f97316; color: white; font-weight: bold; }
          .badge-c { background-color: #3b82f6; color: white; font-weight: bold; }
          .badge-i { background-color: #a855f7; color: white; font-weight: bold; }
          .badge-a { background-color: #ef4444; color: white; font-weight: bold; }
          .badge-h { background-color: #f97316; color: white; font-weight: bold; }
          .pct-low { background-color: #fecaca; color: #b91c1c; font-weight: bold; }
          .pct-med { background-color: #fef08a; color: #a16207; font-weight: bold; }
          .pct-high { background-color: #bbf7d0; color: #15803d; font-weight: bold; }
          .pct-holiday { background-color: #ffedd5; color: #ea580c; font-weight: bold; }
          .summary-title { font-weight: bold; background-color: #f1f5f9; color: #0f172a; }
          .summary-cell { font-weight: bold; background-color: #f1f5f9; }
          .sig-table { margin-top: 30px; border: none !important; }
          .sig-table td { border: none !important; text-align: left; }
        </style>
      </head>
      <body>
        <table>
          <tr>
            <td colspan="${dateRange.length + 6}" class="title">LAPORAN REKAPITULASI PRESENSI KARYAWAN</td>
          </tr>
          <tr>
            <td colspan="${dateRange.length + 6}" class="meta">Periode Absensi: ${fromDate} s/d ${toDate}</td>
          </tr>
          <tr>
            <td colspan="${dateRange.length + 6}" class="meta">Penanggung Jawab: ${penanggungJawab.toUpperCase()}</td>
          </tr>
          <tr><td colspan="${dateRange.length + 6}"></td></tr>
          
          <thead>
            <tr>
              <th rowspan="4" style="width: 250px;">NAMA KARYAWAN & NIP</th>
              ${headerMeta.years.map(y => `<th colspan="${y.span}">${y.label}</th>`).join('')}
              <th colspan="4" rowspan="3" style="background-color: #0f172a; color: white; font-weight: bold;">REKAP ABSENSI</th>
              <th rowspan="4" style="width: 260px;">CABANG ABSEN</th>
            </tr>
            <tr>
              ${headerMeta.months.map(m => `<th colspan="${m.span}">${m.label}</th>`).join('')}
            </tr>
            <tr>
              ${headerMeta.weeks.map(w => `<th colspan="${w.span}">${w.label}</th>`).join('')}
            </tr>
            <tr>
              ${dateRange.map(d => `<th style="width: 45px; ${d.isWeekend ? 'background-color: #ef4444; color: white;' : d.isHoliday ? 'background-color: #f97316; color: white;' : ''}">${d.dateNum}<br>${d.dayName}</th>`).join('')}
              <th style="width: 40px; background-color: #1e293b; color: white;">S</th>
              <th style="width: 40px; background-color: #1e293b; color: white;">C</th>
              <th style="width: 40px; background-color: #1e293b; color: white;">A</th>
              <th style="width: 45px; background-color: #1e293b; color: white;">KERJA</th>
            </tr>
          </thead>
          
          <tbody>
    `;

    Object.entries(groupedEmployees).forEach(([gName, emps]) => {
      html += `
        <tr>
          <td colspan="${dateRange.length + 6}" class="group-row">${gName}</td>
        </tr>
      `;

      emps.forEach(emp => {
        let sCount = 0, cCount = 0, aCount = 0, kerjaCount = 0;

        const cells = dateRange.map(d => {
          const log = emp.attendance_logs.find(l => l.attendance_date === d.fullDate);
          const st = log?.status || '';

          let styleClass = '';
          if (st === 'M') {
            kerjaCount++;
            styleClass = 'badge-m';
          } else if (st === 'S') {
            sCount++;
            styleClass = 'badge-s';
          } else if (st === 'C') {
            cCount++;
            styleClass = 'badge-c';
          } else if (st === 'I') {
            styleClass = 'badge-i';
          } else if (st === 'H') {
            styleClass = 'badge-h';
          } else if (st === 'A') {
            aCount++;
            styleClass = 'badge-a';
          }

          return `<td class="${styleClass}">${st}</td>`;
        }).join('');

        html += `
          <tr>
            <td class="emp-cell">${emp.name} (${emp.emp_number})</td>
            ${cells}
            <td style="font-weight: bold; background-color: #f1f5f9;">${sCount || ''}</td>
            <td style="font-weight: bold; background-color: #f1f5f9;">${cCount || ''}</td>
            <td style="font-weight: bold; background-color: #f1f5f9;">${aCount || ''}</td>
            <td style="font-weight: bold; background-color: #f1f5f9;">${kerjaCount || ''}</td>
            <td style="text-align: left;">${escapeHtml(branchDays(emp.attendance_logs))}</td>
          </tr>
        `;
      });

      const metrics = groupMetrics[gName];
      const subtotalCells = dateRange.map(d => {
        const counts = metrics.dailyCounts[d.fullDate];
        const totalEmployees = emps.length;
        let pct = 0;
        if (totalEmployees > 0 && !d.isHoliday) {
          pct = Math.round((counts.M / totalEmployees) * 100);
        }

        let pctClass = 'pct-high';
        if (d.isWeekend) {
          pctClass = 'pct-high';
        } else if (d.isHoliday) {
          pctClass = 'pct-holiday';
        } else if (pct <= 30) {
          pctClass = 'pct-low';
        } else if (pct <= 70) {
          pctClass = 'pct-med';
        }

        return `<td class="${pctClass}">${d.isHoliday ? 'Libur' : `${pct}%`}</td>`;
      }).join('');

      html += `
        <tr style="background-color: #f8fafc; font-weight: bold;">
          <td style="text-align: center;">% KEHADIRAN</td>
          ${subtotalCells}
          <td style="background-color: #f1f5f9;">${metrics.totalS}</td>
          <td style="background-color: #f1f5f9;">${metrics.totalC}</td>
          <td style="background-color: #f1f5f9;">${metrics.totalA}</td>
          <td style="background-color: #f1f5f9;">${metrics.totalM}</td>
          <td></td>
        </tr>
      `;
    });

    const grandCells = dateRange.map(d => {
      const counts = globalMetrics.dailyCounts[d.fullDate];
      return `
        <td style="background-color: #f1f5f9; font-weight: bold;">
          M:${counts.M || 0}<br>
          S:${counts.S || 0}<br>
          C:${counts.C || 0}<br>
          A:${counts.A || 0}
        </td>
      `;
    }).join('');

    html += `
        <tr style="background-color: #e2e8f0; font-weight: bold;">
          <td class="summary-title" style="text-align: center;">TOTAL REKAP</td>
          ${grandCells}
          <td class="summary-cell">${globalMetrics.grandS}</td>
          <td class="summary-cell">${globalMetrics.grandC}</td>
          <td class="summary-cell">${globalMetrics.grandA}</td>
          <td class="summary-cell">${globalMetrics.grandM}</td>
          <td></td>
        </tr>
      </tbody>
    </table>

    <table class="sig-table" style="margin-top: 40px; width: 100%; border: none;">
      <tr>
        <td colspan="3" style="border: none !important;"></td>
        <td colspan="${dateRange.length + 2}" style="text-align: right; border: none !important; font-weight: bold; font-size: 12px;">
          Jakarta, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br><br><br><br>
          <u>${penanggungJawab.toUpperCase()}</u><br>
          Penanggung Jawab Absensi
        </td>
      </tr>
    </table>
    </body>
    </html>
    `;

    const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Laporan_Absensi_${fromDate}_to_${toDate}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.container}>
      <header className={styles.headerFilters}>
        <div className={styles.filterRow}>
          <div className={styles.filterField}>
            <span className={styles.filterLabel}>Dari:</span>
            <input
              type="date"
              className={styles.filterInput}
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
            />
          </div>

          <div className={styles.filterField}>
            <span className={styles.filterLabel}>Sampai:</span>
            <input
              type="date"
              className={styles.filterInput}
              value={toDate}
              min={fromDate}
              onChange={e => setToDate(e.target.value)}
            />
          </div>

          <PlacementFilter value={place} onChange={setPlace} />

          <div className={styles.actionButtonGroup}>
            <button
              className={`${styles.actionBtn} ${styles.btnPrimary}`}
              onClick={handleFetchReport}
              disabled={loading}
            >
              {loading ? <Loader2 className="animate-spin" size={14} /> : <Search size={14} />}
              <span>Tampilkan Laporan</span>
            </button>

            <button
              className={`${styles.actionBtn} ${styles.btnSecondary}`}
              onClick={handleResetFilters}
            >
              <RefreshCw size={14} />
              <span>Reset</span>
            </button>

            {canPrint && reportData.length > 0 && (
              <button
                className={`${styles.actionBtn} ${styles.btnExcel}`}
                onClick={() => {
                  setPenanggungJawab('');
                  setModalValidationError('');
                  setIsExportModalOpen(true);
                }}
              >
                <FileSpreadsheet size={14} />
                <span>Unduh Excel</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className={styles.layoutContainer}>
        <main className={styles.mainContent}>
          {loading ? (
            <div className={styles.loadingContainer} style={{ position: 'relative' }}>
              <LoadingOverlay loading={loading} text="Mengompilasi lembar rekapitulasi data absensi..." />
            </div>
          ) : error ? (
            <div className={styles.emptyStateWrapper}>
              <div className={styles.emptyState}>
                <AlertCircle size={44} style={{ color: '#ef4444' }} />
                <h3 className={styles.emptyTitle}>Terjadi Kesalahan</h3>
                <p className={styles.emptyDesc}>{error}</p>
              </div>
            </div>
          ) : reportData.length === 0 ? (
            <div className={styles.emptyStateWrapper}>
              <div className={styles.emptyState}>
                <Calendar className={styles.emptyIcon} size={48} />
                <h3 className={styles.emptyTitle}>
                  {hasSearched ? 'Data Tidak Ditemukan' : 'Tampilkan Lembar Laporan'}
                </h3>
                <p className={styles.emptyDesc}>
                  {hasSearched
                    ? 'Tidak ada data presensi karyawan yang cocok dengan kriteria filter yang dipilih.'
                    : 'Silakan tentukan rentang tanggal dan filter organisasi pada panel filter, lalu klik "Tampilkan Laporan".'}
                </p>
              </div>
            </div>
          ) : (
            <div className={styles.gridContainer}>
              <table className={styles.roomGrid}>
                <thead>
                  <tr>
                    <th rowSpan={4} className={styles.employeeHeader}>
                      <div className={styles.searchContainer}>
                        <span className={styles.searchLabel}>Cari Karyawan</span>
                        <div className={styles.searchWrapper}>
                          <input 
                            type="text" 
                            className={styles.searchInput}
                            placeholder="Nama, NIP, atau Gudang..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                          />
                          {searchQuery && (
                            <button
                              className={styles.clearSearchBtn}
                              onClick={() => setSearchQuery('')}
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                    </th>
                    {headerMeta.years.map((y, idx) => (
                      <th key={`y-${y.label}-${idx}`} colSpan={y.span} className={styles.yearCell}>
                        {y.label}
                      </th>
                    ))}
                    <th colSpan={4} rowSpan={3} className={styles.keteranganHeader}>
                      Keterangan Absensi
                    </th>
                  </tr>

                  <tr>
                    {headerMeta.months.map((m, idx) => (
                      <th key={idx} colSpan={m.span} className={styles.monthCell}>
                        {m.label}
                      </th>
                    ))}
                  </tr>

                  <tr>
                    {headerMeta.weeks.map((w, idx) => (
                      <th key={idx} colSpan={w.span} className={styles.weekCell}>
                        {w.label}
                      </th>
                    ))}
                  </tr>

                  <tr>
                    {dateRange.map((d) => (
                      <th
                        key={d.fullDate}
                        className={`${styles.dateCell} ${d.isWeekend ? styles.weekendHeader : d.isHoliday ? styles.holidayHeader : ''}`}
                        title={d.isHoliday ? d.holidayName : ''}
                      >
                        {d.dateNum}
                        <br />
                        {d.dayName}
                      </th>
                    ))}
                    <th className={styles.keteranganCol}>S</th>
                    <th className={styles.keteranganCol}>C</th>
                    <th className={styles.keteranganCol}>A</th>
                    <th className={styles.keteranganCol}>Kerja</th>
                  </tr>
                </thead>

                <tbody>
                  {Object.entries(groupedEmployees).map(([groupName, employees]) => {
                    const isExpanded = expandedGroups[groupName] !== false;
                    const groupMetric = groupMetrics[groupName];
                    const groupId = `group-${groupName.replace(/\s+/g, '-').toLowerCase()}`;

                    return (
                      <React.Fragment key={groupName}>
                        <tr
                          className={styles.groupHeaderRow}
                          onClick={() => toggleGroup(groupName)}
                        >
                          <td
                            colSpan={dateRange.length + 5}
                            className={styles.groupHeaderCell}
                          >
                            <div className={styles.groupHeaderContent}>
                              {isExpanded ? (
                                <ChevronDown className={styles.chevronIcon} size={14} />
                              ) : (
                                <ChevronRight className={styles.chevronIcon} size={14} />
                              )}
                              <span>{groupName}</span>
                              <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'lowercase', fontWeight: 500 }}>
                                ({employees.length} karyawan)
                              </span>
                            </div>
                          </td>
                        </tr>

                        {isExpanded && employees.map(emp => {
                          let sCount = 0;
                          let cCount = 0;
                          let aCount = 0;
                          let kerjaCount = 0;
                          const awayDays = emp.attendance_logs.filter(log => log.is_away).length;

                          emp.attendance_logs.forEach(log => {
                            if (log.status === 'M') kerjaCount++;
                            else if (log.status === 'S') sCount++;
                            else if (log.status === 'C') cCount++;
                            else if (log.status === 'A') aCount++;
                          });

                          return (
                            <tr key={emp.id} className={styles.roomRow}>
                              <td className={styles.employeeCell}>
                                <div className={styles.employeeInline}>
                                  <div className={styles.employeeNameRow}>
                                    <span className={styles.employeeName}>{emp.name}</span>
                                    <span className={styles.employeeNip}>• {emp.emp_number}</span>
                                  </div>
                                  {awayDays > 0 && <span className={styles.awayBranches} title={branchDays(emp.attendance_logs)}>Di cabang lain: {awayDays} hari</span>}
                                </div>
                              </td>

                              {dateRange.map((d) => {
                                const log = emp.attendance_logs.find(l => l.attendance_date === d.fullDate);
                                const status = log ? log.status : '';

                                let cellClass = styles.dayCell;
                                if (d.isWeekend) {
                                  cellClass = `${styles.dayCell} ${styles.weekendCell}`;
                                } else if (d.isHoliday) {
                                  cellClass = `${styles.dayCell} ${styles.holidayCell}`;
                                }

                                return (
                                  <td key={d.fullDate} className={cellClass}>
                                    {status && (
                                      <span title={log?.branch_name && `Absen di ${log.branch_name}`} className={`${styles.statusBadge} ${log?.is_away ? styles.awayBadge : ''} ${
                                        status === 'M' ? styles.badgeM :
                                        status === 'S' ? styles.badgeS :
                                        status === 'C' ? styles.badgeC :
                                        status === 'I' ? styles.badgeI :
                                        status === 'H' ? styles.badgeH :
                                        styles.badgeA
                                      }`}>
                                        {status}
                                      </span>
                                    )}
                                  </td>
                                );
                              })}

                              <td className={styles.summaryCountCell}>{sCount || ''}</td>
                              <td className={styles.summaryCountCell}>{cCount || ''}</td>
                              <td className={styles.summaryCountCell}>{aCount || ''}</td>
                              <td className={`${styles.summaryCountCell} ${styles.summaryKerjaCell}`}>
                                {kerjaCount || ''}
                              </td>
                            </tr>
                          );
                        })}

                        {isExpanded && (
                          <tr className={styles.subtotalRow}>
                            <td className={styles.subtotalEmployeeCell}>
                              % KEHADIRAN
                            </td>

                            {dateRange.map((d) => {
                              const counts = groupMetric.dailyCounts[d.fullDate];
                              const totalEmployees = employees.length;
                              let percentage = 0;
                              if (totalEmployees > 0 && !d.isHoliday) {
                                percentage = Math.round((counts.M / totalEmployees) * 100);
                              }

                              let colorClass = styles.pctHigh;
                              if (d.isWeekend) {
                                colorClass = styles.pctHigh;
                              } else if (d.isHoliday) {
                                colorClass = styles.pctHoliday;
                              } else if (percentage <= 30) {
                                colorClass = styles.pctLow;
                              } else if (percentage <= 70) {
                                colorClass = styles.pctMed;
                              }

                              return (
                                <td key={d.fullDate} style={{ padding: 0 }}>
                                  <div className={`${styles.pctCell} ${colorClass}`}>
                                    {d.isHoliday ? 'Libur' : `${percentage}%`}
                                  </div>
                                </td>
                              );
                            })}

                            <td className={styles.summaryCountCell}>{groupMetric.totalS}</td>
                            <td className={styles.summaryCountCell}>{groupMetric.totalC}</td>
                            <td className={styles.summaryCountCell}>{groupMetric.totalA}</td>
                            <td className={`${styles.summaryCountCell} ${styles.summaryKerjaCell}`}>
                              {groupMetric.totalM}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>

                <tfoot>
                  <tr className={styles.summaryRow}>
                    <td className={styles.summaryHeaderCell}>
                      TOTAL REKAP
                    </td>

                    {dateRange.map((d) => {
                      const counts = globalMetrics.dailyCounts[d.fullDate];
                      return (
                        <td key={d.fullDate} className={d.isHoliday ? styles.holidayCell : ''}>
                          <div className={styles.dailySumContainer}>
                            <div className={styles.dailySumGrid}>
                              {counts.M > 0 && <span className={`${styles.dailySumBadge} ${styles.sumBadgeM}`}>M:{counts.M}</span>}
                              {counts.S > 0 && <span className={`${styles.dailySumBadge} ${styles.sumBadgeS}`}>S:{counts.S}</span>}
                              {counts.C > 0 && <span className={`${styles.dailySumBadge} ${styles.sumBadgeC}`}>C:{counts.C}</span>}
                              {counts.A > 0 && <span className={`${styles.dailySumBadge} ${styles.sumBadgeA}`}>A:{counts.A}</span>}
                            </div>
                          </div>
                        </td>
                      );
                    })}

                    <td className={styles.summaryCountCell} style={{ fontSize: '11px' }}>{globalMetrics.grandS}</td>
                    <td className={styles.summaryCountCell} style={{ fontSize: '11px' }}>{globalMetrics.grandC}</td>
                    <td className={styles.summaryCountCell} style={{ fontSize: '11px' }}>{globalMetrics.grandA}</td>
                    <td className={`${styles.summaryCountCell} ${styles.summaryKerjaCell}`} style={{ fontSize: '11px' }}>
                      {globalMetrics.grandM}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {reportData.length > 0 && !loading && (
            <footer className={styles.legend}>
              <div className={styles.legendItem}>
                <div className={`${styles.legendDot} ${styles.dotWeekend}`}></div>
                <span>Hari Sabtu / Minggu</span>
              </div>
              <div className={styles.legendItem}>
                <div className={`${styles.legendDot} ${styles.dotHoliday}`}></div>
                <span>Hari Libur Nasional</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendBadge} ${styles.badgeM}`}>M</span>
                <span>Masuk (Present / Late)</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendBadge} ${styles.badgeM} ${styles.awayBadge}`}>M</span>
                <span>Masuk di cabang lain</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendBadge} ${styles.badgeS}`}>S</span>
                <span>Sakit (Sick Leave)</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendBadge} ${styles.badgeC}`}>C</span>
                <span>Cuti (Annual Leave)</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendBadge} ${styles.badgeI}`}>I</span>
                <span>Izin (Approved Permission)</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendBadge} ${styles.badgeH}`}>H</span>
                <span>Hari Libur (Holiday)</span>
              </div>
              <div className={styles.legendItem}>
                <span className={`${styles.legendBadge} ${styles.badgeA}`}>A</span>
                <span>Alpha (Tanpa Keterangan)</span>
              </div>
            </footer>
          )}
        </main>
      </div>

      {isExportModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className={styles.modalTitle}>Download Rekap Absensi</h3>
              <button
                onClick={() => setIsExportModalOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={18} />
              </button>
            </div>

            <p className={styles.modalDescription}>
              Masukkan nama Penanggung Jawab Absensi yang akan tercantum pada tanda tangan lembar dokumen Excel hasil cetak.
            </p>

            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Nama Penanggung Jawab</label>
              <input
                type="text"
                className={styles.filterInput}
                placeholder="Contoh: Budi Santoso, S.Psi"
                value={penanggungJawab}
                onChange={e => setPenanggungJawab(e.target.value)}
              />
            </div>

            <div className={styles.validationMsg}>
              {modalValidationError}
            </div>

            <div className={styles.modalActions}>
              <button
                className={`${styles.btnModal} ${styles.btnModalCancel}`}
                onClick={() => setIsExportModalOpen(false)}
              >
                Batal
              </button>
              <button
                className={`${styles.btnModal} ${styles.btnModalConfirm}`}
                onClick={handleExportExcel}
              >
                Unduh Excel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

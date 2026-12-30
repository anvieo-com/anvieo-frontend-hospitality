'use client';

import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { 
  Clock, MapPin, AlertCircle, Signal, Battery, Smartphone, Wifi, ShieldAlert,
  Loader2, Calendar, Search, SlidersHorizontal, RefreshCw,
  ArrowRight, Check, X, CalendarDays, History, FileSpreadsheet,
  CheckCircle2, TimerOff, Umbrella, FileText, Thermometer,
  UserX, AlarmClock, ShieldX, Navigation, CircleCheck, CircleX, CircleDot, Edit3,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, LogIn, LogOut
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import styles from './absensi.module.css';
import LoadingOverlay from "@/components/LoadingOverlay";
import MapModal from "@/components/MapModal";
import { getLocalDateIso } from '@/lib/hotelDateUtils';
import { formatInZone, fromZonedInput, toZonedInput, zoneLabel, zonedDate } from '@/lib/zonedTime';
import { usePerm } from '@/components/PermissionGate';

interface AttendanceLog {
  id: string;
  employee_id: string;
  employee_name: string;
  employee_nik: string;
  employee_foto?: string;
  employee_position?: string;
  cabang_name?: string;
  unit_bisnis_name?: string;
  wilayah_name?: string;
  gudang_name?: string;
  shift_name?: string;
  shift_id?: number;
  shifts?: { shift_id?: number; code?: string; name?: string; start_time?: string; end_time?: string; color?: string; shift_sequence?: number }[];
  attendance_date: string;
  
  clock_in?: string;
  clock_in_lat?: number;
  clock_in_lng?: number;
  clock_in_address?: string;
  clock_in_notes?: string;
  clock_in_image_id?: string;
  clock_in_is_outside_radius?: boolean;
  clock_in_is_fake_gps?: boolean;
  clock_in_gps_accuracy?: number;
  clock_in_battery?: number;
  clock_in_signal_strength?: number;
  
  clock_out?: string;
  clock_out_lat?: number;
  clock_out_lng?: number;
  clock_out_address?: string;
  clock_out_notes?: string;
  clock_out_image_id?: string;
  clock_out_is_outside_radius?: boolean;
  clock_out_is_fake_gps?: boolean;
  clock_out_gps_accuracy?: number;
  clock_out_battery?: number;
  clock_out_signal_strength?: number;
  
  is_late?: boolean;
  is_early?: boolean;
  late_length?: number;
  early_length?: number;
  work_duration_min?: number;
  status?: string;
  timezone?: string;
  // Multi-shift: terisi saat karyawan punya >1 shift di tanggal yang sama
  shift_sequence?: number;
  shift_total?: number;
  device_id?: string;
  signal_name?: string;
  signal_ssid?: string;
  signal_rssi?: string;
  os?: string;
  os_version?: string;
  device?: string;
  device_name?: string;
  is_deep_fake?: boolean;
  edited_at?: string;
  edited_by?: string;
  edit_reason?: string;
  edited_by_name?: string;
  edited_by_approval?: boolean;
}

const editorName = (log: { edited_by_name?: string }) => log.edited_by_name || 'akun yang sudah dihapus';

interface Select2Option {
  value: string | number;
  label: string;
}

const Select2: React.FC<{
  value: string;
  onChange: (value: string) => void;
  options: Select2Option[];
  placeholder?: string;
}> = ({ value, onChange, options, placeholder = 'Semua...' }) => {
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
          minHeight: '34px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1',
          borderRadius: '6px', padding: '5px 8px', fontSize: '12px', color: selectedOption ? '#0f172a' : '#94a3b8',
          position: 'relative', userSelect: 'none', width: '100%',
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span style={{ fontSize: '8px', color: '#64748b', marginLeft: 4 }}>▼</span>
      </div>

      {isOpen && typeof document !== 'undefined' && ReactDOM.createPortal(
        <>
          <div onClick={() => setIsOpen(false)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, background: 'transparent' }} />
          <div style={{
            position: 'absolute', top: `${coords.top + 4}px`, left: `${coords.left}px`, width: `${coords.width}px`,
            backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px',
            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', zIndex: 100000,
            display: 'flex', flexDirection: 'column', maxHeight: '240px', overflow: 'hidden'
          }}>
            <div style={{ padding: '6px', borderBottom: '1px solid #f1f5f9' }} onClick={e => e.stopPropagation()}>
              <input type="text" autoFocus placeholder="Cari..." value={search} onChange={e => setSearch(e.target.value)}
                style={{ width: '100%', padding: '5px 8px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '12px', outline: 'none', color: '#0f172a', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ overflowY: 'auto', flex: 1 }}>
              <div
                onClick={() => { onChange(''); setIsOpen(false); setSearch(''); }}
                style={{
                  padding: '6px 10px', fontSize: '12px', cursor: 'pointer', color: !value ? '#2563eb' : '#64748b',
                  backgroundColor: !value ? '#eff6ff' : 'transparent', fontWeight: !value ? 600 : 400,
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = !value ? '#eff6ff' : 'transparent'}
              >
                {placeholder}
              </div>
              {filtered.map((opt, idx) => (
                <div key={`${opt.value}-${idx}`}
                  onClick={() => { onChange(String(opt.value)); setIsOpen(false); setSearch(''); }}
                  style={{
                    padding: '6px 10px', fontSize: '12px', cursor: 'pointer',
                    color: String(opt.value) === String(value) ? '#2563eb' : '#334155',
                    backgroundColor: String(opt.value) === String(value) ? '#eff6ff' : 'transparent',
                    fontWeight: String(opt.value) === String(value) ? 600 : 400,
                  }}
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = String(opt.value) === String(value) ? '#eff6ff' : 'transparent'}
                >
                  {opt.label}
                </div>
              ))}
              {filtered.length === 0 && (
                <div style={{ padding: '10px', textAlign: 'center', fontSize: '11px', color: '#94a3b8' }}>Tidak ada data</div>
              )}
            </div>
          </div>
        </>,
        document.body
      )}
    </>
  );
};

const AVATAR_COLORS = [
  '#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c',
  '#0891b2', '#4f46e5', '#db2777', '#65a30d', '#0d9488',
];

const getInitials = (name: string): string => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

const getAvatarColor = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

// Warna chip shift — pakai warna dari master shift, fallback palet solid berdasarkan id
const SHIFT_CHIP_COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#0d9488', '#db2777', '#4f46e5', '#65a30d', '#0891b2', '#c026d3'];
const getShiftChipColor = (sh: { color?: string; shift_id?: number }): string | undefined => {
  if (sh.color && /^#[0-9a-fA-F]{3,8}$/.test(sh.color)) return sh.color;
  if (sh.shift_id) return SHIFT_CHIP_COLORS[Math.abs(sh.shift_id) % SHIFT_CHIP_COLORS.length];
  return undefined;
};

// Helper untuk mengambil foto kehadiran (clock_in_image_id base64)
const getClockInImage = (log?: AttendanceLog | null): string | null => {
  if (!log) return null;
  const img = log.clock_in_image_id || log.clock_out_image_id;
  if (!img || typeof img !== 'string') return null;
  const trimmed = img.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:') || trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  return `data:image/jpeg;base64,${trimmed}`;
};

const getAttendanceState = (log: AttendanceLog) => {
  if (!log.clock_in) {
    const s = (log.status || '').toLowerCase();
    if (s === 'leave' || s === 'cuti') return { class: 'leave', label: 'Cuti' };
    if (s === 'permission' || s === 'ijin' || s === 'izin') return { class: 'permission', label: 'Izin' };
    if (s === 'sick' || s === 'sakit') return { class: 'sick', label: 'Sakit' };
    if (s === 'absent' || s === 'mangkir') return { class: 'absent', label: 'Mangkir' };
    return { class: 'no_clock_in', label: 'Belum Absen' };
  }
  if (log.is_late && log.is_early) return { class: 'late', label: 'Terlambat & Pulang Cepat' };
  if (log.is_late) return { class: 'late', label: 'Terlambat' };
  if (log.is_early) return { class: 'early', label: 'Pulang Cepat' };
  return { class: 'present', label: 'Tepat Waktu' };
};

const getIndonesianDate = () => {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const now = new Date();
  return `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
};

export default function DailyAttendancePage() {
  const { canUpdate } = usePerm('/hrm/absensi');
  const [activeTab, setActiveTab] = useState<'today' | 'history'>('today');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [logs, setLogs] = useState<AttendanceLog[]>([]);

  // Pencarian hanya jalan saat tombol "Cari Data" ditekan / Enter
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Debounce input pencarian sebelum dikirim ke server
  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(searchQuery.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Cascading org hierarchy filters
  const [jenisBisnisList, setJenisBisnisList] = useState<any[]>([]);
  const [kanwilList, setKanwilList] = useState<any[]>([]);
  const [kancabList, setKancabList] = useState<any[]>([]);
  const [gudangList, setGudangList] = useState<any[]>([]);
  const [allBranches, setAllBranches] = useState<any[]>([]);

  const [filterJenisBisnis, setFilterJenisBisnis] = useState('');
  const [filterKanwil, setFilterKanwil] = useState('');
  const [filterKancab, setFilterKancab] = useState('');
  const [filterGudang, setFilterGudang] = useState('');

  const [availablePeriods, setAvailablePeriods] = useState<{ month: number, year: number }[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [historyDateFrom, setHistoryDateFrom] = useState('');
  const [historyDateTo, setHistoryDateTo] = useState('');

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [totalRecords, setTotalRecords] = useState(0);

  const [stats, setStats] = useState({ total: 0, total_employees: 0, checked_in: 0, checked_out: 0, late: 0, on_time: 0, not_checked_in: 0 });

  const [mapModal, setMapModal] = useState<{ open: boolean; log: AttendanceLog | null }>({ open: false, log: null });

  const [editModal, setEditModal] = useState<{ open: boolean; log: AttendanceLog | null }>({ open: false, log: null });

  const [photoViewer, setPhotoViewer] = useState<{ open: boolean; src: string; name: string } | null>(null);
  const [editClockIn, setEditClockIn] = useState('');
  const [editClockOut, setEditClockOut] = useState('');
  const [editReason, setEditReason] = useState('');
  const [editAgree, setEditAgree] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [genToast, setGenToast] = useState<{ message: string; ok: boolean } | null>(null);

  const indonesianMonths = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  // Fetch jenis bisnis on mount
  useEffect(() => {
    apiRequest('/hrm/karyawan/org-hierarchy').then((data) => {
      if (data && typeof data === 'object') {
        setJenisBisnisList(Array.isArray(data.jenis_bisnis) ? data.jenis_bisnis : []);
      }
    }).catch(console.error);
  }, []);

  // Fetch all branches on mount for lokasi filter
  useEffect(() => {
    apiRequest('/hrm/karyawan/org-hierarchy').then((data) => {
      if (data && typeof data === 'object') {
        const branches: any[] = [];
        if (Array.isArray(data.kanwil)) {
          data.kanwil.forEach((k: any) => {
            if (k.name) branches.push({ id: k.id || k.name, name: k.name, type: 'kanwil' });
          });
        }
        if (Array.isArray(data.kancab)) {
          data.kancab.forEach((k: any) => {
            if (k.name) branches.push({ id: k.id || k.name, name: k.name, type: 'kancab' });
          });
        }
        if (Array.isArray(data.gudang)) {
          data.gudang.forEach((k: any) => {
            if (k.name) branches.push({ id: k.id || k.name, name: k.name, type: 'gudang' });
          });
        }
        setAllBranches(branches);
      }
    }).catch(console.error);
  }, []);

  // Fetch kanwil when jenis_bisnis changes
  useEffect(() => {
    if (!filterJenisBisnis) { setKanwilList([]); return; }
    apiRequest(`/hrm/karyawan/org-hierarchy?jenis_bisnis=${encodeURIComponent(filterJenisBisnis)}`).then((data) => {
      setKanwilList(Array.isArray(data.kanwil) ? data.kanwil : []);
    }).catch(console.error);
  }, [filterJenisBisnis]);

  // Fetch kancab when kanwil changes
  useEffect(() => {
    if (!filterKanwil) { setKancabList([]); return; }
    apiRequest(`/hrm/karyawan/org-hierarchy?jenis_bisnis=${encodeURIComponent(filterJenisBisnis)}&id_prov=${encodeURIComponent(filterKanwil)}`).then((data) => {
      setKancabList(Array.isArray(data.kancab) ? data.kancab : []);
    }).catch(console.error);
  }, [filterKanwil, filterJenisBisnis]);

  // Fetch gudang/workshop ketika kancab dipilih (filter berdasarkan kancab)
  useEffect(() => {
    if (!filterKancab) { setGudangList([]); return; }
    apiRequest(`/hrm/karyawan/org-hierarchy?jenis_bisnis=${encodeURIComponent(filterJenisBisnis)}&id_prov=${encodeURIComponent(filterKanwil)}&id_kab_kota=${encodeURIComponent(filterKancab)}`).then((data) => {
      setGudangList(Array.isArray(data.gudang) ? data.gudang : []);
    }).catch(console.error);
  }, [filterKancab, filterKanwil, filterJenisBisnis]);

  useEffect(() => {
    const fetchAvailablePeriods = async () => {
      try {
        const periods = await apiRequest('/hrm/attendance/history/available-periods');
        setAvailablePeriods(periods || []);
      } catch (err) { console.error('Gagal mengambil periode filter:', err); }
    };
    if (activeTab === 'history') fetchAvailablePeriods();
  }, [activeTab]);

  useEffect(() => {
    if (genToast) {
      const t = setTimeout(() => setGenToast(null), 4500);
      return () => clearTimeout(t);
    }
  }, [genToast]);

  const fetchAttendanceLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const endpoint = activeTab === 'today' ? '/hrm/attendance' : '/hrm/attendance/history';
      let url = `${endpoint}?page=${page}&limit=${limit}`;
      
      if (activeTab === 'history') {
        if (selectedMonth !== 'all') url += `&month=${selectedMonth}`;
        if (selectedYear !== 'all') url += `&year=${selectedYear}`;
        if (historyDateFrom) url += `&date_from=${encodeURIComponent(historyDateFrom)}`;
        if (historyDateTo) url += `&date_to=${encodeURIComponent(historyDateTo)}`;
      }
      
      if (filterJenisBisnis) url += `&jenis_bisnis=${encodeURIComponent(filterJenisBisnis)}`;
      if (filterKanwil) url += `&id_prov=${encodeURIComponent(filterKanwil)}`;
      if (filterKancab) url += `&id_kab_kota=${encodeURIComponent(filterKancab)}`;
      if (filterGudang) url += `&id_kec=${encodeURIComponent(filterGudang)}`;
      if (debouncedSearch) url += `&search=${encodeURIComponent(debouncedSearch)}`;
      if (statusFilter && statusFilter !== 'all') url += `&status=${encodeURIComponent(statusFilter)}`;

      const fetchedLogs = await apiRequest(url);
      setLogs(fetchedLogs.items || []);
      setTotalRecords(fetchedLogs.total || 0);
      if (fetchedLogs.stats) setStats(fetchedLogs.stats);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat log presensi harian.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendanceLogs();
  }, [activeTab, page, limit, selectedMonth, selectedYear, historyDateFrom, historyDateTo, filterJenisBisnis, filterKanwil, filterKancab, filterGudang, debouncedSearch, statusFilter]);

  useEffect(() => {
    setPage(1);
    setSelectedMonth('all');
    setSelectedYear('all');
    setHistoryDateFrom('');
    setHistoryDateTo('');
    setFilterJenisBisnis('');
    setFilterKanwil('');
    setFilterKancab('');
    setFilterGudang('');
  }, [activeTab]);

  const handleApproveStatus = async (logId: string, newStatus: string) => {
    try {
      const payload = { status: newStatus };
      const updated = await apiRequest(`/hrm/attendance/${logId}`, { method: 'PUT', body: JSON.stringify(payload) });
      setLogs(logs.map(log => log.id === logId ? { ...log, status: updated.status } : log));
    } catch (err: any) {
      alert(`Gagal merubah status absensi: ${err.message || err}`);
    }
  };

  const openEditModal = (log: AttendanceLog) => {
    setEditModal({ open: true, log });
    setEditClockIn(log.clock_in ? toZonedInput(log.clock_in, log.timezone) : '');
    setEditClockOut(log.clock_out ? toZonedInput(log.clock_out, log.timezone) : '');
    setEditReason('');
    setEditAgree(false);
    setEditError('');
  };

  const handleEditSave = async () => {
    if (!editModal.log) return;
    if (!editReason.trim()) { alert('Alasan perubahan wajib diisi'); return; }
    if (!editAgree) { alert('Harap setujui pernyataan tanggung jawab sebelum menyimpan perubahan'); return; }
    const { log } = editModal;
    if ((log.clock_in && !editClockIn) || (log.clock_out && !editClockOut)) { setEditError('Jam yang sudah tercatat tidak bisa dikosongkan.'); return; }
    // Hanya jam yang diubah yang dikirim, supaya jam lain tetap persis seperti yang tercatat.
    const changedTime = (value: string, recorded?: string) => {
      if (!value) return undefined;
      const time = fromZonedInput(value, log.timezone);
      return recorded && time === fromZonedInput(toZonedInput(recorded, log.timezone), log.timezone) ? undefined : time;
    };
    const clockIn = changedTime(editClockIn, log.clock_in);
    const clockOut = changedTime(editClockOut, log.clock_out);
    if (!clockIn && !clockOut) { setEditError('Belum ada jam yang diubah.'); return; }
    setEditError('');
    setEditSaving(true);
    try {
      const payload: any = { edit_reason: editReason.trim() };
      if (clockIn) payload.clock_in = clockIn;
      if (clockOut) payload.clock_out = clockOut;
      const updated = await apiRequest(`/hrm/attendance/${editModal.log.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      setLogs(logs.map(l => l.id === editModal.log!.id ? { ...l, ...updated } : l));
      setEditModal({ open: false, log: null });
    } catch (err: any) {
      setEditError(`Gagal menyimpan: ${err.message || err}`);
    } finally { setEditSaving(false); }
  };

  // Generate Absensi Harian (mitigasi cron mati) — idempoten, tidak menimpa data yang ada
  const handleGenerateDaily = async () => {
    if (!canUpdate || generating) return;
    setGenerating(true);
    try {
      const res: any = await apiRequest('/hrm/attendance/generate-daily', { method: 'POST' });
      setGenToast({ message: res.message || 'Generate absensi harian selesai', ok: true });
      await fetchAttendanceLogs();
    } catch (err: any) {
      setGenToast({ message: err.message || 'Gagal generate absensi harian', ok: false });
    } finally {
      setGenerating(false);
    }
  };

  // Export log absensi mengikuti filter aktif ke file Excel (xlsx dari backend)
  const handleExportExcel = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (activeTab === 'today') {
        params.set('today', '1');
      } else {
        if (selectedMonth !== 'all') params.set('month', selectedMonth);
        if (selectedYear !== 'all') params.set('year', selectedYear);
        if (historyDateFrom) params.set('date_from', historyDateFrom);
        if (historyDateTo) params.set('date_to', historyDateTo);
      }
      if (filterJenisBisnis) params.set('jenis_bisnis', filterJenisBisnis);
      if (filterKanwil) params.set('id_prov', filterKanwil);
      if (filterKancab) params.set('id_kab_kota', filterKancab);
      if (filterGudang) params.set('id_kec', filterGudang);
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);

      // Proxy Next.js menyuntikkan Authorization Bearer dari cookie auth_token
      const res = await fetch(`/api/proxy/hrm/attendance/export-excel?${params.toString()}`, { credentials: 'include' });
      if (!res.ok) {
        let msg = `Gagal export Excel (${res.status})`;
        try {
          const j = await res.json();
          if (typeof j.detail === 'string') msg = j.detail;
        } catch { /* ignore parse error */ }
        throw new Error(msg);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const todayStr = getLocalDateIso();
      a.href = url;
      a.download = activeTab === 'today'
        ? `absensi-hari-ini_${todayStr}.xlsx`
        : `log-absensi_${historyDateFrom || (selectedYear !== 'all' ? selectedYear : 'semua')}${historyDateTo ? `_sd_${historyDateTo}` : ''}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setGenToast({ message: `${totalRecords.toLocaleString('id-ID')} data berhasil diexport ke Excel`, ok: true });
    } catch (err) {
      setGenToast({ message: (err as Error)?.message || 'Gagal export Excel', ok: false });
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    if (genToast) {
      const t = setTimeout(() => setGenToast(null), 4500);
      return () => clearTimeout(t);
    }
  }, [genToast]);

  const filteredLogs = logs.filter(log => {
    const matchSearch = searchQuery === '' ||
      log.employee_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.employee_nik.includes(searchQuery) ||
      (log.cabang_name && log.cabang_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (log.gudang_name && log.gudang_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (log.wilayah_name && log.wilayah_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (log.unit_bisnis_name && log.unit_bisnis_name.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchSearch && (!statusFilter || statusFilter === 'all' || log.status === statusFilter);
  });

  const getDayNameAndMonth = (dateString: string) => {
    const date = new Date(dateString);
    return { day: date.getDate(), year: date.getFullYear(), month: date.toLocaleDateString('id-ID', { month: 'short' }).toUpperCase() };
  };

  const getFormattedTime = (isoString?: string, timeZone?: string) => {
    if (!isoString) return '--:--';
    return `${formatInZone(isoString, timeZone, { hour: '2-digit', minute: '2-digit' })} ${zoneLabel(timeZone)}`;
  };

  const getDurationString = (clockIn?: string, clockOut?: string, workDurationMin?: number) => {
    if (workDurationMin != null && workDurationMin > 0) {
      const h = Math.floor(workDurationMin / 60);
      const m = workDurationMin % 60;
      return `${h}j ${m}m`;
    }
    if (!clockIn) return '0j 0m';
    if (clockIn && !clockOut) {
      const diffMs = Date.now() - new Date(clockIn).getTime();
      if (diffMs > 0 && diffMs < 24 * 3600 * 1000) {
        const diffMins = Math.floor(diffMs / 60000);
        return `${Math.floor(diffMins / 60)}j ${diffMins % 60}m (Berjalan)`;
      }
      return 'Belum Check Out';
    }
    const diffMs = new Date(clockOut!).getTime() - new Date(clockIn).getTime();
    if (diffMs <= 0) return '0j 0m';
    const diffMins = Math.floor(diffMs / 60000);
    return `${Math.floor(diffMins / 60)}j ${diffMins % 60}m`;
  };

  const totalPages = Math.ceil(totalRecords / limit) || 1;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <h1>Portal Monitoring Absensi</h1>
        </div>

        <div className={styles.headerStatsContainer}>
          <div className={styles.statMiniCard}>
            <span className={styles.statLabel}>Absen</span>
            <span className={`${styles.statValue} ${styles.blueVal}`}>{stats.checked_in.toLocaleString('id-ID')}</span>
          </div>
          <div className={styles.statMiniCard}>
            <span className={styles.statLabel}>Tidak Absen</span>
            <span className={`${styles.statValue} ${styles.redVal}`}>{Math.max((stats.total_employees || 0) - stats.checked_in, 0).toLocaleString('id-ID')}</span>
          </div>
          <div className={styles.statMiniCard}>
            <span className={styles.statLabel}>Terjadwal</span>
            <span className={`${styles.statValue} ${styles.purpleVal}`}>{stats.total.toLocaleString('id-ID')}</span>
          </div>
          <div className={styles.statMiniCard}>
            <span className={styles.statLabel}>Check Out</span>
            <span className={`${styles.statValue} ${styles.greenVal}`}>{stats.checked_out.toLocaleString('id-ID')}</span>
          </div>
          <div className={styles.statMiniCard}>
            <span className={styles.statLabel}>Tepat Waktu</span>
            <span className={`${styles.statValue} ${styles.tealVal}`}>{stats.on_time.toLocaleString('id-ID')}</span>
          </div>
          <div className={styles.statMiniCard}>
            <span className={styles.statLabel}>Terlambat</span>
            <span className={`${styles.statValue} ${styles.amberVal}`}>{stats.late.toLocaleString('id-ID')}</span>
          </div>
        </div>
      </div>

      {/* Tab bar terpisah dari header */}
      <div className={styles.tabBar}>
        <div className={styles.tabs}>
          <button className={`${styles.tabItem} ${activeTab === 'today' ? styles.tabItemActive : ''}`} onClick={() => setActiveTab('today')}>
            <CalendarDays size={14} /><span>Hari Ini</span>
          </button>
          <button className={`${styles.tabItem} ${activeTab === 'history' ? styles.tabItemActive : ''}`} onClick={() => setActiveTab('history')}>
            <History size={14} /><span>Log Absensi</span>
          </button>
        </div>
        {canUpdate && (
          <button
            onClick={handleGenerateDaily}
            disabled={generating}
            title="Buat kartu absensi hari ini untuk karyawan yang belum memilikinya. Tidak menimpa data yang sudah ada."
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 14px', borderRadius: 8, fontSize: 11, fontWeight: 700,
              border: '1px solid var(--border)', cursor: generating ? 'wait' : 'pointer',
              background: 'var(--brand)', color: '#fff', opacity: generating ? 0.6 : 1,
              whiteSpace: 'nowrap'
            }}
          >
            <RefreshCw size={14} className={generating ? styles.spinningIcon : undefined} />
            <span>{generating ? 'Membuat...' : 'Generate Absensi Harian'}</span>
          </button>
        )}
      </div>

      <div className={styles.layoutContainer}>
        <div className={styles.sidebar}>
          <div className={styles.sidebarTitle}>
            <SlidersHorizontal size={12} /><span>Filter Absensi</span>
          </div>

          <div className={styles.filterGroup}>
            <span className={styles.filterLabel}>Cari Karyawan / NIK</span>
            <div className={styles.searchBox}>
              <Search size={14} style={{ color: '#64748b' }} />
              <input
                type="text"
                placeholder="Nama atau NIK..."
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') { setSearchQuery(searchInput.trim()); setPage(1); }
                }}
              />
            </div>
          </div>

          <div className={styles.filterGroup}>
            <span className={styles.filterLabel}>Jenis Bisnis</span>
            <Select2
              value={filterJenisBisnis}
              placeholder="Semua Jenis Bisnis"
              options={jenisBisnisList.map(j => ({ value: j.name, label: j.name }))}
              onChange={(val) => { setFilterJenisBisnis(val); setFilterKanwil(''); setFilterKancab(''); setFilterGudang(''); setPage(1); }}
             />
          </div>

          {filterJenisBisnis && (
            <div className={styles.filterGroup}>
              <span className={styles.filterLabel}>Wilayah</span>
              <Select2
                value={filterKanwil}
                placeholder="Semua Wilayah"
                options={kanwilList.map(k => ({ value: String(k.id), label: k.name }))}
                onChange={(val) => { setFilterKanwil(val); setFilterKancab(''); setFilterGudang(''); setPage(1); }}
              />
            </div>
          )}

          {filterKanwil && (
            <div className={styles.filterGroup}>
              <span className={styles.filterLabel}>Cabang</span>
              <Select2
                value={filterKancab}
                placeholder="Semua Cabang"
                options={kancabList.map(k => ({ value: String(k.id), label: k.name }))}
                onChange={(val) => { setFilterKancab(val); setFilterGudang(''); setPage(1); }}
              />
            </div>
          )}

          {filterKancab && (
            <div className={styles.filterGroup}>
              <span className={styles.filterLabel}>Gudang / Workshop</span>
              <Select2
                value={filterGudang}
                placeholder="Semua Gudang"
                options={gudangList.map(g => ({ value: String(g.id), label: g.name }))}
                onChange={(val) => { setFilterGudang(val); setPage(1); }}
              />
            </div>
          )}

          <div className={styles.filterGroup}>
            <span className={styles.filterLabel}>Status Absensi</span>
            <Select2
              value={statusFilter}
              placeholder="Semua Status"
              options={[
                { value: 'approved', label: 'Approved' },
                { value: 'pending', label: 'Pending' },
                { value: 'rejected', label: 'Rejected' },
              ]}
              onChange={(val) => { setStatusFilter(val); setPage(1); }}
            />
          </div>

          {activeTab === 'history' && (
            <>
              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Dari Tanggal</span>
                <input
                  type="date"
                  className={styles.filterSelect}
                  value={historyDateFrom}
                  max={historyDateTo || undefined}
                  onChange={e => {
                    setHistoryDateFrom(e.target.value);
                    setSelectedMonth('all');
                    setSelectedYear('all');
                    setPage(1);
                  }}
                />
              </div>
              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Sampai Tanggal</span>
                <input
                  type="date"
                  className={styles.filterSelect}
                  value={historyDateTo}
                  min={historyDateFrom || undefined}
                  onChange={e => {
                    setHistoryDateTo(e.target.value);
                    setSelectedMonth('all');
                    setSelectedYear('all');
                    setPage(1);
                  }}
                />
              </div>
              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Tahun</span>
                <select className={styles.filterSelect} value={selectedYear} onChange={e => { setSelectedYear(e.target.value); setHistoryDateFrom(''); setHistoryDateTo(''); setPage(1); }}>
                  <option value="all">Semua Tahun</option>
                  {Array.from(new Set(availablePeriods.map(p => p.year))).sort((a, b) => b - a).map(yr => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </div>
              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Bulan</span>
                <select className={styles.filterSelect} value={selectedMonth} onChange={e => { setSelectedMonth(e.target.value); setHistoryDateFrom(''); setHistoryDateTo(''); setPage(1); }}>
                  <option value="all">Semua Bulan</option>
                  {Array.from(new Set(
                    (selectedYear !== 'all' ? availablePeriods.filter(p => p.year === Number(selectedYear)) : availablePeriods).map(p => p.month)
                  )).sort((a, b) => a - b).map(m => (
                    <option key={m} value={m}>{indonesianMonths[m - 1]}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          <button
            className={styles.filterResetBtn}
            onClick={() => { setSearchQuery(searchInput.trim()); setPage(1); }}
            title="Terapkan kata kunci pencarian"
            style={{
              marginTop: 10,
              justifyContent: 'center',
              background: 'var(--brand)',
              color: '#ffffff',
              border: '1px solid var(--brand)',
              cursor: 'pointer'
            }}
            onMouseEnter={e => { e.currentTarget.style.opacity = '0.85'; }}
            onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}
          >
            <Search size={12} /><span>Cari Data</span>
          </button>

          <button className={styles.filterResetBtn} onClick={() => {
            setSearchInput(''); setSearchQuery(''); setFilterJenisBisnis(''); setFilterKanwil(''); setFilterKancab(''); setFilterGudang('');
            setStatusFilter(''); setSelectedMonth('all'); setSelectedYear('all'); setHistoryDateFrom(''); setHistoryDateTo(''); setPage(1);
          }}>
            <RefreshCw size={12} /><span>Reset Filter</span>
          </button>

          <button
            className={styles.filterResetBtn}
            onClick={handleExportExcel}
            disabled={exporting || loading}
            title="Export data sesuai filter aktif ke file Excel (.xlsx)"
            style={{
              marginTop: 8,
              justifyContent: 'center',
              background: '#059669',
              color: '#ffffff',
              border: '1px solid #047857',
              opacity: exporting ? 0.6 : 1,
              cursor: exporting ? 'wait' : 'pointer'
            }}
            onMouseEnter={e => { if (!exporting) e.currentTarget.style.background = '#047857'; }}
            onMouseLeave={e => { e.currentTarget.style.background = '#059669'; }}
          >
            <FileSpreadsheet size={12} />
            <span>{exporting ? 'Menyiapkan...' : activeTab === 'today' ? 'Export Hari Ini (Excel)' : 'Export Log Absensi (Excel)'}</span>
          </button>
        </div>

        <div className={styles.mainGrid}>
          <div className={styles.cardsScrollArea} style={{ position: 'relative' }}>
          <LoadingOverlay loading={loading} text="Mendapatkan sinkronisasi log harian..." />
          {error ? (
            <div className={styles.emptyContainer}>
              <AlertCircle size={40} style={{ color: '#ef4444' }} />
              <h3>Terjadi Gangguan Data</h3>
              <p>{error}</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className={styles.emptyContainer}>
              <CalendarDays size={40} />
              <h3>Tidak Ada Data Absensi</h3>
              <p>{activeTab === 'today' ? 'Hari ini belum ada karyawan yang melakukan pencatatan absensi.' : 'Arsip log absensi kosong.'}</p>
            </div>
          ) : (
          <div className={styles.cardListContainer}>
              {filteredLogs.map((log, lidx) => {
                const { day, month, year } = getDayNameAndMonth(log.attendance_date);
                const attState = getAttendanceState(log);
                const hasViolation = log.clock_in_is_fake_gps || log.clock_out_is_fake_gps || log.is_deep_fake;
                return (
                  <div key={log.id} className={`${styles.premiumLogCard} ${hasViolation ? styles.violatorCard : ''}`}>
                    <div className={styles.cardLeftAvatar}>
                      {(() => {
                        const clockImg = getClockInImage(log);
                        if (clockImg) {
                          return (
                            <img
                              src={clockImg}
                              alt={log.employee_name}
                              className={styles.avatarImg}
                              title="Klik untuk memperbesar foto absensi"
                              style={{ cursor: 'zoom-in' }}
                              onClick={() => setPhotoViewer({ open: true, src: clockImg, name: log.employee_name })}
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          );
                        }
                        return (
                          <div className={styles.initialAvatar} style={{ backgroundColor: getAvatarColor(log.employee_name) }}>
                            {getInitials(log.employee_name)}
                          </div>
                        );
                      })()}
                      <div className={styles.statusLineContainer}>
                        <span className={`${styles.statusLabelBadge} ${styles[attState.class]}`}>{attState.label}</span>
                        <div className={`${styles.statusLine} ${styles[attState.class]}`} />
                      </div>
                    </div>

                    <div className={styles.cardBody}>
                      <div className={styles.cardRowHeader}>
                        <div className={styles.empTitleContainer}>
                          {log.employee_foto ? (
                            <img
                              src={log.employee_foto}
                              alt={log.employee_name}
                              className={styles.empProfileAvatar}
                              title={`Foto Profil: ${log.employee_name}`}
                              onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                            />
                          ) : (
                            <div
                              className={styles.empProfileInitial}
                              style={{ backgroundColor: getAvatarColor(log.employee_name) }}
                              title={`Profil: ${log.employee_name}`}
                            >
                              {getInitials(log.employee_name)}
                            </div>
                          )}

                          <div className={styles.empTitle}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <h3>{log.employee_name.toUpperCase()}</h3>
                              {canUpdate && (
                                <>
                                  <button onClick={() => openEditModal(log)} title="Edit Jam Absensi"
                                    style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 4, width: 22, height: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb', flexShrink: 0, padding: 0 }}>
                                    <Edit3 size={11} />
                                  </button>
                                  <button onClick={() => setMapModal({ open: true, log })} title="Lihat Lokasi di Peta"
                                    style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 4, width: 22, height: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a', flexShrink: 0, padding: 0 }}>
                                    <MapPin size={11} />
                                  </button>
                                </>
                              )}
                              {!canUpdate && (
                                <button onClick={() => setMapModal({ open: true, log })} title="Lihat Lokasi di Peta"
                                  style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 4, width: 22, height: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a', flexShrink: 0, padding: 0 }}>
                                  <MapPin size={11} />
                                </button>
                              )}
                            </div>
                            <p>NIK: {log.employee_nik || '-'}</p>
                            {log.edited_at && (
                              <p style={{ fontSize: 9, color: '#ea580c', margin: '2px 0 0', fontWeight: 700 }}>
                                {log.edited_by_approval ? 'Disetujui' : 'Diedit'} oleh {editorName(log)} — {new Date(log.edited_at).toLocaleString('id-ID')}
                                {log.edit_reason && ` — "${log.edit_reason}"`}
                              </p>
                            )}
                            <div className={styles.statusBadgeStrip}>
                              {(log.is_late || (log.late_length != null && log.late_length > 0)) && (
                                <span className={`${styles.infoBadge} ${styles.badgeLate}`}>
                                  <AlarmClock size={9} /> Terlambat {log.late_length || 0}m
                                </span>
                              )}
                              {(log.is_early || (log.early_length != null && log.early_length > 0)) && (
                                <span className={`${styles.infoBadge} ${styles.badgeEarly}`}>
                                  <Clock size={9} /> Pulang Cepat {log.early_length || 0}m
                                </span>
                              )}
                              {log.clock_in && !log.is_late && !log.is_early && (
                                <span className={`${styles.infoBadge} ${styles.badgePresent}`}>
                                  <CheckCircle2 size={9} /> Tepat Waktu
                                </span>
                              )}
                              {attState.class === 'leave' && <span className={`${styles.infoBadge} ${styles.badgeLeave}`}><Umbrella size={9} /> Cuti</span>}
                              {attState.class === 'permission' && <span className={`${styles.infoBadge} ${styles.badgePermission}`}><FileText size={9} /> Izin</span>}
                              {attState.class === 'sick' && <span className={`${styles.infoBadge} ${styles.badgeSick}`}><Thermometer size={9} /> Sakit</span>}
                              {attState.class === 'absent' && <span className={`${styles.infoBadge} ${styles.badgeAbsent}`}><UserX size={9} /> Mangkir</span>}
                              {attState.class === 'no_clock_in' && <span className={`${styles.infoBadge} ${styles.badgeNoClock}`}><TimerOff size={9} /> Belum Absen</span>}
                              {log.is_deep_fake && <span className={`${styles.infoBadge} ${styles.badgeFraud}`}><ShieldX size={9} /> AI Deepfake</span>}
                              {(log.clock_in_is_fake_gps || log.clock_out_is_fake_gps) && <span className={`${styles.infoBadge} ${styles.badgeFraud}`}><Navigation size={9} /> Fake GPS</span>}
                              {(log.clock_in_is_outside_radius || log.clock_out_is_outside_radius) && <span className={`${styles.infoBadge} ${styles.badgeOutside}`}><MapPin size={9} /> Luar Radius</span>}
                              <span className={`${styles.infoBadge} ${log.status === 'approved' ? styles.badgeApproval_approved : log.status === 'rejected' ? styles.badgeApproval_rejected : styles.badgeApproval_pending}`}>
                                {log.status === 'approved' ? <><CircleCheck size={9} /> Approved</> : log.status === 'rejected' ? <><CircleX size={9} /> Rejected</> : <><CircleDot size={9} /> Pending</>}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className={styles.branchBadges}>
                          <div className={styles.locationHeaderContainer}>
                            {/* Lokasi Check In / Lokasi Absensi Sebenarnya — hanya alamat GPS asli, bukan lokasi organisasi karyawan */}
                            {(log.clock_in_address || log.clock_out_address) ? (
                              <span className={styles.locationMainBadge} title={log.clock_in_address || log.clock_out_address}>
                                <MapPin size={11} style={{ flexShrink: 0 }} />
                                {log.clock_in_address || log.clock_out_address}
                              </span>
                            ) : (
                              <span className={styles.locationMainBadge} title="Belum ada titik lokasi absensi tercatat">
                                <MapPin size={11} style={{ flexShrink: 0 }} />
                                Lokasi Belum Tercatat
                              </span>
                            )}
                            {/* Detail Organisasi kecil di bawah lokasi */}
                            {(log.unit_bisnis_name || log.wilayah_name) && (
                              <div className={styles.locationSubHierarchy} title={[log.unit_bisnis_name, log.wilayah_name].filter(Boolean).join(' • ') + ` (${log.timezone || 'Asia/Jakarta'})`}>
                                <span className={styles.hierarchyText}>{[log.unit_bisnis_name, log.wilayah_name].filter(Boolean).join(' • ')}</span>
                                <span className={styles.timezoneStr}>({log.timezone || 'Asia/Jakarta'})</span>
                              </div>
                            )}
                          </div>
                          <div className={styles.badgeRow}>
                            <div className={styles.interactiveStatus}>
                              <span className={`${styles.statusBadge} ${styles[log.status || 'pending']}`}>
                                {log.status === 'approved' ? 'approved' : log.status === 'rejected' ? 'rejected' : 'pending'}
                              </span>
                              <div className={styles.actionPopup}>
                                {canUpdate && <button onClick={() => handleApproveStatus(log.id, 'approved')} className={styles.approveAction}><Check size={11} /> Approve</button>}
                                {canUpdate && <button onClick={() => handleApproveStatus(log.id, 'rejected')} className={styles.rejectAction}><X size={11} /> Reject</button>}
                              </div>
                            </div>
                            {(log.shift_total ?? 0) > 1 && (
                              <span
                                title={`Karyawan ini memiliki ${log.shift_total} shift hari ini`}
                                style={{
                                  padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700,
                                  background: '#ede9fe', color: '#6d28d9', border: '1px solid #ddd6fe',
                                  display: 'inline-flex', alignItems: 'center', gap: 3, flexShrink: 0,
                                  cursor: 'default'
                                }}
                              >
                                <AlarmClock size={9} /> Shift {log.shift_sequence ?? '?'}/{log.shift_total}
                              </span>
                            )}
                            {(() => {
                              // Multi-shift: tiap kartu hanya menampilkan chip shift-nya sendiri
                              let list = (log.shifts && log.shifts.length > 0)
                                ? log.shifts
                                : [{ name: log.shift_name, shift_id: log.shift_id }];
                              if ((log.shift_total ?? 0) > 1 && log.shift_id) {
                                const own = list.filter(s => s.shift_id === log.shift_id);
                                if (own.length > 0) list = own;
                              }
                              if (!list || list.length === 0) list = [{ name: log.shift_name, shift_id: log.shift_id }];
                              return list.map((sh, i) => {
                                const color = getShiftChipColor(sh) || '#2563eb';
                                return (
                                  <span
                                    key={i}
                                    data-keep-color
                                    className={styles.shiftTag}
                                    title={sh.name || 'Shift'}
                                    style={{
                                      background: color,
                                      color: '#ffffff',
                                      borderColor: color,
                                    }}
                                  >
                                    {sh.code && <b>{sh.code}</b>}
                                    {sh.start_time && sh.end_time ? ` ${sh.start_time}-${sh.end_time}` : ''}
                                    {!sh.code && !sh.start_time ? (sh.name || 'Shift') : ''}
                                  </span>
                                );
                              });
                            })()}
                          </div>
                        </div>
                      </div>

                      <div className={styles.metricsRow}>
                        <div className={styles.checkInOutCard} style={{ cursor: (log.clock_in_lat || log.clock_out_lat) ? 'pointer' : 'default' }}
                          onClick={() => { if (log.clock_in_lat || log.clock_out_lat) setMapModal({ open: true, log }); }}>
                          <div className={styles.metricBlock}>
                            <span>CHECK IN</span>
                            <h4>{getFormattedTime(log.clock_in, log.timezone)}</h4>
                            <p className={styles.greenText}><Calendar size={11} />{log.clock_in ? zonedDate(log.clock_in, log.timezone) : log.attendance_date}</p>
                            {log.is_late && (log.late_length != null && log.late_length > 0) && (
                              <span className={styles.metricDeltaLate}>+{log.late_length}m terlambat</span>
                            )}
                            {log.clock_in_address && <p className={styles.metricAddress} title={log.clock_in_address}>📍 {log.clock_in_address}</p>}
                          </div>
                          <div className={styles.arrowCircle}><ArrowRight size={16} /></div>
                          <div className={styles.metricBlock}>
                            <span>CHECK OUT</span>
                            <h4>{getFormattedTime(log.clock_out, log.timezone)}</h4>
                            <p className={styles.greyText}><Calendar size={11} />{log.clock_out ? zonedDate(log.clock_out, log.timezone) : log.attendance_date}</p>
                            {log.is_early && (log.early_length != null && log.early_length > 0) && (
                              <span className={styles.metricDeltaEarly}>-{log.early_length}m pulang cepat</span>
                            )}
                            {log.clock_out_address && <p className={styles.metricAddress} title={log.clock_out_address}>📍 {log.clock_out_address}</p>}
                          </div>
                        </div>
                        <div className={styles.durationCard}>
                          <span>DURASI KERJA</span>
                          <h4>{getDurationString(log.clock_in, log.clock_out, log.work_duration_min)}</h4>
                          {(() => {
                            if (!log.clock_in) return <p className={styles.greyText}><Clock size={12} /> Belum Absen</p>;
                            if (log.is_late && log.is_early) return <p className={styles.redText}><Clock size={12} /> Terlambat {log.late_length || 0}m • Pulang Cepat {log.early_length || 0}m</p>;
                            if (log.is_late) return <p className={styles.redText}><Clock size={12} /> Terlambat {log.late_length || 0}m</p>;
                            if (log.is_early) return <p className={styles.warnText}><Clock size={12} /> Pulang Cepat {log.early_length || 0}m</p>;
                            return <p className={styles.greenText}><CheckCircle2 size={12} /> Tepat Waktu</p>;
                          })()}
                        </div>
                      </div>

                      <div className={styles.telemetryBar}>
                        <div className={styles.telemetryItem} title={`Device: ${log.device || log.device_name || log.device_id || '-'}`}>
                          <Smartphone size={12} />
                          <span>{log.device || log.device_name || log.device_id || '-'}</span>
                        </div>
                        <div className={styles.telemetryItem} title={`OS: ${log.os ? `${log.os}${log.os_version ? ` ${log.os_version}` : ''}` : '-'}`}>
                          <Smartphone size={12} />
                          <span>OS: {log.os ? `${log.os}${log.os_version ? ` ${log.os_version}` : ''}` : '-'}</span>
                        </div>
                        {(() => {
                          const acc = log.clock_in_gps_accuracy ?? log.clock_out_gps_accuracy;
                          const isOut = log.clock_in_is_outside_radius || log.clock_out_is_outside_radius;
                          return (
                            <div className={styles.telemetryItem} title={`Akurasi GPS: ${acc != null ? `±${acc.toFixed(1)}m` : '-'}${isOut ? ' (Di Luar Radius)' : ''}`}>
                              <MapPin size={12} />
                              <span className={isOut ? styles.warnText : ''}>
                                Akurasi: {acc != null ? `±${acc.toFixed(1)}m` : '-'}{isOut ? ' (Luar)' : ''}
                              </span>
                            </div>
                          );
                        })()}
                        {(() => {
                          const bat = log.clock_in_battery ?? log.clock_out_battery;
                          return (
                            <div className={styles.telemetryItem} title={`Baterai: ${bat != null ? `${bat}%` : '-'}`}>
                              <Battery size={12} style={{ color: (bat != null && bat < 20) ? '#dc2626' : undefined }} />
                              <span style={{ fontWeight: 'bold' }}>{bat != null ? `${bat}%` : '-'}</span>
                            </div>
                          );
                        })()}
                        {(() => {
                          const isWifi = Boolean(log.signal_ssid || (log.signal_name && log.signal_name.toLowerCase().includes('wi-fi')) || (log.signal_name && log.signal_name.toLowerCase().includes('wifi')));
                          const netName = log.signal_ssid
                            ? `Wi-Fi: ${log.signal_ssid}`
                            : (log.signal_name || (log.signal_rssi ? 'Data Seluler' : '-'));
                          return (
                            <div className={styles.telemetryItem} title={`Jaringan: ${netName}`}>
                              {isWifi ? <Wifi size={12} /> : <Signal size={12} />}
                              <span>{netName}</span>
                            </div>
                          );
                        })()}
                        {(() => {
                          const rssi = log.signal_rssi || (log.clock_in_signal_strength != null ? `${log.clock_in_signal_strength}` : null);
                          return (
                            <div className={styles.telemetryItem} title={`Kekuatan Sinyal RSSI: ${rssi ? `${rssi} dBm` : '-'}`}>
                              <Signal size={12} />
                              <span>RSSI: {rssi ? `${rssi} dBm` : '-'}</span>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    <div className={styles.cardRightCalendar}>
                      <span className={styles.calYear}>{year}</span>
                      <span className={styles.calDay}>{day}</span>
                      <span className={styles.calMonth}>{month}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </div>

          <div className={styles.stickyFooter}>
            <div className={styles.limitSelector}>
              <span>Tampilkan:</span>
              <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className={styles.limitSelect}>
                <option value={15}>15 baris</option>
                <option value={20}>20 baris</option>
                <option value={50}>50 baris</option>
                <option value={100}>100 baris</option>
              </select>
            </div>
            <div className={styles.paginationControls}>
              <button disabled={page <= 1} onClick={() => setPage(1)} className={styles.pageBtn} title="Halaman Pertama"><ChevronsLeft size={14} /></button>
              <button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className={styles.pageBtn} title="Sebelumnya"><ChevronLeft size={14} /></button>
              <span className={styles.pageIndicator}>Halaman <strong>{page}</strong> dari <strong>{totalPages}</strong> (Total {totalRecords} data)</span>
              <button disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))} className={styles.pageBtn} title="Selanjutnya"><ChevronRight size={14} /></button>
              <button disabled={page >= totalPages} onClick={() => setPage(totalPages)} className={styles.pageBtn} title="Halaman Terakhir"><ChevronsRight size={14} /></button>
            </div>
          </div>
        </div>
      </div>

      {editModal.open && editModal.log && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} onClick={() => setEditModal({ open: false, log: null })}>
          <div style={{ background: 'white', borderRadius: 16, width: 440, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#0f172a' }}>Edit Jam Absensi</h3>
                <p style={{ margin: '2px 0 0', fontSize: 11, color: '#64748b' }}>{editModal.log.employee_name} — NIK: {editModal.log.employee_nik}</p>
              </div>
              <button onClick={() => setEditModal({ open: false, log: null })} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, width: 28, height: 28, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#64748b' }}>×</button>
            </div>
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Jam Check In ({zoneLabel(editModal.log.timezone)})</label>
                  <input type="datetime-local" value={editClockIn} onChange={e => setEditClockIn(e.target.value)}
                    style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none' }} />
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Jam Check Out ({zoneLabel(editModal.log.timezone)})</label>
                  <input type="datetime-local" value={editClockOut} onChange={e => setEditClockOut(e.target.value)}
                    style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none' }} />
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, fontWeight: 700, color: '#dc2626', textTransform: 'uppercase' }}>Alasan Perubahan *</label>
                <textarea value={editReason} onChange={e => setEditReason(e.target.value)} rows={3} placeholder="Wajib diisi — alasan perubahan jam absensi..."
                  style={{ padding: '8px 10px', border: `1px solid ${!editReason.trim() ? '#fca5a5' : '#cbd5e1'}`, borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none', resize: 'none' }} />
                {!editReason.trim() && <span style={{ fontSize: 9, color: '#dc2626' }}>Field ini wajib diisi</span>}
              </div>

              {/* PERNYATAAN TANGGUNG JAWAB & INTEGRITAS */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: 8,
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 9,
              }}>
                <input
                  type="checkbox"
                  id="statementAgree"
                  checked={editAgree}
                  onChange={e => setEditAgree(e.target.checked)}
                  style={{ marginTop: 2, cursor: 'pointer', width: 16, height: 16, accentColor: '#2563eb', flexShrink: 0 }}
                />
                <label htmlFor="statementAgree" style={{ fontSize: 11, color: '#1e293b', lineHeight: 1.45, cursor: 'pointer' }}>
                  <strong style={{ color: '#0f172a', display: 'block', marginBottom: 2 }}>Pernyataan Tanggung Jawab & Integritas:</strong>
                  Dengan merubah data jam absensi ini, saya menyatakan bertanggung jawab sepenuhnya atas kebenaran data tersebut sesuai dengan bukti dan kejadian yang sebenarnya.
                </label>
              </div>

              {editModal.log.edited_at && (
                <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 8, padding: '8px 12px', fontSize: 10, color: '#9a3412' }}>
                  <b>{editModal.log.edited_by_approval ? 'Disetujui oleh' : 'Terakhir diedit oleh'}:</b> {editorName(editModal.log)} — {new Date(editModal.log.edited_at).toLocaleString('id-ID')}
                  {editModal.log.edit_reason && <><br /><b>Alasan:</b> "{editModal.log.edit_reason}"</>}
                </div>
              )}
            </div>
            {editError && <p role="alert" style={{ margin: '0 20px 12px', fontSize: 11, fontWeight: 700, color: '#dc2626' }}>{editError}</p>}
            <div style={{ padding: '12px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button onClick={() => setEditModal({ open: false, log: null })} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: '#475569', cursor: 'pointer' }}>Batal</button>
              <button onClick={handleEditSave} disabled={editSaving || !editReason.trim() || !editAgree}
                style={{ background: (!editReason.trim() || !editAgree) ? '#cbd5e1' : '#2563eb', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: 'white', cursor: editSaving || !editReason.trim() || !editAgree ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
                {editSaving ? <><Loader2 size={12} className="animate-spin" />Menyimpan...</> : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {photoViewer && photoViewer.open && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)', cursor: 'zoom-out', padding: 24 }}
          onClick={() => setPhotoViewer(null)}
        >
          <div style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>{photoViewer.name}</span>
              <button onClick={() => setPhotoViewer(null)} title="Tutup" style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><X size={16} /></button>
            </div>
            <img
              src={photoViewer.src}
              alt={photoViewer.name}
              style={{ maxWidth: '90vw', maxHeight: '82vh', borderRadius: 12, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.6)', objectFit: 'contain' }}
            />
          </div>
        </div>,
        document.body
      )}

      <MapModal
        isOpen={mapModal.open}
        onClose={() => setMapModal({ open: false, log: null })}
        employeeName={mapModal.log?.employee_name}
        employeeNik={mapModal.log?.employee_nik}
        employeeFoto={getClockInImage(mapModal.log) || mapModal.log?.employee_foto || undefined}
        attendanceDate={mapModal.log?.attendance_date}
        timeZone={mapModal.log?.timezone}
        shiftName={mapModal.log?.shift_name}
        status={mapModal.log?.status}
        workDurationMin={mapModal.log?.work_duration_min}
        isLate={mapModal.log?.is_late}
        lateLength={mapModal.log?.late_length}
        isEarly={mapModal.log?.is_early}
        earlyLength={mapModal.log?.early_length}
        checkIn={mapModal.log?.clock_in_lat && mapModal.log?.clock_in_lng ? {
          lat: mapModal.log.clock_in_lat,
          lng: mapModal.log.clock_in_lng,
          address: mapModal.log.clock_in_address,
          time: mapModal.log.clock_in,
          accuracy: mapModal.log.clock_in_gps_accuracy,
          battery: mapModal.log.clock_in_battery,
          signal: mapModal.log.signal_rssi ? `${mapModal.log.signal_rssi} dBm` : (mapModal.log.clock_in_signal_strength != null ? `${mapModal.log.clock_in_signal_strength} dBm` : undefined),
          wifiName: mapModal.log.signal_ssid || mapModal.log.signal_name || undefined,
          os: mapModal.log.os ? `${mapModal.log.os}${mapModal.log.os_version ? ` ${mapModal.log.os_version}` : ''}` : undefined,
          device: mapModal.log.device || mapModal.log.device_name || mapModal.log.device_id || undefined,
          is_outside_radius: mapModal.log.clock_in_is_outside_radius,
          is_fake_gps: mapModal.log.clock_in_is_fake_gps,
          is_deep_fake: mapModal.log.is_deep_fake,
        } : undefined}
        checkOut={mapModal.log?.clock_out_lat && mapModal.log?.clock_out_lng ? {
          lat: mapModal.log.clock_out_lat,
          lng: mapModal.log.clock_out_lng,
          address: mapModal.log.clock_out_address,
          time: mapModal.log.clock_out,
          accuracy: mapModal.log.clock_out_gps_accuracy,
          battery: mapModal.log.clock_out_battery,
          signal: mapModal.log.signal_rssi ? `${mapModal.log.signal_rssi} dBm` : (mapModal.log.clock_out_signal_strength != null ? `${mapModal.log.clock_out_signal_strength} dBm` : undefined),
          wifiName: mapModal.log.signal_ssid || mapModal.log.signal_name || undefined,
          os: mapModal.log.os ? `${mapModal.log.os}${mapModal.log.os_version ? ` ${mapModal.log.os_version}` : ''}` : undefined,
          device: mapModal.log.device || mapModal.log.device_name || mapModal.log.device_id || undefined,
          is_outside_radius: mapModal.log.clock_out_is_outside_radius,
          is_fake_gps: mapModal.log.clock_out_is_fake_gps,
          is_deep_fake: mapModal.log.is_deep_fake,
        } : undefined}
      />

      {genToast && (
        <div
          style={{
            position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 16px', borderRadius: 10,
            background: genToast.ok ? '#065f46' : '#7f1d1d',
            color: '#fff', fontSize: 12.5, fontWeight: 600,
            boxShadow: '0 10px 25px rgba(0,0,0,0.25)', maxWidth: 420
          }}
        >
          {genToast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{genToast.message}</span>
        </div>
      )}
    </div>
  );
}

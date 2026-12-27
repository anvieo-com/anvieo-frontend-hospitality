'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import ReactDOM from 'react-dom';
import {
  Plus, Search, Edit2, Trash2, Calendar, Users, Clock, RefreshCw,
  Settings, Layers, UserPlus, AlertCircle, X, ChevronRight, ChevronLeft,
  CheckCircle, HelpCircle, ArrowRightLeft, Package, ScanLine, Coffee
} from 'lucide-react';
import styles from './shift.module.css';
import { apiRequest } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

// --- SHIFT COLOR SYSTEM (solid, tanpa merah, adaptif dark/light) ---
const SHIFT_COLORS = [
  '#2563eb', // biru
  '#059669', // hijau emerald
  '#d97706', // oranye amber
  '#7c3aed', // ungu
  '#0d9488', // teal
  '#db2777', // pink magenta
  '#4f46e5', // indigo
  '#65a30d', // lime
  '#0891b2', // cyan
  '#c026d3', // fuchsia
];
const OFF_BG = '#cbd5e1'; // grey light
const OFF_TEXT = '#334155';

const getShiftBg = (shift: any): string => {
  if (!shift || !shift.id || !shift.code || shift.code === 'OFF') return OFF_BG;
  if (shift.color && /^#[0-9a-fA-F]{3,8}$/.test(shift.color)) return shift.color;
  return SHIFT_COLORS[Math.abs(Number(shift.id)) % SHIFT_COLORS.length];
};

// Format tanggal berdasarkan waktu LOKAL (WIB-safe).
// JANGAN pakai toISOString() — di zona UTC+7 tanggal lokal tengah malam
// berubah jadi H-1 saat dikonversi ke UTC, sehingga override shift bisa
// tersimpan di tanggal yang salah.
const fmtLocalDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// --- PORTAL SELECT2 COMPONENT (Unified and Self-Contained) ---
interface Select2Option {
  value: string | number;
  label: string;
}

interface Select2Props {
  value: string | number;
  onChange: (value: string) => void;
  options: Select2Option[];
  placeholder?: string;
  style?: React.CSSProperties;
  className?: string;
  disabled?: boolean;
}

const Select2: React.FC<Select2Props> = ({
  value,
  onChange,
  options,
  placeholder = 'Pilih...',
  style,
  className,
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const triggerRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });

  const selectedOption = options.find(opt => String(opt.value) === String(value));

  const updateCoords = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setCoords({
        top: rect.bottom + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width
      });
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
        onClick={(e) => {
          e.stopPropagation();
          if (disabled) return;
          setIsOpen(!isOpen);
        }}
        className={className}
        style={{
          cursor: disabled ? 'not-allowed' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: '30px',
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--border-strong)',
          borderRadius: '6px',
          padding: '4px 8px',
          fontSize: '11px',
          color: selectedOption ? 'var(--text-main)' : 'var(--text-faint)',
          position: 'relative',
          userSelect: 'none',
          ...style,
          ...(disabled ? { opacity: 0.55, pointerEvents: 'none' } : {})
        }}
      >
        <span>{selectedOption ? selectedOption.label : placeholder}</span>
        <span style={{ fontSize: '11px', color: 'var(--text-sub)' }}>▼</span>
      </div>

      {isOpen && typeof document !== 'undefined' && ReactDOM.createPortal(
        <>
          <div 
            onClick={() => setIsOpen(false)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 99999,
              background: 'transparent'
            }}
          />
          <div 
            style={{
              position: 'absolute',
              top: `${coords.top + 4}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)',
              zIndex: 100000,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '260px',
              overflow: 'hidden'
            }}
          >
            <div style={{ padding: '5px 6px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: '4px' }} onClick={e => e.stopPropagation()}>
              <input 
                type="text"
                autoFocus
                placeholder="Cari..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '4px 8px',
                  border: '1px solid var(--border-strong)',
                  borderRadius: '4px',
                  fontSize: '11px',
                  outline: 'none',
                  color: 'var(--text-main)'
                }}
              />
              {search && (
                <button 
                  onClick={() => setSearch('')}
                  style={{
                    background: 'var(--surface-hover)',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '0 8px',
                    fontSize: '11px',
                    cursor: 'pointer',
                    color: 'var(--text-sub)'
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            <div style={{ overflowY: 'auto', flex: 1 }}>
              {filtered.length > 0 ? (
                filtered.map(opt => (
                  <div 
                    key={String(opt.value)}
                    onClick={() => {
                      onChange(String(opt.value));
                      setIsOpen(false);
                      setSearch('');
                    }}
                    style={{
                      padding: '5px 8px',
                      fontSize: '11px',
                      cursor: 'pointer',
                      color: String(opt.value) === String(value) ? 'var(--brand)' : 'var(--text-main)',
                      backgroundColor: String(opt.value) === String(value) ? 'var(--brand-light)' : 'transparent',
                      fontWeight: String(opt.value) === String(value) ? 600 : 400
                    }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--surface-hover)'}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor = String(opt.value) === String(value) ? 'var(--brand-light)' : 'transparent'}
                  >
                    {opt.label}
                  </div>
                ))
              ) : (
                <div style={{ padding: '8px', textAlign: 'center', fontSize: '11px', color: 'var(--text-faint)' }}>
                  Tidak ada kecocokan
                </div>
              )}
            </div>
          </div>
        </>,
        document.body
      )}
    </>
  );
};


// --- CORE DASHBOARD COMPONENT WITH CRUD, MODAL CONFIRMS & TOAST ALERTS ---

// Metadata cakupan alokasi jadwal multi-cabang
const SCOPE_META: Record<string, { label: string; color: string; bg: string }> = {
  TENANT: { label: 'Semua Cabang', color: '#fff', bg: 'var(--brand)' },
  JENIS_BISNIS: { label: 'Unit Bisnis', color: '#6d28d9', bg: '#ede9fe' },
  WILAYAH: { label: 'Wilayah', color: '#0369a1', bg: '#e0f2fe' },
  BRANCH: { label: 'Cabang', color: '#047857', bg: '#d1fae5' },
  GROUP: { label: 'Grup Kerja', color: '#b45309', bg: '#fef3c7' },
  EMPLOYEE: { label: 'Individu', color: 'var(--text-sub)', bg: 'var(--surface-hover)' },
};
const SCOPE_ORDER: string[] = ['TENANT', 'BRANCH', 'WILAYAH', 'JENIS_BISNIS', 'GROUP', 'EMPLOYEE'];
const TYPE_TO_SCOPE: Record<string, string> = { TENANT: 'tenant', JENIS_BISNIS: 'jenis_bisnis', WILAYAH: 'wilayah', BRANCH: 'branch', GROUP: 'group', EMPLOYEE: 'employee' };

export default function ShiftManagement() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/absensi/shift');
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const [activeTab, setActiveTab] = useState<'roster' | 'shifts' | 'groups' | 'schemes' | 'schedules'>('roster');
  
  // States
  const [shifts, setShifts] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [schemes, setSchemes] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [rosterData, setRosterData] = useState<any[]>([]);

  // Search state (roster tab only) — fetch hanya jalan saat tombol cari ditekan
  const [rosterSearchInput, setRosterSearchInput] = useState('');
  const [rosterSearchTerm, setRosterSearchTerm] = useState('');
  
// Roster Grid Harian filters and pagination states
  const [rosterJenisBisnisFilter, setRosterJenisBisnisFilter] = useState('');
  const [rosterWilayahFilter, setRosterWilayahFilter] = useState('');
  const [rosterPage, setRosterPage] = useState(1);
  const [rosterItemsPerPage, setRosterItemsPerPage] = useState<number>(50);

  // Schedule (Alokasi Penjadwalan) filter states
  const [schedJenisBisnisFilter, setSchedJenisBisnisFilter] = useState('');
  const [schedKanwilFilter, setSchedKanwilFilter] = useState('');
  const [schedFilteredEmployees, setSchedFilteredEmployees] = useState<any[]>([]);

  // Pagination states for other tabs
  const [shiftsPage, setShiftsPage] = useState(1);
  const [groupsPage, setGroupsPage] = useState(1);
  const [schemesPage, setSchemesPage] = useState(1);
  const [schedulesPage, setSchedulesPage] = useState(1);

  // Loading states per tab
  const [rosterLoading, setRosterLoading] = useState(false);
  const [shiftsLoading, setShiftsLoading] = useState(false);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [schemesLoading, setSchemesLoading] = useState(false);
  const [schedulesLoading, setSchedulesLoading] = useState(false);

  // Total counts for server-side pagination
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [totalShifts, setTotalShifts] = useState(0);
  const [totalGroups, setTotalGroups] = useState(0);
  const [totalSchemes, setTotalSchemes] = useState(0);
  const [totalSchedules, setTotalSchedules] = useState(0);
  const [totalRosterData, setTotalRosterData] = useState(0);


  // Modal states
  const [modalType, setModalType] = useState<'shift' | 'group' | 'scheme' | 'schedule' | 'override' | null>(null);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [allocationType, setAllocationType] = useState<'tenant' | 'jenis_bisnis' | 'wilayah' | 'branch' | 'group' | 'employee'>('employee');
  const [scopeJenisBisnis, setScopeJenisBisnis] = useState(''); // pre-filter cascade di modal alokasi
  const [schedCabangList, setSchedCabangList] = useState<any[]>([]);

  // Toast notifications state
  const [toasts, setToasts] = useState<{ id: number; message: string; type: 'success' | 'error' | 'info' }[]>([]);

  // Custom Confirmation Modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Group Member Management states
  const [isManageMembersOpen, setIsManageMembersOpen] = useState(false);
  const [selectedGroupForMembers, setSelectedGroupForMembers] = useState<any>(null);
  const [tempSelectedEmployeeIds, setTempSelectedEmployeeIds] = useState<string[]>([]);
  const [memberSearchTerm, setMemberSearchTerm] = useState('');
  const [memberJenisBisnis, setMemberJenisBisnis] = useState<string>('');
  const [selectedWilayahFilter, setSelectedWilayahFilter] = useState<string>('');
  const [modalEmployees, setModalEmployees] = useState<any[]>([]);

  // Org hierarchy data (jenis_bisnis -> kanwil -> kancab -> gudang) from branches table
  const [orgHierarchy, setOrgHierarchy] = useState<{
    jenis_bisnis: any[]; kanwil: any[];
  }>({ jenis_bisnis: [], kanwil: [] });

  // Wilayah master list (branches) for roster grouping & filter
  const [rosterWilayahList, setRosterWilayahList] = useState<any[]>([]);

  // Global group members map (employee_id -> shift_group_id) — not affected by search filter
  const [groupMembersMap, setGroupMembersMap] = useState<Map<string, number>>(new Map());

  // All employees for modal dropdowns (not affected by roster search/filter)
  const [allEmployeesForModal, setAllEmployeesForModal] = useState<any[]>([]);

  // Fetch org hierarchy for cascading filters
  useEffect(() => {
    apiRequest('/hrm/karyawan/org-hierarchy').then((data) => {
      if (data && typeof data === 'object') {
        setOrgHierarchy({
          jenis_bisnis: Array.isArray(data.jenis_bisnis) ? data.jenis_bisnis : [],
          kanwil: Array.isArray(data.kanwil) ? data.kanwil : []
        });
      }
    }).catch(console.error);
    apiRequest('/hrm/masters/wilayah').then(list => {
      setRosterWilayahList(Array.isArray(list) ? list : []);
    }).catch(console.error);
    apiRequest('/hrm/masters/cabang?limit=5000').then((list: any) => {
      setSchedCabangList(Array.isArray(list) ? list : (list?.items || []));
    }).catch(console.error);
  }, []);

  // Derived cascade filters — empty when parent not selected, filtered when parent is selected
  const filteredRosterWilayah = !rosterJenisBisnisFilter
    ? rosterWilayahList
    : rosterWilayahList.filter(w => w.jenis_bisnis === rosterJenisBisnisFilter);
  // Cascade wilayah untuk modal Kelola Anggota Grup — kosong sampai unit bisnis dipilih
  const memberFilteredWilayah = !memberJenisBisnis
    ? []
    : rosterWilayahList.filter(w => w.jenis_bisnis === memberJenisBisnis);
  const schedFilteredKanwil = !schedJenisBisnisFilter ? [] : orgHierarchy.kanwil.filter(k => 
    String(k.id_parent) === schedJenisBisnisFilter
  );

  // ── Derived roster state — MUST be after branches declaration to avoid TS hoisting error ──
  const paginatedRosterEmps = employees;
  const totalRosterPages = Math.ceil(totalEmployees / rosterItemsPerPage) || 1;
  const activeRosterPage = Math.min(rosterPage, totalRosterPages);

  // Group roster employees by jenis bisnis + wilayah for header rows
  const groupedRosterRows = useMemo(() => {
    const wilayahById = new Map(rosterWilayahList.map((w: any) => [String(w.id), w]));
    const groups = new Map<string, { jb: string; wil: string; emps: any[] }>();
    for (const emp of paginatedRosterEmps) {
      const w = wilayahById.get(String(emp.id_wilayah || ''));
      const jb = w?.jenis_bisnis || 'Tanpa Jenis Bisnis';
      const wil = w?.name || 'Tanpa Wilayah';
      const key = `${jb}||${wil}`;
      if (!groups.has(key)) groups.set(key, { jb, wil, emps: [] });
      groups.get(key)!.emps.push(emp);
    }
    return Array.from(groups.values()).sort((a, b) =>
      a.jb.localeCompare(b.jb) || a.wil.localeCompare(b.wil)
    );
  }, [paginatedRosterEmps, rosterWilayahList]);

  // Map org hierarchy IDs to branch fields for employee API
  // jenis_bisnis.id -> branches.jenis_bisnis
  // kanwil.id (id_prov) -> branches.id_prov
  // kancab.id (id_kab_kota) -> branches.id_kab_kota
  // gudang.id (id_kec) -> branches.id_kec
  const [shiftForm, setShiftForm] = useState({
    name: '',
    code: '',
    color: SHIFT_COLORS[0],
    start_time: '08:00',
    in_scan_start: '07:00',
    in_scan_end: '09:00',
    end_time: '17:00',
    out_scan_start: '16:30',
    out_scan_end: '18:00',
    grace_period_in: 15,
    grace_period_out: 0,
    break_start: '',
    break_end: '',
    is_overnight: false,
    is_flexible: false
  });
  const [groupForm, setGroupForm] = useState({ name: '', description: '' });
  const [schemeForm, setSchemeForm] = useState({ name: '', cycle_type: 'weekly', cycle_days: 7, details: [] as any[] });
  const [scheduleForm, setScheduleForm] = useState({ employee_id: '', shift_group_id: '', jenis_bisnis: '', wilayah_id: '', cabang_id: '', scheme_id: '', start_date: fmtLocalDate(new Date()), end_date: '' });
  const [overrideForm, setOverrideForm] = useState({ employee_id: '', date: '', shift_id: '', shift_sequence: '1', notes: '' });

  // Legend hover tooltip (roster tab)
  const [legendTip, setLegendTip] = useState<{ x: number; y: number; lines: string[] } | null>(null);
  const showLegendTip = (e: React.MouseEvent, lines: string[]) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    // Muncul DI BAWAH chip — di atas sering terpotong tepi browser
    setLegendTip({ x: r.left + r.width / 2, y: r.bottom + 6, lines });
  };

  // View mode: 'week' | 'twoweek' | 'month' | 'custom'
  const [viewMode, setViewMode] = useState<'week' | 'twoweek' | 'month' | 'custom'>('week');

  // Custom date range
  const [customDateFrom, setCustomDateFrom] = useState(() => fmtLocalDate(new Date()));
  const [customDateTo, setCustomDateTo] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 6);
    return fmtLocalDate(d);
  });

  // Pre-calculated roster calendar dates — starts from TODAY by default
  const [calendarStartDate, setCalendarStartDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });

  // Keep backward-compat alias used by resolveShiftForDate etc.
  const currentWeekStart = calendarStartDate;
  const setCurrentWeekStart = setCalendarStartDate;

  const calendarDays = viewMode === 'week' ? 7 : viewMode === 'twoweek' ? 14 : viewMode === 'custom'
    ? Math.max(1, Math.ceil((new Date(customDateTo).getTime() - new Date(customDateFrom).getTime()) / 86400000) + 1)
    : new Date(calendarStartDate.getFullYear(), calendarStartDate.getMonth() + 1, 0).getDate();

  const calendarDates = Array.from({ length: calendarDays }).map((_, idx) => {
    const d = viewMode === 'custom' ? new Date(customDateFrom) : new Date(calendarStartDate);
    d.setDate(d.getDate() + idx);
    return d;
  });


  // Fetch Shifts
  useEffect(() => {
    const skip = (shiftsPage - 1) * 10;
    setShiftsLoading(true);
    apiRequest(`/hrm/shifts?skip=${skip}&limit=10`).then(res => {
      if (res && Array.isArray(res.items)) {
        setShifts(res.items);
        setTotalShifts(res.total || 0);
      }
    }).catch(console.error).finally(() => setShiftsLoading(false));
  }, [shiftsPage]);

  // Fetch Groups
  useEffect(() => {
    const skip = (groupsPage - 1) * 10;
    setGroupsLoading(true);
    apiRequest(`/hrm/shift-groups?skip=${skip}&limit=10`).then(res => {
      if (res && Array.isArray(res.items)) {
        setGroups(res.items);
        setTotalGroups(res.total || 0);
      }
    }).catch(console.error).finally(() => setGroupsLoading(false));
  }, [groupsPage]);

  // Fetch Schemes
  useEffect(() => {
    const skip = (schemesPage - 1) * 10;
    setSchemesLoading(true);
    apiRequest(`/hrm/shift-schemes?skip=${skip}&limit=10`).then(res => {
      if (res && Array.isArray(res.items)) {
        setSchemes(res.items);
        setTotalSchemes(res.total || 0);
      }
    }).catch(console.error).finally(() => setSchemesLoading(false));
  }, [schemesPage]);

  // Fetch Roster Data (for the current view range)
  useEffect(() => {
    setSchedulesLoading(true);
    apiRequest('/hrm/shift-roster?limit=1000').then(res => {
      if (res && Array.isArray(res.items)) {
        setRosterData(res.items);
        setTotalRosterData(res.total || 0);
      }
    }).catch(console.error).finally(() => setSchedulesLoading(false));
  }, []);

  // Fetch Schedules (for calculation)
  useEffect(() => {
    apiRequest('/hrm/shift-schedules?limit=1000').then(res => {
      if (res && Array.isArray(res.items)) {
        const seen = new Set<number>();
        const unique = res.items.filter((item: any) => {
          if (seen.has(item.id)) return false;
          seen.add(item.id);
          return true;
        });
        setSchedules(unique);
        setTotalSchedules(res.total || 0);
      }
    }).catch(console.error);
    // Nama karyawan untuk label target alokasi (EMPLOYEE scope)
    apiRequest('/hrm/attendance/employee-options?limit=5000').then(res => {
      if (res && Array.isArray(res.items)) {
        setAllEmployeesForModal(res.items.map((emp: any) => ({
          id: String(emp.id),
          nip: emp.emp_number || '-',
          full_name: emp.name,
          work: emp.work || ''
        })));
      }
    }).catch(console.error);
  }, []);

  // Fetch Employees for Roster Tab (using jenis bisnis/wilayah filters)
  useEffect(() => {
    const skip = (rosterPage - 1) * rosterItemsPerPage;
    let url = `/hrm/attendance/employee-options?skip=${skip}&limit=${rosterItemsPerPage}`;
    if (rosterSearchTerm) url += `&search=${rosterSearchTerm}`;
    if (rosterJenisBisnisFilter) url += `&jenis_bisnis=${encodeURIComponent(rosterJenisBisnisFilter)}`;
    if (rosterWilayahFilter) url += `&id_wilayah=${encodeURIComponent(rosterWilayahFilter)}`;
    
    setRosterLoading(true);
    apiRequest(url).then(res => {
      if (res && Array.isArray(res.items)) {
        apiRequest('/hrm/shift-groups/members').then(membersData => {
          const membersMap = new Map<string, number>();
          if (Array.isArray(membersData)) {
            membersData.forEach((m: any) => {
              membersMap.set(String(m.employee_id), m.shift_group_id);
            });
          }
          // Store globally so resolveShiftForDate can use it regardless of search filter
          setGroupMembersMap(new Map(membersMap));
          
          const realEmployees = res.items.map((emp: any) => {
            const empIdStr = String(emp.id);
            return {
              id: empIdStr,
              full_name: emp.name,
              nip: emp.emp_number || '-',
              foto: emp.foto || '',
              id_cabang: emp.id_cabang || '',
              id_wilayah: emp.id_wilayah || '',
              position: emp.status_karyawan_name || '',
              shift_group_id: membersMap.get(empIdStr) || null
            };
          });
          setEmployees(realEmployees);
          setTotalEmployees(res.total || 0);
        }).catch(console.error).finally(() => setRosterLoading(false));
      } else {
        setRosterLoading(false);
      }
    }).catch((err) => {
      setRosterLoading(false);
      showToast(`Gagal memuat data karyawan: ${err?.message || err}. Pastikan backend berjalan.`, 'error');
    });
  }, [rosterPage, rosterItemsPerPage, rosterSearchTerm, rosterJenisBisnisFilter, rosterWilayahFilter]);

  // Fetch Employees for the modal (cascade: unit bisnis -> wilayah)
  useEffect(() => {
    if (!isManageMembersOpen) return;

    let url = '/hrm/attendance/employee-options?limit=5000';
    if (memberJenisBisnis) {
      url += `&jenis_bisnis=${encodeURIComponent(memberJenisBisnis)}`;
    }
    if (selectedWilayahFilter) {
      url += `&id_wilayah=${selectedWilayahFilter}`;
    }

    apiRequest(url).then(res => {
      if (res && Array.isArray(res.items)) {
        apiRequest('/hrm/shift-groups/members').then(membersData => {
          const membersMap = new Map<string, number>();
          if (Array.isArray(membersData)) {
            membersData.forEach((m: any) => {
              membersMap.set(String(m.employee_id), m.shift_group_id);
            });
          }
          const modalEmps = res.items.map((emp: any) => {
            const empIdStr = String(emp.id);
            return {
              id: empIdStr,
              full_name: emp.name,
              nip: emp.emp_number || '-',
              foto: emp.foto || '',
              id_wilayah: emp.id_wilayah || '',
              position: emp.status_karyawan_name || '',
              shift_group_id: membersMap.get(empIdStr) || null
            };
          });
          setModalEmployees(modalEmps);
        }).catch(console.error);
      }
    }).catch(console.error);
  }, [isManageMembersOpen, selectedWilayahFilter, memberJenisBisnis]);

  // Fetch ALL employees for schedule allocation modal dropdown (not affected by roster search)
  useEffect(() => {
    if (modalType !== 'schedule') return;
    apiRequest('/hrm/attendance/employee-options?limit=5000').then(res => {
      if (res && Array.isArray(res.items)) {
        setAllEmployeesForModal(res.items.map((emp: any) => ({
          id: String(emp.id),
          nip: emp.emp_number || '-',
          full_name: emp.name,
          work: emp.work || ''
        })));
      }
    }).catch(console.error);
  }, [modalType]);

  // Auto-check all employees in a wilayah when selected in the filter
  useEffect(() => {
    if (selectedWilayahFilter && isManageMembersOpen && modalEmployees.length > 0) {
      const wilayahEmployeeIds = modalEmployees.map(e => e.id);
      setTempSelectedEmployeeIds(prev => Array.from(new Set([...prev, ...wilayahEmployeeIds])));
    }
  }, [selectedWilayahFilter, isManageMembersOpen, modalEmployees]);

  // Fetch employee IDs for schedules tab filter
  useEffect(() => {
    if (!schedJenisBisnisFilter && !schedKanwilFilter) {
      setSchedFilteredEmployees([]);
      return;
    }
    let url = '/hrm/attendance/employee-options?limit=50000';
    if (schedJenisBisnisFilter) url += `&jenis_bisnis=${encodeURIComponent(schedJenisBisnisFilter)}`;
    if (schedKanwilFilter) url += `&id_prov=${encodeURIComponent(schedKanwilFilter)}`;
    apiRequest(url).then(res => {
      if (res && Array.isArray(res.items)) {
        setSchedFilteredEmployees(res.items.map((e: any) => ({ id: String(e.id), name: e.name, emp_number: e.emp_number || '-' })));
      }
    }).catch(console.error);
  }, [schedJenisBisnisFilter, schedKanwilFilter]);

  // Show Toast Toast Notification Helper
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  };

  // Helper getters
  const getShiftById = (id: number) => {
    return shifts.find(s => s.id === id) || { name: 'OFF', code: 'OFF', start_time: '-', end_time: '-' };
  };

  const getSchemeById = (id: number) => {
    return schemes.find(s => s.id === id) || { name: 'Manual Roster' };
  };

  // Resolve ALL shifts for a day (supports multi-shift per day)
  const resolveShiftsForDate = (employeeId: string, date: Date): any[] => {
    const targetDateStr = fmtLocalDate(date);

    // 1. Base shift(s) from the employee/group schedule & scheme
    let empSched = schedules.find(s => String(s.employee_id) === String(employeeId));
    if (!empSched) {
      const groupId = groupMembersMap.get(String(employeeId));
      if (groupId) {
        empSched = schedules.find(s => s.shift_group_id === groupId);
      }
    }

    let base: any[];
    if (!empSched) {
      base = [{ ...getShiftById(0), _sequence: 1 }];
    } else {
      const scheme = schemes.find(s => s.id === empSched!.scheme_id);
      if (!scheme || !scheme.details || scheme.details.length === 0) {
        base = [{ ...getShiftById(0), _sequence: 1 }];
      } else {
        const dDate = new Date(targetDateStr);
        const dStart = new Date(empSched.start_date);

        if (dDate < dStart) {
          base = [{ ...getShiftById(0), _sequence: 1 }];
        } else {
          let dayIndexInCycle: number;
          if (scheme.cycle_type === 'weekly') {
            const jsDay = date.getDay();
            dayIndexInCycle = jsDay === 0 ? 7 : jsDay;
          } else {
            const diffTime = dDate.getTime() - dStart.getTime();
            const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
            dayIndexInCycle = (diffDays % scheme.cycle_days) + 1;
          }

          const detail = scheme.details.find((d: any) => d.day_number === dayIndexInCycle);
          base = [{ ...getShiftById(detail?.shift_id || 0), _sequence: 1 }];
        }
      }
    }

    // 2. Merge roster overrides: replace base slot with the same sequence,
    //    append slots beyond the base count (multi-shift per hari)
    const overrides = rosterData
      .filter(r => String(r.employee_id) === String(employeeId) && r.date === targetDateStr)
      .sort((a, b) => (a.shift_sequence || 1) - (b.shift_sequence || 1));

    if (overrides.length === 0) return base;

    const merged = [...base];
    for (const o of overrides) {
      const seq = o.shift_sequence || 1;
      const mapped = { ...getShiftById(o.shift_id), _sequence: seq, _isOverride: true, _rosterId: o.id };
      const idx = merged.findIndex(s => (s._sequence || 1) === seq);
      if (idx >= 0) merged[idx] = mapped;
      else merged.push(mapped);
    }
    // Urutkan berdasarkan jam mulai kerja (paling awal di atas); tanpa jam (OFF) paling bawah
    const timeKey = (t: any) => (typeof t === 'string' && /^\d{1,2}:\d{2}/.test(t) ? t.substring(0, 5) : '99:99');
    return merged.sort((a, b) => {
      const ka = timeKey(a.start_time);
      const kb = timeKey(b.start_time);
      if (ka !== kb) return ka.localeCompare(kb);
      return (a._sequence || 1) - (b._sequence || 1);
    });
  };

  // Backward compat: resolve single shift (first one)
  const resolveShiftForDate = (employeeId: string, date: Date): any => {
    const shifts = resolveShiftsForDate(employeeId, date);
    return shifts[0] || getShiftById(0);
  };

  // ══════════════ CRUD OPERATIONS WITH TOASTS ══════════════

  // SHIFTS CRUD
  const handleOpenAddShift = () => {
    setEditingItem(null);
    setShiftForm({
      name: '',
      code: '',
      color: SHIFT_COLORS[shifts.length % SHIFT_COLORS.length],
      start_time: '08:00',
      in_scan_start: '07:00',
      in_scan_end: '09:00',
      end_time: '17:00',
      out_scan_start: '16:30',
      out_scan_end: '18:00',
      grace_period_in: 15,
      grace_period_out: 0,
      break_start: '',
      break_end: '',
      is_overnight: false,
      is_flexible: false
    });
    setModalType('shift');
  };

  const handleOpenEditShift = (item: any) => {
    setEditingItem(item);
    setShiftForm({
      name: item.name,
      code: item.code,
      color: item.color || getShiftBg(item),
      start_time: item.start_time.substring(0,5),
      in_scan_start: item.in_scan_start?.substring(0,5) || '07:00',
      in_scan_end: item.in_scan_end?.substring(0,5) || '09:00',
      end_time: item.end_time.substring(0,5),
      out_scan_start: item.out_scan_start?.substring(0,5) || '16:30',
      out_scan_end: item.out_scan_end?.substring(0,5) || '18:00',
      grace_period_in: item.grace_period_in,
      grace_period_out: item.grace_period_out,
      break_start: item.break_start?.substring(0,5) || '',
      break_end: item.break_end?.substring(0,5) || '',
      is_overnight: item.is_overnight,
      is_flexible: item.is_flexible
    });
    setModalType('shift');
  };

  const handleSaveShift = async (e: React.FormEvent) => {
    e.preventDefault();
    // Kosongkan jam istirahat → null (bukan string kosong) agar lolos validasi backend
    const payload = {
      ...shiftForm,
      break_start: shiftForm.break_start || null,
      break_end: shiftForm.break_end || null,
    };
    try {
      if (editingItem) {
        const res = await apiRequest(`/hrm/shifts/${editingItem.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        setShifts(shifts.map(s => s.id === editingItem.id ? res : s));
        showToast(`Shift ${shiftForm.code} berhasil diperbarui!`, 'success');
      } else {
        const res = await apiRequest('/hrm/shifts', { method: 'POST', body: JSON.stringify(payload) });
        setShifts([...shifts, res]);
        showToast(`Shift ${shiftForm.code} berhasil ditambahkan!`, 'success');
      }
      setModalType(null);
    } catch (err: any) {
      showToast(`Gagal menyimpan shift: ${err.message || err}`, 'error');
    }
  };

  const handleDeleteShift = (item: any) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Master Shift',
      message: `Apakah Anda yakin ingin menghapus master shift "${item.name}" (${item.code})?`,
      onConfirm: async () => {
        try {
          await apiRequest(`/hrm/shifts/${item.id}`, { method: 'DELETE' });
          setShifts(shifts.filter(s => s.id !== item.id));
          showToast(`Shift ${item.code} berhasil dihapus.`, 'info');
          setConfirmModal(null);
        } catch (err: any) {
          showToast(`Gagal menghapus shift: ${err.message || err}`, 'error');
        }
      }
    });
  };

  // GROUPS CRUD
  const handleOpenAddGroup = () => {
    setEditingItem(null);
    setGroupForm({ name: '', description: '' });
    setModalType('group');
  };

  const handleOpenEditGroup = (item: any) => {
    setEditingItem(item);
    setGroupForm({ name: item.name, description: item.description || '' });
    setModalType('group');
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingItem) {
        const res = await apiRequest(`/hrm/shift-groups/${editingItem.id}`, { method: 'PUT', body: JSON.stringify(groupForm) });
        setGroups(groups.map(g => g.id === editingItem.id ? res : g));
        showToast(`Grup ${groupForm.name} berhasil diperbarui!`, 'success');
      } else {
        const res = await apiRequest('/hrm/shift-groups', { method: 'POST', body: JSON.stringify(groupForm) });
        setGroups([...groups, res]);
        showToast(`Grup ${groupForm.name} berhasil dibuat!`, 'success');
      }
      setModalType(null);
    } catch (err: any) {
      showToast(`Gagal menyimpan grup: ${err.message || err}`, 'error');
    }
  };

  const handleDeleteGroup = (item: any) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Grup Kerja',
      message: `Apakah Anda yakin ingin menghapus grup "${item.name}"?`,
      onConfirm: async () => {
        try {
          await apiRequest(`/hrm/shift-groups/${item.id}`, { method: 'DELETE' });
          setGroups(groups.filter(g => g.id !== item.id));
          showToast(`Grup ${item.name} berhasil dihapus.`, 'info');
          setConfirmModal(null);
        } catch (err: any) {
          showToast(`Gagal menghapus grup: ${err.message || err}`, 'error');
        }
      }
    });
  };

  // GROUP MEMBER HANDLERS (Batch Assign)
  const handleOpenManageMembers = (g: any) => {
    setSelectedGroupForMembers(g);
    setTempSelectedEmployeeIds(employees.filter(e => e.shift_group_id === g.id).map(e => e.id));
    setMemberSearchTerm('');
    setSelectedWilayahFilter('');
    setIsManageMembersOpen(true);
  };

  const handleToggleMemberSelection = (empId: string) => {
    if (tempSelectedEmployeeIds.includes(empId)) {
      setTempSelectedEmployeeIds(tempSelectedEmployeeIds.filter(id => id !== empId));
    } else {
      setTempSelectedEmployeeIds([...tempSelectedEmployeeIds, empId]);
    }
  };

  const handleSaveMembers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroupForMembers) return;

    try {
      await apiRequest(`/hrm/shift-groups/${selectedGroupForMembers.id}/members`, {
        method: 'POST',
        body: JSON.stringify({ employee_ids: tempSelectedEmployeeIds })
      });

      const updatedEmployees = employees.map(emp => {
        if (tempSelectedEmployeeIds.includes(emp.id)) {
          return { ...emp, shift_group_id: selectedGroupForMembers.id };
        }
        if (emp.shift_group_id === selectedGroupForMembers.id) {
          return { ...emp, shift_group_id: null };
        }
        return emp;
      });

      setEmployees(updatedEmployees);
      showToast(`Berhasil memperbarui anggota grup "${selectedGroupForMembers.name}" secara masal!`, 'success');
      setIsManageMembersOpen(false);
    } catch (err: any) {
      showToast(`Gagal menyimpan anggota grup: ${err.message || err}`, 'error');
    }
  };

  // SCHEMES CRUD
  const handleOpenAddScheme = () => {
    setEditingItem(null);
    setSchemeForm({ name: '', cycle_type: 'weekly', cycle_days: 7, details: [] });
    setModalType('scheme');
  };

  const handleOpenEditScheme = (item: any) => {
    setEditingItem(item);
    setSchemeForm({
      name: item.name,
      cycle_type: item.cycle_type,
      cycle_days: item.cycle_days,
      details: item.details || []
    });
    setModalType('scheme');
  };

  const handleSaveScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalPayload = {
      ...schemeForm,
      cycle_days: schemeForm.cycle_type === 'weekly' ? 7 : schemeForm.cycle_days
    };
    try {
      let res: any = null;
      if (editingItem) {
        res = await apiRequest(`/hrm/shift-schemes/${editingItem.id}`, { method: 'PUT', body: JSON.stringify(finalPayload) });
        setSchemes(schemes.map(s => s.id === editingItem.id ? res : s));
        showToast(`Skema ${schemeForm.name} berhasil diperbarui!`, 'success');
      } else {
        res = await apiRequest('/hrm/shift-schemes', { method: 'POST', body: JSON.stringify(finalPayload) });
        setSchemes([...schemes, res]);
        showToast(`Skema ${schemeForm.name} berhasil dirancang!`, 'success');
      }
      setModalType(null);
    } catch (err: any) {
      showToast(`Gagal menyimpan skema: ${err.message || err}`, 'error');
    }
  };

  const handleDeleteScheme = (item: any) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Skema Rotasi',
      message: `Apakah Anda yakin ingin menghapus skema "${item.name}"?`,
      onConfirm: async () => {
        try {
          await apiRequest(`/hrm/shift-schemes/${item.id}`, { method: 'DELETE' });
          setSchemes(schemes.filter(s => s.id !== item.id));
          showToast(`Skema ${item.name} berhasil dihapus.`, 'info');
          setConfirmModal(null);
        } catch (err: any) {
          showToast(`Gagal menghapus skema: ${err.message || err}`, 'error');
        }
      }
    });
  };

  // SCHEDULES CRUD
  // Resolusi label target alokasi untuk semua jenis scope
  const resolveScheduleTarget = (sc: any): { name: string; sub: string; typeKey: string } => {
    const ttype: string = sc.target_type || (sc.employee_id ? 'EMPLOYEE' : 'GROUP');
    if (ttype === 'EMPLOYEE') {
      const emp = [...allEmployeesForModal, ...employees].find(e => e.id === String(sc.employee_id || sc.target_id || ''));
      return { name: emp?.full_name || '-', sub: emp ? `NIP: ${emp.nip}` : 'Karyawan', typeKey: ttype };
    }
    if (ttype === 'GROUP') {
      const grp = groups.find(g => g.id === Number(sc.shift_group_id ?? sc.target_id));
      return { name: grp ? grp.name : (sc.target_id ? `Grup #${sc.target_id}` : '-'), sub: 'Kelompok Kerja', typeKey: ttype };
    }
    if (ttype === 'BRANCH') {
      const c = schedCabangList.find(x => String(x.id) === String(sc.target_id));
      return { name: c?.name || '-', sub: c?.jenis_bisnis || 'Cabang', typeKey: ttype };
    }
    if (ttype === 'WILAYAH') {
      const w = rosterWilayahList.find(x => String(x.id) === String(sc.target_id));
      return { name: w?.name || '-', sub: w?.jenis_bisnis || 'Wilayah', typeKey: ttype };
    }
    if (ttype === 'JENIS_BISNIS') return { name: sc.target_id || '-', sub: 'Unit Bisnis', typeKey: ttype };
    return { name: 'Seluruh Cabang', sub: 'Berlaku untuk semua karyawan aktif', typeKey: 'TENANT' };
  };

  const handleOpenAddSchedule = () => {
    setEditingItem(null);
    setAllocationType('employee');
    setScopeJenisBisnis('');
    setScheduleForm({ employee_id: '', shift_group_id: '', jenis_bisnis: '', wilayah_id: '', cabang_id: '', scheme_id: '', start_date: fmtLocalDate(new Date()), end_date: '' });
    setModalType('schedule');
  };

  const handleOpenEditSchedule = (item: any) => {
    setEditingItem(item);
    const ttype: string = item.target_type || (item.employee_id ? 'EMPLOYEE' : 'GROUP');
    const scope = (TYPE_TO_SCOPE[ttype] || 'employee') as typeof allocationType;
    setAllocationType(scope);
    setScopeJenisBisnis(ttype === 'BRANCH' && item.target_id ? (schedCabangList.find(c => c.id === item.target_id)?.jenis_bisnis || '') : '');
    setScheduleForm({
      employee_id: item.employee_id || '',
      shift_group_id: item.shift_group_id ? String(item.shift_group_id) : '',
      jenis_bisnis: ttype === 'JENIS_BISNIS' ? (item.target_id || '') : '',
      wilayah_id: ttype === 'WILAYAH' ? (item.target_id || '') : '',
      cabang_id: ttype === 'BRANCH' ? (item.target_id || '') : '',
      scheme_id: String(item.scheme_id),
      start_date: item.start_date,
      end_date: item.end_date || ''
    });
    setModalType('schedule');
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    // Peta cakupan UI -> target polymorphic backend
    const targetMap: Record<string, { target_type: string; target_id: string | null }> = {
      tenant: { target_type: 'TENANT', target_id: null },
      jenis_bisnis: { target_type: 'JENIS_BISNIS', target_id: scheduleForm.jenis_bisnis },
      wilayah: { target_type: 'WILAYAH', target_id: scheduleForm.wilayah_id },
      branch: { target_type: 'BRANCH', target_id: scheduleForm.cabang_id },
      group: { target_type: 'GROUP', target_id: scheduleForm.shift_group_id },
      employee: { target_type: 'EMPLOYEE', target_id: scheduleForm.employee_id },
    };
    const target = targetMap[allocationType];
    if (target.target_type !== 'TENANT' && !target.target_id) {
      showToast('Target alokasi wajib dipilih.', 'error');
      return;
    }

    const formattedItem = {
      ...target,
      employee_id: allocationType === 'employee' ? (scheduleForm.employee_id || null) : null,
      shift_group_id: allocationType === 'group' ? (scheduleForm.shift_group_id ? parseInt(scheduleForm.shift_group_id) : null) : null,
      scheme_id: parseInt(scheduleForm.scheme_id),
      start_date: scheduleForm.start_date,
      end_date: scheduleForm.end_date || null
    };

    try {
      let res: any = null;
      if (editingItem) {
        res = await apiRequest(`/hrm/shift-schedules/${editingItem.id}`, { method: 'PUT', body: JSON.stringify(formattedItem) });
        setSchedules(schedules.map(s => s.id === editingItem.id ? res : s));
        showToast('Alokasi penjadwalan berhasil diperbarui!', 'success');
      } else {
        res = await apiRequest('/hrm/shift-schedules', { method: 'POST', body: JSON.stringify(formattedItem) });
        setSchedules([...schedules, res]);
        showToast('Penjadwalan baru berhasil dialokasikan!', 'success');
      }
      setModalType(null);
    } catch (err: any) {
      showToast(`Gagal menyimpan penjadwalan: ${err.message || err}`, 'error');
    }
  };

  const handleDeleteSchedule = (item: any) => {
    const targetName = resolveScheduleTarget(item).name;
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Alokasi Jadwal',
      message: `Apakah Anda yakin ingin membatalkan alokasi penjadwalan untuk "${targetName}"?`,
      onConfirm: async () => {
        try {
          await apiRequest(`/hrm/shift-schedules/${item.id}`, { method: 'DELETE' });
          setSchedules(schedules.filter(s => s.id !== item.id));
          showToast(`Alokasi jadwal ${targetName} dibatalkan.`, 'info');
          setConfirmModal(null);
        } catch (err: any) {
          showToast(`Gagal membatalkan jadwal: ${err.message || err}`, 'error');
        }
      }
    });
  };

  // OVERRIDES CRUD (Roster Swap)
  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    const item = {
      employee_id: overrideForm.employee_id,
      date: overrideForm.date,
      shift_id: overrideForm.shift_id === '0' ? null : parseInt(overrideForm.shift_id),
      shift_sequence: parseInt(overrideForm.shift_sequence) || 1,
      notes: overrideForm.notes
    };
    
    try {
      const res = await apiRequest('/hrm/shift-roster', { method: 'POST', body: JSON.stringify(item) });
      
      // Update or add roster entry matching employee + date + sequence
      const exists = rosterData.some(r => 
        String(r.employee_id) === String(item.employee_id) && 
        r.date === item.date && 
        (r.shift_sequence || 1) === item.shift_sequence
      );
      if (exists) {
        setRosterData(rosterData.map(r => 
          String(r.employee_id) === String(item.employee_id) && 
          r.date === item.date && 
          (r.shift_sequence || 1) === item.shift_sequence ? res : r
        ));
      } else {
        setRosterData([...rosterData, res]);
      }

      const emp = employees.find(e => e.id === item.employee_id) || { full_name: 'Karyawan' };
      const seqLabel = item.shift_sequence > 1 ? ` (shift ke-${item.shift_sequence})` : '';
      showToast(`Berhasil override harian untuk ${emp.full_name} pada ${item.date}${seqLabel}!`, 'success');
      setModalType(null);
    } catch (err: any) {
      showToast(`Gagal menyimpan override: ${err.message || err}`, 'error');
    }
  };

  // Navigators — advance/retreat by the active view period length
  const handlePrevWeek = () => {
    if (viewMode === 'custom') {
      const from = new Date(customDateFrom);
      const to = new Date(customDateTo);
      const step = calendarDays;
      from.setDate(from.getDate() - step);
      to.setDate(to.getDate() - step);
      setCustomDateFrom(fmtLocalDate(from));
      setCustomDateTo(fmtLocalDate(to));
    } else {
      const prev = new Date(calendarStartDate);
      const step = viewMode === 'week' ? 7 : viewMode === 'twoweek' ? 14 : calendarDays;
      prev.setDate(calendarStartDate.getDate() - step);
      setCalendarStartDate(prev);
    }
  };

  const handleNextWeek = () => {
    if (viewMode === 'custom') {
      const from = new Date(customDateFrom);
      const to = new Date(customDateTo);
      const step = calendarDays;
      from.setDate(from.getDate() + step);
      to.setDate(to.getDate() + step);
      setCustomDateFrom(fmtLocalDate(from));
      setCustomDateTo(fmtLocalDate(to));
    } else {
      const next = new Date(calendarStartDate);
      const step = viewMode === 'week' ? 7 : viewMode === 'twoweek' ? 14 : calendarDays;
      next.setDate(calendarStartDate.getDate() + step);
      setCalendarStartDate(next);
    }
  };

  const handleCurrentWeek = () => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    setCalendarStartDate(d);
    setViewMode('week');
    setCustomDateFrom(fmtLocalDate(d));
    const end = new Date(d);
    end.setDate(end.getDate() + 6);
    setCustomDateTo(fmtLocalDate(end));
  };

  // Filtered list for managing members modal
  const filteredEmployeesForMembers = modalEmployees.filter(emp => {
    const matchesSearch = emp.full_name.toLowerCase().includes(memberSearchTerm.toLowerCase()) || 
                          emp.nip.toLowerCase().includes(memberSearchTerm.toLowerCase());
    return matchesSearch;
  });

  const handleSelectAllVisible = () => {
    const visibleIds = filteredEmployeesForMembers.map(emp => emp.id);
    setTempSelectedEmployeeIds(prev => Array.from(new Set([...prev, ...visibleIds])));
  };

  const handleDeselectAllVisible = () => {
    const visibleIds = filteredEmployeesForMembers.map(emp => emp.id);
    setTempSelectedEmployeeIds(prev => prev.filter(id => !visibleIds.includes(id)));
  };

  if (!mounted) return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', color: 'var(--text-sub)' }}>Memuat Sistem Manajemen Shift...</div>;

  return (
    <div className={styles.container}>
      
      {/* Header section */}
      <div className={styles.header} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div className={styles.titleSection}>
          <h1>Manajemen Shift & Jadwal</h1>
          <p>Kelola parameter shift kerja, rotasi skema berkala, grup shift, dan roster harian karyawan terintegrasi absensi.</p>
        </div>
        
        {/* Legend warna shift — sisi kanan header */}
        {shifts.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {shifts.map(s => (
              <span
                key={s.id}
                data-keep-color
                className={`${styles.badge} dark-keep-bg`}
                style={{ background: getShiftBg(s), color: '#ffffff', fontSize: '9.5px', padding: '2px 7px', cursor: 'default' }}
                onMouseEnter={e => showLegendTip(e, [
                  `${s.code} • ${s.name}`,
                  `Jam kerja: ${(s.start_time || '').substring(0, 5)}-${(s.end_time || '').substring(0, 5)}`,
                  s.is_overnight ? 'Shift melewati tengah malam' : ''
                ].filter(Boolean))}
                onMouseLeave={() => setLegendTip(null)}
              >
                {s.code}
              </span>
            ))}
            <span
              data-keep-color
              className={`${styles.badge} dark-keep-bg`}
              style={{ background: OFF_BG, color: OFF_TEXT, fontSize: '9.5px', padding: '2px 7px', cursor: 'default' }}
              onMouseEnter={e => showLegendTip(e, ['OFF / Libur', 'Tidak ada jam kerja — karyawan libur'])}
              onMouseLeave={() => setLegendTip(null)}
            >
              OFF / Libur
            </span>
          </div>
        )}

        {/* Tooltip legenda */}
        {legendTip && (
          <div
            data-keep-color
            style={{
              position: 'fixed',
              left: legendTip.x,
              top: legendTip.y,
              transform: 'translate(-50%, 0)',
              background: '#1e293b',
              color: '#ffffff',
              padding: '7px 11px',
              borderRadius: '8px',
              fontSize: '11px',
              lineHeight: 1.45,
              zIndex: 10050,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1px'
            }}
          >
            {legendTip.lines.map((l, i) => (
              <span key={i} style={i === 0 ? { fontWeight: 700 } : { color: '#cbd5e1' }}>{l}</span>
            ))}
          </div>
        )}
      </div>

      {/* Tabs list with grouping */}
      <div className={styles.tabContainer}>
        <div className={styles.tabGroup}>
          <span className={styles.tabGroupLabel}>Operasional</span>
          <button className={`${styles.tabButton} ${activeTab === 'roster' ? styles.activeTab : ''}`} onClick={() => setActiveTab('roster')}>
            <Calendar size={16} /> Roster Grid Harian
            <span className={styles.tabCount} data-keep-color>{totalEmployees}</span>
          </button>
          <button className={`${styles.tabButton} ${activeTab === 'schedules' ? styles.activeTab : ''}`} onClick={() => setActiveTab('schedules')}>
            <UserPlus size={16} /> Alokasi Penjadwalan
            <span className={styles.tabCount} data-keep-color>{schedules.length}</span>
          </button>
        </div>
        <div className={styles.tabGroupDivider} />
        <div className={styles.tabGroup}>
          <span className={styles.tabGroupLabel}>Konfigurasi</span>
          <button className={`${styles.tabButton} ${activeTab === 'shifts' ? styles.activeTab : ''}`} onClick={() => setActiveTab('shifts')}>
            <Clock size={16} /> Master Jam Shift
            <span className={styles.tabCount} data-keep-color>{shifts.length}</span>
          </button>
          <button className={`${styles.tabButton} ${activeTab === 'groups' ? styles.activeTab : ''}`} onClick={() => setActiveTab('groups')}>
            <Users size={16} /> Grup Shift
            <span className={styles.tabCount} data-keep-color>{groups.length}</span>
          </button>
          <button className={`${styles.tabButton} ${activeTab === 'schemes' ? styles.activeTab : ''}`} onClick={() => setActiveTab('schemes')}>
            <Layers size={16} /> Skema & Rotasi
            <span className={styles.tabCount} data-keep-color>{schemes.length}</span>
          </button>
        </div>
      </div>
      
      {/* Full-bleed content body — no padding, no margin */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* MAIN CONTENT WORKSPACE */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: 'var(--surface)', overflow: 'hidden' }}>
        
        {/* TAB 1: ROSTER GRID CALENDAR */}
        {activeTab === 'roster' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>

              {/* ── STICKY SEARCH & ACTION BAR ── */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '6px 20px',
                background: 'var(--surface)',
                borderBottom: '1px solid var(--border)',
                gap: '8px',
                flexWrap: 'wrap',
                flexShrink: 0
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1 }}>
                  <div className={styles.searchWrapper} style={{ flex: 1, maxWidth: '200px', margin: 0 }}>
                    <Search size={12} className={styles.searchIcon} />
                    <input
                      type="text"
                      placeholder="Cari nama atau NIP..."
                      className={styles.searchInput}
                      value={rosterSearchInput}
                      disabled={rosterLoading}
                      onChange={(e) => setRosterSearchInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setRosterSearchTerm(rosterSearchInput.trim());
                          setRosterPage(1);
                        }
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '4px', flex: 2 }}>
                    <Select2
                      value={rosterJenisBisnisFilter}
                      placeholder="Jenis Bisnis"
                      options={[{ value: '', label: 'Tampilkan Semua' }, ...orgHierarchy.jenis_bisnis.map(j => ({ value: j.name, label: j.name }))]}
                      onChange={(val) => {
                        setRosterJenisBisnisFilter(val);
                        setRosterWilayahFilter('');
                        setRosterPage(1);
                      }}
                      disabled={rosterLoading}
                      style={{ flex: 1 }}
                    />
                    <Select2
                      value={rosterWilayahFilter}
                      placeholder="Wilayah"
                      options={[{ value: '', label: 'Tampilkan Semua' }, ...filteredRosterWilayah.map(w => ({ value: String(w.id), label: w.name }))]}
                      onChange={(val) => {
                        setRosterWilayahFilter(val);
                        setRosterPage(1);
                      }}
                      disabled={rosterLoading}
                      style={{ flex: 1 }}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px', marginLeft: '4px' }}>
                    <label style={{ fontSize: '10px', color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>Dari:</label>
                    <input
                      type="date"
                      value={customDateFrom}
                      disabled={rosterLoading}
                      onChange={(e) => {
                        setCustomDateFrom(e.target.value);
                        setViewMode('custom');
                      }}
                      className={styles.formInput}
                      style={{ height: '28px', fontSize: '11px', padding: '2px 6px', borderColor: 'var(--border-strong)', width: '125px' }}
                    />
                    <label style={{ fontSize: '10px', color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>Sampai:</label>
                    <input
                      type="date"
                      value={customDateTo}
                      disabled={rosterLoading}
                      onChange={(e) => {
                        setCustomDateTo(e.target.value);
                        setViewMode('custom');
                      }}
                      className={styles.formInput}
                      style={{ height: '28px', fontSize: '11px', padding: '2px 6px', borderColor: 'var(--border-strong)', width: '125px' }}
                    />
                  </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      title="Cari berdasarkan nama atau NIP"
                      disabled={rosterLoading}
                      onClick={() => {
                        setRosterSearchTerm(rosterSearchInput.trim());
                        setRosterPage(1);
                      }}
                      style={{
                        width: '28px',
                        height: '28px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '6px',
                        border: '1px solid var(--border)',
                        background: 'var(--surface-hover)',
                        color: 'var(--text-sub)',
                        cursor: rosterLoading ? 'wait' : 'pointer',
                        flexShrink: 0,
                        padding: 0
                      }}
                      onMouseEnter={e => { if (!rosterLoading) e.currentTarget.style.background = 'var(--border-strong)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'var(--surface-hover)'; }}
                    >
                      <Search size={14} />
                    </button>
                    <button 
                      type="button" 
                      className={styles.btnPrimary}
                      style={{ fontSize: '11px', padding: '4px 10px', height: '28px', marginLeft: '4px' }}
                      onClick={() => {
                        if (!canUpdate) return;
                        setOverrideForm({ employee_id: '', date: fmtLocalDate(new Date()), shift_id: '1', shift_sequence: '1', notes: '' });
                        setModalType('override');
                      }}
                    >
                      <Plus size={14} /> Override Shift
                    </button>
                  </div>
                </div>

              {/* ── SCROLLABLE TABLE AREA ── */}
              <div style={{
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                overflowX: 'auto',
                overscrollBehavior: 'contain',
                WebkitOverflowScrolling: 'touch',
                position: 'relative'
              }}>
                <LoadingOverlay loading={rosterLoading} text="Memuat data roster..." />
                <table className={styles.table} style={{ minWidth: viewMode === 'week' ? '900px' : viewMode === 'twoweek' ? '1600px' : '2800px', borderCollapse: 'separate', borderSpacing: 0 }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 20, background: 'var(--surface-hover)' }}>

                    {/* ── ROW 1: Month groups with colspan ── */}
                    {(() => {
                      const groups: { month: number; year: number; count: number }[] = [];
                      calendarDates.forEach(date => {
                        const m = date.getMonth();
                        const y = date.getFullYear();
                        const last = groups[groups.length - 1];
                        if (last && last.month === m && last.year === y) {
                          last.count++;
                        } else {
                          groups.push({ month: m, year: y, count: 1 });
                        }
                      });
                      return (
                        <tr>
                          <th style={{
                            position: 'sticky', left: 0, zIndex: 30,
                            background: 'var(--surface-hover)',
                            borderRight: '1px solid var(--border)',
                            borderBottom: '1px solid var(--border)',
                            boxShadow: viewMode !== 'week' ? '2px 0 6px -2px rgba(0,0,0,0.12)' : 'none',
                            padding: '4px 16px'
                          }} />
                          {groups.map((g, gi) => {
                            const label = new Date(g.year, g.month, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
                            return (
                              <th key={gi} colSpan={g.count} style={{
                                textAlign: 'center',
                                fontSize: '10px',
                                fontWeight: 700,
                                color: 'var(--brand)',
                                background: 'var(--brand-light)',
                                padding: '3px 4px',
                                borderBottom: '1px solid var(--brand-muted)',
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em',
                                borderLeft: gi > 0 ? '2px solid var(--brand-muted)' : undefined
                              }}>
                                {label}
                              </th>
                            );
                          })}
                        </tr>
                      );
                    })()}

                    {/* ── ROW 2: Weekday + date number per column ── */}
                    <tr>
                      <th style={{
                        width: '200px',
                        minWidth: '200px',
                        padding: '6px 16px',
                        position: 'sticky',
                        left: 0,
                        zIndex: 30,
                        background: 'var(--surface-hover)',
                        boxShadow: viewMode !== 'week' ? '2px 0 6px -2px rgba(0,0,0,0.12)' : 'none',
                        borderRight: '1px solid var(--border)'
                      }}>Karyawan / Posisi</th>
                      {calendarDates.map((date, idx) => {
                        const isToday = date.toDateString() === new Date().toDateString();
                        const isNewMonth = idx > 0 && date.getMonth() !== calendarDates[idx - 1].getMonth();
                        return (
                          <th key={idx} style={{
                            textAlign: 'center',
                            minWidth: viewMode === 'week' ? '100px' : '90px',
                            padding: '4px 4px',
                            background: isToday ? 'var(--brand-muted)' : 'var(--surface-hover)',
                            borderBottom: isToday ? '2px solid var(--brand)' : '1px solid var(--border)',
                            borderLeft: isNewMonth ? '2px solid var(--brand-muted)' : undefined
                          }}>
                            <div style={{ fontSize: '10px', color: isToday ? 'var(--brand)' : 'var(--text-sub)', fontWeight: isToday ? 700 : 500, lineHeight: 1.3 }}>
                              {date.toLocaleDateString('id-ID', { weekday: 'short' })}
                            </div>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: isToday ? 'var(--brand)' : 'var(--text-main)', lineHeight: 1 }}>
                              {date.getDate()}
                            </div>
                          </th>
                        );
                      })}
                    </tr>

                  </thead>
                  <tbody>
                    {groupedRosterRows.length > 0 ? (
                      groupedRosterRows.map(group => (
                        <React.Fragment key={`${group.jb}||${group.wil}`}>
                          <tr>
                            <td style={{
                              position: 'sticky',
                              left: 0,
                              zIndex: 10,
                              background: 'var(--brand-light)',
                              borderTop: '1px solid var(--brand-muted)',
                              borderBottom: '1px solid var(--brand-muted)',
                              boxShadow: viewMode !== 'week' ? '2px 0 6px -2px rgba(0,0,0,0.08)' : 'none',
                              borderRight: '1px solid var(--border)',
                              padding: '4px 16px'
                            }}>
                              <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                {group.jb} • {group.wil}
                              </div>
                            </td>
                            <td colSpan={calendarDates.length} style={{
                              background: 'var(--brand-light)',
                              borderTop: '1px solid var(--brand-muted)',
                              borderBottom: '1px solid var(--brand-muted)',
                              borderLeft: '1px solid var(--brand-muted)',
                              padding: '4px 12px'
                            }}>
                              <span style={{ fontSize: '9.5px', fontWeight: 600, color: 'var(--brand)' }}>{group.emps.length} Karyawan</span>
                            </td>
                          </tr>
                          {group.emps.map(emp => (
                        <tr key={emp.id}>
                          <td style={{
                            position: 'sticky',
                            left: 0,
                            zIndex: 10,
                            background: 'var(--surface)',
                            boxShadow: viewMode !== 'week' ? '2px 0 6px -2px rgba(0,0,0,0.08)' : 'none',
                            borderRight: '1px solid var(--border)'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              {emp.foto ? (
                                <img
                                  src={emp.foto}
                                  alt={emp.full_name}
                                  style={{
                                    width: '30px', height: '30px', borderRadius: '50%',
                                    objectFit: 'cover', flexShrink: 0,
                                    border: '1px solid var(--border)'
                                  }}
                                />
                              ) : (
                                <div
                                  style={{
                                    width: '30px', height: '30px', borderRadius: '50%',
                                    flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    background: 'var(--surface-hover)', color: 'var(--brand)',
                                    fontSize: '11px', fontWeight: 700, border: '1px solid var(--border)'
                                  }}
                                >
                                  {(emp.full_name || '?').charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '12.5px' }}>{emp.full_name}</div>
                                <div style={{ fontSize: '10.5px', color: 'var(--text-sub)', marginTop: '1px' }}>{emp.position ? `${emp.nip} • ${emp.position}` : emp.nip}</div>
                              </div>
                            </div>
                          </td>
                          {calendarDates.map((date, idx) => {
                            const dayShifts = resolveShiftsForDate(emp.id, date);
                            return (
                              <td key={idx} style={{ textAlign: 'center', padding: '4px 2px' }}>
                                <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '3px' }}>
                                  {dayShifts.map((shift, si) => {
                                    const isOff = !shift.id || shift.code === 'OFF';
                                    const txtColor = isOff ? OFF_TEXT : '#ffffff';
                                    return (
                                      <div
                                        key={si}
                                        data-keep-color
                                        onClick={() => {
                                          if (!canUpdate || isOff) return;
                                          setOverrideForm({
                                            employee_id: emp.id,
                                            date: fmtLocalDate(date),
                                            shift_id: String(shift.id),
                                            shift_sequence: String(shift._sequence || si + 1),
                                            notes: ''
                                          });
                                          setModalType('override');
                                        }}
                                        className={`${styles.badge} dark-keep-bg`}
                                        style={{
                                          cursor: isOff ? 'default' : 'pointer',
                                          display: 'inline-flex',
                                          flexDirection: 'column',
                                          gap: '1px',
                                          padding: '4px 8px',
                                          borderRadius: '6px',
                                          minWidth: '70px',
                                          border: '1px solid transparent',
                                          fontSize: '10px',
                                          background: getShiftBg(shift),
                                          color: txtColor,
                                          boxShadow: isOff ? 'none' : '0 1px 2px rgba(0,0,0,0.25)'
                                        }}
                                        onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-strong)'}
                                        onMouseLeave={e => e.currentTarget.style.borderColor = 'transparent'}
                                        title={`${shift.name || ''} ${shift.start_time && shift.start_time !== '-' ? `(${shift.start_time}-${shift.end_time})` : ''}`}
                                      >
                                        <span style={{ fontWeight: 700, fontSize: '10px', color: txtColor }}>{shift.code}</span>
                                        <span style={{ fontSize: '8px', color: txtColor, opacity: 0.9 }}>
                                          {isOff ? 'Libur' : `${shift.start_time?.substring(0,5) || ''}-${shift.end_time?.substring(0,5) || ''}`}
                                        </span>
                                      </div>
                                    );
                                  })}
                                  {canUpdate && (
                                    <div 
                                      onClick={() => {
                                        setOverrideForm({
                                          employee_id: emp.id,
                                          date: fmtLocalDate(date),
                                          shift_id: '',
                                          shift_sequence: String(dayShifts.length + 1),
                                          notes: ''
                                        });
                                        setModalType('override');
                                      }}
                                      style={{
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                        border: '1px dashed var(--border-strong)',
                                        color: 'var(--text-faint)',
                                        fontSize: '10px',
                                        lineHeight: 1
                                      }}
                                      title="Tambah shift kedua"
                                    >
                                      +
                                    </div>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                          </tr>
                          ))}
                        </React.Fragment>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '40px 24px', color: 'var(--text-faint)', fontSize: '13.5px' }}>
                          Tidak ada data karyawan yang cocok dengan pencarian atau filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* ── STICKY PAGINATION FOOTER ── */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0 20px',
                background: 'var(--surface)',
                borderTop: '1px solid var(--border)',
                fontSize: '11px',
                color: 'var(--text-sub)',
                flexWrap: 'wrap',
                gap: '6px',
                flexShrink: 0,
                height: '32px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                  <div>
                    Menampilkan <strong style={{ color: 'var(--text-main)' }}>{Math.min(totalEmployees, (activeRosterPage - 1) * rosterItemsPerPage + 1)}-{Math.min(totalEmployees, activeRosterPage * rosterItemsPerPage)}</strong> dari <strong style={{ color: 'var(--text-main)' }}>{totalEmployees}</strong> Karyawan
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: 'var(--text-sub)' }}>Baris per Halaman:</span>
                    <select
                      value={rosterItemsPerPage}
                      disabled={rosterLoading}
                      onChange={(e) => {
                        setRosterItemsPerPage(Number(e.target.value));
                        setRosterPage(1);
                      }}
                      className={styles.formInput}
                      style={{
                        width: '120px',
                        height: '28px',
                        fontSize: '11px',
                        padding: '4px 8px',
                        cursor: rosterLoading ? 'not-allowed' : 'pointer',
                        borderColor: 'var(--border-strong)'
                      }}
                    >
                      <option value={15}>15 Karyawan</option>
                      <option value={50}>50 Karyawan</option>
                      <option value={100}>100 Karyawan</option>
                      <option value={200}>200 Karyawan</option>
                      <option value={99999}>Tampilkan Semua</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <button className={styles.btnSecondary} style={{ padding: '5px 10px', height: '28px' }} onClick={handlePrevWeek} disabled={rosterLoading}><ChevronLeft size={14} /></button>
                  <select
                    value={viewMode}
                    disabled={rosterLoading}
                    onChange={(e) => {
                      const val = e.target.value as 'week' | 'twoweek' | 'month' | 'custom';
                      setViewMode(val);
                      if (val !== 'custom') handleCurrentWeek();
                    }}
                    className={styles.formInput}
                    style={{ height: '28px', fontSize: '11px', padding: '4px 8px', cursor: rosterLoading ? 'not-allowed' : 'pointer', borderColor: 'var(--border-strong)', minWidth: '100px' }}
                  >
                    <option value="week">Per Minggu</option>
                    <option value="twoweek">Per 2 Minggu</option>
                    <option value="month">Per Bulan</option>
                    <option value="custom">Rentang Tanggal</option>
                  </select>
                  <button className={styles.btnSecondary} style={{ padding: '5px 10px', height: '28px' }} onClick={handleCurrentWeek} title="Kembali ke hari ini" disabled={rosterLoading}>Hari Ini</button>
                  <span style={{ fontSize: '11px', color: 'var(--text-sub)', margin: '0 4px' }}>
                    <strong style={{ color: 'var(--text-main)' }}>{activeRosterPage}</strong> / <strong style={{ color: 'var(--text-main)' }}>{totalRosterPages}</strong>
                  </span>
                  <button className={styles.btnSecondary} style={{ padding: '5px 10px', height: '28px' }} onClick={handleNextWeek} disabled={rosterLoading}><ChevronRight size={14} /></button>
                </div>
              </div>
            </div>
          )}



        {/* TAB 2: MASTER SHIFT */}
        {activeTab === 'shifts' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative' }}>
            <LoadingOverlay loading={shiftsLoading} text="Memuat data shift..." />
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 20px',
              background: 'var(--surface)',
              borderBottom: '1px solid var(--border)',
              flexWrap: 'wrap',
              gap: '12px',
              flexShrink: 0
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>Pola Jam Kerja (Master Shift)</h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--text-sub)' }}>Kelola seluruh parameter jam masuk, jam pulang, toleransi keterlambatan, dan tipe shift malam.</p>
              </div>
              <button 
                type="button"
                className={styles.btnPrimary}
                onClick={handleOpenAddShift}
              >
                <Plus size={16} /> Tambah Shift
              </button>
            </div>

            <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'auto', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}>
              <table className={styles.table} style={{ minWidth: '900px' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface-hover)' }}>
                  <tr>
                    <th>Kode Shift</th>
                    <th>Nama Shift</th>
                    <th>Check-In (Scan Window)</th>
                    <th>Check-Out (Scan Window)</th>
                    <th>Grace Period (In/Out)</th>
                    <th>Istirahat</th>
                    <th>Cross Midnight?</th>
                    <th style={{ width: '110px' }}>Aksi</th>
                  </tr>
                </thead>
              <tbody>
                {shifts.map(s => (
                  <tr key={s.id}>
                      <td><span className={`${styles.badge} dark-keep-bg`} style={{ backgroundColor: getShiftBg(s), color: '#ffffff', fontWeight: 700 }}>{s.code}</span></td>
                      <td style={{ fontWeight: 600 }}>{s.name}</td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Clock size={13} style={{ color: '#22c55e' }} /> {s.start_time.substring(0,5)}
                        </div>
                        <div style={{ fontSize: '10.5px', color: 'var(--text-sub)', marginTop: '2px' }}>
                          Scan: {s.in_scan_start?.substring(0,5) || '-'} s/d {s.in_scan_end?.substring(0,5) || '-'}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Clock size={13} style={{ color: '#f59e0b' }} /> {s.end_time.substring(0,5)}
                        </div>
                        <div style={{ fontSize: '10.5px', color: 'var(--text-sub)', marginTop: '2px' }}>
                          Scan: {s.out_scan_start?.substring(0,5) || '-'} s/d {s.out_scan_end?.substring(0,5) || '-'}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '13px', color: 'var(--text-main)' }}>
                          In: <strong>{s.grace_period_in}m</strong>
                        </div>
                        <div style={{ fontSize: '13px', color: 'var(--text-main)' }}>
                          Out: <strong>{s.grace_period_out}m</strong>
                        </div>
                      </td>
                      <td>
                        {s.break_start && s.break_end ? (
                          <div style={{ fontSize: '12.5px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <Coffee size={12} style={{ color: '#d97706' }} /> {s.break_start.substring(0,5)}-{s.break_end.substring(0,5)}
                          </div>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--text-faint)' }}>—</span>
                        )}
                      </td>
                      <td>
                        {s.is_overnight ? (
                          <span className={styles.badge} style={{ backgroundColor: 'var(--warning-light)', color: 'var(--warning)' }}>Ya (Shift Malam)</span>
                        ) : (
                          <span className={styles.badge} style={{ backgroundColor: 'var(--surface-hover)', color: 'var(--text-sub)' }}>Tidak</span>
                        )}
                      </td>
                      <td>
                        <div className={styles.actionsCell}>
                          <button className={styles.actionBtn} onClick={() => handleOpenEditShift(s)} title="Ubah Shift"><Edit2 size={14} /></button>
                          <button 
                            className={`${styles.actionBtn} ${styles.deleteBtn}`}
                            onClick={() => handleDeleteShift(s)}
                            title="Hapus Shift"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                ))}
              </tbody>
            </table>
            </div>

            {/* Pagination footer for Tab 2 */}
            {totalShifts > 10 && (
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 24px',
                background: 'var(--surface-hover)',
                borderTop: '1px solid var(--border)'
              }}>
                <div style={{ fontSize: '12.5px', color: 'var(--text-sub)' }}>
                  Menampilkan <strong>{(shiftsPage - 1) * 10 + 1}</strong> - <strong>{Math.min(shiftsPage * 10, totalShifts)}</strong> dari <strong>{totalShifts}</strong> Shift
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button 
                    type="button"
                    className={styles.btnSecondary}
                    style={{ padding: '6px 12px', fontSize: '12px', height: '32px' }}
                    onClick={() => setShiftsPage(prev => Math.max(prev - 1, 1))}
                    disabled={shiftsPage === 1}
                  >
                    Previous
                  </button>
                  <button 
                    type="button"
                    className={styles.btnSecondary}
                    style={{ padding: '6px 12px', fontSize: '12px', height: '32px' }}
                    onClick={() => setShiftsPage(prev => prev + 1)}
                    disabled={shiftsPage * 10 >= totalShifts}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: GRUP SHIFT */}
        {activeTab === 'groups' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative' }}>
            <LoadingOverlay loading={groupsLoading} text="Memuat data grup shift..." />
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 24px',
              background: 'var(--surface)',
              borderBottom: '1px solid var(--border)',
              flexWrap: 'wrap',
              gap: '12px',
              flexShrink: 0
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>Kelompok Kerja (Grup Shift)</h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--text-sub)' }}>Kelola kelompok kerja operasional dan atur daftar anggotanya secara kolektif.</p>
              </div>
              <button type="button" className={styles.btnPrimary} onClick={handleOpenAddGroup}><Plus size={16} /> Tambah Grup</button>
            </div>
              <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'auto', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}>
              <table className={styles.table}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface-hover)' }}>
                  <tr>
                    <th>ID</th>
                    <th>Nama Grup Kerja</th>
                    <th>Deskripsi Pekerjaan / Shift</th>
                    <th style={{ width: '110px' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map(g => (
                    <tr key={g.id}>
                      <td>#{g.id}</td>
                      <td style={{ fontWeight: 600, color: 'var(--brand)' }}>{g.name}</td>
                      <td>{g.description || '-'}</td>
                      <td>
                        <div className={styles.actionsCell}>
                          <button className={styles.actionBtn} onClick={() => handleOpenManageMembers(g)} title="Kelola Anggota Grup (Masal)" style={{ color: 'var(--brand)' }}><Users size={14} /></button>
                          <button className={styles.actionBtn} onClick={() => handleOpenEditGroup(g)} title="Ubah Grup"><Edit2 size={14} /></button>
                          <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={() => handleDeleteGroup(g)} title="Hapus Grup"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalGroups > 10 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 20px', background: 'var(--surface)', borderTop: '1px solid var(--border)', fontSize: '12px', color: 'var(--text-sub)', height: '38px', flexShrink: 0 }}>
                <div>Menampilkan <strong>{(groupsPage - 1) * 10 + 1}</strong> - <strong>{Math.min(groupsPage * 10, totalGroups)}</strong> dari <strong>{totalGroups}</strong> Grup Kerja</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" className={styles.btnSecondary} style={{ padding: '6px 12px', fontSize: '12px', height: '32px' }} onClick={() => setGroupsPage(prev => Math.max(prev - 1, 1))} disabled={groupsPage === 1}>Previous</button>
                  <button type="button" className={styles.btnSecondary} style={{ padding: '6px 12px', fontSize: '12px', height: '32px' }} onClick={() => setGroupsPage(prev => prev + 1)} disabled={groupsPage * 10 >= totalGroups}>Next</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SKEMA & ROTASI */}
        {activeTab === 'schemes' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative' }}>
            <LoadingOverlay loading={schemesLoading} text="Memuat data skema shift..." />
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 20px',
              background: 'var(--surface)',
              borderBottom: '1px solid var(--border)',
              flexWrap: 'wrap',
              gap: '12px',
              flexShrink: 0
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>Skema Siklus & Rotasi Shift</h3>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-sub)' }}>Template pola rotasi mingguan atau custom cycle untuk dijadwalkan</p>
              </div>
              <button type="button" className={styles.btnPrimary} onClick={handleOpenAddScheme}><Plus size={16} /> Tambah Skema</button>
            </div>

              <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'auto', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}>
              <table className={styles.table}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface-hover)' }}>
                  <tr>
                    <th>Nama Skema / Siklus</th>
                    <th>Tipe Siklus</th>
                    <th>Jumlah Hari Siklus</th>
                    <th>Visual Rangkaian Pola</th>
                    <th style={{ width: '110px', textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {schemes.map(sc => (
                    <tr key={sc.id}>
                      <td style={{ fontWeight: 600 }}>{sc.name}</td>
                      <td>
                        <span className={styles.badge} style={{ fontSize: '11px' }}>
                          {sc.cycle_type === 'weekly' ? 'Mingguan (Fixed)' : 'Siklus Rolling'}
                        </span>
                      </td>
                      <td>{sc.cycle_days} Hari</td>
                      <td>
                        <div style={{ display: 'flex', gap: '3px' }}>
                          {Array.from({ length: Math.min(sc.cycle_days, 10) }).map((_, i) => (
                            <div key={i} style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'var(--border-strong)' }} />
                          ))}
                          {sc.cycle_days > 10 && <span style={{ fontSize: '10px', color: 'var(--text-faint)' }}>+</span>}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className={styles.actionsCell} style={{ justifyContent: 'flex-end' }}>
                          <button className={styles.actionBtn} onClick={() => handleOpenEditScheme(sc)}><Edit2 size={14} /></button>
                          <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={() => handleDeleteScheme(sc)}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalSchemes > 10 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 20px', background: 'var(--surface)', borderTop: '1px solid var(--border)', fontSize: '12px', color: 'var(--text-sub)', height: '38px', flexShrink: 0 }}>
                <div>Menampilkan <strong>{(schemesPage - 1) * 10 + 1}</strong> - <strong>{Math.min(schemesPage * 10, totalSchemes)}</strong> dari <strong>{totalSchemes}</strong> Skema</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" className={styles.btnSecondary} style={{ padding: '0 12px', fontSize: '12px', height: '32px' }} onClick={() => setSchemesPage(prev => Math.max(prev - 1, 1))} disabled={schemesPage === 1}>Previous</button>
                  <button type="button" className={styles.btnSecondary} style={{ padding: '0 12px', fontSize: '12px', height: '32px' }} onClick={() => setSchemesPage(prev => prev + 1)} disabled={schemesPage * 10 >= totalSchemes}>Next</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: ALOKASI PENJADWALAN */}
        {activeTab === 'schedules' && (() => {
          const hasScheduleFilter = schedJenisBisnisFilter || schedKanwilFilter;
          const schedEmpIdSet = new Set(schedFilteredEmployees.map(e => e.id));
          const seen = new Set<number>();
          const dedupedSchedules = schedules.filter(sc => {
            if (seen.has(sc.id)) return false;
            seen.add(sc.id);
            return true;
          });
          const displaySchedules = hasScheduleFilter
            ? dedupedSchedules.filter(sc => sc.employee_id && schedEmpIdSet.has(String(sc.employee_id)))
            : dedupedSchedules;
          const lookupEmp = (id: string) => {
            if (hasScheduleFilter) {
              const e = schedFilteredEmployees.find(x => x.id === id);
              if (e) return { full_name: e.name, nip: e.emp_number };
            }
            const e2 = employees.find(x => x.id === id);
            return e2 || null;
          };
          return (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative' }}>
            <LoadingOverlay loading={schedulesLoading} text="Memuat data jadwal..." />
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 20px',
              background: 'var(--surface)',
              borderBottom: '1px solid var(--border)',
              flexWrap: 'wrap',
              gap: '12px',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, flexWrap: 'wrap' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>Alokasi Penjadwalan Kerja</h3>
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-sub)' }}>Petakan individu atau grup ke dalam skema siklus kerja aktif</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Select2
                    value={schedJenisBisnisFilter}
                    placeholder="Jenis Bisnis"
                    options={[{ value: '', label: 'Tampilkan Semua' }, ...orgHierarchy.jenis_bisnis.map(j => ({ value: j.name, label: j.name }))]}
                    onChange={(val) => {
                      setSchedJenisBisnisFilter(val);
                      setSchedKanwilFilter('');
                    }}
                    disabled={schedulesLoading}
                    style={{ minWidth: '150px', minHeight: '34px' }}
                  />
                  <Select2
                    value={schedKanwilFilter}
                    placeholder="Kanwil"
                    options={[{ value: '', label: 'Tampilkan Semua' }, ...schedFilteredKanwil.map(k => ({ value: String(k.id), label: k.name }))]}
                    onChange={(val) => {
                      setSchedKanwilFilter(val);
                    }}
                    disabled={schedulesLoading}
                    style={{ minWidth: '150px', minHeight: '34px' }}
                  />
                </div>
              </div>
              <button type="button" className={styles.btnPrimary} onClick={handleOpenAddSchedule}><Plus size={16} /> Tambah Alokasi</button>
            </div>

              <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'auto', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}>
              <table className={styles.table}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface-hover)' }}>
                  <tr>
                    <th>Target Alokasi</th>
                    <th>Tipe</th>
                    <th>Skema / Rotasi</th>
                    <th>Mulai Berlaku</th>
                    <th>Hingga Tanggal</th>
                    <th style={{ width: '110px', textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {displaySchedules.length > 0 ? displaySchedules.map(sc => {
                    const t = resolveScheduleTarget(sc);
                    const meta = SCOPE_META[t.typeKey] || SCOPE_META.GROUP;
                    const scheme = getSchemeById(sc.scheme_id);
                    return (
                      <tr key={sc.id}>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{t.name}</div>
                          <div style={{ fontSize: '10.5px', color: 'var(--text-sub)' }}>{t.sub}</div>
                        </td>
                        <td>
                          <span className={styles.badge} data-keep-color style={{ fontSize: '10.5px', background: meta.bg, color: meta.color }}>
                            {meta.label}
                          </span>
                        </td>
                        <td style={{ fontWeight: 500 }}>{scheme.name}</td>
                        <td>{sc.start_date}</td>
                        <td>{sc.end_date || 'Selamanya'}</td>
                        <td style={{ textAlign: 'right' }}>
                          <div className={styles.actionsCell} style={{ justifyContent: 'flex-end' }}>
                            <button className={styles.actionBtn} onClick={() => handleOpenEditSchedule(sc)}><Edit2 size={14} /></button>
                            <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={() => handleDeleteSchedule(sc)}><Trash2 size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '40px 24px', color: 'var(--text-faint)', fontSize: '13.5px' }}>
                        {hasScheduleFilter ? 'Tidak ada alokasi yang cocok dengan filter.' : 'Belum ada alokasi penjadwalan.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {!hasScheduleFilter && totalSchedules > 15 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 20px', background: 'var(--surface)', borderTop: '1px solid var(--border)', fontSize: '12px', color: 'var(--text-sub)', height: '38px', flexShrink: 0 }}>
                <div>Menampilkan <strong>{(schedulesPage - 1) * 15 + 1}</strong> - <strong>{Math.min(schedulesPage * 15, totalSchedules)}</strong> dari <strong>{totalSchedules}</strong> Alokasi</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" className={styles.btnSecondary} style={{ padding: '0 12px', fontSize: '12px', height: '32px' }} onClick={() => setSchedulesPage(prev => Math.max(prev - 1, 1))} disabled={schedulesPage === 1}>Previous</button>
                  <button type="button" className={styles.btnSecondary} style={{ padding: '0 12px', fontSize: '12px', height: '32px' }} onClick={() => setSchedulesPage(prev => prev + 1)} disabled={schedulesPage * 15 >= totalSchedules}>Next</button>
                </div>
              </div>
            )}
          </div>
          );
        })()}
      </div>

    </div>

      {/* ══════════════ MODAL WINDOWS (FORMS) ══════════════ */}
      {modalType !== null && (
        <div className={styles.modalOverlay}>
          
          {/* MODAL 1: SHIFT FORM */}
          {modalType === 'shift' && (
            <form className={styles.modal} onSubmit={handleSaveShift}>
              <div className={styles.modalHeader}>
                <h2>{editingItem ? 'Ubah Parameter Master Shift' : 'Tambah Parameter Jam Shift Baru'}</h2>
                <button type="button" className={styles.closeBtn} onClick={() => setModalType(null)}><X size={16} /></button>
              </div>
              <div className={styles.modalBody}>
                {/* ── IDENTITAS SHIFT ── */}
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Kode Shift <span style={{ color: '#ef4444' }}>*</span></label>
                    <input
                      type="text"
                      placeholder="e.g. SH-MOR"
                      className={styles.formInput}
                      required
                      value={shiftForm.code}
                      onChange={e => setShiftForm({ ...shiftForm, code: e.target.value.toUpperCase() })}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Nama Shift <span style={{ color: '#ef4444' }}>*</span></label>
                    <input
                      type="text"
                      placeholder="e.g. Shift Pagi Regular"
                      className={styles.formInput}
                      required
                      value={shiftForm.name}
                      onChange={e => setShiftForm({ ...shiftForm, name: e.target.value })}
                    />
                  </div>
                </div>
                <div className={styles.formGroup} style={{ marginBottom: '16px' }}>
                  <label>Warna Badge Shift</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {SHIFT_COLORS.map(c => (
                      <div
                        key={c}
                        onClick={() => setShiftForm({ ...shiftForm, color: c })}
                        title={`Warna ${c}`}
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '6px',
                          background: c,
                          cursor: 'pointer',
                          flexShrink: 0,
                          boxShadow: shiftForm.color === c ? '0 0 0 2px var(--surface), 0 0 0 4px var(--brand)' : 'none'
                        }}
                      />
                    ))}
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(shiftForm.color) ? shiftForm.color : '#2563eb'}
                      onChange={e => setShiftForm({ ...shiftForm, color: e.target.value })}
                      title="Warna kustom"
                      style={{ width: '30px', height: '30px', padding: 0, border: '1px solid var(--border)', borderRadius: '6px', background: 'none', cursor: 'pointer' }}
                    />
                    <span
                      data-keep-color
                      className={`${styles.badge} dark-keep-bg`}
                      style={{ backgroundColor: shiftForm.color || '#2563eb', color: '#ffffff', fontWeight: 700, marginLeft: '4px' }}
                    >
                      {shiftForm.code || 'PREVIEW'}
                    </span>
                  </div>
                </div>

                {/* ── A. JAM KERJA (TARGET) ── */}
                <div style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '14px 16px', marginBottom: '14px' }}>
                  <h3 style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-main)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Clock size={15} style={{ color: '#059669' }} /> Jam Kerja (Target)
                  </h3>
                  <p style={{ fontSize: '11px', color: 'var(--text-sub)', margin: '4px 0 12px 23px' }}>
                    Waktu kerja resmi shift — dipakai untuk perhitungan keterlambatan dan pulang cepat.
                  </p>
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Target Jam Masuk <span style={{ color: '#ef4444' }}>*</span></label>
                      <input
                        type="time"
                        className={styles.formInput}
                        required
                        value={shiftForm.start_time}
                        onChange={e => setShiftForm({ ...shiftForm, start_time: e.target.value })}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Target Jam Pulang <span style={{ color: '#ef4444' }}>*</span></label>
                      <input
                        type="time"
                        className={styles.formInput}
                        required
                        value={shiftForm.end_time}
                        onChange={e => setShiftForm({ ...shiftForm, end_time: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Toleransi Terlambat (Menit)</label>
                      <input
                        type="number"
                        min="0"
                        className={styles.formInput}
                        value={shiftForm.grace_period_in}
                        onChange={e => setShiftForm({ ...shiftForm, grace_period_in: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Toleransi Pulang Cepat (Menit)</label>
                      <input
                        type="number"
                        min="0"
                        className={styles.formInput}
                        value={shiftForm.grace_period_out}
                        onChange={e => setShiftForm({ ...shiftForm, grace_period_out: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                  </div>
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label><Coffee size={11} style={{ display: 'inline', verticalAlign: '-1px' }} /> Jam Istirahat Mulai</label>
                      <input
                        type="time"
                        className={styles.formInput}
                        value={shiftForm.break_start}
                        onChange={e => setShiftForm({ ...shiftForm, break_start: e.target.value })}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Jam Istirahat Selesai</label>
                      <input
                        type="time"
                        className={styles.formInput}
                        value={shiftForm.break_end}
                        onChange={e => setShiftForm({ ...shiftForm, break_end: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* ── B. RENTANG ABSENSI (SCAN WINDOW) ── */}
                <div style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '14px 16px', marginBottom: '14px' }}>
                  <h3 style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-main)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ScanLine size={15} style={{ color: '#2563eb' }} /> Rentang Absensi / Scan Window
                  </h3>
                  <p style={{ fontSize: '11px', color: 'var(--text-sub)', margin: '4px 0 12px 23px' }}>
                    Rentang waktu ketika karyawan masih diizinkan melakukan scan absensi (bisa lebih lebar dari jam kerja).
                  </p>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
                    Absen Masuk
                  </div>
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Boleh Scan Mulai <span style={{ color: '#ef4444' }}>*</span></label>
                      <input
                        type="time"
                        className={styles.formInput}
                        required
                        value={shiftForm.in_scan_start}
                        onChange={e => setShiftForm({ ...shiftForm, in_scan_start: e.target.value })}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Boleh Scan Hingga <span style={{ color: '#ef4444' }}>*</span></label>
                      <input
                        type="time"
                        className={styles.formInput}
                        required
                        value={shiftForm.in_scan_end}
                        onChange={e => setShiftForm({ ...shiftForm, in_scan_end: e.target.value })}
                      />
                    </div>
                  </div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.04em', margin: '10px 0 6px' }}>
                    Absen Pulang
                  </div>
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Boleh Scan Mulai <span style={{ color: '#ef4444' }}>*</span></label>
                      <input
                        type="time"
                        className={styles.formInput}
                        required
                        value={shiftForm.out_scan_start}
                        onChange={e => setShiftForm({ ...shiftForm, out_scan_start: e.target.value })}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Boleh Scan Hingga <span style={{ color: '#ef4444' }}>*</span></label>
                      <input
                        type="time"
                        className={styles.formInput}
                        required
                        value={shiftForm.out_scan_end}
                        onChange={e => setShiftForm({ ...shiftForm, out_scan_end: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* ── OPSI TAMBAHAN ── */}
                <div style={{ display: 'flex', gap: '20px', marginTop: '2px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={shiftForm.is_overnight}
                      onChange={e => setShiftForm({ ...shiftForm, is_overnight: e.target.checked })}
                    />
                    <span>Menembus Tengah Malam (Shift Overnight)</span>
                  </label>
                </div>
              </div>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.btnSecondary} onClick={() => setModalType(null)}>Batal</button>
                <button type="submit" className={styles.btnPrimary}>{editingItem ? 'Simpan Perubahan' : 'Simpan Shift'}</button>
              </div>
            </form>
          )}

          {/* MODAL 2: GROUP FORM */}
          {modalType === 'group' && (
            <form className={styles.modal} onSubmit={handleSaveGroup}>
              <div className={styles.modalHeader}>
                <h2>{editingItem ? 'Ubah Informasi Grup Kerja' : 'Buat Grup Shift Baru'}</h2>
                <button type="button" className={styles.closeBtn} onClick={() => setModalType(null)}><X size={16} /></button>
              </div>
              <div className={styles.modalBody}>
                <div className={styles.formGroup}>
                  <label>Nama Grup <span style={{ color: '#ef4444' }}>*</span></label>
                  <input 
                    type="text" 
                    placeholder="e.g. Tim Keamanan Portal Utara" 
                    className={styles.formInput} 
                    required 
                    value={groupForm.name} 
                    onChange={e => setGroupForm({ ...groupForm, name: e.target.value })} 
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Deskripsi Tugas</label>
                  <textarea 
                    placeholder="Tulis detail peran regu kerja di sini..." 
                    className={styles.formInput} 
                    style={{ minHeight: '80px', resize: 'vertical', fontFamily: 'inherit' }}
                    value={groupForm.description} 
                    onChange={e => setGroupForm({ ...groupForm, description: e.target.value })} 
                  />
                </div>
              </div>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.btnSecondary} onClick={() => setModalType(null)}>Batal</button>
                <button type="submit" className={styles.btnPrimary}>{editingItem ? 'Simpan Perubahan' : 'Simpan Grup'}</button>
              </div>
            </form>
          )}

          {/* MODAL 3: SCHEME FORM */}
          {modalType === 'scheme' && (
            <form className={styles.modal} onSubmit={handleSaveScheme}>
              <div className={styles.modalHeader}>
                <h2>{editingItem ? 'Ubah Formula Skema Rotasi' : 'Tambah Skema & Siklus Rotasi'}</h2>
                <button type="button" className={styles.closeBtn} onClick={() => setModalType(null)}><X size={16} /></button>
              </div>
              <div className={styles.modalBody}>
                <div className={styles.formGroup}>
                  <label>Nama Skema Rotasi <span style={{ color: '#ef4444' }}>*</span></label>
                  <input 
                    type="text" 
                    placeholder="e.g. Rotasi 2 Pagi, 2 Malam, 2 Libur" 
                    className={styles.formInput} 
                    required 
                    value={schemeForm.name} 
                    onChange={e => setSchemeForm({ ...schemeForm, name: e.target.value })} 
                  />
                </div>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Tipe Siklus Perulangan</label>
                    <Select2 
                      value={schemeForm.cycle_type}
                      onChange={val => setSchemeForm({ ...schemeForm, cycle_type: val })}
                      options={[
                        { value: 'weekly', label: 'Mingguan Tetap (Fixed)' },
                        { value: 'custom_cycle', label: 'Siklus Hari Kustom (Rolling)' }
                      ]}
                      style={{ minHeight: '38px', fontSize: '13px', padding: '8px 12px', borderRadius: '8px' }}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Panjang Siklus (Hari) <span style={{ color: '#ef4444' }}>*</span></label>
                    <input 
                      type="number" 
                      min="1"
                      className={styles.formInput} 
                      required 
                      value={schemeForm.cycle_days} 
                      onChange={e => setSchemeForm({ ...schemeForm, cycle_days: parseInt(e.target.value) || 7 })} 
                    />
                  </div>
                </div>
                <div style={{ marginTop: '20px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '8px', display: 'block' }}>
                    Konfigurasi Urutan Shift (Rotasi)
                  </label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '250px', overflowY: 'auto', paddingRight: '4px' }}>
                    {Array.from({ length: schemeForm.cycle_type === 'weekly' ? 7 : schemeForm.cycle_days }).map((_, idx) => {
                      const dayNum = idx + 1;
                      const currentDetail = schemeForm.details?.find((d: any) => d.day_number === dayNum);
                      
                      return (
                        <div key={dayNum} style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '12px', 
                          padding: '10px 14px', 
                          background: 'var(--surface)', 
                          borderRadius: '8px', 
                          border: '1px solid var(--border)',
                          transition: 'all 0.2s'
                        }}>
                          <div style={{ 
                            width: '28px', 
                            height: '28px', 
                            borderRadius: '50%', 
                            background: 'var(--surface-hover)', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            fontSize: '11px',
                            fontWeight: 700,
                            color: 'var(--text-sub)'
                          }}>
                            {dayNum}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-main)' }}>
                              {schemeForm.cycle_type === 'weekly' 
                                ? ['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'][idx] || `Hari ${dayNum}`
                                : `Hari ke-${dayNum}`}
                            </div>
                          </div>
                          <div style={{ width: '200px' }}>
                            <Select2 
                              placeholder="Pilih Jam Shift (atau Libur)"
                              value={currentDetail?.shift_id || ''}
                              onChange={val => {
                                const newDetails = [...(schemeForm.details || [])];
                                const existingIdx = newDetails.findIndex((d: any) => d.day_number === dayNum);
                                if (existingIdx > -1) {
                                  newDetails[existingIdx] = { day_number: dayNum, shift_id: val ? parseInt(val) : null };
                                } else {
                                  newDetails.push({ day_number: dayNum, shift_id: val ? parseInt(val) : null });
                                }
                                setSchemeForm({ ...schemeForm, details: newDetails });
                              }}
                              options={[
                                { value: '', label: 'LIBUR / OFF' },
                                ...shifts.map(s => ({ value: String(s.id), label: `${s.code} (${s.start_time.substring(0,5)}-${s.end_time.substring(0,5)})` }))
                              ]}
                              style={{ minHeight: '38px', fontSize: '13px', padding: '8px 12px', borderRadius: '8px' }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.btnSecondary} onClick={() => setModalType(null)}>Batal</button>
                <button type="submit" className={styles.btnPrimary}>{editingItem ? 'Simpan Perubahan' : 'Simpan Skema'}</button>
              </div>
            </form>
          )}

          {/* MODAL 4: SCHEDULE FORM */}
          {modalType === 'schedule' && (
            <form className={styles.modal} onSubmit={handleSaveSchedule}>
              <div className={styles.modalHeader}>
                <h2>{editingItem ? 'Ubah Alokasi Jadwal Karyawan' : 'Alokasikan Penjadwalan Baru'}</h2>
                <button type="button" className={styles.closeBtn} onClick={() => setModalType(null)}><X size={16} /></button>
              </div>
              <div className={styles.modalBody}>
                
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-sub)', marginBottom: '6px', display: 'block' }}>Cakupan Alokasi</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginBottom: '16px' }}>
                  {SCOPE_ORDER.map(st => {
                    const scopeKey = TYPE_TO_SCOPE[st] as typeof allocationType;
                    const active = allocationType === scopeKey;
                    return (
                      <button
                        key={st}
                        type="button"
                        title={st === 'TENANT' ? 'Berlaku untuk seluruh cabang (semua karyawan aktif)' : SCOPE_META[st].label}
                        onClick={() => setAllocationType(scopeKey)}
                        style={{
                          padding: '8px 10px',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          border: `1px solid ${active ? 'var(--brand)' : 'var(--border-strong)'}`,
                          borderRadius: '8px',
                          cursor: 'pointer',
                          backgroundColor: active ? 'var(--brand-light)' : 'var(--surface)',
                          color: active ? 'var(--brand)' : 'var(--text-sub)'
                        }}
                      >
                        {SCOPE_META[st].label}
                      </button>
                    );
                  })}
                </div>

                {allocationType === 'tenant' && (
                  <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'var(--brand-light)', color: 'var(--brand)', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Alokasi ini berlaku untuk SEMUA karyawan aktif di seluruh cabang.
                  </div>
                )}

                {(allocationType === 'branch' || allocationType === 'wilayah') && (
                  <div className={styles.formGroup}>
                    <label>Unit Bisnis (filter cascade)</label>
                    <Select2
                      value={scopeJenisBisnis}
                      placeholder="Semua Unit Bisnis"
                      options={[{ value: '', label: 'Tampilkan Semua' }, ...orgHierarchy.jenis_bisnis.map(j => ({ value: j.name, label: j.name }))]}
                      onChange={val => setScopeJenisBisnis(val)}
                      style={{ minHeight: '38px', fontSize: '13px', padding: '8px 12px', borderRadius: '8px' }}
                    />
                  </div>
                )}

                {allocationType === 'branch' && (
                  <div className={styles.formGroup}>
                    <label>Pilih Cabang <span style={{ color: '#ef4444' }}>*</span></label>
                    <Select2
                      value={scheduleForm.cabang_id}
                      onChange={val => setScheduleForm({ ...scheduleForm, cabang_id: val })}
                      options={(scopeJenisBisnis ? schedCabangList.filter(c => c.jenis_bisnis === scopeJenisBisnis) : schedCabangList).map(c => ({ value: String(c.id), label: `${c.name}${c.jenis_bisnis ? ` — ${c.jenis_bisnis}` : ''}` }))}
                      placeholder="Cari dan pilih cabang..."
                      style={{ minHeight: '38px', fontSize: '13px', padding: '8px 12px', borderRadius: '8px' }}
                    />
                  </div>
                )}

                {allocationType === 'wilayah' && (
                  <div className={styles.formGroup}>
                    <label>Pilih Wilayah <span style={{ color: '#ef4444' }}>*</span></label>
                    <Select2
                      value={scheduleForm.wilayah_id}
                      onChange={val => setScheduleForm({ ...scheduleForm, wilayah_id: val })}
                      options={(scopeJenisBisnis ? rosterWilayahList.filter(w => w.jenis_bisnis === scopeJenisBisnis) : rosterWilayahList).map(w => ({ value: String(w.id), label: `${w.name}${w.jenis_bisnis ? ` — ${w.jenis_bisnis}` : ''}` }))}
                      placeholder="Cari dan pilih wilayah..."
                      style={{ minHeight: '38px', fontSize: '13px', padding: '8px 12px', borderRadius: '8px' }}
                    />
                  </div>
                )}

                {allocationType === 'jenis_bisnis' && (
                  <div className={styles.formGroup}>
                    <label>Pilih Unit Bisnis <span style={{ color: '#ef4444' }}>*</span></label>
                    <Select2
                      value={scheduleForm.jenis_bisnis}
                      onChange={val => setScheduleForm({ ...scheduleForm, jenis_bisnis: val })}
                      options={orgHierarchy.jenis_bisnis.map(j => ({ value: j.name, label: j.name }))}
                      placeholder="Pilih unit bisnis..."
                      style={{ minHeight: '38px', fontSize: '13px', padding: '8px 12px', borderRadius: '8px' }}
                    />
                  </div>
                )}

                {allocationType === 'group' && (
                  <div className={styles.formGroup}>
                    <label>Target Grup Shift <span style={{ color: '#ef4444' }}>*</span></label>
                    <Select2
                      value={scheduleForm.shift_group_id}
                      onChange={val => setScheduleForm({ ...scheduleForm, shift_group_id: val })}
                      options={groups.map(g => ({ value: g.id, label: g.name }))}
                      placeholder="Pilih Grup Kerja..."
                      style={{ minHeight: '38px', fontSize: '13px', padding: '8px 12px', borderRadius: '8px' }}
                    />
                  </div>
                )}

                {allocationType === 'employee' && (
                  <div className={styles.formGroup}>
                    <label>Target Karyawan <span style={{ color: '#ef4444' }}>*</span></label>
                    <Select2
                      value={scheduleForm.employee_id}
                      onChange={val => setScheduleForm({ ...scheduleForm, employee_id: val })}
                      options={allEmployeesForModal.map(e => ({ value: e.id, label: `${e.nip} - ${e.full_name}` }))}
                      placeholder="Pilih Karyawan..."
                      style={{ minHeight: '38px', fontSize: '13px', padding: '8px 12px', borderRadius: '8px' }}
                    />
                  </div>
                )}

                <div className={styles.formGroup}>
                  <label>Skema Pola Shift <span style={{ color: '#ef4444' }}>*</span></label>
                  <Select2 
                    value={scheduleForm.scheme_id}
                    onChange={val => setScheduleForm({ ...scheduleForm, scheme_id: val })}
                    options={schemes.map(s => ({ value: s.id, label: s.name }))}
                    placeholder="Pilih Pola Skema..."
                    style={{ minHeight: '38px', fontSize: '13px', padding: '8px 12px', borderRadius: '8px' }}
                  />
                </div>
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Mulai Berlaku <span style={{ color: '#ef4444' }}>*</span></label>
                    <input 
                      type="date" 
                      className={styles.formInput} 
                      required 
                      value={scheduleForm.start_date} 
                      onChange={e => setScheduleForm({ ...scheduleForm, start_date: e.target.value })} 
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Sampai Tanggal (Opsional)</label>
                    <input 
                      type="date" 
                      className={styles.formInput} 
                      value={scheduleForm.end_date} 
                      onChange={e => setScheduleForm({ ...scheduleForm, end_date: e.target.value })} 
                    />
                  </div>
                </div>
              </div>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.btnSecondary} onClick={() => setModalType(null)}>Batal</button>
                <button type="submit" className={styles.btnPrimary}>{editingItem ? 'Simpan Perubahan' : 'Simpan Alokasi'}</button>
              </div>
            </form>
          )}

          {/* MODAL 5: MANUAL OVERRIDE */}
          {modalType === 'override' && (
            <form className={styles.modal} onSubmit={handleSaveOverride}>
              <div className={styles.modalHeader}>
                <h2>
                  {parseInt(overrideForm.shift_sequence) > 1 
                    ? `Tambah Shift ke-${overrideForm.shift_sequence}` 
                    : 'Override Shift Harian'}
                </h2>
                <button type="button" className={styles.closeBtn} onClick={() => setModalType(null)}><X size={16} /></button>
              </div>
              <div className={styles.modalBody}>
                <div className={styles.formGroup}>
                  <label>Karyawan</label>
                  <Select2 
                    value={overrideForm.employee_id}
                    onChange={val => setOverrideForm({ ...overrideForm, employee_id: val })}
                    options={employees.map(e => ({ value: e.id, label: e.full_name }))}
                    style={{ minHeight: '38px', fontSize: '13px', padding: '8px 12px', borderRadius: '8px' }}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Tanggal</label>
                  <input 
                    type="date" 
                    className={styles.formInput} 
                    required 
                    value={overrideForm.date} 
                    onChange={e => setOverrideForm({ ...overrideForm, date: e.target.value })} 
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>
                    Pilih Shift
                    {parseInt(overrideForm.shift_sequence) > 1 && (
                      <span style={{ fontSize: 11, fontWeight: 500, color: '#3b82f6', marginLeft: 8 }}>
                        (Shift ke-{overrideForm.shift_sequence})
                      </span>
                    )}
                  </label>
                  <Select2 
                    value={overrideForm.shift_id}
                    onChange={val => setOverrideForm({ ...overrideForm, shift_id: val })}
                    options={[{ value: '0', label: 'OFF (Libur)' }, ...shifts.map(s => ({ value: s.id, label: `${s.code} - ${s.name} (${s.start_time?.substring(0,5)}-${s.end_time?.substring(0,5)})` }))]}
                    style={{ minHeight: '38px', fontSize: '13px', padding: '8px 12px', borderRadius: '8px' }}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Alasan / Catatan <span style={{ color: '#ef4444' }}>*</span></label>
                  <input 
                    type="text" 
                    placeholder="e.g. Tukar shift karena ijin sakit / dinas luar" 
                    className={styles.formInput} 
                    required 
                    value={overrideForm.notes} 
                    onChange={e => setOverrideForm({ ...overrideForm, notes: e.target.value })} 
                  />
                </div>
              </div>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.btnSecondary} onClick={() => setModalType(null)}>Batal</button>
                <button type="submit" className={styles.btnPrimary}>
                  {parseInt(overrideForm.shift_sequence) > 1 ? 'Tambah Shift' : 'Simpan Override'}
                </button>
              </div>
            </form>
          )}

        </div>
      )}

      {/* ══════════════ DYNAMIC TOASTER PORTALS ══════════════ */}
      {toasts.length > 0 && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className={styles.toastContainer}>
          {toasts.map(toast => (
            <div 
              key={toast.id} 
              className={`${styles.toast} ${
                toast.type === 'success' ? styles.toastSuccess : 
                toast.type === 'error' ? styles.toastError : styles.toastInfo
              }`}
            >
              {toast.type === 'success' && <CheckCircle size={18} style={{ color: '#10b981' }} />}
              {toast.type === 'error' && <AlertCircle size={18} style={{ color: '#ef4444' }} />}
              {toast.type === 'info' && <AlertCircle size={18} style={{ color: '#3b82f6' }} />}
              <span className={styles.toastText}>{toast.message}</span>
              <button 
                onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                style={{ background: 'none', border: 'none', color: 'var(--text-faint)', cursor: 'pointer', padding: '2px' }}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>,
        document.body
      )}

      {/* ══════════════ CUSTOM CONFIRM DELETE MODALS ══════════════ */}
      {confirmModal !== null && confirmModal.isOpen && (
        <div className={styles.modalOverlay} style={{ zIndex: 10000 }}>
          <div className={styles.modal} style={{ maxWidth: '420px' }}>
            <div className={styles.modalHeader} style={{ borderBottom: 'none', padding: '20px 24px 8px 24px' }}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444' }}>
                <AlertCircle size={20} />
                {confirmModal.title}
              </h2>
              <button type="button" className={styles.closeBtn} onClick={() => setConfirmModal(null)}><X size={16} /></button>
            </div>
            <div className={styles.modalBody} style={{ padding: '8px 24px 24px 24px' }}>
              <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-sub)', lineHeight: '1.5' }}>
                {confirmModal.message}
              </p>
              <p style={{ margin: '12px 0 0 0', fontSize: '11px', color: '#ef4444', fontWeight: 600 }}>
                ⚠️ Tindakan ini bersifat permanen dan tidak dapat dibatalkan.
              </p>
            </div>
            <div className={styles.modalFooter} style={{ borderTop: 'none', padding: '16px 24px 20px 24px', backgroundColor: 'var(--surface)' }}>
              <button type="button" className={styles.btnSecondary} onClick={() => setConfirmModal(null)}>Batal</button>
              <button type="button" className={styles.btnDanger} onClick={confirmModal.onConfirm}>Hapus Data</button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════ MODAL 6: MANAGE GROUP MEMBERS (RIGHT DRAWER) ══════════════ */}
      {isManageMembersOpen && selectedGroupForMembers && (
        <div className={styles.drawerOverlay} onClick={() => setIsManageMembersOpen(false)}>
          <form className={styles.drawer} onSubmit={handleSaveMembers} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader} style={{ borderRadius: 0, borderBottom: '1px solid var(--border)', padding: '24px' }}>
              <div>
                <h2 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-main)' }}>Kelola Anggota Grup (Masal)</h2>
                <p style={{ margin: '4px 0 0 0', fontSize: '11.5px', color: 'var(--text-sub)' }}>
                  Grup: <strong style={{ color: 'var(--brand)' }}>{selectedGroupForMembers.name}</strong>
                </p>
              </div>
              <button type="button" className={styles.closeBtn} onClick={() => setIsManageMembersOpen(false)}><X size={18} /></button>
            </div>
            <div className={styles.modalBody} style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '24px', overflowY: 'auto', gap: '16px' }}>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ position: 'relative', width: '100%' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '11px', color: 'var(--text-faint)' }} />
                  <input 
                    type="text" 
                    placeholder="Cari nama karyawan atau NIP..."
                    className={styles.formInput}
                    style={{ paddingLeft: '32px', width: '100%' }}
                    value={memberSearchTerm}
                    onChange={e => setMemberSearchTerm(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                  <div style={{ flex: 1 }}>
                    <Select2
                      value={memberJenisBisnis}
                      placeholder="Unit Bisnis"
                      options={[{ value: '', label: 'Tampilkan Seluruh Data' }, ...orgHierarchy.jenis_bisnis.map(j => ({ value: j.name, label: j.name }))]}
                      onChange={(val) => {
                        setMemberJenisBisnis(val);
                        setSelectedWilayahFilter('');
                      }}
                      style={{ minHeight: '38px', fontSize: '12.5px', padding: '6px 12px', borderRadius: '8px', width: '100%' }}
                    />
                  </div>
                  {memberJenisBisnis && (
                    <div style={{ flex: 1 }}>
                      <select
                        value={selectedWilayahFilter}
                        onChange={e => setSelectedWilayahFilter(e.target.value)}
                        className={styles.formInput}
                        style={{ fontSize: '12.5px', height: '38px', padding: '6px 12px', cursor: 'pointer', width: '100%' }}
                      >
                        <option value="">Semua Wilayah</option>
                        {memberFilteredWilayah.map(w => (
                          <option key={w.id} value={String(w.id)}>{w.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-sub)' }}>
                  Daftar Karyawan ({filteredEmployeesForMembers.length} Terfilter, {tempSelectedEmployeeIds.length} Terpilih)
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <button 
                    type="button"
                    onClick={handleSelectAllVisible}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--brand)',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: '2px 4px'
                    }}
                    onMouseEnter={e => e.currentTarget.style.textDecoration = 'underline'}
                    onMouseLeave={e => e.currentTarget.style.textDecoration = 'none'}
                  >
                    Pilih Semua
                  </button>
                  <span style={{ fontSize: '11px', color: 'var(--border-strong)' }}>|</span>
                  <button 
                    type="button"
                    onClick={handleDeselectAllVisible}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-sub)',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: '2px 4px'
                    }}
                    onMouseEnter={e => e.currentTarget.style.textDecoration = 'underline'}
                    onMouseLeave={e => e.currentTarget.style.textDecoration = 'none'}
                  >
                    Kosongkan Semua
                  </button>
                </div>
              </div>

              <div style={{ 
                border: '1px solid var(--border-strong)', 
                borderRadius: '8px', 
                flex: 1,
                minHeight: '260px',
                overflowY: 'auto', 
                backgroundColor: 'var(--surface)' 
              }}>
                {filteredEmployeesForMembers.length > 0 ? (
                  filteredEmployeesForMembers.map(emp => {
                    const isChecked = tempSelectedEmployeeIds.includes(emp.id);
                    const currentGrp = emp.shift_group_id ? groups.find(g => g.id === emp.shift_group_id) : null;
                    const isOtherGroup = currentGrp && currentGrp.id !== selectedGroupForMembers.id;

                    return (
                      <label 
                        key={emp.id}
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '12px', 
                          padding: '12px 14px', 
                          borderBottom: '1px solid var(--border-subtle)',
                          cursor: 'pointer',
                          transition: 'background 0.2s',
                          backgroundColor: isChecked ? 'var(--surface-hover)' : 'transparent'
                        }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = isChecked ? 'var(--surface-hover)' : 'transparent'}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleMemberSelection(emp.id)}
                          style={{ width: '15px', height: '15px', cursor: 'pointer' }}
                        />
                        {emp.foto ? (
                          <img
                            src={emp.foto}
                            alt={emp.full_name}
                            style={{
                              width: '34px', height: '34px', borderRadius: '50%',
                              objectFit: 'cover', flexShrink: 0,
                              border: '1px solid var(--border)'
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '34px', height: '34px', borderRadius: '50%',
                              flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                              background: 'var(--surface-hover)', color: 'var(--brand)',
                              fontSize: '12px', fontWeight: 700, border: '1px solid var(--border)'
                            }}
                          >
                            {(emp.full_name || '?').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-main)' }}>{emp.full_name}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-sub)', marginTop: '3px', fontWeight: 500 }}>
                            NIP: <span style={{ color: 'var(--brand)', fontWeight: 600 }}>{emp.nip}</span>
                          </div>
                          {emp.position && (
                            <div style={{ fontSize: '10.5px', color: 'var(--text-sub)', marginTop: '1px' }}>
                              {emp.position}
                            </div>
                          )}
                        </div>
                        {currentGrp ? (
                          currentGrp.id === selectedGroupForMembers.id ? (
                            <span style={{ fontSize: '10px', padding: '3px 8px', backgroundColor: 'var(--success-light)', color: 'var(--success)', borderRadius: '4px', fontWeight: 600 }}>
                              ✓ Anggota Grup Ini
                            </span>
                          ) : (
                            <span style={{ fontSize: '10px', padding: '3px 8px', backgroundColor: 'var(--warning-light)', color: 'var(--warning)', borderRadius: '4px', fontWeight: 600 }}>
                              ⚠️ Pindah dari {currentGrp.name}
                            </span>
                          )
                        ) : (
                          <span style={{ fontSize: '10px', padding: '3px 8px', backgroundColor: 'var(--surface-hover)', color: 'var(--text-sub)', borderRadius: '4px', fontWeight: 500 }}>
                            Belum ada grup
                          </span>
                        )}
                      </label>
                    );
                  })
                ) : (
                  <div style={{ padding: '40px 24px', textAlign: 'center', fontSize: '13px', color: 'var(--text-faint)' }}>
                    Tidak ada karyawan yang cocok dengan filter
                  </div>
                )}
              </div>

            </div>
            <div className={styles.modalFooter} style={{ borderTop: '1px solid var(--border)', padding: '12px 24px', borderRadius: 0, backgroundColor: 'var(--surface)', zIndex: 10 }}>
              <button type="button" className={styles.btnSecondary} style={{ flex: 1 }} onClick={() => setIsManageMembersOpen(false)}>Batal</button>
              <button type="submit" className={styles.btnPrimary} style={{ flex: 1.5, justifyContent: 'center' }}>Simpan Anggota ({tempSelectedEmployeeIds.length} Org)</button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}

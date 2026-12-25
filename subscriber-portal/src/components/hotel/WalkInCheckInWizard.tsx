'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  DoorOpen, BedDouble, Globe, Search, RotateCcw, Check, X, ChevronRight,
  ChevronLeft, ChevronsLeft, ChevronsRight,
  ArrowLeft, ArrowRight, User, CreditCard, Calendar, DollarSign, Percent,
  AlertCircle, CheckCircle2, Briefcase, Clock, Sparkles,
  Plus, Minus, FileText, ScanLine, Save, Printer, KeyRound, Users,
  ShieldAlert, Shield, Layers, Hash, AlertTriangle, Eye, MessageSquare,
  Lock, Unlock, Edit3, CheckCheck, Camera, PenTool, CalendarClock, MessageCircle,
  Upload, Video, RefreshCw, ChevronDown, History, Bell, ArrowLeftRight, Shuffle,
  Receipt, PlusCircle, Split, Calculator, Info, UserPlus, Trash2, Crown, Pencil,
  GitMerge, HelpCircle, CheckSquare, Building2
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { cookieHelper } from '@/lib/cookieHelper';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import RoomSharingTab, { SharedGuest } from './RoomSharingTab';
import OtherInformationTab, { OtherInformationData } from './OtherInformationTab';
import RateInformationTab, { DailyRateItem } from './RateInformationTab';
import ExtraChargesTab, { ExtraChargeItem, ExtraChargeType, ExtraChargePackage } from './ExtraChargesTab';
import PaymentDetailsTab, { PaymentItem, PaymentType, DepositType, CityLedgerAccount, Currency } from './PaymentDetailsTab';
import FolioSummaryTab, { FolioEntry } from './FolioSummaryTab';
import FolioPrintPreviewDrawer, { FolioPrintMode } from './FolioPrintPreviewDrawer';
import ReservationPrintPreview, { ReservationPrintData } from './ReservationPrintPreview';

// Local date formatting helpers to prevent timezone offset bugs (e.g. UTC+7)
const formatYmd = (year: number, month: number, day: number): string => {
  const dt = new Date(year, month - 1, day);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const addDaysToYmd = (ymdStr: string, days: number): string => {
  if (!ymdStr) return '';
  const [y, m, d] = ymdStr.split('-').map(Number);
  return formatYmd(y, m, d + days);
};

const diffDaysYmd = (startStr: string, endStr: string): number => {
  if (!startStr || !endStr) return 1;
  const [y1, m1, d1] = startStr.split('-').map(Number);
  const [y2, m2, d2] = endStr.split('-').map(Number);
  const ms = Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1);
  return Math.round(ms / 86400000);
};

const fmtMoney = (val: number | undefined | null): string => {
  return new Intl.NumberFormat('id-ID').format(Math.round(Number(val || 0)));
};

export interface RemarkTemplateItem {
  id: string;
  label: string;
  text: string;
}

export const DEFAULT_REMARK_TEMPLATES: Record<string, RemarkTemplateItem[]> = {
  guest: [
    { id: 'guest-1', label: 'Minuman Sambutan (Complementary Drink)', text: 'Complementary drink to be served after check in' },
    { id: 'guest-2', label: 'VIP Lantai Tinggi', text: 'VIP Guest - High floor with best view requested' },
    { id: 'guest-3', label: 'Kamar Non-Smoking', text: 'Non-smoking room strictly requested' },
    { id: 'guest-4', label: 'Kedatangan Malam', text: 'Late arrival expected around 20:00' }
  ],
  res: [
    { id: 'res-1', label: 'Antar Bandara Gratis (Departure)', text: 'A free airport travel while departure' },
    { id: 'res-2', label: 'Voucher Korporat', text: 'Corporate contract billing voucher verified' },
    { id: 'res-3', label: 'Upgrade Kamar', text: 'Room upgraded complimentary per GM approval' }
  ],
  in: [
    { id: 'in-1', label: 'Diskon Pegawai Pemerintah', text: 'Guest is Government employee, so we have offered x % of discount' },
    { id: 'in-2', label: 'Verifikasi EDC', text: 'Pre-auth credit card verified on EDC BCA' },
    { id: 'in-3', label: 'Kunci & Kupon Sarapan', text: 'Keycard issued x2 + breakfast coupon attached' }
  ],
  out: [
    { id: 'out-1', label: 'Hanya Pembayaran Tunai (Cash Only)', text: 'Accept cash only' },
    { id: 'out-2', label: 'Beban City Ledger', text: 'Bill settled to city ledger PT Mandiri' },
    { id: 'out-3', label: 'Konsumsi Minibar', text: 'Mini bar consumed 2 mineral bottles & snack' }
  ],
  cancel: [
    { id: 'cancel-1', label: 'Duplicate reservations (Wajib)', text: 'Duplicate reservations' },
    { id: 'cancel-2', label: 'Penerbangan Dibatalkan', text: 'Guest flight cancelled due to weather' },
    { id: 'cancel-3', label: 'Reschedule Bulan Depan', text: 'Rescheduled stay to next month' },
    { id: 'cancel-4', label: 'Salah Pesan Online', text: 'Guest rebooking through official hotel direct portal' }
  ],
  hk: [
    { id: 'hk-1', label: 'Ganti Sprei (Bed Sheet)', text: 'Please change bed sheet' },
    { id: 'hk-2', label: 'Fruit Basket VIP', text: 'Setup welcome fruit basket before 15:00' },
    { id: 'hk-3', label: 'Baby Crib & Extra Towel', text: 'Provide baby crib and extra towels' }
  ]
};

export const REMARK_TAB_DESCRIPTIONS: Record<string, { title: string; hint: string; report: string }> = {
  guest: {
    title: 'Guest Remark',
    hint: 'Misal: "Complementary drink to be served after check in"',
    report: 'Ditujukan untuk pelayanan & catatan tamu'
  },
  res: {
    title: 'Reservation Remark',
    hint: 'Misal: "A free airport travel while departure"',
    report: 'Tercatat di form reservasi & laporan booking'
  },
  in: {
    title: 'Check-in Remark',
    hint: 'Misal: "Guest is Government employee, so we have offered x % of discount"',
    report: 'Dapat dilihat di "Guest Checked in report"'
  },
  out: {
    title: 'Check-out Remark',
    hint: 'Misal untuk kasir berikutnya: "Accept cash only"',
    report: 'Dapat dilihat di "Arrival Departure Stay over Report"'
  },
  cancel: {
    title: 'Cancellation Reason',
    hint: 'Alasan pembatalan (wajib), misal: "Duplicate reservations"',
    report: 'Mandatory reason untuk pembatalan reservasi'
  },
  hk: {
    title: 'Housekeeping Remark',
    hint: 'Notifikasi bagian Housekeeping, misal: "Please change bed sheet"',
    report: 'Dapat dilihat di Housekeeping View & Work Orders'
  }
};

const REMARK_TEMPLATES = DEFAULT_REMARK_TEMPLATES;

export interface FollowUpTypeItem {
  id: string;
  label: string;
  icon?: string;
}

export const DEFAULT_FOLLOW_UP_TYPES: FollowUpTypeItem[] = [
  { id: 'type-wake', label: 'Wake-Up Call', icon: '⏰' },
  { id: 'type-req', label: 'Guest Request', icon: '🛎️' },
  { id: 'type-trans', label: 'Airport Transfer', icon: '🚗' },
  { id: 'type-bill', label: 'Billing Settlement', icon: '💳' },
  { id: 'type-maint', label: 'Maintenance Inspection', icon: '🔧' }
];

export interface FollowUpEventItem {
  id: string;
  label: string;
}

export const DEFAULT_FOLLOW_UP_EVENTS: FollowUpEventItem[] = [
  { id: 'evt-ci', label: 'Check In' },
  { id: 'evt-stay', label: 'During Stay (Menginap)' },
  { id: 'evt-co', label: 'Check Out' }
];

export interface FollowUpDeletionLogItem {
  id: string;
  category: 'TYPE' | 'EVENT' | 'FOLLOW_UP_ITEM';
  categoryLabel: string;
  itemName: string;
  deletedBy: string;
  reason: string;
  timestamp: string;
  details?: string;
}

export interface WalkInCheckInWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (result: any) => void;
  initialRoomNumber?: string;
  initialCheckInDate?: string;
  initialCheckOutDate?: string;
  initialNightlyRate?: number;
  initialReservation?: any;
  initialDrawerOpen?: boolean;
  readOnly?: boolean;
  timelineReservations?: any[];
  timelineRooms?: any[];
  /** Dipanggil setelah aksi "More" mengubah data di server (Stay View reload timeline) */
  onRefresh?: () => void;
  /** Mode Insert Transaction (Check-in Tanggal Lampau / Backdate dari Back Office) */
  isInsertTransaction?: boolean;
}

export type ToastType = 'success' | 'warning' | 'info' | 'error' | 'danger' | 'purple' | 'neutral';

interface RateTypeItem {
  id: string;
  code?: string;
  name: string;
  duration?: number;
  plan_type?: string;
  is_active?: boolean;
}

interface RoomTypeItem {
  id: string;
  code?: string;
  name: string;
  base_rate?: number;
  alias?: string;
}

interface RoomItem {
  id: string;
  room_number: string;
  room_type_id?: string;
  room_type_name: string;
  room_type_alias?: string;
  alias?: string;
  floor_number?: number;
  front_desk_status: string; // vacant, occupied, reserved, ooo
  housekeeping_status: string; // clean, dirty, inspected
  base_rate?: number;
  owner_name?: string;
  amenities?: string[];
  connected_room_number?: string;
}

interface BusinessSourceItem {
  id: string;
  code: string;
  name: string;
  market_place?: string;
  commission_plan?: string;
  commission_value?: number;
  sub_sources?: string[];
  has_special_rate?: boolean;
  special_rate?: number;
}

interface SettlementTypeItem {
  id: string;
  alias: string;
  name: string;
  is_credit_card?: boolean;
  process_credit_card?: boolean;
  is_active?: boolean;
  open_cash_drawer?: boolean;
  icon_name?: string;
}

const DEFAULT_MARKET_PLACES = [
  '--N/A--',
  'Direct Walk-In',
  'OTA (Online Travel Agent)',
  'Travel Agent',
  'Corporate',
  'Taxi',
  'Government',
  'Direct Phone/WA',
  'Event Organizer'
];

// Fallback master data — hanya dipakai bila endpoint backend gagal / tenant belum punya data.
// Sumber: GET /hotel/configuration/{extra-charges|packages|settlement-types|city-ledger/accounts|exchange-rates}
const FALLBACK_EXTRA_CHARGE_TYPES: ExtraChargeType[] = [
  { id: 'EC001', code: 'LAUND', name: 'Laundry',           category: 'Services',   defaultAmount: 50000,  taxPercent: 10 },
  { id: 'EC002', code: 'MINIBAR', name: 'Minibar',          category: 'F&B',        defaultAmount: 75000,  taxPercent: 10 },
  { id: 'EC003', code: 'ROOM_SVC', name: 'Room Service',   category: 'F&B',        defaultAmount: 120000, taxPercent: 10 },
  { id: 'EC004', code: 'SPA', name: 'Spa & Wellness',      category: 'Services',   defaultAmount: 200000, taxPercent: 11 },
  { id: 'EC005', code: 'PARKING', name: 'Parking',         category: 'Facilities', defaultAmount: 30000,  taxPercent: 0  },
  { id: 'EC006', code: 'INTERNET', name: 'Internet',       category: 'Facilities', defaultAmount: 25000,  taxPercent: 0  },
  { id: 'EC007', code: 'TRANSFER', name: 'Airport Transfer', category: 'Transport',  defaultAmount: 350000, taxPercent: 0  },
];

const FALLBACK_EXTRA_PACKAGES: ExtraChargePackage[] = [
  { id: 'PKG001', name: 'Honeymoon Package', chargeIds: ['EC004', 'EC003'] },
  { id: 'PKG002', name: 'Business Package',  chargeIds: ['EC006', 'EC005'] },
];

const FALLBACK_PAYMENT_TYPES: PaymentType[] = [
  { id: 'PT001', name: 'Cash' },
  { id: 'PT002', name: 'Credit Card - Visa',       requiresCardSwipe: true },
  { id: 'PT003', name: 'Credit Card - Mastercard', requiresCardSwipe: true },
  { id: 'PT004', name: 'Credit Card - JCB',        requiresCardSwipe: true },
  { id: 'PT005', name: 'Debit Card' },
  { id: 'PT006', name: 'Bank Transfer' },
  { id: 'PT007', name: 'QRIS / GoPay' },
  { id: 'PT008', name: 'OTA Voucher' },
];

const FALLBACK_DEPOSIT_TYPES: DepositType[] = [
  { id: 'DT001', name: 'Cash Deposit' },
  { id: 'DT002', name: 'CC Deposit' },
  { id: 'DT003', name: 'Guarantee Letter' },
];

const FALLBACK_CITY_LEDGER: CityLedgerAccount[] = [
  { id: 'CL001', name: 'PT Mitra Usaha',   creditLimit: 10000000 },
  { id: 'CL002', name: 'Embassy of Japan', creditLimit: 50000000 },
  { id: 'CL003', name: 'Garuda Indonesia', creditLimit: 25000000 },
];

const FALLBACK_CURRENCIES: Currency[] = [
  { code: 'IDR', name: 'Indonesian Rupiah', rate: 1     },
  { code: 'USD', name: 'US Dollar',         rate: 15800 },
  { code: 'EUR', name: 'Euro',              rate: 17200 },
  { code: 'SGD', name: 'Singapore Dollar',  rate: 11700 },
  { code: 'JPY', name: 'Japanese Yen',      rate: 104   },
];

interface RateMatrixRow {
  type: string;
  rate: number;
  extraAdult: number;
  extraChild: number;
  isWeekend: boolean;
}

const COMMISSION_PLAN_OPTIONS = [
  { value: '% of all Nights', label: '% of all Nights (Persentase seluruh malam)' },
  { value: '% of First Night', label: '% of First Night (Persentase malam pertama)' },
  { value: 'Fixed Amount Per Night', label: 'Fixed Amount Per Night (Nominal tetap per malam)' },
  { value: 'Fixed Amount Per Stay', label: 'Fixed Amount Per Stay (Nominal tetap per menginap)' }
];

export default function WalkInCheckInWizard({
  isOpen,
  onClose,
  onSuccess,
  initialRoomNumber,
  initialCheckInDate,
  initialCheckOutDate,
  initialNightlyRate,
  initialReservation,
  initialDrawerOpen,
  readOnly = false,
  timelineReservations = [],
  timelineRooms = [],
  onRefresh,
  isInsertTransaction = false,
}: WalkInCheckInWizardProps) {
  // Permission gate — semua aksi di menu "More" memakai canUpdate (28 Sep 2026)
  const { canCreate, canUpdate, canDelete, canPrint, canVoid } = usePerm('/hotel/stay-view');
  // Wizard & Drawer flow states
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [isDrawerOpen, setIsDrawerOpen] = useState(!!initialDrawerOpen || !!initialReservation);
  const isDirectDrawer = Boolean(initialDrawerOpen || initialReservation);
  const effectiveDrawerOpen = isDrawerOpen || isDirectDrawer;
  const [loadingMasters, setLoadingMasters] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Initial room search from timelineRooms if provided
  const initialMatchedRoom = useMemo(() => {
    if (!initialRoomNumber || !timelineRooms || timelineRooms.length === 0) return null;
    return timelineRooms.find(r => r.room_number === initialRoomNumber) || null;
  }, [initialRoomNumber, timelineRooms]);

  // Master Data
  const [rateTypes, setRateTypes] = useState<RateTypeItem[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomTypeItem[]>([]);
  const [allRooms, setAllRooms] = useState<RoomItem[]>(() => {
    if (timelineRooms && timelineRooms.length > 0) return timelineRooms;
    return [];
  });
  const [amenityList, setAmenityList] = useState<string[]>([]);
  const [ownerList, setOwnerList] = useState<string[]>([]);
  const [marketPlaces, setMarketPlaces] = useState<string[]>(DEFAULT_MARKET_PLACES);
  const [businessSources, setBusinessSources] = useState<BusinessSourceItem[]>([]);
  const [settlementTypes, setSettlementTypes] = useState<SettlementTypeItem[]>([]);

  // ----------------------------------------------------
  // STAFF PROFILE & AUDIT TRAIL STATE
  // ----------------------------------------------------
  const [currentUserStaff, setCurrentUserStaff] = useState<{
    id?: string;
    name: string;
    jabatan: string;
    department: string;
    avatar_url?: string;
    email?: string;
    phone?: string;
    emp_number?: string;
    timestamp?: string;
  }>({
    name: 'Rendy Ariawindana',
    jabatan: 'Duty Receptionist',
    department: 'Front Office Department',
    avatar_url: '',
    email: 'rendy@anvieo.com',
    phone: '+62 812-3456-7890',
    emp_number: 'EMP-0102'
  });

  const [auditPopover, setAuditPopover] = useState<{
    type: 'booked_by' | 'reserved_by' | 'check_in_by' | 'check_out_by';
    title: string;
    badgeColor: { bg: string; text: string; border: string };
    staff: {
      id?: string;
      name: string;
      jabatan: string;
      department: string;
      avatar_url?: string;
      email?: string;
      phone?: string;
      emp_number?: string;
      timestamp?: string;
    };
    rect: { top: number; left: number; width: number; height: number };
  } | null>(null);

  // Sync logged in user & employee profile
  useEffect(() => {
    let isMounted = true;

    const initStaff = async () => {
      let sName = '';
      let sEmail = '';
      let sPhone = '';
      let sAvatar = '';
      let sRole = '';
      let sId = '';

      // 1. Sync from cookie 'user'
      const cookieUser = cookieHelper.get('user');
      if (cookieUser) {
        try {
          const u = JSON.parse(cookieUser);
          if (u.full_name) sName = u.full_name;
          if (u.email) sEmail = u.email;
          if (u.phone) sPhone = u.phone;
          if (u.avatar_url || u.profile_pic) sAvatar = u.avatar_url || u.profile_pic;
          if (u.roles && u.roles.length > 0) sRole = u.roles[0];
          if (u.id) sId = u.id;
        } catch {}
      }

      // 2. Query /auth/me for fresh account details
      try {
        const authRes: any = await api.get('/auth/me');
        if (authRes && isMounted) {
          if (authRes.full_name) sName = authRes.full_name;
          if (authRes.email) sEmail = authRes.email;
          if (authRes.phone) sPhone = authRes.phone;
          if (authRes.avatar_url) sAvatar = authRes.avatar_url;
          if (authRes.role) sRole = authRes.role;
          if (authRes.id) sId = authRes.id;
        }
      } catch {}

      // 3. Query /hrm/employees/me for employee photo, NIP, department, and title
      let sNip = 'EMP-0102';
      let sDept = 'Front Office Department';
      let sJabatan = sRole || 'Duty Receptionist';

      try {
        const empRes: any = await api.get('/hrm/employees/me');
        if (empRes && isMounted) {
          if (empRes.name) sName = empRes.name;
          if (empRes.emp_number) sNip = empRes.emp_number;
          if (empRes.foto && !sAvatar) sAvatar = empRes.foto;
          if (empRes.email && !sEmail) sEmail = empRes.email;
          if (empRes.mobile && !sPhone) sPhone = empRes.mobile;
          if (empRes.organisasi?.name) sDept = empRes.organisasi.name;
          if (empRes.jabatan?.name) sJabatan = empRes.jabatan.name;
        }
      } catch {}

      if (isMounted) {
        setCurrentUserStaff({
          id: sId,
          name: sName || 'Rendy Ariawindana',
          jabatan: sJabatan || 'Duty Receptionist',
          department: sDept || 'Front Office Department',
          avatar_url: sAvatar || '',
          email: sEmail || 'rendy@anvieo.com',
          phone: sPhone || '+62 812-3456-7890',
          emp_number: sNip
        });
      }
    };

    initStaff();
    return () => {
      isMounted = false;
    };
  }, []);

  // Listen to Escape to close audit popover
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAuditPopover(null);
      }
    };
    if (auditPopover) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [auditPopover]);

  const getStaffInitials = (name?: string) => {
    if (!name) return 'ST';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  };

  const formatAuditTimestamp = (ts?: string) => {
    if (!ts) return 'Operasional Aktif (Realtime)';
    try {
      const d = new Date(ts);
      if (isNaN(d.getTime())) return ts;
      return d.toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }) + ' WIB';
    } catch {
      return ts;
    }
  };

  // ----------------------------------------------------
  // STEP 1: Select Walk-In Info State
  // ----------------------------------------------------
  const todayStr = useMemo(() => {
    const d = new Date();
    return formatYmd(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }, []);

  const tomorrowStr = useMemo(() => {
    const d = new Date();
    return formatYmd(d.getFullYear(), d.getMonth() + 1, d.getDate() + 1);
  }, []);

  const [rateTypeId, setRateTypeId] = useState<string>('');
  const [nights, setNights] = useState<number>(() => {
    if (initialCheckInDate && initialCheckOutDate) {
      return Math.max(1, diffDaysYmd(initialCheckInDate, initialCheckOutDate));
    }
    return 1;
  });
  const [rateTypeDuration, setRateTypeDuration] = useState<number>(() => {
    if (initialCheckInDate && initialCheckOutDate) {
      return Math.max(1, diffDaysYmd(initialCheckInDate, initialCheckOutDate));
    }
    return 1;
  });
  const [hotelBusinessDate, setHotelBusinessDate] = useState<string | null>(null);
  const [checkInDate, setCheckInDate] = useState<string>(() => {
    if (initialCheckInDate) return initialCheckInDate;
    if (isInsertTransaction) return addDaysToYmd(todayStr, -1);
    return todayStr;
  });
  const [checkInTime, setCheckInTime] = useState<string>('14:00');
  const [checkOutDate, setCheckOutDate] = useState<string>(() => {
    if (initialCheckOutDate) return initialCheckOutDate;
    if (isInsertTransaction) return todayStr;
    return tomorrowStr;
  });
  const [checkOutTime, setCheckOutTime] = useState<string>('12:00');
  const [adults, setAdults] = useState<number>(1);
  const [children, setChildren] = useState<number>(0);
  const [infants, setInfants] = useState<number>(0);
  // Stable callback for RateInformationTab — prevents infinite re-render loop
  // when the inline arrow function identity changes on every parent render.
  const handleBreakdownChange = useCallback((breakdown: any[]) => {
    setOtherInfo(prev => ({ ...prev, rate_breakdown: breakdown } as any));
  }, []);
  const [taxExemptLuxury, setTaxExemptLuxury] = useState<boolean>(false);
  const [taxExemptVat, setTaxExemptVat] = useState<boolean>(false);
  const [taxExemptService, setTaxExemptService] = useState<boolean>(false);
  const [rateMode, setRateMode] = useState<'inclusive' | 'exclusive'>('inclusive');
  const [nightlyRate, setNightlyRate] = useState<number>(() => {
    if (initialNightlyRate && initialNightlyRate > 0) return initialNightlyRate;
    if (initialMatchedRoom?.base_rate) return initialMatchedRoom.base_rate;
    return 0;
  });
  const [isCompRate, setIsCompRate] = useState<boolean>(false);
  const isCompRateRef = useRef<boolean>(false);
  useEffect(() => {
    isCompRateRef.current = isCompRate;
  }, [isCompRate]);
  const [overrideRateWholeStay, setOverrideRateWholeStay] = useState<boolean>(true);
  const [vatRatePercent, setVatRatePercent] = useState<number>(10);
  const [serviceRatePercent, setServiceRatePercent] = useState<number>(5);
  const [luxuryRatePercent, setLuxuryRatePercent] = useState<number>(0);

  // ----------------------------------------------------
  // STEP 2: Select Room State & Filters
  // ----------------------------------------------------
  const [filterRoomType, setFilterRoomType] = useState<string>('all');
  const [filterAmenity, setFilterAmenity] = useState<string>('all');
  const [filterOwner, setFilterOwner] = useState<string>('all');
  // Pre-fill filterSearch dengan nomor kamar yang dipilih dari timeline block agar Step 2 langsung terfilter
  const [filterSearch, setFilterSearch] = useState<string>(() => initialRoomNumber || '');
  const [filterHkStatus, setFilterHkStatus] = useState<string>('all');
  // Jika ada kamar pre-selected dari timeline, langsung filter ke 'available'
  const [filterAvailability, setFilterAvailability] = useState<'all' | 'available' | 'occupied'>(
    initialRoomNumber ? 'available' : 'all'
  );
  const [selectedRoomId, setSelectedRoomId] = useState<string>(() => initialMatchedRoom?.id || '');
  const [selectedRoom, setSelectedRoom] = useState<RoomItem | null>(() => initialMatchedRoom || null);

  // Evaluasi status ketersediaan kamar pada rentang tanggal menginap [inD, outD)
  const getRoomPeriodStatus = useCallback((room: RoomItem, inD: string, outD: string) => {
    if (room.front_desk_status === 'out_of_order') {
      return { status: 'ooo', label: 'Out of Order', isAvailable: false, badgeClass: 'chip-danger' };
    }
    if (room.front_desk_status === 'out_of_service') {
      return { status: 'oos', label: 'Out of Service', isAvailable: false, badgeClass: 'chip-warning' };
    }

    const resList = timelineReservations && timelineReservations.length > 0 ? timelineReservations : [];
    const conflict = resList.find((res: any) => {
      if (res.status === 'cancelled') return false;
      if (res.room_number !== room.room_number && res.room_id !== room.id) return false;
      if (initialReservation && (res.id === initialReservation.id || res.reservation_no === initialReservation.reservation_no)) return false;
      const rStart = (res.check_in_date || '').slice(0, 10);
      const rEnd = (res.check_out_date || '').slice(0, 10);
      return rStart < outD && rEnd > inD;
    });

    if (conflict) {
      const isInHouse = conflict.status === 'in_house';
      return {
        status: isInHouse ? 'occupied' : 'reserved',
        label: isInHouse ? 'Terisi (In-House)' : 'Dipesan (Reserved)',
        isAvailable: false,
        badgeClass: isInHouse ? 'chip-danger' : 'chip-warning',
        conflictGuest: conflict.guest_name
      };
    }

    return {
      status: 'available',
      label: 'Tersedia',
      isAvailable: true,
      badgeClass: 'chip-success'
    };
  }, [timelineReservations, initialReservation]);

  // ----------------------------------------------------
  // STEP 3: Select Business Source State
  // ----------------------------------------------------
  const [selectedMarketPlace, setSelectedMarketPlace] = useState<string>('--N/A--');
  const [selectedBusinessSourceId, setSelectedBusinessSourceId] = useState<string>('');
  const [selectedSubSource, setSelectedSubSource] = useState<string>('');
  const [commissionPlan, setCommissionPlan] = useState<string>('% of all Nights');
  const [commissionValue, setCommissionValue] = useState<number>(0);
  const [applySourceRate, setApplySourceRate] = useState<boolean>(false);
  const [suiteWith, setSuiteWith] = useState<boolean>(false);
  const [showScanCardModal, setShowScanCardModal] = useState<boolean>(false);
  const [scanningEffect, setScanningEffect] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string>('');
  const [scanSinceTs, setScanSinceTs] = useState<number>(0);
  const scanPollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scanTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scanCountdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [scanCountdown, setScanCountdown] = useState<number>(0);

  // Business Source Modals & Form States
  const [showBsLookupModal, setShowBsLookupModal] = useState<boolean>(false);
  const [showAddBsModal, setShowAddBsModal] = useState<boolean>(false);
  const [bsLookupSearch, setBsLookupSearch] = useState<string>('');
  const [bsLookupMarketPlace, setBsLookupMarketPlace] = useState<string>('all');
  const [bsFilterQuery, setBsFilterQuery] = useState<string>('');

  // Add New Business Source Form States
  const [newBsCode, setNewBsCode] = useState<string>('');
  const [newBsName, setNewBsName] = useState<string>('');
  const [newBsMarketPlace, setNewBsMarketPlace] = useState<string>('OTA (Online Travel Agent)');
  const [newBsCommissionPlan, setNewBsCommissionPlan] = useState<string>('% of all Nights');
  const [newBsCommissionValue, setNewBsCommissionValue] = useState<number>(15);
  const [newBsSubSources, setNewBsSubSources] = useState<string>('');
  const [newBsDefineSpecialRate, setNewBsDefineSpecialRate] = useState<boolean>(false);
  const [newBsSpecialRate, setNewBsSpecialRate] = useState<number>(650000);

  // Step 3 Desktop PMS Layout Helpers
  const formattedDateString = useMemo(() => {
    const baseDateStr = checkInDate || todayStr;
    try {
      const d = new Date(baseDateStr + 'T00:00:00');
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const m = d.getMonth() + 1;
      const day = d.getDate();
      const yr = d.getFullYear();
      const dayName = days[d.getDay()];
      return `${m}/${day}/${yr} - ${dayName}`;
    } catch {
      return baseDateStr;
    }
  }, [checkInDate, todayStr]);

  const getDayName = useCallback((dateStr: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      if (isNaN(d.getTime())) return '';
      const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      return days[d.getDay()];
    } catch {
      return '';
    }
  }, []);

  const checkInDayName = useMemo(() => getDayName(checkInDate), [checkInDate, getDayName]);
  const checkOutDayName = useMemo(() => getDayName(checkOutDate), [checkOutDate, getDayName]);

  const selectedRoomTypeName = useMemo(() => {
    return (
      selectedRoom?.room_type_name ||
      roomTypes.find(rt => rt.id === selectedRoom?.room_type_id)?.name ||
      'Super Deluxe'
    );
  }, [selectedRoom, roomTypes]);

  const roomTypeInventory = useMemo(() => {
    if (!selectedRoom?.room_type_id && !selectedRoom?.room_type_name) return 3;
    const count = allRooms.filter(
      r =>
        (r.room_type_id === selectedRoom.room_type_id ||
          r.room_type_name === selectedRoom.room_type_name) &&
        getRoomPeriodStatus(r, checkInDate, checkOutDate).isAvailable
    ).length;
    return count;
  }, [allRooms, selectedRoom, checkInDate, checkOutDate, getRoomPeriodStatus]);

  // Daily stay dates with inventory for each night of the guest stay
  const dailyInventoryList = useMemo(() => {
    const baseDateStr = checkInDate || todayStr;
    try {
      const list = [];
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const count = Math.max(1, nights || 1);
      for (let i = 0; i < count; i++) {
        const d = new Date(baseDateStr + 'T00:00:00');
        d.setDate(d.getDate() + i);
        const m = d.getMonth() + 1;
        const day = d.getDate();
        const yr = d.getFullYear();
        const dayName = days[d.getDay()];
        const dIso = `${yr}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const nextD = new Date(d);
        nextD.setDate(nextD.getDate() + 1);
        const nextIso = `${nextD.getFullYear()}-${String(nextD.getMonth() + 1).padStart(2, '0')}-${String(nextD.getDate()).padStart(2, '0')}`;

        // Count rooms of the selected room type available on this specific night
        const availCount = allRooms.filter(r => {
          const matchesType = !selectedRoom?.room_type_name ||
            r.room_type_name === selectedRoom.room_type_name ||
            r.room_type_id === selectedRoom.room_type_id;
          if (!matchesType) return false;
          const statusOnDate = getRoomPeriodStatus(r, dIso, nextIso);
          return statusOnDate.isAvailable;
        }).length;

        list.push({
          dateStr: `${m}/${day}/${yr} - ${dayName}`,
          count: availCount
        });
      }
      return list;
    } catch {
      return [{ dateStr: baseDateStr, count: roomTypeInventory }];
    }
  }, [checkInDate, todayStr, nights, allRooms, selectedRoom, getRoomPeriodStatus, roomTypeInventory]);

  const displayBusinessSources = useMemo(() => {
    const list = [{ id: 'na', code: 'NA', name: '--N/A--' }];
    if (businessSources && businessSources.length > 0) {
      businessSources.forEach(bs => {
        if (!list.some(item => item.id === bs.id)) {
          list.push({ id: bs.id, code: bs.code, name: bs.name });
        }
      });
    } else {
      list.push(
        { id: 'direct', code: 'DIR', name: 'Direct Walk-In' },
        { id: 'bcom', code: 'BCOM', name: 'Booking.com' },
        { id: 'agoda', code: 'AGD', name: 'Agoda' },
        { id: 'tvlk', code: 'TVLK', name: 'Traveloka' },
        { id: 'tiket', code: 'TKT', name: 'Tiket.com' },
        { id: 'corp', code: 'CRP', name: 'Corporate Account' },
        { id: 'gov', code: 'GOV', name: 'Government' }
      );
    }
    return list;
  }, [businessSources]);

  const filteredDisplayBusinessSources = useMemo(() => {
    if (!bsFilterQuery.trim()) return displayBusinessSources;
    const q = bsFilterQuery.toLowerCase().trim();
    return displayBusinessSources.filter(
      bs =>
        (bs.name && bs.name.toLowerCase().includes(q)) ||
        (bs.code && bs.code.toLowerCase().includes(q))
    );
  }, [displayBusinessSources, bsFilterQuery]);

  // Rate Matrix — dari API (linear-tariffs / nonlinear-charges). Fallback lokal bila endpoint kosong.
  const [rateMatrixApiRows, setRateMatrixRows] = useState<RateMatrixRow[]>([]);
  const [rateMatrixFromApi, setRateMatrixFromApi] = useState<boolean>(false);

  const rateMatrixRows = useMemo<RateMatrixRow[]>(() => {
    if (rateMatrixApiRows.length > 0) return rateMatrixApiRows;
    const base = nightlyRate > 0 ? (nightlyRate >= 1000 ? nightlyRate / 1000 : nightlyRate) : 275;
    return [
      { type: 'Daily', rate: base, extraAdult: 90, extraChild: 20, isWeekend: false },
      { type: 'Weekend', rate: base + 5, extraAdult: 90, extraChild: 20, isWeekend: false },
      { type: 'American ...', rate: base + 45, extraAdult: 100, extraChild: 30, isWeekend: false },
      { type: 'Modified ...', rate: base + 35, extraAdult: 95, extraChild: 25, isWeekend: false },
      { type: 'Continent...', rate: base + 25, extraAdult: 90, extraChild: 25, isWeekend: false },
      { type: 'Weekly', rate: base - 10, extraAdult: 85, extraChild: 20, isWeekend: false },
      { type: 'Monthly', rate: base - 25, extraAdult: 80, extraChild: 15, isWeekend: false },
      { type: 'Daily', rate: base, extraAdult: 90, extraChild: 20, isWeekend: true },
      { type: 'Weekend', rate: base + 5, extraAdult: 90, extraChild: 20, isWeekend: true },
      { type: 'American ...', rate: base - 5, extraAdult: 100, extraChild: 20, isWeekend: true },
    ];
  }, [rateMatrixApiRows, nightlyRate]);

  // ----------------------------------------------------
  // MAIN CHECK-IN PAGE (SLIDER DRAWER 95%) STATE
  // ----------------------------------------------------
  const [activeTab, setActiveTab] = useState<
    'general' | 'sharing' | 'other' | 'rates' | 'extra' | 'payment' | 'folio'
  >('general');

  // Room Sharing Tab State
  const [sharedGuests, setSharedGuests] = useState<SharedGuest[]>([]);

  // ─── Extra Charges Tab State ────────────────────────────────────
  const [extraChargeItems, setExtraChargeItems] = useState<ExtraChargeItem[]>([]);

  // Master data — dari API (27 Sep 2026). Fallback lokal hanya dipakai bila endpoint gagal.
  // ─── Payment Details Tab State ──────────────────────────────────
  const [paymentItems, setPaymentItems] = useState<PaymentItem[]>([]);

  const [extraChargeTypesCfg, setExtraChargeTypesCfg] = useState<ExtraChargeType[]>([]);
  const [extraPackagesCfg, setExtraPackagesCfg] = useState<ExtraChargePackage[]>([]);
  const [paymentTypesCfg, setPaymentTypesCfg] = useState<PaymentType[]>([]);
  const [depositTypesCfg, setDepositTypesCfg] = useState<DepositType[]>([]);
  const [cityLedgerCfg, setCityLedgerCfg] = useState<CityLedgerAccount[]>([]);
  const [currenciesCfg, setCurrenciesCfg] = useState<Currency[]>([]);
  const [masterDataLoading, setMasterDataLoading] = useState<boolean>(true);

  // ─── Folio Summary Tab State ────────────────────────────────────
  const [folioEntries, setFolioEntries] = useState<FolioEntry[]>(() => [{
    id: 'master',
    folioNo: 'FN1',
    guestName: '',          // filled on mount after guestName resolves
    checkIn: '',
    checkOut: '',
    description: 'Master Folio',
    totalCharges: 0,
    totalPayments: 0,
    balance: 0,
    isClosed: false,
    isMaster: true,
    creditLimitType: 'unlimited',
    creditLimit: 0,
    isDailyCredit: false,
    discountAmount: 0,
    remark: '',
    generateBillNo: false
  }]);

  // Wizard folio list derived for other tabs
  const wizardFolioList = folioEntries.map(f => ({ id: f.folioNo, label: f.guestName || f.description }));

  // Other Information Tab State (Transport, Visa, DNR, Vehicle, Preferences)
  const [otherInfo, setOtherInfo] = useState<OtherInformationData>(() => ({
    arrival_mode: 'Select',
    arrival_name: 'Select',
    arrival_no: '',
    arrival_station: 'Select',
    arrival_date: initialCheckInDate || todayStr,
    arrival_date_enabled: true,
    arrival_time: '14:00',
    arrival_time_enabled: true,
    pickup_date: initialCheckInDate || todayStr,
    pickup_date_enabled: false,
    pickup_time: '14:00',
    pickup_time_enabled: false,
    arrival_weekday: '',

    departure_mode: 'Select',
    departure_name: 'Select',
    departure_no: '',
    departure_station: 'Select',
    departure_date: initialCheckOutDate || tomorrowStr,
    departure_date_enabled: true,
    departure_time: '12:00',
    departure_time_enabled: true,
    dropoff_date: initialCheckOutDate || tomorrowStr,
    dropoff_date_enabled: false,
    dropoff_time: '12:00',
    dropoff_time_enabled: false,
    departure_weekday: '',

    visa_serial_no: '',
    visa_no: '',
    visa_date: '',
    visa_date_enabled: false,
    visa_issue_place: '',
    arrived_from: '',
    arrival_transportation: '',
    date_of_arrival_in_country: '',
    time_of_arrival_in_country: '',
    purpose_of_visit: 'Holiday / Leisure',
    going_to: '',
    depart_transportation: '',
    proposed_duration: 0,

    dnr_active: false,
    dnr_reasons: [],
    dnr_custom_reason: '',

    vehicle_company: '--N/A--',
    vehicle_color: '',
    vehicle_model: '--N/A--',
    vehicle_year: 'Select Year',
    vehicle_lic_plate: '',
    vehicle_state: '',

    pref_room_floor: '',
    pref_room_type: '',
    pref_room_no: '',
    pref_smoking: '-',
    pref_bed_sheet: '-',
    pref_mattress: '-',
    pref_quilt: '-',
    pref_pillow: '-',
    pref_special_notes: ''
  }));

  const resolvedAuditTrail = useMemo(() => {
    const auditFromOther = (otherInfo?.audit_trail || initialReservation?.other_information?.audit_trail || {}) as any;
    const isCheckedIn = initialReservation?.status === 'in_house' || initialReservation?.status === 'checked_out' || isDirectDrawer;
    const isCheckedOut = initialReservation?.status === 'checked_out';

    const nowIso = new Date().toISOString();
    const createdTime = initialReservation?.created_at ? new Date(initialReservation.created_at).toISOString() : nowIso;

    // Booked By
    const bookedBy = auditFromOther.booked_by?.name ? {
      ...currentUserStaff,
      ...auditFromOther.booked_by
    } : {
      ...currentUserStaff,
      timestamp: createdTime
    };

    // Reserved By
    const reservedBy = auditFromOther.reserved_by?.name ? {
      ...currentUserStaff,
      ...auditFromOther.reserved_by
    } : {
      ...currentUserStaff,
      timestamp: createdTime
    };

    // Check In By
    const checkInBy = (isCheckedIn || auditFromOther.check_in_by?.name) ? {
      ...currentUserStaff,
      ...(auditFromOther.check_in_by || {}),
      timestamp: auditFromOther.check_in_by?.timestamp || nowIso
    } : null;

    // Check Out By
    const checkOutBy = (isCheckedOut || auditFromOther.check_out_by?.name) ? {
      ...currentUserStaff,
      ...(auditFromOther.check_out_by || {}),
      timestamp: auditFromOther.check_out_by?.timestamp || nowIso
    } : null;

    return {
      booked_by: bookedBy,
      reserved_by: reservedBy,
      check_in_by: checkInBy,
      check_out_by: checkOutBy,
    };
  }, [otherInfo, initialReservation, currentUserStaff, isDirectDrawer]);

  const formatAuditName = (name?: string, maxChars = 18) => {
    if (!name) return '--';
    const trimmed = name.trim();
    if (trimmed.length <= maxChars) return trimmed;
    return `${trimmed.slice(0, maxChars).trim()}...`;
  };

  const handleClickAuditUser = (
    type: 'booked_by' | 'reserved_by' | 'check_in_by' | 'check_out_by',
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    let title = 'Booked By';
    let badgeColor = { bg: 'rgba(16, 185, 129, 0.12)', text: '#10b981', border: 'rgba(16, 185, 129, 0.3)' };

    if (type === 'reserved_by') {
      title = 'Reserved By';
      badgeColor = { bg: 'rgba(59, 130, 246, 0.12)', text: '#3b82f6', border: 'rgba(59, 130, 246, 0.3)' };
    } else if (type === 'check_in_by') {
      title = 'Check In By';
      badgeColor = { bg: 'rgba(139, 92, 246, 0.12)', text: '#8b5cf6', border: 'rgba(139, 92, 246, 0.3)' };
    } else if (type === 'check_out_by') {
      title = 'Check Out By';
      badgeColor = { bg: 'rgba(245, 158, 11, 0.12)', text: '#f59e0b', border: 'rgba(245, 158, 11, 0.3)' };
    }

    const staff = resolvedAuditTrail[type];
    if (!staff) return;

    setAuditPopover({
      type,
      title,
      badgeColor,
      staff,
      rect: {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      },
    });
  };

  const getPopoverCoords = (rect: { top: number; left: number; width: number; height: number }) => {
    if (typeof window === 'undefined') return { left: 0, bottom: 0, arrowLeft: 0 };
    const popoverWidth = 280;
    const targetCenterX = rect.left + rect.width / 2;
    let left = targetCenterX - popoverWidth / 2;

    if (left < 16) left = 16;
    if (left + popoverWidth > window.innerWidth - 16) {
      left = window.innerWidth - 16 - popoverWidth;
    }

    const bottom = Math.max(10, window.innerHeight - rect.top + 8);
    const arrowLeft = Math.max(16, Math.min(popoverWidth - 28, targetCenterX - left - 6));

    return { left, bottom, arrowLeft };
  };

  // Sync room preferences with selected room in General Info
  useEffect(() => {
    if (selectedRoom) {
      setOtherInfo(prev => ({
        ...prev,
        pref_room_no: selectedRoom.room_number || prev.pref_room_no,
        pref_room_type: selectedRoom.room_type_name || prev.pref_room_type,
        pref_room_floor: selectedRoom.floor_number ? String(selectedRoom.floor_number) : prev.pref_room_floor
      }));
    }
  }, [selectedRoom]);

  // Sync dates with check-in and check-out
  useEffect(() => {
    if (checkInDate) {
      setOtherInfo(prev => ({
        ...prev,
        arrival_date: prev.arrival_date || checkInDate,
        pickup_date: prev.pickup_date || checkInDate
      }));
    }
  }, [checkInDate]);

  useEffect(() => {
    if (checkOutDate) {
      setOtherInfo(prev => ({
        ...prev,
        departure_date: prev.departure_date || checkOutDate,
        dropoff_date: prev.dropoff_date || checkOutDate
      }));
    }
  }, [checkOutDate]);

  // Guest Information (Col 1)
  const [guestSalutation, setGuestSalutation] = useState('Bpk.');
  const [guestLastName, setGuestLastName] = useState('');
  const [guestFirstName, setGuestFirstName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestIdType, setGuestIdType] = useState('KTP');
  const [guestIdNumber, setGuestIdNumber] = useState('');
  const [selectedGuestId, setSelectedGuestId] = useState<string | null>(null);
  const [isDnrBlocked, setIsDnrBlocked] = useState(false);
  const [dnrWarning, setDnrWarning] = useState('');

  // VIP & Special Guest Identification State
  const [guestVipTier, setGuestVipTier] = useState<string>('REGULAR');
  const [isSpecialGuest, setIsSpecialGuest] = useState<boolean>(false);
  const [showVipDropdown, setShowVipDropdown] = useState<boolean>(false);

  // Close VIP dropdown when clicking outside
  useEffect(() => {
    if (!showVipDropdown) return;
    const handleClickOutside = () => setShowVipDropdown(false);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, [showVipDropdown]);

  // Database Tamu (Slider Kanan) State
  const [isGuestSliderOpen, setIsGuestSliderOpen] = useState(false);
  const [guestSearchKeyword, setGuestSearchKeyword] = useState('');
  const [guestVipFilter, setGuestVipFilter] = useState('all');
  const [loadingGuestDb, setLoadingGuestDb] = useState(false);
  const [guestDatabaseList, setGuestDatabaseList] = useState<any[]>([]);
  const [guestPage, setGuestPage] = useState(1);
  const [guestPageSize, setGuestPageSize] = useState(10);

  // Tambah Tamu Baru Modal State
  const [isAddGuestModalOpen, setIsAddGuestModalOpen] = useState(false);
  const [newGuestSalutation, setNewGuestSalutation] = useState('Bpk.');
  const [newGuestFirstName, setNewGuestFirstName] = useState('');
  const [newGuestLastName, setNewGuestLastName] = useState('');
  const [newGuestPhone, setNewGuestPhone] = useState('');
  const [newGuestEmail, setNewGuestEmail] = useState('');
  const [newGuestIdType, setNewGuestIdType] = useState('KTP');
  const [newGuestIdNumber, setNewGuestIdNumber] = useState('');
  const [newGuestVipTier, setNewGuestVipTier] = useState('REGULAR');
  const [newGuestIsVip, setNewGuestIsVip] = useState(false);
  const [newGuestNotes, setNewGuestNotes] = useState('');
  const [savingNewGuest, setSavingNewGuest] = useState(false);

  // Edit Tamu Modal State
  const [isEditGuestModalOpen, setIsEditGuestModalOpen] = useState(false);
  const [editingGuestId, setEditingGuestId] = useState<string | null>(null);
  const [editGuestSalutation, setEditGuestSalutation] = useState('Bpk.');
  const [editGuestFirstName, setEditGuestFirstName] = useState('');
  const [editGuestLastName, setEditGuestLastName] = useState('');
  const [editGuestPhone, setEditGuestPhone] = useState('');
  const [editGuestEmail, setEditGuestEmail] = useState('');
  const [editGuestIdType, setEditGuestIdType] = useState('KTP');
  const [editGuestIdNumber, setEditGuestIdNumber] = useState('');
  const [editGuestVipTier, setEditGuestVipTier] = useState('REGULAR');
  const [editGuestIsVip, setEditGuestIsVip] = useState(false);
  const [editGuestNotes, setEditGuestNotes] = useState('');
  const [savingEditGuest, setSavingEditGuest] = useState(false);

  // Delete Tamu State
  const [guestToDelete, setGuestToDelete] = useState<any | null>(null);
  const [deletingGuest, setDeletingGuest] = useState(false);

  // Guest Verification Prompt State (Tamu Baru vs Pernah Menginap)
  const [isGuestStatusPromptOpen, setIsGuestStatusPromptOpen] = useState(false);

  // Guest Merge State (Gabungkan Tamu Duplikat)
  const [isMergeMode, setIsMergeMode] = useState(false);
  const [selectedMergeGuestIds, setSelectedMergeGuestIds] = useState<string[]>([]);
  const [isMergeConfirmOpen, setIsMergeConfirmOpen] = useState(false);
  const [primaryMergeGuestId, setPrimaryMergeGuestId] = useState<string | null>(null);
  const [isMergingGuests, setIsMergingGuests] = useState(false);

  // Evaluasi VIP / VVIP / Special Guest status secara KETAT:
  // HANYA muncul jika tamu eksplisit ditandai VIP/VVIP di database atau dipilih oleh staff
  const guestVipStatus = useMemo(() => {
    // 1. Cek dari database tamu jika ada guest yang dipilih
    const currentGuest = selectedGuestId
      ? guestDatabaseList.find(g => g.id === selectedGuestId)
      : null;

    // Cross-match dengan database tamu berdasarkan phone/nama jika belum ada selectedGuestId
    const res = initialReservation;
    const normPhone = (guestPhone || res?.guest_phone || '').replace(/\D/g, '');
    const fullName = `${guestFirstName} ${guestLastName}`.trim().toLowerCase();
    const resGuestName = (res?.guest_name || '').trim().toLowerCase();
    const cleanGuestName = (fullName || resGuestName).replace(/^(bpk\.?|ibu\.?|mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?)\s+/i, '').trim();

    const matchedDbVip = !currentGuest ? guestDatabaseList.find(g => {
      const isVipRecord = Boolean(g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR'));
      if (!isVipRecord) return false;
      const gPhone = (g.phone || '').replace(/\D/g, '');
      if (normPhone && gPhone && normPhone === gPhone && normPhone.length >= 8) return true;
      const gFull = (g.full_name || `${g.first_name || ''} ${g.last_name || ''}`).trim().toLowerCase();
      const cleanGFull = gFull.replace(/^(bpk\.?|ibu\.?|mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?)\s+/i, '').trim();
      if (cleanGuestName && cleanGFull && cleanGuestName === cleanGFull && cleanGuestName.length >= 3) return true;
      return false;
    }) : null;

    // 2. Cek apakah ada tier eksplisit pada state pilihan staff
    const activeTier = guestVipTier && guestVipTier !== 'REGULAR' ? guestVipTier : null;
    const dbTier = (currentGuest?.vip_tier && currentGuest.vip_tier !== 'REGULAR')
      ? currentGuest.vip_tier
      : (currentGuest?.is_vip ? 'VIP1' : (matchedDbVip?.vip_tier && matchedDbVip.vip_tier !== 'REGULAR' ? matchedDbVip.vip_tier : (matchedDbVip?.is_vip ? 'VIP1' : null)));

    // 3. Cek data initialReservation (hanya jika eksplisit dari flag server)
    const resTier = (res?.vip_tier && res.vip_tier !== 'REGULAR')
      ? res.vip_tier
      : (res?.is_vip ? 'VIP1' : null);

    const effectiveTier = activeTier || dbTier || resTier;

    if (effectiveTier) {
      const upper = effectiveTier.toUpperCase();
      const isVvip = upper === 'VVIP';
      let label = 'VIP';
      if (isVvip) label = 'VVIP';
      else if (upper === 'VIP1' || upper === 'VIP 1') label = 'VIP 1';
      else if (upper === 'VIP2' || upper === 'VIP 2') label = 'VIP 2';
      else if (upper === 'SPECIAL') label = 'SPECIAL GUEST';
      else label = `${upper}`;

      return {
        isVip: true,
        tier: effectiveTier,
        label,
        isVvip,
        isSpecial: true,
      };
    }

    return {
      isVip: false,
      tier: 'REGULAR',
      label: '',
      isVvip: false,
      isSpecial: false,
    };
  }, [selectedGuestId, guestDatabaseList, guestVipTier, initialReservation, guestPhone, guestFirstName, guestLastName]);

  const loadGuestDatabase = async () => {
    setLoadingGuestDb(true);
    try {
      const res = await api.get('/hotel/guests');
      let mapped: any[] = [];
      if (res && Array.isArray(res) && res.length > 0) {
        mapped = res.map((g: any) => ({
          id: g.id,
          salutation: g.salutation || 'Bpk.',
          first_name: g.first_name || '',
          last_name: g.last_name || '',
          full_name: `${g.salutation ? g.salutation + ' ' : ''}${g.first_name || ''} ${g.last_name || ''}`.trim() || g.guest_code,
          avatar_url: g.avatar_url || g.photo_url || g.avatar || g.profile_pic || g.image_url || '',
          identity_type: g.identity_type || g.identity_type_code || 'KTP',
          identity_number: g.identity_number || '-',
          phone: g.phone || '-',
          email: g.email || '-',
          vip_tier: g.vip_tier || 'REGULAR',
          is_vip: Boolean(g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR')),
          is_blacklisted: Boolean(g.is_dnr || g.is_blacklisted),
          lifetime_nights: g.total_stays || g.lifetime_nights || 0,
          lifetime_revenue: Number(g.total_revenue || g.lifetime_revenue) || 0,
          notes: g.notes || ''
        }));
        setGuestDatabaseList(prev => {
          const existingIds = new Set(mapped.map(m => m.id));
          const localOnly = prev.filter(p => !existingIds.has(p.id) && String(p.id).startsWith('gst-'));
          return [...localOnly, ...mapped];
        });
      } else {
        // Fallback demo guests
        mapped = [
          {
            id: 'g-001',
            salutation: 'Bpk.',
            first_name: 'Budi',
            last_name: 'Raharjo',
            full_name: 'Bpk. Budi Raharjo',
            avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
            identity_type: 'KTP',
            identity_number: '3171012345670002',
            phone: '081299887766',
            email: 'budi.raharjo@investama.co.id',
            vip_tier: 'VVIP',
            is_blacklisted: false,
            lifetime_nights: 18,
            lifetime_revenue: 34500000,
            notes: 'Preferensi kamar lantai atas bebas asap rokok'
          },
          {
            id: 'g-002',
            salutation: 'Ibu',
            first_name: 'Siti',
            last_name: 'Rahmawati',
            full_name: 'Ibu Siti Rahmawati',
            avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
            identity_type: 'KTP',
            identity_number: '3273098765430005',
            phone: '081388776655',
            email: 'siti.rahmawati@gmail.com',
            vip_tier: 'VIP1',
            is_blacklisted: false,
            lifetime_nights: 9,
            lifetime_revenue: 16200000,
            notes: 'Minta extra bantal standard dacron'
          },
          {
            id: 'g-003',
            salutation: 'Mr.',
            first_name: 'Michael',
            last_name: 'Chen',
            full_name: 'Mr. Michael Chen',
            avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
            identity_type: 'PASSPORT',
            identity_number: 'E78991204',
            phone: '+6591234567',
            email: 'mchen@singnet.com.sg',
            vip_tier: 'VVIP',
            is_blacklisted: false,
            lifetime_nights: 25,
            lifetime_revenue: 68000000,
            notes: 'VIP Business traveler - late check-out requested'
          },
          {
            id: 'g-004',
            salutation: 'Bpk.',
            first_name: 'Hendra',
            last_name: 'Wijaya',
            full_name: 'Bpk. Hendra Wijaya',
            avatar_url: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
            identity_type: 'KTP',
            identity_number: '3174091205880003',
            phone: '081122334455',
            email: 'hendra.wijaya@outlook.com',
            vip_tier: 'REGULAR',
            is_blacklisted: false,
            lifetime_nights: 3,
            lifetime_revenue: 4500000,
            notes: 'Walk-in regular'
          },
          {
            id: 'g-005',
            salutation: 'Ibu',
            first_name: 'Dewi',
            last_name: 'Lestari',
            full_name: 'Ibu Dewi Lestari',
            avatar_url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
            identity_type: 'KTP',
            identity_number: '3175024408910007',
            phone: '081566778899',
            email: 'dewi.lestari@permatagroup.com',
            vip_tier: 'VIP2',
            is_blacklisted: false,
            lifetime_nights: 6,
            lifetime_revenue: 9800000,
            notes: 'Corporate rate rate code C-PERMATA'
          },
          {
            id: 'g-006',
            salutation: 'Sdr.',
            first_name: 'Rian',
            last_name: 'Pratama',
            full_name: 'Sdr. Rian Pratama',
            avatar_url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
            identity_type: 'KTP',
            identity_number: '3172081504950004',
            phone: '085711223344',
            email: 'rian.pratama@gmail.com',
            vip_tier: 'REGULAR',
            is_blacklisted: false,
            lifetime_nights: 2,
            lifetime_revenue: 1900000,
            notes: 'Traveloka booking'
          },
          {
            id: 'g-007',
            salutation: 'Ibu',
            first_name: 'Maya',
            last_name: 'Anggraini',
            full_name: 'Ibu Maya Anggraini',
            avatar_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
            identity_type: 'KTP',
            identity_number: '3271045509920008',
            phone: '081233445566',
            email: 'maya.anggraini@bca.co.id',
            vip_tier: 'VIP1',
            is_blacklisted: false,
            lifetime_nights: 12,
            lifetime_revenue: 21500000,
            notes: 'Corporate rate banking partner'
          },
          {
            id: 'g-008',
            salutation: 'Bpk.',
            first_name: 'Agus',
            last_name: 'Setiawan',
            full_name: 'Bpk. Agus Setiawan',
            avatar_url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
            identity_type: 'KTP',
            identity_number: '3173021107840001',
            phone: '081399001122',
            email: 'agus.setiawan@mitra.com',
            vip_tier: 'REGULAR',
            is_blacklisted: false,
            lifetime_nights: 4,
            lifetime_revenue: 5200000,
            notes: 'Preferensi kamar dekat lift'
          },
          {
            id: 'g-009',
            salutation: 'Mrs.',
            first_name: 'Sarah',
            last_name: 'Jenkins',
            full_name: 'Mrs. Sarah Jenkins',
            avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
            identity_type: 'PASSPORT',
            identity_number: 'PA9823101',
            phone: '+61412345678',
            email: 'sarah.jenkins@sydney.edu.au',
            vip_tier: 'VVIP',
            is_blacklisted: false,
            lifetime_nights: 15,
            lifetime_revenue: 42000000,
            notes: 'Academic conference guest - gluten-free breakfast'
          },
          {
            id: 'g-010',
            salutation: 'Bpk.',
            first_name: 'Bambang',
            last_name: 'Pamungkas',
            full_name: 'Bpk. Bambang Pamungkas',
            avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
            identity_type: 'KTP',
            identity_number: '3171092003800009',
            phone: '081822334455',
            email: 'bambang.p@sportindo.com',
            vip_tier: 'VIP2',
            is_blacklisted: false,
            lifetime_nights: 8,
            lifetime_revenue: 14800000,
            notes: 'Permintaan kamar king size bed'
          },
          {
            id: 'g-011',
            salutation: 'Ibu',
            first_name: 'Ratna',
            last_name: 'Sari',
            full_name: 'Ibu Ratna Sari',
            avatar_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
            identity_type: 'KTP',
            identity_number: '3275066601940003',
            phone: '081900112233',
            email: 'ratna.sari@nusantara.id',
            vip_tier: 'REGULAR',
            is_blacklisted: false,
            lifetime_nights: 5,
            lifetime_revenue: 6900000,
            notes: 'Minta check-in pagi jika kamar tersedia'
          },
          {
            id: 'g-012',
            salutation: 'Sdr.',
            first_name: 'Kevin',
            last_name: 'Sanjaya',
            full_name: 'Sdr. Kevin Sanjaya',
            avatar_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
            identity_type: 'KTP',
            identity_number: '3174052808960002',
            phone: '082155667788',
            email: 'kevin.sanjaya@badminton.id',
            vip_tier: 'VIP1',
            is_blacklisted: false,
            lifetime_nights: 11,
            lifetime_revenue: 19500000,
            notes: 'Athlete room - high floor quiet room'
          }
        ];
      }

      setGuestDatabaseList(mapped);

      // Auto-match if guest name is already entered or initialized
      if (!selectedGuestId && (guestFirstName || guestLastName)) {
        const queryName = `${guestFirstName} ${guestLastName}`.trim().toLowerCase();
        const found = mapped.find((g: any) =>
          (g.first_name?.toLowerCase() === guestFirstName?.toLowerCase() && g.last_name?.toLowerCase() === guestLastName?.toLowerCase()) ||
          (g.full_name && queryName && g.full_name.toLowerCase().includes(queryName))
        );
        if (found) {
          setSelectedGuestId(found.id);
        }
      }
    } catch {
      // Fallback on error
      setGuestDatabaseList([
        {
          id: 'g-001',
          salutation: 'Bpk.',
          first_name: 'Budi',
          last_name: 'Raharjo',
          full_name: 'Bpk. Budi Raharjo',
          identity_type: 'KTP',
          identity_number: '3171012345670002',
          phone: '081299887766',
          email: 'budi.raharjo@investama.co.id',
          vip_tier: 'VVIP',
          is_blacklisted: false,
          lifetime_nights: 18,
          lifetime_revenue: 34500000,
          notes: 'Preferensi kamar lantai atas bebas asap rokok'
        }
      ]);
    } finally {
      setLoadingGuestDb(false);
    }
  };

  const handleSelectGuestFromDb = (g: any) => {
    setGuestSalutation(g.salutation || 'Bpk.');
    setGuestFirstName(g.first_name || '');
    setGuestLastName(g.last_name || '');
    setGuestPhone(g.phone && g.phone !== '-' ? g.phone : '');
    setGuestEmail(g.email && g.email !== '-' ? g.email : '');
    setGuestIdType(g.identity_type || 'KTP');
    setGuestIdNumber(g.identity_number && g.identity_number !== '-' ? g.identity_number : '');
    setSelectedGuestId(g.id);

    const gTier = g.vip_tier || (g.is_vip ? 'VIP' : 'REGULAR');
    setGuestVipTier(gTier);
    setIsSpecialGuest(Boolean(g.is_special || gTier === 'VVIP' || gTier?.startsWith('VIP')));

    if (g.is_blacklisted) {
      setIsDnrBlocked(true);
      setDnrWarning(`PERINGATAN DNR: Tamu ${g.full_name || ''} terdaftar dalam daftar hitam (DNR / Do Not Reserve): ${g.notes || 'Pelanggaran kebijakan hotel'}`);
      setOtherInfo(prev => ({
        ...prev,
        dnr_active: true,
        dnr_reasons: prev.dnr_reasons.length > 0 ? prev.dnr_reasons : [g.notes || 'Mis Behave']
      }));
    } else {
      setIsDnrBlocked(false);
      setDnrWarning('');
      setOtherInfo(prev => ({
        ...prev,
        dnr_active: false,
        dnr_reasons: []
      }));
    }

    if (g.preferences && typeof g.preferences === 'object') {
      setOtherInfo(prev => ({
        ...prev,
        pref_pillow: g.preferences.pillow || prev.pref_pillow,
        pref_mattress: g.preferences.bed || prev.pref_mattress,
        pref_room_floor: g.preferences.room_location || prev.pref_room_floor
      }));
    }

    if (g.vehicle_number || g.license_plate) {
      setOtherInfo(prev => ({
        ...prev,
        vehicle_lic_plate: g.vehicle_number || g.license_plate || prev.vehicle_lic_plate
      }));
    }

    if (g.notes && !remarks.guest) {
      setRemarks(prev => ({ ...prev, guest: g.notes }));
    }

    setIsGuestSliderOpen(false);
    notify(`Data tamu ${g.salutation || ''} ${g.first_name} ${g.last_name} berhasil dimuat dari database!`);
  };

  const handleToggleGuestVipInDrawer = async (g: any, e: React.MouseEvent) => {
    e.stopPropagation();
    const currentIsVip = Boolean(g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR'));
    const newStatus = !currentIsVip;
    const newTier = newStatus ? (g.vip_tier && g.vip_tier !== 'REGULAR' ? g.vip_tier : 'VIP1') : 'REGULAR';

    setGuestDatabaseList(prev => prev.map(item => item.id === g.id ? { ...item, is_vip: newStatus, vip_tier: newTier } : item));
    if (selectedGuestId === g.id) {
      setGuestVipTier(newTier);
      setIsSpecialGuest(newStatus);
    }

    try {
      if (typeof g.id === 'string' && !g.id.startsWith('gst-') && !g.id.startsWith('g-')) {
        await api.put(`/hotel/guests/${g.id}`, { is_vip: newStatus, vip_tier: newTier });
      }
      notify(`Status VIP ${g.full_name || g.first_name} berhasil ${newStatus ? 'diaktifkan' : 'dinonaktifkan'}!`);
    } catch (err) {
      console.error('Error toggling guest VIP in drawer:', err);
    }
  };

  const handleSaveNewGuest = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newGuestFirstName.trim() || !newGuestLastName.trim()) {
      notify('Nama Depan dan Nama Belakang tamu wajib diisi!', false);
      return;
    }
    setSavingNewGuest(true);
    try {
      const generatedId = `g-${Date.now()}`;
      const isVip = Boolean(newGuestIsVip || (newGuestVipTier && newGuestVipTier !== 'REGULAR'));
      const effectiveTier = isVip ? (newGuestVipTier !== 'REGULAR' ? newGuestVipTier : 'VIP1') : 'REGULAR';

      const newGuestObj = {
        id: generatedId,
        salutation: newGuestSalutation,
        first_name: newGuestFirstName.trim(),
        last_name: newGuestLastName.trim(),
        full_name: `${newGuestSalutation} ${newGuestFirstName.trim()} ${newGuestLastName.trim()}`.trim(),
        identity_type: newGuestIdType,
        identity_number: newGuestIdNumber.trim() || '-',
        phone: newGuestPhone.trim() || '-',
        email: newGuestEmail.trim() || '-',
        vip_tier: effectiveTier,
        is_vip: isVip,
        is_blacklisted: false,
        lifetime_nights: 0,
        lifetime_revenue: 0,
        notes: newGuestNotes.trim()
      };

      try {
        const res: any = await api.post('/hotel/guests', {
          salutation: newGuestObj.salutation,
          first_name: newGuestObj.first_name,
          last_name: newGuestObj.last_name,
          phone: newGuestObj.phone !== '-' ? newGuestObj.phone : '',
          email: newGuestObj.email !== '-' ? newGuestObj.email : '',
          identity_type: newGuestObj.identity_type,
          identity_number: newGuestObj.identity_number !== '-' ? newGuestObj.identity_number : '',
          vip_tier: newGuestObj.vip_tier,
          is_vip: newGuestObj.is_vip,
          notes: newGuestObj.notes
        });
        if (res && res.data) {
          const createdId = res.data.id || res.data?.guest?.id;
          if (createdId) {
            newGuestObj.id = createdId;
          }
        }
      } catch (apiErr) {
        console.warn('API /hotel/guests unpersisted or offline, saved to local state', apiErr);
      }

      setGuestDatabaseList(prev => [newGuestObj, ...prev.filter(item => item.id !== newGuestObj.id)]);
      handleSelectGuestFromDb(newGuestObj);
      setSelectedGuestId(newGuestObj.id);
      setIsAddGuestModalOpen(false);
      notify(`Tamu baru ${newGuestObj.full_name} berhasil ditambahkan dan ID tamu tersimpan di formulir reservasi!`);

      // Reset form modal
      setNewGuestFirstName('');
      setNewGuestLastName('');
      setNewGuestPhone('');
      setNewGuestEmail('');
      setNewGuestIdNumber('');
      setNewGuestVipTier('REGULAR');
      setNewGuestIsVip(false);
      setNewGuestNotes('');
    } catch (err: any) {
      notify(err.message || 'Gagal menambahkan tamu baru', false);
    } finally {
      setSavingNewGuest(false);
    }
  };

  const handleOpenEditGuest = (g: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingGuestId(g.id);
    setEditGuestSalutation(g.salutation || 'Bpk.');
    setEditGuestFirstName(g.first_name || '');
    setEditGuestLastName(g.last_name || '');
    setEditGuestPhone(g.phone && g.phone !== '-' ? g.phone : '');
    setEditGuestEmail(g.email && g.email !== '-' ? g.email : '');
    setEditGuestIdType(g.identity_type || 'KTP');
    setEditGuestIdNumber(g.identity_number && g.identity_number !== '-' ? g.identity_number : '');
    const isVip = Boolean(g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR'));
    setEditGuestIsVip(isVip);
    setEditGuestVipTier(isVip ? (g.vip_tier && g.vip_tier !== 'REGULAR' ? g.vip_tier : 'VIP1') : 'REGULAR');
    setEditGuestNotes(g.notes || '');
    setIsEditGuestModalOpen(true);
  };

  const handleSaveEditGuest = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editGuestFirstName.trim() || !editGuestLastName.trim()) {
      notify('Nama Depan dan Nama Belakang tamu wajib diisi!', false);
      return;
    }
    setSavingEditGuest(true);
    try {
      const isVip = Boolean(editGuestIsVip || (editGuestVipTier && editGuestVipTier !== 'REGULAR'));
      const effectiveTier = isVip ? (editGuestVipTier !== 'REGULAR' ? editGuestVipTier : 'VIP1') : 'REGULAR';
      const fullName = `${editGuestSalutation} ${editGuestFirstName.trim()} ${editGuestLastName.trim()}`.trim();

      const updatedObj = {
        id: editingGuestId,
        salutation: editGuestSalutation,
        first_name: editGuestFirstName.trim(),
        last_name: editGuestLastName.trim(),
        full_name: fullName,
        identity_type: editGuestIdType,
        identity_number: editGuestIdNumber.trim() || '-',
        phone: editGuestPhone.trim() || '-',
        email: editGuestEmail.trim() || '-',
        vip_tier: effectiveTier,
        is_vip: isVip,
        notes: editGuestNotes.trim()
      };

      try {
        if (typeof editingGuestId === 'string' && !editingGuestId.startsWith('gst-') && !editingGuestId.startsWith('g-')) {
          await api.put(`/hotel/guests/${editingGuestId}`, {
            salutation: updatedObj.salutation,
            first_name: updatedObj.first_name,
            last_name: updatedObj.last_name,
            phone: updatedObj.phone !== '-' ? updatedObj.phone : '',
            email: updatedObj.email !== '-' ? updatedObj.email : '',
            identity_type: updatedObj.identity_type,
            identity_number: updatedObj.identity_number !== '-' ? updatedObj.identity_number : '',
            vip_tier: updatedObj.vip_tier,
            is_vip: updatedObj.is_vip,
            notes: updatedObj.notes
          });
        }
      } catch (apiErr) {
        console.warn('API PUT /hotel/guests unpersisted, saved to local state', apiErr);
      }

      setGuestDatabaseList(prev => prev.map(item => item.id === editingGuestId ? { ...item, ...updatedObj } : item));

      // If currently selected in reservation form, sync form state
      if (selectedGuestId === editingGuestId) {
        setGuestSalutation(updatedObj.salutation);
        setGuestFirstName(updatedObj.first_name);
        setGuestLastName(updatedObj.last_name);
        setGuestPhone(updatedObj.phone !== '-' ? updatedObj.phone : '');
        setGuestEmail(updatedObj.email !== '-' ? updatedObj.email : '');
        setGuestIdType(updatedObj.identity_type);
        setGuestIdNumber(updatedObj.identity_number !== '-' ? updatedObj.identity_number : '');
        setGuestVipTier(updatedObj.vip_tier);
        setIsSpecialGuest(updatedObj.is_vip);
      }

      setIsEditGuestModalOpen(false);
      notify(`Profil tamu ${fullName} berhasil diperbarui!`);
    } catch (err: any) {
      notify(err.message || 'Gagal memperbarui profil tamu', false);
    } finally {
      setSavingEditGuest(false);
    }
  };

  const handlePromptDeleteGuest = (g: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setGuestToDelete(g);
  };

  const handleConfirmDeleteGuest = async () => {
    if (!guestToDelete) return;
    setDeletingGuest(true);
    try {
      const delId = guestToDelete.id;
      try {
        if (typeof delId === 'string' && !delId.startsWith('gst-') && !delId.startsWith('g-')) {
          await api.delete(`/hotel/guests/${delId}`);
        }
      } catch (apiErr) {
        console.warn('API DELETE /hotel/guests unpersisted, deleted from local state', apiErr);
      }

      setGuestDatabaseList(prev => prev.filter(g => g.id !== delId));
      if (selectedGuestId === delId) {
        setSelectedGuestId(null);
        notify(`Tamu ${guestToDelete.full_name || ''} dihapus. Formulir beralih ke Tamu Baru.`);
      } else {
        notify(`Data tamu ${guestToDelete.full_name || ''} berhasil dihapus.`);
      }
      setGuestToDelete(null);
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus tamu', false);
    } finally {
      setDeletingGuest(false);
    }
  };

  const handleOpenMergeConfirm = () => {
    if (selectedMergeGuestIds.length < 2) {
      notify('Pilih minimal 2 data tamu yang ingin digabungkan', false);
      return;
    }
    const candidates = guestDatabaseList.filter(g => selectedMergeGuestIds.includes(g.id));
    const sorted = [...candidates].sort((a, b) => {
      const scoreB = (b.lifetime_nights || 0) * 1000000 + (b.lifetime_revenue || 0);
      const scoreA = (a.lifetime_nights || 0) * 1000000 + (a.lifetime_revenue || 0);
      return scoreB - scoreA;
    });
    setPrimaryMergeGuestId(sorted[0]?.id || selectedMergeGuestIds[0]);
    setIsMergeConfirmOpen(true);
  };

  const handleExecuteMergeGuests = async () => {
    if (!primaryMergeGuestId || selectedMergeGuestIds.length < 2) {
      notify('Pilih profil tamu utama terlebih dahulu', false);
      return;
    }
    const duplicateIds = selectedMergeGuestIds.filter(id => id !== primaryMergeGuestId);
    if (duplicateIds.length === 0) return;

    setIsMergingGuests(true);
    try {
      for (const dupId of duplicateIds) {
        try {
          await api.post('/hotel/guests/merge', {
            primary_guest_id: primaryMergeGuestId,
            duplicate_guest_id: dupId
          });
        } catch (apiErr) {
          console.warn('API /hotel/guests/merge error or unpersisted:', apiErr);
        }
      }

      // Sync local state
      setGuestDatabaseList(prev => prev.filter(g => !duplicateIds.includes(g.id)));

      // If currently selected guest was one of the merged duplicate guests, re-point to primary
      if (duplicateIds.includes(selectedGuestId as string)) {
        const primaryG = guestDatabaseList.find(g => g.id === primaryMergeGuestId);
        if (primaryG) {
          handleSelectGuestFromDb(primaryG);
        } else {
          setSelectedGuestId(primaryMergeGuestId);
        }
      }

      // Reload fresh database from server
      await loadGuestDatabase();

      notify(`Berhasil menggabungkan ${duplicateIds.length} data tamu duplikat ke profil utama!`);
      setIsMergeConfirmOpen(false);
      setIsMergeMode(false);
      setSelectedMergeGuestIds([]);
      setPrimaryMergeGuestId(null);
    } catch (err: any) {
      notify(err.message || 'Gagal menggabungkan data tamu', false);
    } finally {
      setIsMergingGuests(false);
    }
  };

  const filteredGuestsFromDb = useMemo(() => {
    const rawTerms = guestSearchKeyword.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return guestDatabaseList.filter((g) => {
      const gFull = (g.full_name || '').toLowerCase();
      const gFirst = (g.first_name || '').toLowerCase();
      const gLast = (g.last_name || '').toLowerCase();
      const gPhone = (g.phone || '').toLowerCase().replace(/\D/g, '');
      const gEmail = (g.email || '').toLowerCase();
      const gId = (g.identity_number || '').toLowerCase();

      const matchTerms = rawTerms.length === 0 || rawTerms.every(term => {
        const cleanTerm = term.replace(/\D/g, '');
        return (
          gFull.includes(term) ||
          gFirst.includes(term) ||
          gLast.includes(term) ||
          gEmail.includes(term) ||
          gId.includes(term) ||
          (cleanTerm.length >= 2 && gPhone.includes(cleanTerm))
        );
      });

      const matchVip = guestVipFilter === 'all' || g.vip_tier === guestVipFilter;
      return matchTerms && matchVip;
    });
  }, [guestDatabaseList, guestSearchKeyword, guestVipFilter]);

  const totalGuestPages = Math.max(1, Math.ceil(filteredGuestsFromDb.length / guestPageSize));

  const paginatedGuests = useMemo(() => {
    const safePage = Math.min(Math.max(1, guestPage), totalGuestPages);
    const start = (safePage - 1) * guestPageSize;
    return filteredGuestsFromDb.slice(start, start + guestPageSize);
  }, [filteredGuestsFromDb, guestPage, guestPageSize, totalGuestPages]);

  useEffect(() => {
    setGuestPage(1);
  }, [guestSearchKeyword, guestVipFilter, guestPageSize]);

  // Settlement Option (Col 1)
  const [settlementCategory, setSettlementCategory] = useState<'CASH' | 'CREDIT' | 'PARTIAL'>('CASH');
  const [selectedSettlementTypeId, setSelectedSettlementTypeId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [billTo, setBillTo] = useState('Guest Personal');
  const [folioNo, setFolioNo] = useState('');
  const [folioTransferTarget, setFolioTransferTarget] = useState<{
    roomId: string;
    roomNumber: string;
    folioNumber: string;
    guestName: string;
    roomType?: string;
  } | null>(null);
  const [showFolioSearchModal, setShowFolioSearchModal] = useState(false);
  const [folioSearchKeyword, setFolioSearchKeyword] = useState('');
  const [highlightedTargetRoom, setHighlightedTargetRoom] = useState<{
    roomId: string;
    roomNumber: string;
    folioNumber: string;
    guestName: string;
    roomType?: string;
  } | null>(null);

  // Billing & Calculation (Col 3)
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [flatDiscount, setFlatDiscount] = useState<number>(0);
  const [roomDiscount, setRoomDiscount] = useState<number>(0);
  const [extraCharges, setExtraCharges] = useState<number>(0);
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [roundOff, setRoundOff] = useState<number>(0);
  const [roundOffStr, setRoundOffStr] = useState<string>('0.00');

  // Flags (Col 2)
  const [flagGenerateBill, setFlagGenerateBill] = useState(true);
  const [flagShowRateOnReg, setFlagShowRateOnReg] = useState(true);
  const [flagStopRoomMove, setFlagStopRoomMove] = useState(false);

  // 1. Tabbed Communication & Remarks (Col 1)
  const [activeRemarkTab, setActiveRemarkTab] = useState<'guest' | 'res' | 'in' | 'out' | 'cancel' | 'hk'>('guest');
  const [remarks, setRemarks] = useState({
    guest: '',
    res: '',
    in: '',
    out: '',
    cancel: '',
    hk: ''
  });
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [modalTemplateTab, setModalTemplateTab] = useState<'guest' | 'res' | 'in' | 'out' | 'cancel' | 'hk'>('guest');
  const [customTemplates, setCustomTemplates] = useState<Record<string, RemarkTemplateItem[]>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('anvieo_hotel_remark_templates');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      } catch (e) {
        console.error('Failed to load remark templates from localStorage', e);
      }
    }
    return DEFAULT_REMARK_TEMPLATES;
  });
  const [templateFormMode, setTemplateFormMode] = useState<'none' | 'add' | 'edit'>('none');
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [templateLabelInput, setTemplateLabelInput] = useState('');
  const [templateTextInput, setTemplateTextInput] = useState('');

  const saveCustomTemplatesToStorage = (updated: Record<string, RemarkTemplateItem[]>) => {
    setCustomTemplates(updated);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('anvieo_hotel_remark_templates', JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to save remark templates', e);
      }
    }
  };

  const handleOpenTemplateModal = () => {
    setModalTemplateTab(activeRemarkTab);
    setTemplateFormMode('none');
    setEditingTemplateId(null);
    setTemplateLabelInput('');
    setTemplateTextInput('');
    setShowTemplateModal(true);
  };

  const handleStartAddTemplate = () => {
    setTemplateFormMode('add');
    setEditingTemplateId(null);
    setTemplateLabelInput('');
    setTemplateTextInput('');
  };

  const handleStartEditTemplate = (tpl: RemarkTemplateItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setTemplateFormMode('edit');
    setEditingTemplateId(tpl.id);
    setTemplateLabelInput(tpl.label);
    setTemplateTextInput(tpl.text);
  };

  const handleCancelTemplateForm = () => {
    setTemplateFormMode('none');
    setEditingTemplateId(null);
    setTemplateLabelInput('');
    setTemplateTextInput('');
  };

  const handleSaveTemplateForm = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!templateLabelInput.trim()) {
      notify('Judul template tidak boleh kosong!', false);
      return;
    }
    if (!templateTextInput.trim()) {
      notify('Isi catatan template tidak boleh kosong!', false);
      return;
    }

    const currentList = customTemplates[modalTemplateTab] || [];

    if (templateFormMode === 'add') {
      const newItem: RemarkTemplateItem = {
        id: `tpl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        label: templateLabelInput.trim(),
        text: templateTextInput.trim()
      };
      const updated = {
        ...customTemplates,
        [modalTemplateTab]: [newItem, ...currentList]
      };
      saveCustomTemplatesToStorage(updated);
      notify(`Template "${newItem.label}" berhasil ditambahkan!`, true);
    } else if (templateFormMode === 'edit' && editingTemplateId) {
      const updatedList = currentList.map(item => {
        if (item.id === editingTemplateId) {
          return {
            ...item,
            label: templateLabelInput.trim(),
            text: templateTextInput.trim()
          };
        }
        return item;
      });
      const updated = {
        ...customTemplates,
        [modalTemplateTab]: updatedList
      };
      saveCustomTemplatesToStorage(updated);
      notify(`Template "${templateLabelInput.trim()}" berhasil diperbarui!`, true);
    }

    handleCancelTemplateForm();
  };

  const handleDeleteTemplate = (id: string, label: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof window !== 'undefined' && !window.confirm(`Hapus template "${label}"?`)) {
      return;
    }
    const currentList = customTemplates[modalTemplateTab] || [];
    const updatedList = currentList.filter(item => item.id !== id);
    const updated = {
      ...customTemplates,
      [modalTemplateTab]: updatedList
    };
    saveCustomTemplatesToStorage(updated);
    if (editingTemplateId === id) {
      handleCancelTemplateForm();
    }
    notify(`Template "${label}" berhasil dihapus!`, true);
  };

  const handleResetDefaultTemplates = () => {
    if (typeof window !== 'undefined' && !window.confirm('Kembalikan semua template ke template standar sistem? Template kustom Anda akan direset.')) {
      return;
    }
    saveCustomTemplatesToStorage(DEFAULT_REMARK_TEMPLATES);
    handleCancelTemplateForm();
    notify('Daftar template berhasil dikembalikan ke standar!', true);
  };

  const handleApplyTemplate = (tpl: RemarkTemplateItem) => {
    setRemarks({ ...remarks, [activeRemarkTab]: tpl.text });
    setShowTemplateModal(false);
    notify(`Template "${tpl.label}" diterapkan ke tab ${activeRemarkTab.toUpperCase()}!`, true);
  };

  // 2. Release & Extension Rules (Col 1)
  const [releaseEnabled, setReleaseEnabled] = useState(false);
  const [releaseDate, setReleaseDate] = useState(todayStr);
  const [releaseAmount, setReleaseAmount] = useState<number>(0);
  const [minPaymentExtend, setMinPaymentExtend] = useState<number>(0);

  // 3. Stay Information Guard & Auth (Col 2)
  const [isStayInfoLocked, setIsStayInfoLocked] = useState(true);
  const [showStayInfoAuthModal, setShowStayInfoAuthModal] = useState(false);
  const [authPin, setAuthPin] = useState('');

  // 3b. Stay Information Room Type & Room No Selection
  const [stayRoomTypeFilter, setStayRoomTypeFilter] = useState<string>('all');
  const isReservationInHouse = Boolean(initialReservation && initialReservation.status === 'in_house');
  const isStayRoomSelectionDisabled = Boolean(readOnly || isStayInfoLocked || isReservationInHouse || flagStopRoomMove);

  const stayRoomTypes = useMemo(() => {
    const typesSet = new Set<string>();
    roomTypes.forEach(rt => {
      if (rt.name) typesSet.add(rt.name);
    });
    const sourceRooms = (timelineRooms && timelineRooms.length > 0) ? timelineRooms : allRooms;
    sourceRooms.forEach(r => {
      if (r.room_type_name) typesSet.add(r.room_type_name);
    });
    return Array.from(typesSet);
  }, [roomTypes, timelineRooms, allRooms]);

  const availableRoomsForStay = useMemo(() => {
    const sourceRooms = (timelineRooms && timelineRooms.length > 0) ? timelineRooms : allRooms;
    return sourceRooms
      .filter(r => {
        // 1. Filter by room type if not 'all'
        if (stayRoomTypeFilter && stayRoomTypeFilter !== 'all') {
          const matchesType = r.room_type_name === stayRoomTypeFilter || r.room_type_id === stayRoomTypeFilter;
          if (!matchesType) return false;
        }

        // 2. Filter by date availability [checkInDate, checkOutDate)
        const stat = getRoomPeriodStatus(r, checkInDate, checkOutDate);

        // Check if this room is already assigned to this reservation
        const isCurrentAssignedRoom = Boolean(
          (initialReservation && (r.id === initialReservation.room_id || r.room_number === initialReservation.room_number)) ||
          (selectedRoomId && r.id === selectedRoomId) ||
          (selectedRoom && r.room_number === selectedRoom.room_number)
        );

        // Only rooms that are available in [checkInDate, checkOutDate) are displayed in the combo.
        // Occupied or reserved rooms for these dates are excluded, unless it is already this reservation's assigned room.
        return stat.isAvailable || (isCurrentAssignedRoom && stat.status !== 'occupied');
      })
      .sort((a, b) => a.room_number.localeCompare(b.room_number, undefined, { numeric: true }));
  }, [timelineRooms, allRooms, stayRoomTypeFilter, checkInDate, checkOutDate, initialReservation, selectedRoomId, selectedRoom, getRoomPeriodStatus]);

  const handleStayRoomTypeChange = (newType: string) => {
    if (isStayRoomSelectionDisabled) return;
    setStayRoomTypeFilter(newType);

    if (newType !== 'all') {
      const sourceRooms = (timelineRooms && timelineRooms.length > 0) ? timelineRooms : allRooms;
      const currentMatches = selectedRoom && (selectedRoom.room_type_name === newType || selectedRoom.room_type_id === newType);
      if (!currentMatches) {
        const firstAvail = sourceRooms.find(r => {
          const matches = r.room_type_name === newType || r.room_type_id === newType;
          if (!matches) return false;
          return getRoomPeriodStatus(r, checkInDate, checkOutDate).isAvailable;
        });
        if (firstAvail) {
          setSelectedRoomId(firstAvail.id);
          setSelectedRoom(firstAvail);
          if (!isCompRate && firstAvail.base_rate) {
            setNightlyRate(firstAvail.base_rate);
          }
        }
      }
    }
  };

  const handleStayRoomChange = (roomId: string) => {
    if (isStayRoomSelectionDisabled) return;
    const sourceRooms = (timelineRooms && timelineRooms.length > 0) ? timelineRooms : allRooms;
    const found = sourceRooms.find(r => r.id === roomId || r.room_number === roomId);
    if (!found) return;

    setSelectedRoomId(found.id);
    setSelectedRoom(found);
    if (found.room_type_name) {
      setStayRoomTypeFilter(found.room_type_name);
    }
    if (!isCompRate && found.base_rate) {
      setNightlyRate(found.base_rate);
    }
  };

  // 4. Season Auto-Detection (Col 2)
  const detectedSeason = useMemo(() => {
    if (!checkInDate) return '--N/A--';
    const m = new Date(checkInDate).getMonth() + 1;
    if (m === 6 || m === 7 || m === 12) return 'High Season (Holiday/Year-End)';
    if (m === 1) return 'Peak Season (New Year)';
    return '--N/A--';
  }, [checkInDate]);

  // 5. Next Reservation Alert (Header Bar) - Dynamically calculated
  const [nextReservation, setNextReservation] = useState<{
    reservation_no: string;
    guest_name: string;
    check_in_date: string;
    check_out_date: string;
    status: string;
    room_number?: string;
  } | null>(null);
  const [showNextResModal, setShowNextResModal] = useState(false);

  // Dynamically compute next reservation for the selected room after checkOutDate from timelineReservations
  useEffect(() => {
    if (!selectedRoom || !timelineReservations || timelineReservations.length === 0) {
      setNextReservation(null);
      return;
    }
    const currentOut = checkOutDate || tomorrowStr;
    const next = timelineReservations
      .filter((r: any) => {
        if (r.status === 'cancelled') return false;
        if (r.room_number !== selectedRoom.room_number && r.room_id !== selectedRoom.id) return false;
        if (initialReservation && (r.id === initialReservation.id || r.reservation_no === initialReservation.reservation_no)) return false;
        const rIn = (r.check_in_date || '').slice(0, 10);
        return rIn >= currentOut;
      })
      .sort((a: any, b: any) => (a.check_in_date || '').localeCompare(b.check_in_date || ''))[0];

    if (next) {
      setNextReservation({
        reservation_no: next.reservation_no || next.id || '',
        guest_name: next.guest_name || 'Upcoming Guest',
        check_in_date: (next.check_in_date || '').slice(0, 10),
        check_out_date: (next.check_out_date || '').slice(0, 10),
        status: (next.status || 'CONFIRMED').toUpperCase(),
        room_number: next.room_number || selectedRoom.room_number
      });
    } else {
      setNextReservation(null);
    }
  }, [selectedRoom, checkOutDate, timelineReservations, initialReservation, tomorrowStr]);

  // Candidates for Folio Transfer (In-House Rooms & Active Folios)
  const inHouseFolioCandidates = useMemo(() => {
    const currentRoomNum = selectedRoom?.room_number || initialRoomNumber || '';
    const list: Array<{
      roomId: string;
      roomNumber: string;
      folioNumber: string;
      guestName: string;
      roomType?: string;
    }> = [];

    // 1. From timelineReservations
    if (Array.isArray(timelineReservations)) {
      timelineReservations.forEach((res: any) => {
        if (res.room_number !== currentRoomNum && (res.status === 'in_house' || res.status === 'confirmed')) {
          list.push({
            roomId: String(res.room_id || res.id),
            roomNumber: res.room_number,
            folioNumber: res.folio_number || `FOL-${res.room_number || res.id}-09`,
            guestName: res.guest_name || 'In-House Guest',
            roomType: res.room_type || res.room_type_name
          });
        }
      });
    }

    // 2. From allRooms / timelineRooms
    const baseRooms = (timelineRooms && timelineRooms.length > 0) ? timelineRooms : allRooms;
    baseRooms.forEach((r: any) => {
      if (r.room_number !== currentRoomNum && !list.some(item => item.roomNumber === r.room_number)) {
        list.push({
          roomId: String(r.id),
          roomNumber: r.room_number,
          folioNumber: `FOL-${r.room_number}-001`,
          guestName: `Tamu Kamar ${r.room_number}`,
          roomType: r.room_type_name
        });
      }
    });

    if (!folioSearchKeyword.trim()) return list.slice(0, 30);
    const kw = folioSearchKeyword.toLowerCase();
    return list.filter(
      item =>
        item.roomNumber.toLowerCase().includes(kw) ||
        item.guestName.toLowerCase().includes(kw) ||
        item.folioNumber.toLowerCase().includes(kw)
    );
  }, [timelineReservations, timelineRooms, allRooms, selectedRoom, initialRoomNumber, folioSearchKeyword]);

  // 6. Documentation Information (Col 3)
  const [docFolioNo, setDocFolioNo] = useState('');
  const [docRegistrationNo, setDocRegistrationNo] = useState('');
  const [docVoucherNo, setDocVoucherNo] = useState('');
  const [docCancellationNo, setDocCancellationNo] = useState('');

  // 7. Extended Guest Profile Modal
  const [showExtendedProfileModal, setShowExtendedProfileModal] = useState(false);
  const [extendedProfile, setExtendedProfile] = useState({
    birthPlace: '',
    birthDate: '',
    gender: '',
    nationality: '',
    address: '',
    city: '',
    country: '',
    postalCode: '',
    company: '',
    jobTitle: ''
  });

  // 8. Guest Image Management (Webcam / Upload / Scan)
  const [showImageModal, setShowImageModal] = useState(false);
  const [guestPhoto, setGuestPhoto] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [fitImageToFrame, setFitImageToFrame] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const cardFileInputRef = useRef<HTMLInputElement | null>(null);
  const [isBridgeInstalled, setIsBridgeInstalled] = useState<boolean>(false);

  // Otomatis cek keberadaan Anvieo Bridge Browser Extension
  useEffect(() => {
    const checkBridge = () => {
      if (typeof window !== 'undefined' && (window as any).AnvieoBridge?.isAvailable?.()) {
        setIsBridgeInstalled(true);
      }
    };
    checkBridge();
    window.addEventListener('anvieo-bridge-ready', checkBridge);
    const timer = setTimeout(checkBridge, 600);
    return () => {
      window.removeEventListener('anvieo-bridge-ready', checkBridge);
      clearTimeout(timer);
    };
  }, []);

  const startCamera = async () => {
    try {
      setIsCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.warn('Webcam not available or denied:', err);
      notify('Kamera tidak dapat diakses atau diblokir browser. Anda dapat menggunakan tombol Browse/Upload.', false);
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setGuestPhoto(dataUrl);
      stopCamera();
      notify('Foto tamu berhasil diambil dari kamera!');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setGuestPhoto(reader.result as string);
      notify('Foto profil tamu berhasil dimuat!');
    };
    reader.readAsDataURL(file);
  };

  const handleSimulateScan = () => {
    setShowImageModal(false);
    triggerScanCard();
  };

  // 9. Electronic Sign Pad
  const [showSignPadModal, setShowSignPadModal] = useState(false);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const initCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    isDrawingRef.current = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
  };

  const clearSignatureCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSignatureData(null);
  };

  const saveSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    setSignatureData(dataUrl);
    setShowSignPadModal(false);
    notify('Tanda tangan digital berhasil disimpan!');
  };

  // 10. Operational 4 Action Icons & Modals
  const [guestMessages, setGuestMessages] = useState<Array<{
    id: string;
    sender: string;
    text: string;
    time: string;
    unread: boolean;
  }>>([]);
  const [showGuestMessageModal, setShowGuestMessageModal] = useState(false);
  const [newMessageText, setNewMessageText] = useState('');

  const [followUpList, setFollowUpList] = useState<Array<{
    id: string;
    type: string;
    note: string;
    event: string;
    user: string;
    showToAll: boolean;
    status: 'PENDING' | 'DONE' | 'VOID';
    time: string;
    date?: string;
  }>>([]);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [followUpTypes, setFollowUpTypes] = useState<FollowUpTypeItem[]>(DEFAULT_FOLLOW_UP_TYPES);
  const [followUpEvents, setFollowUpEvents] = useState<FollowUpEventItem[]>(DEFAULT_FOLLOW_UP_EVENTS);
  const [followUpDeletionLogs, setFollowUpDeletionLogs] = useState<FollowUpDeletionLogItem[]>([]);
  const [followUpModalTab, setFollowUpModalTab] = useState<'list' | 'logs'>('list');

  // Modal State untuk Tambah / Edit Type
  const [isTypeModalOpen, setIsTypeModalOpen] = useState(false);
  const [typeModalMode, setTypeModalMode] = useState<'add' | 'edit'>('add');
  const [typeInputLabel, setTypeInputLabel] = useState('');
  const [typeInputIcon, setTypeInputIcon] = useState('📌');
  const [typeEditingId, setTypeEditingId] = useState<string | null>(null);

  // Modal State untuk Tambah / Edit Event
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [eventModalMode, setEventModalMode] = useState<'add' | 'edit'>('add');
  const [eventInputLabel, setEventInputLabel] = useState('');
  const [eventEditingId, setEventEditingId] = useState<string | null>(null);

  // Modal State untuk Edit Follow Up Item
  const [editingFollowUpItem, setEditingFollowUpItem] = useState<{
    id: string;
    type: string;
    event: string;
    date: string;
    time: string;
    note: string;
    user: string;
    showToAll: boolean;
    status: 'PENDING' | 'DONE' | 'VOID';
  } | null>(null);

  // Modal State Konfirmasi Hapus Universal (Wajib Nama User & Alasan)
  const [deletionTarget, setDeletionTarget] = useState<{
    category: 'TYPE' | 'EVENT' | 'FOLLOW_UP_ITEM';
    categoryLabel: string;
    id: string;
    name: string;
    details?: string;
  } | null>(null);
  const [deletionUserName, setDeletionUserName] = useState('Duty Receptionist');
  const [deletionReason, setDeletionReason] = useState('');
  const [deletionReasonError, setDeletionReasonError] = useState('');

  const [newFollowUp, setNewFollowUp] = useState({
    type: 'Wake-Up Call',
    note: '',
    event: 'Check In',
    user: 'Duty Receptionist',
    showToAll: true,
    date: todayStr,
    time: '04:00'
  });

  const [isGroupBooking, setIsGroupBooking] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupData, setGroupData] = useState({
    groupCode: 'GRP-BALI-2026',
    groupName: 'Rombongan Pertamina EP Cepu',
    totalRooms: 8,
    masterFolio: 'FOL-GRP-0089',
    contactPerson: 'Bpk. Hendra Gunawan (0811223344)'
  });

  // Detection for Hari H Wake-Up Call / Reminder (e.g. Bangunkan jam 4 pagi atau reminder hari H)
  const todayWakeUpAlert = useMemo(() => {
    const pendings = followUpList.filter(f => f.status === 'PENDING');
    if (pendings.length === 0) return null;

    // 1. By explicit date matching today
    const onToday = pendings.find(f => f.date === todayStr);
    if (onToday) return onToday;

    // 2. By Wake-Up Call or note mentioning wake up / subuh / jam 4 / reminder
    const wakeUp = pendings.find(f => {
      const isWake = f.type === 'Wake-Up Call' || /bangun|wake.?up|subuh|diingatkan|reminder|04:00|jam 4/i.test(`${f.note} ${f.time}`);
      return isWake && (!f.date || f.date === todayStr);
    });
    if (wakeUp) return wakeUp;

    // 3. Fallback: if time has 'hari ini' or no date
    const fallbackToday = pendings.find(f => !f.date || /hari ini|today/i.test(f.time || ''));
    return fallbackToday || pendings[0];
  }, [followUpList, todayStr]);

  const hasHariHWakeUp = Boolean(todayWakeUpAlert);

  // 11. Footer Action Toolbar: Print & More Dropdown Menus
  const [showPrintMenu, setShowPrintMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  // Sub-Modals for Print & More Operations
  const [printDocType, setPrintDocType] = useState<{ title: string; subtitle: string; content: string } | null>(null);

  // Folio 95% Slider Drawer Print Preview
  const [folioDrawerOpen, setFolioDrawerOpen] = useState(false);
  const [folioDrawerMode, setFolioDrawerMode] = useState<FolioPrintMode>('folio_summary');

  // Registration Card 95% Slider Drawer Print Preview
  const [showReservationPrintDrawer, setShowReservationPrintDrawer] = useState(false);
  const [reservationPrintData, setReservationPrintData] = useState<ReservationPrintData | null>(null);

  // Foreign Currency Modal
  const [showForeignCurrencyModal, setShowForeignCurrencyModal] = useState(false);

  // Key Card Encoder Modal
  const [showKeyCardModal, setShowKeyCardModal] = useState(false);
  const [keyCardStatus, setKeyCardStatus] = useState<'IDLE' | 'ENCODING' | 'SUCCESS'>('IDLE');

  // Change Stay Modal
  const [showChangeStayModal, setShowChangeStayModal] = useState(false);
  const [newChangeStayDeparture, setNewChangeStayDeparture] = useState(checkOutDate);
  const [newChangeStayDays, setNewChangeStayDays] = useState(nights);

  // Change Room Modal (Pindah Kamar Kosong)
  const [showChangeRoomModal, setShowChangeRoomModal] = useState(false);
  const [overrideRateChangeRoom, setOverrideRateChangeRoom] = useState(false);
  const [targetChangeRoomId, setTargetChangeRoomId] = useState('');

  // Exchange Room Modal (Tukar Kamar Terisi)
  const [showExchangeRoomModal, setShowExchangeRoomModal] = useState(false);
  const [overrideRateExchangeRoom, setOverrideRateExchangeRoom] = useState(false);
  const [targetExchangeRoomId, setTargetExchangeRoomId] = useState('');

  // Add Settlement Modal (Quick payment)
  const [showAddSettlementModal, setShowAddSettlementModal] = useState(false);
  const [quickSettlementAmount, setQuickSettlementAmount] = useState<number>(500000);
  const [quickSettlementType, setQuickSettlementType] = useState('Cash');
  const [quickSettlementRef, setQuickSettlementRef] = useState('');

  // Add Extra Charge Modal
  const [showAddExtraChargeModal, setShowAddExtraChargeModal] = useState(false);
  const [extraChargeItem, setExtraChargeItem] = useState('Extra Bed');
  const [extraChargePrice, setExtraChargePrice] = useState<number>(200000);
  const [extraChargeQty, setExtraChargeQty] = useState<number>(1);

  // Add Allowance Modal
  const [showAddAllowanceModal, setShowAddAllowanceModal] = useState(false);
  const [allowanceAmount, setAllowanceAmount] = useState<number>(50000);
  const [allowanceReason, setAllowanceReason] = useState('Kompensasi AC kurang dingin');

  // Automatic Folio Routing Modal
  const [showFolioRoutingModal, setShowFolioRoutingModal] = useState(false);
  const [routingTargetFolio, setRoutingTargetFolio] = useState('Master Folio (Corporate)');
  const [routeRoomRent, setRouteRoomRent] = useState(true);
  const [routeExtraCharges, setRouteExtraCharges] = useState(false);

  // Wake Up Call Modal
  const [showWakeUpCallModal, setShowWakeUpCallModal] = useState(false);
  const [wakeUpTitle, setWakeUpTitle] = useState('Morning Call');
  const [wakeUpDateTime, setWakeUpDateTime] = useState('2026-09-20T06:00');
  const [wakeUpRoom, setWakeUpRoom] = useState(selectedRoom?.room_number || '101');

  // Undo Check-Out Modal (dulu "Terkunci" — sekarang sudah punya endpoint)
  const [undoCheckOutModalOpen, setUndoCheckOutModalOpen] = useState(false);
  const [undoCheckOutReason, setUndoCheckOutReason] = useState('');

  // Audit Trail Modal
  const [showAuditTrailModal, setShowAuditTrailModal] = useState(false);
  const [auditTrailLoading, setAuditTrailLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState<Array<{
    id: string;
    timestamp: string;
    user: string;
    action: string;
    details: string;
  }>>([
    {
      id: 'log-1',
      timestamp: '2026-09-19 14:05:12',
      user: 'FrontDesk Clerk (User #1)',
      action: 'INIT_WALK_IN',
      details: 'Memulai formulir walk-in untuk Kamar 101'
    },
    {
      id: 'log-2',
      timestamp: '2026-09-19 14:08:44',
      user: 'FrontDesk Clerk (User #1)',
      action: 'UPDATE_RATE_TYPE',
      details: 'Memilih Daily Normal Rate (Rp 650.000 / night)'
    },
    {
      id: 'log-3',
      timestamp: '2026-09-19 14:12:01',
      user: 'Duty Receptionist',
      action: 'ATTACH_DOCUMENTATION',
      details: 'Menautkan Folio #FOL-2026-0042 dan Reg #REG-2026-0819'
    }
  ]);

  // Nama petugas untuk kolom performed_by / staff_name di server dan log
  const getCurrentUserLabel = (): string => {
    const u: any = (window as any).__ANVIEO_USER__;
    return (
      u?.full_name ||
      u?.name ||
      u?.email ||
      currentUserStaff?.name ||
      currentUserStaff?.email ||
      'Duty Receptionist'
    );
  };

  const addAuditLog = (action: string, details: string) => {
    const now = new Date();
    const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    setAuditLogs(prev => [
      {
        id: `log-${Date.now()}`,
        timestamp: ts,
        user: getCurrentUserLabel(),
        action,
        details
      },
      ...prev
    ]);
  };

  // ═══════════════════════════════════════════════════════════════════
  // PENGIRIMAN KE BACKEND — menu "More" di footer (28 Sep 2026)
  //
  // Seluruh aksi di bawah sebelumnya hanya mengubah state React sehingga
  // hilang saat halaman di-refresh. Sekarang:
  //   1. menulis ke endpoint yang sesuai
  //   2. endpoint tersebut otomatis mencatat ke hotel_stay_audit_logs
  //   3. state lokal diperbarui HANYA setelah server mengonfirmasi
  //
  // Jadi addAuditLog() di atas cukup untuk tampilan langsung; jejak
  // permanannya dibuat oleh server, bukan oleh browser.
  // ═══════════════════════════════════════════════════════════════════

  // Cari folio_id milik stay ini. Tanpa ini, settlement / extra charge /
  // allowance tidak bisa diposting karena UI hanya tahu nomor folio.
  const [serverFolio, setServerFolio] = useState<{ id: string; folio_no: string; status: string } | null>(null);
  const [opBusy, setOpBusy] = useState<string>('');
  const [auditLogsFromServer, setAuditLogsFromServer] = useState<any[]>([]);
  // Tanggal Night Audit (Tutup Hari) terakhir — dipakai untuk mengunci
  // Undo Check-Out sesuai SOP.
  const [lastNightAuditDate, setLastNightAuditDate] = useState<string | null>(null);

  /**
   * Kunci Undo Check-Out sesuai SOP (WALK_IN_PROCESS.md 3.10):
   *   - "Otomatis dinonaktifkan jika proses harian Night Audit telah dijalankan"
   *   - reservation_wizard.txt: "will turn active after check in"
   *
   * Mengembalikan { allowed, reason } agar tombol bisa greyed out dengan
   * tooltip yang jelas, bukan sekadar menolak saat diklik.
   */
  const undoCheckOutLock = useMemo(() => {
    const status = initialReservation?.status;
    const isCheckedOut = status === 'checked_out' || status === 'checked-out' || status === 'departed';

    if (!isCheckedOut) {
      return {
        allowed: false,
        reason: initialReservation
          ? `Undo Check-Out terkunci: reservasi berstatus '${status}' — belum ada check-out yang perlu dibatalkan.`
          : 'Undo Check-Out tidak tersedia untuk Walk-In tanpa reservasi.',
      };
    }

    // Sudah check-out, tapi belum tentu check-in pernah tercatat.
    // Backend memverifikasi ulang lewat checked_out_business_date.
    if (lastNightAuditDate) {
      return {
        allowed: false,
        reason:
          `Undo Check-Out dinonaktifkan: Night Audit untuk ${lastNightAuditDate} sudah dijalankan. ` +
          'Buku harian sudah tertutup — lakukan koreksi lewat adjustment periode berikutnya.',
      };
    }

    return { allowed: true, reason: '' };
  }, [initialReservation?.status, lastNightAuditDate]);

  const activeReservationId: string | null = initialReservation?.id || null;

  const resolveFolio = useCallback(async (): Promise<{ id: string; folio_no: string; status: string } | null> => {
    if (serverFolio) return serverFolio;
    if (!activeReservationId) return null;
    try {
      const res: any = await api.get(`/hotel/folios?reservation_id=${activeReservationId}`);
      const list: any[] = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
      const open = list.find((f) => f.status === 'open') || list[0];
      if (open) {
        const mapped = { id: String(open.id), folio_no: open.folio_no, status: open.status };
        setServerFolio(mapped);
        return mapped;
      }
    } catch (e) {
      console.warn('Gagal mencari folio untuk reservasi:', e);
    }
    return null;
  }, [serverFolio, activeReservationId]);

  useEffect(() => {
    if (isDrawerOpen && activeReservationId) {
      setServerFolio(null);
      resolveFolio();
      void fetchFollowUps();
      void fetchLastNightAudit();
    }
  }, [isDrawerOpen, activeReservationId]);

  const requireFolio = async (actionLabel: string) => {
    const folio = await resolveFolio();
    if (!folio) {
      notify(
        `Folio tidak ditemukan untuk ${actionLabel}.`,
        false,
        'Folio Tidak Ditemukan'
      );
      return null;
    }
    if (folio.status === 'closed') {
      notify(
        `Folio ${folio.folio_no} sudah ditutup. Gunakan Undo Check-Out terlebih dulu.`,
        false,
        'Folio Tertutup'
      );
      return null;
    }
    return folio;
  };

  // ── Fetch Follow-Up dari backend ──────────────────────────────────────
  //
  // SEBELUMNYA (28 Sep 2026) followUpList diisi dari `initialReservation`,
  // yaitu objek reservasi milik timeline yang TIDAK menyertakan field
  // follow_ups. Akibatnya `res.follow_ups` selalu undefined, kode jatuh ke
  // cabang `setFollowUpList([])`, dan ikon Follow-Up di Kolom Kanan tidak
  // pernah menyala sama sekali.
  // Ambil tanggal Night Audit (Tutup Hari) terakhir — untuk mengunci
  // Undo Check-Out sesuai SOP. Gagal ambil tidak mengunci: server yang
  // tetap memverifikasi.
  const fetchLastNightAudit = useCallback(async () => {
    try {
      const res: any = await api.get('/hotel/night-audit/logs');
      const list: any[] = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
      const last = list?.[0]?.audit_date ? String(list[0].audit_date).slice(0, 10) : null;
      setLastNightAuditDate(last);
    } catch (e) {
      setLastNightAuditDate(null);
    }
  }, []);

  const fetchFollowUps = useCallback(async () => {
    const targetRoomNo = initialReservation?.room_number || initialRoomNumber;
    if (!activeReservationId && !targetRoomNo) {
      setFollowUpList([]);
      return;
    }
    try {
      let list: any[] = [];
      if (activeReservationId) {
        const res: any = await api.get(
          `/hotel/follow-ups?reservation_id=${activeReservationId}&status=ALL`
        );
        list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
      }
      if (list.length === 0 && targetRoomNo) {
        const resRoom: any = await api.get(
          `/hotel/follow-ups?room_number=${targetRoomNo}&status=ALL`
        );
        list = Array.isArray(resRoom) ? resRoom : Array.isArray(resRoom?.data) ? resRoom.data : [];
      }

      if (list.length === 0) {
        setFollowUpList([]);
      } else {
        setFollowUpList(
          list.map((f) => {
            // Backend memakai status PENDING / IN_PROGRESS / RESOLVED / DISMISSED,
            // UI memakai PENDING / DONE / VOID.
            const raw = String(f.status || 'PENDING').toUpperCase();
            const uiStatus: 'PENDING' | 'DONE' | 'VOID' =
              raw === 'RESOLVED' || raw === 'DONE' ? 'DONE'
              : raw === 'DISMISSED' || raw === 'VOID' ? 'VOID'
              : 'PENDING';
            const due = f.due_date ? String(f.due_date).slice(0, 10) : todayStr;
            // Nama field di respons API (bukan nama kolom di database):
            //   type / triggers / created_by — bukan type_name / trigger_events / created_by_staff
            const shift = String(f.target_shift || '').toUpperCase();
            return {
              id: String(f.id),
              type: f.type || f.type_name || 'Follow Up',
              note: f.instruction || '',
              event: Array.isArray(f.triggers) && f.triggers.length ? f.triggers.join(', ') : 'During Stay',
              user: f.created_by || f.created_by_staff || 'Front Office',
              showToAll: !f.is_blocking,
              status: uiStatus,
              date: due,
              time: shift === 'PAGI' || shift === 'MORNING' ? 'Pagi'
                : shift === 'SORE' || shift === 'EVENING' ? 'Sore'
                : 'Malam',
            };
          })
        );

        // Sync guestMessages from list if guestMessages is empty
        const msgItems = list.filter((f) => {
          const t = String(f.type || f.type_name || '').toLowerCase();
          return t.includes('pesan') || t.includes('message') || t.includes('paket') || t.includes('titipan');
        });
        if (msgItems.length > 0) {
          setGuestMessages((prev) => {
            if (prev.length > 0) return prev;
            return msgItems.map((m) => ({
              id: String(m.id),
              sender: m.created_by || m.created_by_staff || 'Front Desk Duty',
              text: m.instruction || '',
              time: m.created_at ? new Date(m.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : 'Hari ini',
              unread: m.status !== 'RESOLVED' && m.status !== 'DONE',
            }));
          });
        }
      }
    } catch (e) {
      console.warn('Gagal memuat follow-up:', e);
      setFollowUpList([]);
    }
  }, [activeReservationId, initialReservation?.room_number, initialRoomNumber, todayStr]);

  const runOp = async (key: string, fn: () => Promise<void>) => {
    setOpBusy(key);
    try {
      await fn();
      onRefresh?.();
    } catch (err: any) {
      notify(
        err?.message?.replace(/^\d{3}[^:]*:\s*/, '') || 'Terjadi kesalahan sistem.',
        false,
        'Gagal Menyimpan'
      );
    } finally {
      setOpBusy('');
    }
  };

  const handlePrintDocument = (docKey: string) => {
    setShowPrintMenu(false);
    switch (docKey) {
      case 'master_summary':
      case 'master_details':
      case 'folio_summary':
      case 'folio_details':
        setFolioDrawerMode(docKey as FolioPrintMode);
        setFolioDrawerOpen(true);
        break;
      case 'foreign_currency':
        setShowForeignCurrencyModal(true);
        break;
      case 'reg_card': {
        setReservationPrintData({
          reservationNo: activeReservationId || docRegistrationNo || 'WALK-IN',
          voucherNo: docVoucherNo,
          guestName: `${guestLastName}, ${guestFirstName}`.trim().replace(/^,\s*/, '') || 'Guest',
          guestPhone: guestPhone || undefined,
          roomNumber: selectedRoom?.room_number || initialRoomNumber || '101',
          roomTypeName: selectedRoom?.room_type_name || 'Standard',
          checkInDate,
          checkOutDate,
          nights,
          adults,
          children,
          bookingSource: selectedMarketPlace || 'Walk-In',
          status,
          nightlyRate: flagShowRateOnReg ? nightlyRate : undefined,
          grandTotal: flagShowRateOnReg ? billingCalculations.totalRate : undefined,
          depositAmount: depositAmount || undefined,
          specialRequests: remarks?.res || undefined,
          arrivalTime: checkInTime || '14:00',
          departureTime: checkOutTime || '12:00',
          folioNo: docFolioNo || undefined,
          propertyName: 'ANVIEO HOTEL & RESORTS',
          propertyAddress: 'Kawasan Pariwisata Terpadu, Jl. Sunset Boulevard No. 88, Kuta, Bali - Indonesia',
        });
        setShowReservationPrintDrawer(true);
        break;
      }
      case 'settlement_details':
        setPrintDocType({
          title: 'SETTLEMENT & PAYMENT LOGS',
          subtitle: `Folio: ${docFolioNo} | Settlement Type: ${settlementCategory}`,
          content: `Total Deposit Recorded: Rp ${depositAmount.toLocaleString('id-ID')}\nSettlement Mode: ${settlementCategory}\nCard Info: ${cardNumber ? `****-****-****-${cardNumber.slice(-4)}` : 'N/A'}`
        });
        break;
      case 'extra_charge_details':
        setPrintDocType({
          title: 'EXTRA CHARGES ITEMIZATION',
          subtitle: `Room: ${selectedRoom?.room_number || '101'}`,
          content: extraCharges > 0 ? `Extra Charges Amount: Rp ${extraCharges.toLocaleString('id-ID')}` : 'No extra charges currently posted to this folio.'
        });
        break;
      case 'commission_form':
        setPrintDocType({
          title: 'BUSINESS SOURCE COMMISSION FORM',
          subtitle: `Market Place: ${selectedMarketPlace} | Source: Direct Walk-In`,
          content: `Commission Plan: ${commissionPlan}\nCommission Value: ${commissionValue}\nTotal Commission Payable: Rp ${((nightlyRate * commissionValue) / 100).toLocaleString('id-ID')}`
        });
        break;
      case 'key_card':
        setShowKeyCardModal(true);
        break;
      default:
        break;
    }
  };

  const handleEncodeKeyCard = () => {
    setKeyCardStatus('ENCODING');
    setTimeout(() => {
      setKeyCardStatus('SUCCESS');
      addAuditLog('ENCODE_KEY_CARD', `Membuat kunci RFID untuk Kamar ${selectedRoom?.room_number || '101'}`);
      notify(`Key card RFID untuk Kamar ${selectedRoom?.room_number || '101'} berhasil di-encode!`);
    }, 1500);
  };

  // Permission guard — konsisten dengan page.tsx & ReservationWizard
  const guardPerm = (allowed: boolean | undefined, action: string): boolean => {
    if (allowed) return true;
    notify(
      `Anda tidak memiliki hak akses untuk ${action}. Hubungi administrator untuk memperoleh izin.`,
      false,
      'Akses Ditolak'
    );
    return false;
  };

  // Terjemahkan label metode pembayaran UI -> kategori folio di backend
  const settlementCategoryFor = (label: string): string => {
    const v = (label || '').toLowerCase();
    if (v.includes('qris') || v.includes('gopay') || v.includes('ovo') || v.includes('dana')) return 'payment_qris';
    if (v.includes('card') || v.includes('visa') || v.includes('master') || v.includes('jcb')) return 'payment_card';
    if (v.includes('transfer') || v.includes('bank')) return 'payment_transfer';
    if (v.includes('voucher') || v.includes('ota')) return 'payment_voucher';
    return 'payment_cash';
  };

  // Terjemahkan nama layanan UI -> kategori extra charge di backend
  const extraChargeCategoryFor = (label: string): string => {
    const v = (label || '').toLowerCase();
    if (v.includes('laundry') || v.includes('laundri') || v.includes('cuci')) return 'laundry';
    if (v.includes('minibar') || v.includes('mini bar')) return 'minibar';
    if (v.includes('room service') || v.includes('service') || v.includes('resto') || v.includes('f&b')) return 'fb_restaurant';
    if (v.includes('bed') || v.includes('extrabed') || v.includes('extra bed')) return 'extra_bed';
    if (v.includes('transfer') || v.includes('taksi') || v.includes('taxi') || v.includes('transport')) return 'transport';
    if (v.includes('parking')) return 'parking';
    return 'other';
  };

  // ═══════════════════════════════════════════════════════════════════
  // MENU "MORE" — 10 AKSI OPERASIONAL DENGAN DUAL-MODE (WALK-IN & IN-HOUSE)
  // ═══════════════════════════════════════════════════════════════════

  // 1. Change Stay (Ubah Durasi) → PATCH /hotel/reservations/{id} atau update lokal
  const handleChangeStay = () => {
    if (!guardPerm(canUpdate, 'mengubah durasi menginap')) return;
    if (newChangeStayDays < 1) {
      notify('Jumlah hari menginap minimal 1 malam', false);
      return;
    }
    if (!activeReservationId) {
      // Walk-In Draft / Stay baru: langsung update durasi di form wizard
      setNights(newChangeStayDays);
      setRateTypeDuration(newChangeStayDays);
      setCheckOutDate(newChangeStayDeparture);
      setShowChangeStayModal(false);
      addAuditLog('CHANGE_STAY', `Masa menginap diubah: ${newChangeStayDays} malam (Departure: ${newChangeStayDeparture})`);
      notify(`Masa menginap berhasil diubah menjadi ${newChangeStayDays} malam.`);
      return;
    }
    void runOp('change_stay', async () => {
      await api.patch(`/hotel/reservations/${activeReservationId}`, {
        check_out_date: newChangeStayDeparture,
        total_nights: newChangeStayDays,
      });
      setNights(newChangeStayDays);
      setRateTypeDuration(newChangeStayDays);
      setCheckOutDate(newChangeStayDeparture);
      setShowChangeStayModal(false);
      addAuditLog('CHANGE_STAY', `Masa menginap diubah: ${newChangeStayDays} malam (Departure: ${newChangeStayDeparture})`);
      notify(`Masa menginap berhasil diubah menjadi ${newChangeStayDays} malam.`);
    });
  };

  // 2. Change Room (Pindah Kamar Kosong) → POST /hotel/rooms/{id}/move atau update alokasi
  const handleChangeRoom = () => {
    if (!guardPerm(canUpdate, 'memindahkan kamar')) return;
    if (flagStopRoomMove) {
      notify('Stop Room Move Aktif: Kamar ini telah dikunci dari pemindahan (Stop Room Move). Hapus centang Stop Room Move untuk memindahkan tamu.', false, 'Pindah Kamar Dilarang');
      return;
    }
    if (!targetChangeRoomId) {
      notify('Pilih kamar pengganti terlebih dahulu', false);
      return;
    }
    const target = allRooms.find(r => r.id === targetChangeRoomId);
    if (!target) return;
    const source = allRooms.find(r => r.id === selectedRoom?.id) || selectedRoom;
    if (!source?.id) {
      notify('Kamar asal tidak ditemukan.', false, 'Data Tidak Lengkap');
      return;
    }

    if (!activeReservationId || initialReservation?.status !== 'in_house') {
      // Walk-in draft atau reservasi sebelum in-house: langsung alokasikan kamar baru
      setSelectedRoom(target);
      setSelectedRoomId(target.id);
      if (overrideRateChangeRoom && target.base_rate) {
        setNightlyRate(target.base_rate);
      }
      if (activeReservationId) {
        void api.patch(`/hotel/reservations/${activeReservationId}`, {
          room_id: target.id,
          room_number: target.room_number,
        }).catch(err => console.warn('Gagal sinkron kamar ke reservasi:', err));
      }
      setShowChangeRoomModal(false);
      addAuditLog('CHANGE_ROOM', `Pindah alokasi kamar dari ${source.room_number || '-'} ke ${target.room_number}`);
      notify(`Kamar berhasil diubah ke ${target.room_number}!`);
      return;
    }

    // Tamu sudah in-house di hotel: eksekusi pemindahan operasional kamar di server
    void runOp('change_room', async () => {
      await api.post(`/hotel/rooms/${source.id}/move`, {
        target_room_id: target.id,
        target_room_number: target.room_number,
        reason: overrideRateChangeRoom
          ? `Pindah kamar, tarif mengikuti kamar tujuan (Rp ${target.base_rate || 0})`
          : 'Pindah kamar atas permintaan tamu',
        staff_name: getCurrentUserLabel(),
        mode: 'move',
      });
      setSelectedRoom(target);
      setSelectedRoomId(target.id);
      if (overrideRateChangeRoom && target.base_rate) setNightlyRate(target.base_rate);
      setShowChangeRoomModal(false);
      addAuditLog('CHANGE_ROOM', `Pindah kamar dari ${source.room_number} ke ${target.room_number}`);
      notify(`Kamar berhasil dipindahkan ke ${target.room_number}!`);
    });
  };

  // 3. Exchange Room (Tukar Kamar Terisi) → POST /hotel/rooms/{id}/move (mode: exchange)
  const handleExchangeRoom = () => {
    if (!guardPerm(canUpdate, 'menukar kamar')) return;
    if (flagStopRoomMove) {
      notify('Stop Room Move Aktif: Kamar ini telah dikunci dari pemindahan (Stop Room Move). Hapus centang Stop Room Move untuk menukar kamar tamu.', false, 'Tukar Kamar Dilarang');
      return;
    }
    if (!targetExchangeRoomId) {
      notify('Pilih kamar yang akan ditukar terlebih dahulu', false);
      return;
    }
    const target = allRooms.find(r => r.id === targetExchangeRoomId);
    if (!target) return;
    const source = allRooms.find(r => r.id === selectedRoom?.id) || selectedRoom;
    if (!source?.id) {
      notify('Kamar asal tidak ditemukan.', false, 'Data Tidak Lengkap');
      return;
    }
    if (target.id === source.id) {
      notify('Kamar tujuan tidak boleh sama dengan kamar asal.', false, 'Kamar Sama');
      return;
    }
    if (!activeReservationId || initialReservation?.status !== 'in_house') {
      notify('Tukar Kamar (Exchange Room) hanya berlaku untuk tamu yang sedang In-House. Gunakan Change Room (Pindah Kamar) untuk memilih kamar lain.', false, 'Hanya Untuk In-House');
      return;
    }
    if (target.front_desk_status !== 'occupied') {
      notify(`Kamar ${target.room_number} saat ini ${target.front_desk_status} (bukan Occupied). Tukar Kamar hanya bisa dilakukan dengan kamar yang sedang terisi. Gunakan Change Room bila ingin pindah ke kamar kosong.`, false, 'Bukan Kamar Terisi');
      return;
    }
    void runOp('exchange_room', async () => {
      await api.post(`/hotel/rooms/${source.id}/move`, {
        target_room_id: target.id,
        target_room_number: target.room_number,
        reason: overrideRateExchangeRoom
          ? `Tukar kamar, tarif mengikuti kamar tujuan (Rp ${target.base_rate || 0})`
          : 'Tukar kamar atas permintaan tamu',
        staff_name: getCurrentUserLabel(),
        mode: 'exchange',
      });
      setSelectedRoom(target);
      setSelectedRoomId(target.id);
      if (overrideRateExchangeRoom && target.base_rate) setNightlyRate(target.base_rate);
      setShowExchangeRoomModal(false);
      addAuditLog('EXCHANGE_ROOM', `Tukar kamar ${source.room_number} <-> ${target.room_number}`);
      notify(`Alokasi tamu berhasil ditukar dengan Kamar ${target.room_number}!`);
    });
  };

  // 4. Add Settlement (Deposit Cepat) → POST /folios/{id}/transactions atau update deposit lokal
  const handleAddSettlement = () => {
    if (!guardPerm(canUpdate, 'menambah settlement')) return;
    if (quickSettlementAmount <= 0) {
      notify('Nominal settlement harus lebih dari 0', false);
      return;
    }
    void runOp('settlement', async () => {
      const folio = await resolveFolio();
      if (folio && folio.status !== 'closed') {
        const desc = quickSettlementRef
          ? `Settlement via ${quickSettlementType} (Ref: ${quickSettlementRef})`
          : `Settlement cepat via ${quickSettlementType}`;
        await api.post(`/hotel/folios/${folio.id}/transactions`, {
          transaction_type: 'payment',
          category: settlementCategoryFor(quickSettlementType),
          description: desc,
          amount: quickSettlementAmount,
        });
        setDepositAmount(prev => prev + quickSettlementAmount);
        setShowAddSettlementModal(false);
        addAuditLog('ADD_SETTLEMENT', `Pembayaran cepat: Rp ${quickSettlementAmount.toLocaleString('id-ID')} via ${quickSettlementType}${quickSettlementRef ? ` (Ref: ${quickSettlementRef})` : ''}`);
        notify(`Pembayaran Rp ${quickSettlementAmount.toLocaleString('id-ID')} berhasil diposting ke folio ${folio.folio_no}!`);
      } else {
        // Mode Walk-in / drafting (belum ada folio di database)
        setDepositAmount(prev => prev + quickSettlementAmount);
        setShowAddSettlementModal(false);
        addAuditLog('ADD_SETTLEMENT', `Deposit tercatat: Rp ${quickSettlementAmount.toLocaleString('id-ID')} via ${quickSettlementType}${quickSettlementRef ? ` (Ref: ${quickSettlementRef})` : ''}`);
        notify(`Deposit sebesar Rp ${quickSettlementAmount.toLocaleString('id-ID')} berhasil dicatat untuk billing walk-in!`);
      }
    });
  };

  // 5. Add Extra Charge (Layanan) → POST /folios/{id}/transactions atau update lokal
  const handleAddExtraCharge = () => {
    if (!guardPerm(canUpdate, 'menambah extra charge')) return;
    const totalExtra = extraChargePrice * extraChargeQty;
    if (totalExtra <= 0) {
      notify('Nominal extra charge harus lebih dari 0', false);
      return;
    }
    void runOp('extra_charge', async () => {
      const folio = await resolveFolio();
      if (folio && folio.status !== 'closed') {
        await api.post(`/hotel/folios/${folio.id}/transactions`, {
          transaction_type: 'charge',
          category: extraChargeCategoryFor(extraChargeItem),
          description: `${extraChargeItem} x${extraChargeQty}`,
          amount: totalExtra,
        });
        setExtraCharges(prev => prev + totalExtra);
        setShowAddExtraChargeModal(false);
        addAuditLog('ADD_EXTRA_CHARGE', `Layanan tambahan: ${extraChargeItem} x${extraChargeQty} = Rp ${totalExtra.toLocaleString('id-ID')}`);
        notify(`Extra charge ${extraChargeItem} senilai Rp ${totalExtra.toLocaleString('id-ID')} ditambahkan ke folio ${folio.folio_no}!`);
      } else {
        // Mode Walk-in drafting
        setExtraCharges(prev => prev + totalExtra);
        setShowAddExtraChargeModal(false);
        addAuditLog('ADD_EXTRA_CHARGE', `Layanan tambahan: ${extraChargeItem} x${extraChargeQty} = Rp ${totalExtra.toLocaleString('id-ID')}`);
        notify(`Extra charge ${extraChargeItem} (x${extraChargeQty}) senilai Rp ${totalExtra.toLocaleString('id-ID')} ditambahkan ke tagihan walk-in!`);
      }
    });
  };

  // 6. Add Allowance (Kredit Koreksi) → POST /folios/{id}/allowances atau update diskon lokal
  const handleAddAllowance = () => {
    if (!guardPerm(canUpdate, 'menambah allowance / kredit koreksi')) return;
    if (allowanceAmount <= 0) {
      notify('Nominal allowance harus lebih dari 0', false);
      return;
    }
    void runOp('allowance', async () => {
      const folio = await resolveFolio();
      if (folio && folio.status !== 'closed') {
        await api.post(`/hotel/folios/${folio.id}/allowances`, {
          amount: allowanceAmount,
          reason: allowanceReason || 'Kredit koreksi',
          category: 'allowance',
        });
        setFlatDiscount(prev => prev + allowanceAmount);
        setShowAddAllowanceModal(false);
        addAuditLog('ADD_ALLOWANCE', `Allowance/Kredit koreksi: Rp ${allowanceAmount.toLocaleString('id-ID')} (${allowanceReason || 'Kredit koreksi'})`);
        notify(`Allowance Rp ${allowanceAmount.toLocaleString('id-ID')} berhasil diposting ke folio ${folio.folio_no}!`);
      } else {
        // Mode Walk-in drafting
        setFlatDiscount(prev => prev + allowanceAmount);
        setShowAddAllowanceModal(false);
        addAuditLog('ADD_ALLOWANCE', `Potongan diskon/allowance: Rp ${allowanceAmount.toLocaleString('id-ID')} (${allowanceReason || 'Kredit koreksi'})`);
        notify(`Potongan allowance sebesar Rp ${allowanceAmount.toLocaleString('id-ID')} berhasil diterapkan pada billing!`);
      }
    });
  };

  // 7. Automatic Folio Routing → PUT /folios/{id}/routing atau simpan preferensi lokal
  const handleSaveFolioRouting = () => {
    if (!guardPerm(canUpdate, 'mengatur automatic folio routing')) return;
    void runOp('folio_routing', async () => {
      const folio = await resolveFolio();
      if (folio && folio.status !== 'closed') {
        const targetId = folio.id;
        const chargeType = routeRoomRent && routeExtraCharges
          ? 'all'
          : routeRoomRent
          ? 'room'
          : routeExtraCharges
          ? 'extra_charge'
          : 'all';
        await api.put(`/hotel/folios/${targetId}/routing`, {
          target_folio_id: targetId,
          charge_type: chargeType,
          notes: `Routing: Room Rent=${routeRoomRent ? 'ya' : 'tidak'}, Extra Charge=${routeExtraCharges ? 'ya' : 'tidak'} (Target: ${routingTargetFolio})`,
        });
        setShowFolioRoutingModal(false);
        addAuditLog('FOLIO_ROUTING', `Routing ke ${folio.folio_no} (Target: ${routingTargetFolio}, Room Rent: ${routeRoomRent}, Extra: ${routeExtraCharges})`);
        notify(`Aturan Automatic Folio Routing berhasil diterapkan pada folio ${folio.folio_no}!`);
      } else {
        // Mode Walk-in drafting
        setShowFolioRoutingModal(false);
        addAuditLog('FOLIO_ROUTING', `Pengaturan routing walk-in disiapkan (Target: ${routingTargetFolio}, Room Rent: ${routeRoomRent ? 'Ya' : 'Tidak'}, Extra: ${routeExtraCharges ? 'Ya' : 'Tidak'})`);
        notify(`Pengaturan Automatic Folio Routing berhasil disimpan untuk registrasi ini.`);
      }
    });
  };

  // 8. Add Follow Up → POST /hotel/follow-ups atau update lokal
  const handleAddFollowUpModalSubmit = () => {
    if (!guardPerm(canUpdate, 'menambah follow up')) return;
    const note = String(newFollowUp.note || '').trim();
    if (!note) {
      notify('Instruksi follow-up tidak boleh kosong', false);
      return;
    }
    const fuGuestName = `${guestFirstName} ${guestLastName}`.trim() || initialReservation?.guest_name || 'Tamu Walk-In';
    const targetRoomNo = selectedRoom?.room_number || '101';

    if (!activeReservationId) {
      // Local state untuk walk-in draft
      const tempId = `temp-fu-${Date.now()}`;
      setFollowUpList(prev => [
        {
          id: tempId,
          type: newFollowUp.type || 'Follow Up',
          note: note,
          event: newFollowUp.event || 'Check In',
          user: getCurrentUserLabel(),
          showToAll: !!newFollowUp.showToAll,
          status: 'PENDING',
          date: newFollowUp.date || todayStr,
          time: 'Pagi',
        },
        ...prev
      ]);
      setShowFollowUpModal(false);
      setNewFollowUp(prev => ({ ...prev, note: '' }));
      addAuditLog('ADD_FOLLOW_UP', `${newFollowUp.type || 'Follow Up'}: ${note}`);
      notify('Follow up berhasil dicatat untuk stay ini!');
      return;
    }

    void runOp('follow_up', async () => {
      await api.post('/hotel/follow-ups', {
        reservation_id: activeReservationId,
        guest_name: fuGuestName,
        room_number: targetRoomNo,
        type_name: newFollowUp.type || 'Follow Up',
        instruction: note,
        priority: 'NORMAL',
        trigger_events: [newFollowUp.event === 'Check In' ? 'CHECK_IN' : 'CHECK_OUT'],
        due_date: newFollowUp.date || todayStr,
        target_shift: 'MORNING',
        is_blocking: !newFollowUp.showToAll,
        created_by_staff: getCurrentUserLabel(),
      });
      setShowFollowUpModal(false);
      setNewFollowUp((prev) => ({ ...prev, note: '' }));
      await fetchFollowUps();
      addAuditLog('ADD_FOLLOW_UP', `${newFollowUp.type || 'Follow Up'}: ${note}`);
      notify('Follow up berhasil disimpan!');
    });
  };

  // 9. Add Wakeup Call → POST /hotel/follow-ups (tipe Wake-Up Call)
  const handleScheduleWakeUpCall = () => {
    if (!guardPerm(canUpdate, 'menjadwalkan wake-up call')) return;
    if (!wakeUpDateTime) {
      notify('Waktu wake-up call belum ditentukan', false);
      return;
    }
    const wuGuestName = `${guestFirstName} ${guestLastName}`.trim() || initialReservation?.guest_name || 'Tamu Walk-In';
    const targetRoomNo = wakeUpRoom || selectedRoom?.room_number || '101';

    if (!activeReservationId) {
      // Local state untuk walk-in draft
      const tempId = `temp-wu-${Date.now()}`;
      setFollowUpList(prev => [
        {
          id: tempId,
          type: 'Wake-Up Call',
          note: `${wakeUpTitle} - dijadwalkan ${wakeUpDateTime.replace('T', ' ')} (Kamar ${targetRoomNo})`,
          event: 'During Stay',
          user: getCurrentUserLabel(),
          showToAll: true,
          status: 'PENDING',
          date: wakeUpDateTime.slice(0, 10),
          time: wakeUpDateTime.length >= 16 ? wakeUpDateTime.slice(11, 16) : '07:00',
        },
        ...prev
      ]);
      setShowWakeUpCallModal(false);
      addAuditLog('WAKE_UP_CALL', `Jadwal wake up call untuk Kamar ${targetRoomNo}: ${wakeUpDateTime.replace('T', ' ')}`);
      notify(`Wake up call dijadwalkan pada ${wakeUpDateTime.replace('T', ' ')}!`);
      return;
    }

    void runOp('wake_up', async () => {
      await api.post('/hotel/follow-ups', {
        reservation_id: activeReservationId,
        guest_name: wuGuestName,
        room_number: targetRoomNo,
        type_name: 'Wake-Up Call',
        instruction: `${wakeUpTitle} - dijadwalkan ${wakeUpDateTime.replace('T', ' ')}`,
        priority: 'NORMAL',
        trigger_events: ['CHECK_IN'],
        due_date: wakeUpDateTime.slice(0, 10),
        target_shift: 'MORNING',
        is_blocking: false,
        created_by_staff: getCurrentUserLabel(),
      });
      setShowWakeUpCallModal(false);
      await fetchFollowUps();
      addAuditLog('WAKE_UP_CALL', `Jadwal wake up call untuk Kamar ${targetRoomNo}: ${wakeUpDateTime.replace('T', ' ')}`);
      notify(`Wake up call dijadwalkan pada ${wakeUpDateTime.replace('T', ' ')}!`);
    });
  };

  // 10. Undo Check-Out → POST /folios/{id}/undo-checkout
  const handleUndoCheckOut = () => {
    if (!guardPerm(canUpdate, 'membatalkan check-out')) return;
    if (!undoCheckOutLock.allowed) {
      notify(undoCheckOutLock.reason, false, 'Undo Check-Out Terkunci');
      return;
    }
    const reason = String(undoCheckOutReason || '').trim();
    if (reason.length < 3) {
      notify('Alasan undo check-out wajib diisi (minimal 3 karakter).', false, 'Alasan Diperlukan');
      return;
    }
    const isCheckedOut = initialReservation?.status === 'checked_out' || initialReservation?.status === 'checked-out' || initialReservation?.status === 'departed';
    if (!isCheckedOut) {
      notify(`Hanya reservasi berstatus Checked Out yang bisa di-undo (status saat ini: '${initialReservation?.status || 'Walk-In'}').`, false, 'Undo Check Out Terkunci');
      return;
    }
    void runOp('undo_checkout', async () => {
      const folio = await resolveFolio();
      if (!folio) {
        notify('Folio tidak ditemukan untuk undo check-out.', false, 'Folio Tidak Ditemukan');
        return;
      }
      const res: any = await api.post(`/hotel/folios/${folio.id}/undo-checkout`, {
        reason,
        reopen_folio: true,
        reoccupy_room: true,
        performed_by: getCurrentUserLabel(),
      });
      if (initialReservation) {
        initialReservation.status = 'in_house';
      }
      setUndoCheckOutModalOpen(false);
      setUndoCheckOutReason('');
      addAuditLog('UNDO_CHECK_OUT', reason);
      notify(
        `Check-out berhasil dibatalkan. Kamar ${res?.data?.room_status || 'Occupied'} — reservasi kembali ${res?.data?.reservation_status || 'in_house'}.`
      );
    });
  };

  // 11. Audit Trail History → GET /hotel/stay-audit-logs
  const openAuditTrail = async () => {
    setShowMoreMenu(false);
    setShowAuditTrailModal(true);
    setAuditTrailLoading(true);
    try {
      const res: any = await api.get(
        `/hotel/stay-audit-logs?limit=200${activeReservationId ? `&reservation_id=${activeReservationId}` : ''}`
      );
      setAuditLogsFromServer(Array.isArray(res?.data) ? res.data : []);
    } catch (e: any) {
      console.warn('Gagal memuat riwayat audit dari server:', e);
      setAuditLogsFromServer([]);
    } finally {
      setAuditTrailLoading(false);
    }
  };

  // ──────── Follow-Up Type, Event & Deletion Audit Handlers ────────
  const handleOpenAddType = () => {
    setTypeModalMode('add');
    setTypeInputLabel('');
    setTypeInputIcon('📌');
    setTypeEditingId(null);
    setIsTypeModalOpen(true);
  };

  const handleOpenEditType = () => {
    const current = followUpTypes.find(t => t.label === newFollowUp.type) || followUpTypes[0];
    if (!current) return;
    setTypeModalMode('edit');
    setTypeEditingId(current.id);
    setTypeInputLabel(current.label);
    setTypeInputIcon(current.icon || '📌');
    setIsTypeModalOpen(true);
  };

  const handleSaveTypeModal = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanLabel = typeInputLabel.trim();
    if (!cleanLabel) {
      notify('Nama Type follow-up tidak boleh kosong!', false);
      return;
    }
    if (typeModalMode === 'add') {
      const exists = followUpTypes.some(t => t.label.toLowerCase() === cleanLabel.toLowerCase());
      if (exists) {
        notify(`Type "${cleanLabel}" sudah ada dalam daftar!`, false);
        return;
      }
      const newTypeObj: FollowUpTypeItem = { id: `type-${Date.now()}`, label: cleanLabel, icon: typeInputIcon || '📌' };
      setFollowUpTypes(prev => [...prev, newTypeObj]);
      setNewFollowUp(prev => ({ ...prev, type: cleanLabel }));
      notify(`Type follow-up baru "${cleanLabel}" berhasil ditambahkan!`);
    } else if (typeModalMode === 'edit' && typeEditingId) {
      const oldType = followUpTypes.find(t => t.id === typeEditingId);
      setFollowUpTypes(prev => prev.map(t => t.id === typeEditingId ? { ...t, label: cleanLabel, icon: typeInputIcon } : t));
      if (oldType && newFollowUp.type === oldType.label) {
        setNewFollowUp(prev => ({ ...prev, type: cleanLabel }));
      }
      if (oldType) {
        setFollowUpList(prev => prev.map(f => f.type === oldType.label ? { ...f, type: cleanLabel } : f));
      }
      notify(`Type follow-up berhasil diperbarui menjadi "${cleanLabel}"!`);
    }
    setIsTypeModalOpen(false);
  };

  const handlePromptDeleteType = () => {
    const current = followUpTypes.find(t => t.label === newFollowUp.type) || followUpTypes[0];
    if (!current) return;
    if (followUpTypes.length <= 1) {
      notify('Minimal harus tersisa 1 Type follow-up!', false);
      return;
    }
    setDeletionTarget({
      category: 'TYPE',
      categoryLabel: 'Follow-Up Type',
      id: current.id,
      name: current.label,
      details: `Icon: ${current.icon || '-'}`
    });
    setDeletionUserName('Duty Receptionist');
    setDeletionReason('');
    setDeletionReasonError('');
  };

  const handleOpenAddEvent = () => {
    setEventModalMode('add');
    setEventInputLabel('');
    setEventEditingId(null);
    setIsEventModalOpen(true);
  };

  const handleOpenEditEvent = () => {
    const current = followUpEvents.find(ev => ev.label === newFollowUp.event) || followUpEvents[0];
    if (!current) return;
    setEventModalMode('edit');
    setEventEditingId(current.id);
    setEventInputLabel(current.label);
    setIsEventModalOpen(true);
  };

  const handleSaveEventModal = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanLabel = eventInputLabel.trim();
    if (!cleanLabel) {
      notify('Nama Event follow-up tidak boleh kosong!', false);
      return;
    }
    if (eventModalMode === 'add') {
      const exists = followUpEvents.some(ev => ev.label.toLowerCase() === cleanLabel.toLowerCase());
      if (exists) {
        notify(`Event "${cleanLabel}" sudah ada dalam daftar!`, false);
        return;
      }
      const newEvtObj: FollowUpEventItem = { id: `evt-${Date.now()}`, label: cleanLabel };
      setFollowUpEvents(prev => [...prev, newEvtObj]);
      setNewFollowUp(prev => ({ ...prev, event: cleanLabel }));
      notify(`Event follow-up baru "${cleanLabel}" berhasil ditambahkan!`);
    } else if (eventModalMode === 'edit' && eventEditingId) {
      const oldEvent = followUpEvents.find(ev => ev.id === eventEditingId);
      setFollowUpEvents(prev => prev.map(ev => ev.id === eventEditingId ? { ...ev, label: cleanLabel } : ev));
      if (oldEvent && newFollowUp.event === oldEvent.label) {
        setNewFollowUp(prev => ({ ...prev, event: cleanLabel }));
      }
      if (oldEvent) {
        setFollowUpList(prev => prev.map(f => f.event === oldEvent.label ? { ...f, event: cleanLabel } : f));
      }
      notify(`Event follow-up berhasil diperbarui menjadi "${cleanLabel}"!`);
    }
    setIsEventModalOpen(false);
  };

  const handlePromptDeleteEvent = () => {
    const current = followUpEvents.find(ev => ev.label === newFollowUp.event) || followUpEvents[0];
    if (!current) return;
    if (followUpEvents.length <= 1) {
      notify('Minimal harus tersisa 1 Event follow-up!', false);
      return;
    }
    setDeletionTarget({
      category: 'EVENT',
      categoryLabel: 'Follow-Up Event',
      id: current.id,
      name: current.label
    });
    setDeletionUserName('Duty Receptionist');
    setDeletionReason('');
    setDeletionReasonError('');
  };

  const handleOpenEditFollowUpItem = (fu: any) => {
    setEditingFollowUpItem({
      id: fu.id,
      type: fu.type,
      event: fu.event,
      date: fu.date || todayStr,
      time: (fu.time || '04:00 WIB').replace(' WIB', ''),
      note: fu.note,
      user: fu.user,
      showToAll: Boolean(fu.showToAll),
      status: fu.status
    });
  };

  const handleSaveEditFollowUpItem = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editingFollowUpItem) return;
    if (!editingFollowUpItem.note.trim()) {
      notify('Catatan follow up tidak boleh kosong!', false);
      return;
    }
    setFollowUpList(prev => prev.map(item => item.id === editingFollowUpItem.id ? {
      ...item,
      type: editingFollowUpItem.type,
      event: editingFollowUpItem.event,
      date: editingFollowUpItem.date,
      time: editingFollowUpItem.time ? `${editingFollowUpItem.time} WIB` : '04:00 WIB',
      note: editingFollowUpItem.note.trim(),
      showToAll: editingFollowUpItem.showToAll,
      status: editingFollowUpItem.status
    } : item));
    notify(`Jadwal follow up "${editingFollowUpItem.type}" berhasil diperbarui!`);
    setEditingFollowUpItem(null);
  };

  const handlePromptDeleteFollowUpItem = (fu: any) => {
    setDeletionTarget({
      category: 'FOLLOW_UP_ITEM',
      categoryLabel: 'Item Follow-Up',
      id: fu.id,
      name: `${fu.type} (${fu.time || ''} ${fu.date || ''})`,
      details: `Catatan: ${fu.note} | Event: ${fu.event} | Dibuat oleh: ${fu.user}`
    });
    setDeletionUserName('Duty Receptionist');
    setDeletionReason('');
    setDeletionReasonError('');
  };

  const handlePromptVoidAllFollowUps = () => {
    if (followUpList.length === 0) {
      notify('Tidak ada follow up yang dapat di-void.', false);
      return;
    }
    setDeletionTarget({
      category: 'FOLLOW_UP_ITEM',
      categoryLabel: 'Semua Follow-Up (Void All)',
      id: 'ALL',
      name: `${followUpList.length} Item Follow-Up Aktif`,
      details: 'Semua instruksi follow up akan dibatalkan (VOID).'
    });
    setDeletionUserName('Duty Receptionist');
    setDeletionReason('');
    setDeletionReasonError('');
  };

  const handleConfirmDeletion = () => {
    if (!deletionTarget) return;
    const cleanUser = deletionUserName.trim();
    const cleanReason = deletionReason.trim();

    if (!cleanUser) {
      setDeletionReasonError('Nama User / Petugas yang menghapus wajib diisi!');
      return;
    }
    if (!cleanReason) {
      setDeletionReasonError('Alasan penghapusan wajib diisi! Tidak boleh kosong.');
      return;
    }

    const now = new Date();
    const timeStr = `${now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;

    const newLogItem: FollowUpDeletionLogItem = {
      id: `del-log-${Date.now()}`,
      category: deletionTarget.category,
      categoryLabel: deletionTarget.categoryLabel,
      itemName: deletionTarget.name,
      deletedBy: cleanUser,
      reason: cleanReason,
      timestamp: timeStr,
      details: deletionTarget.details
    };

    setFollowUpDeletionLogs(prev => [newLogItem, ...prev]);
    addAuditLog(`DELETE_${deletionTarget.category}`, `Hapus ${deletionTarget.categoryLabel} "${deletionTarget.name}" oleh ${cleanUser}. Alasan: "${cleanReason}"`);

    if (deletionTarget.category === 'TYPE') {
      const remainingTypes = followUpTypes.filter(t => t.id !== deletionTarget.id);
      setFollowUpTypes(remainingTypes);
      if (newFollowUp.type === deletionTarget.name && remainingTypes.length > 0) {
        setNewFollowUp(prev => ({ ...prev, type: remainingTypes[0].label }));
      }
    } else if (deletionTarget.category === 'EVENT') {
      const remainingEvents = followUpEvents.filter(ev => ev.id !== deletionTarget.id);
      setFollowUpEvents(remainingEvents);
      if (newFollowUp.event === deletionTarget.name && remainingEvents.length > 0) {
        setNewFollowUp(prev => ({ ...prev, event: remainingEvents[0].label }));
      }
    } else if (deletionTarget.category === 'FOLLOW_UP_ITEM') {
      if (deletionTarget.id === 'ALL') {
        setFollowUpList(prev => prev.map(f => ({ ...f, status: 'VOID' })));
      } else {
        setFollowUpList(prev => prev.filter(f => f.id !== deletionTarget.id));
      }
    }

    notify(`${deletionTarget.categoryLabel} "${deletionTarget.name}" berhasil dihapus dan tercatat di audit log!`);
    setDeletionTarget(null);
  };

  // Success Modal
  const [successResult, setSuccessResult] = useState<any>(null);

  const handleUpdateTax = () => {
    notify('Pajak diperbarui & ringkasan tagihan dihitung ulang!', true);
  };

  // Toast Notification State (Bottom-Right Slide-in)
  const [toast, setToast] = useState<{ id: number; msg: string; type: ToastType } | null>(null);

  // Centered Alert Modal (for heavy confirmation)
  const [alertModal, setAlertModal] = useState<{
    isOpen: boolean;
    title?: string;
    message: string;
    ok: boolean;
  } | null>(null);

  const notify = (
    msg: string,
    typeOrOk: boolean | ToastType = 'success',
    title?: string,
    asModal = false
  ) => {
    let resolvedType: ToastType = 'success';
    if (typeof typeOrOk === 'boolean') {
      resolvedType = typeOrOk ? 'success' : 'danger';
    } else {
      resolvedType = typeOrOk;
    }

    if (asModal) {
      setAlertModal({
        isOpen: true,
        title: title || (resolvedType === 'success' ? 'Berhasil' : 'Pemberitahuan'),
        message: msg,
        ok: resolvedType === 'success'
      });
    } else {
      const id = Date.now();
      setToast({ id, msg, type: resolvedType });
      setTimeout(() => {
        setToast(prev => (prev?.id === id ? null : prev));
      }, 4000);
    }
  };

  // Selected Business Source Helper
  const selectedBs = useMemo(() => {
    return businessSources.find(b => b.id === selectedBusinessSourceId);
  }, [businessSources, selectedBusinessSourceId]);

  // Active Sub Sources based on selected Business Source
  const activeSubSources = useMemo(() => {
    const found = businessSources.find(b => b.id === selectedBusinessSourceId);
    if (found?.sub_sources && found.sub_sources.length > 0) {
      return found.sub_sources;
    }
    return ['Direct / Front Desk', 'Mobile App', 'Website / Portal', 'Corporate Contract', 'Agent Counter'];
  }, [selectedBusinessSourceId, businessSources]);

  // Connected Room Helper for Suite With
  const connectedRoom = useMemo(() => {
    if (!selectedRoom) return null;
    if (selectedRoom.connected_room_number) {
      return (
        allRooms.find(r => r.room_number === selectedRoom.connected_room_number) || {
          id: `rm-conn-${selectedRoom.connected_room_number}`,
          room_number: selectedRoom.connected_room_number,
          room_type_name: selectedRoom.room_type_name,
          front_desk_status: 'vacant',
          housekeeping_status: 'clean'
        }
      );
    }
    return null;
  }, [selectedRoom, allRooms]);

  // Select Business Source with Auto-population of Commission & Special Rate
  const handleSelectBusinessSource = (bsId: string) => {
    if (!bsId || bsId === 'na') {
      setSelectedBusinessSourceId('');
      setCommissionPlan('% of all Nights');
      setCommissionValue(0);
      setSelectedSubSource('');
      setApplySourceRate(false);
      return;
    }
    setSelectedBusinessSourceId(bsId);
    const found = businessSources.find(b => b.id === bsId);
    if (found) {
      if (found.market_place) {
        setSelectedMarketPlace(found.market_place);
      }
      if (found.commission_plan) {
        setCommissionPlan(found.commission_plan);
      }
      setCommissionValue(found.commission_value ?? 0);
      if (found.sub_sources && found.sub_sources.length > 0) {
        setSelectedSubSource(found.sub_sources[0]);
      } else {
        setSelectedSubSource('');
      }
      if (found.has_special_rate && found.special_rate) {
        setApplySourceRate(true);
        setNightlyRate(found.special_rate);
        notify(
          `Tarif khusus Business Source "${found.name}" diterapkan: Rp ${found.special_rate.toLocaleString('id-ID')} / malam.`,
          true,
          'Tarif Khusus Diterapkan'
        );
      } else {
        setApplySourceRate(false);
      }
    }
  };

  // Save New Business Source from Modal
  const handleSaveNewBusinessSource = () => {
    if (!newBsCode.trim()) {
      notify('Kode Business Source wajib diisi (misal: AGD)', false, 'Peringatan Validasi');
      return;
    }
    if (!newBsName.trim()) {
      notify('Nama Business Source wajib diisi (misal: Agoda Company Pte Ltd)', false, 'Peringatan Validasi');
      return;
    }

    const subSourcesArray = newBsSubSources
      ? newBsSubSources.split(',').map(s => s.trim()).filter(Boolean)
      : ['General'];

    const newBs: BusinessSourceItem = {
      id: `bs-${Date.now()}`,
      code: newBsCode.trim().toUpperCase(),
      name: newBsName.trim(),
      market_place: newBsMarketPlace,
      commission_plan: newBsCommissionPlan,
      commission_value: newBsCommissionValue,
      sub_sources: subSourcesArray,
      has_special_rate: newBsDefineSpecialRate,
      special_rate: newBsDefineSpecialRate ? newBsSpecialRate : undefined
    };

    setBusinessSources(prev => [...prev, newBs]);
    handleSelectBusinessSource(newBs.id);
    setShowAddBsModal(false);
    setShowBsLookupModal(false);

    // Reset form
    setNewBsCode('');
    setNewBsName('');
    setNewBsSubSources('');
    setNewBsDefineSpecialRate(false);

    notify(
      `Master Business Source "${newBs.name}" (${newBs.code}) berhasil ditambahkan dan otomatis dipilih!`,
      true,
      'Business Source Disimpan'
    );
  };

  // Filtered Business Sources for Lookup Modal
  const filteredBsLookup = useMemo(() => {
    return businessSources.filter(bs => {
      const matchSearch =
        !bsLookupSearch.trim() ||
        bs.name.toLowerCase().includes(bsLookupSearch.toLowerCase()) ||
        bs.code.toLowerCase().includes(bsLookupSearch.toLowerCase());
      const matchMp =
        bsLookupMarketPlace === 'all' ||
        bs.market_place === bsLookupMarketPlace;
      return matchSearch && matchMp;
    });
  }, [businessSources, bsLookupSearch, bsLookupMarketPlace]);

  // ----------------------------------------------------
  // 1. Fetch Master Data on Mount
  // ----------------------------------------------------
  const fetchAllMasterData = useCallback(async () => {
    setLoadingMasters(true);
    try {
      const [
        rateTypesRes,
        roomTypesRes,
        roomsRes,
        bsRes,
        settlementRes,
        amenitiesRes,
        ownersRes,
        rentalTaxRes,
        businessDateRes,
        extraChargesRes,
        packagesRes,
        cityLedgerRes,
        exchangeRatesRes,
        linearTariffRes,
        nonlinearRes
      ] = await Promise.all([
        api.get('/hotel/rate-types').catch(() => []),
        api.get('/hotel/room-types').catch(() => []),
        api.get('/hotel/rooms').catch(() => []),
        api.get('/hotel/configuration/business-sources').catch(() => []),
        api.get('/hotel/configuration/settlement-types').catch(() => []),
        api.get('/hotel/configuration/amenities').catch(() => []),
        api.get('/hotel/configuration/room-owners').catch(() => []),
        api.get('/hotel/configuration/rental-tax').catch(() => null),
        api.get('/hotel/business-date').catch(() => null),
        api.get('/hotel/configuration/extra-charges').catch(() => null),
        api.get('/hotel/configuration/packages').catch(() => null),
        api.get('/hotel/configuration/city-ledger/accounts?page=1&limit=200&status=active').catch(() => null),
        api.get('/hotel/configuration/exchange-rates').catch(() => null),
        api.get('/hotel/linear-tariffs').catch(() => null),
        api.get('/hotel/nonlinear-charges').catch(() => null)
      ]);

      if (businessDateRes && businessDateRes.current_business_date) {
        const bDate = businessDateRes.current_business_date;
        setHotelBusinessDate(bDate);
        if (!initialCheckInDate && !initialReservation) {
          if (isInsertTransaction) {
            setCheckInDate(addDaysToYmd(bDate, -1));
            setCheckOutDate(bDate);
          } else {
            setCheckInDate(bDate);
            setCheckOutDate(addDaysToYmd(bDate, nights || 1));
          }
        }
      }

      // Preload guest database in parallel
      loadGuestDatabase();

      // Normalize Rental Tax from Master Hotel Configuration
      if (rentalTaxRes?.active_config?.taxes_json) {
        const taxes = rentalTaxRes.active_config.taxes_json;
        const vat = taxes.find((t: any) => t.code === 'TAX1' || t.caption?.toLowerCase().includes('pb1') || t.caption?.toLowerCase().includes('pajak'));
        const srv = taxes.find((t: any) => t.code === 'TAX2' || t.caption?.toLowerCase().includes('service'));
        const lux = taxes.find((t: any) => t.code === 'TAX3' || t.caption?.toLowerCase().includes('luxury'));
        if (vat && vat.rate_value !== undefined) setVatRatePercent(vat.is_active ? Number(vat.rate_value) : 0);
        if (srv && srv.rate_value !== undefined) setServiceRatePercent(srv.is_active ? Number(srv.rate_value) : 0);
        if (lux && lux.rate_value !== undefined) setLuxuryRatePercent(lux.is_active ? Number(lux.rate_value) : 0);
      }

      // Normalize Rate Types
      const rTypes: RateTypeItem[] = Array.isArray(rateTypesRes) ? [...rateTypesRes] : [];
      if (rTypes.length === 0) {
        // Fallback default master rate types
        rTypes.push(
          { id: 'rt-daily', name: 'Daily Normal Rate', duration: 1, plan_type: 'days' },
          { id: 'rt-ap', name: 'American Plan (AP)', duration: 1, plan_type: 'days' },
          { id: 'rt-ep', name: 'European Plan (EP)', duration: 1, plan_type: 'days' },
          { id: 'rt-corp', name: 'Corporate Negotiated Rate', duration: 1, plan_type: 'days' },
          { id: 'rt-long', name: 'Long Stay Monthly', duration: 30, plan_type: 'days' }
        );
      }
      if (!rTypes.some(r => r.id === 'rt-comp' || r.name.toLowerCase().includes('comp'))) {
        rTypes.push({
          id: 'rt-comp',
          name: 'Complimentary / House Use (Comp Rate)',
          duration: 1,
          plan_type: 'days'
        });
      }
      setRateTypes(rTypes);
      if (rTypes[0]) {
        setRateTypeId(prev => prev || rTypes[0].id);
        setRateTypeDuration(prev => (prev > 1 ? prev : (rTypes[0].duration || 1)));
      }

      // Normalize Room Types
      const rmTypes: RoomTypeItem[] = Array.isArray(roomTypesRes) ? roomTypesRes : [];
      if (rmTypes.length === 0) {
        rmTypes.push(
          { id: 'rmt-dlx', name: 'Super Deluxe', base_rate: 750000, alias: 'DLX' },
          { id: 'rmt-twn', name: 'Twins', base_rate: 650000, alias: 'TWN' },
          { id: 'rmt-kng', name: 'King Suite', base_rate: 1100000, alias: 'KNG' },
          { id: 'rmt-prs', name: 'Presidential', base_rate: 2200000, alias: 'PRS' }
        );
      }
      setRoomTypes(rmTypes);

      // Normalize Rooms with Room Type Base Rate
      const rms: RoomItem[] = Array.isArray(roomsRes) && roomsRes.length > 0
        ? roomsRes.map((r: any) => {
            const matchedType = rmTypes.find(rt => rt.id === r.room_type_id || rt.name === r.room_type_name);
            return {
              ...r,
              base_rate: r.base_rate ?? matchedType?.base_rate ?? 500000
            };
          })
        : [
            { id: 'rm-103', room_number: '103', room_type_name: 'Super Deluxe', room_type_alias: 'DLX', alias: '103', floor_number: 1, front_desk_status: 'vacant', housekeeping_status: 'clean', base_rate: 750000, amenities: ['Balcony', 'City View'], owner_name: 'Hotel Core Asset', connected_room_number: '104' },
            { id: 'rm-104', room_number: '104', room_type_name: 'Super Deluxe', room_type_alias: 'DLX', alias: '104', floor_number: 1, front_desk_status: 'vacant', housekeeping_status: 'clean', base_rate: 750000, amenities: ['Balcony'], owner_name: 'Hotel Core Asset', connected_room_number: '103' },
            { id: 'rm-402', room_number: '402', room_type_name: 'Twins', room_type_alias: 'TWN', alias: '402', floor_number: 4, front_desk_status: 'vacant', housekeeping_status: 'clean', base_rate: 650000, amenities: ['Bathtub'], owner_name: 'Investor Unit A' },
            { id: 'rm-201', room_number: '201', room_type_name: 'King Suite', room_type_alias: 'KNG', alias: '201', floor_number: 2, front_desk_status: 'vacant', housekeeping_status: 'clean', base_rate: 1100000, amenities: ['Bathtub', 'City View'], owner_name: 'Hotel Core Asset' },
            { id: 'rm-204', room_number: '204', room_type_name: 'King Suite', room_type_alias: 'KNG', alias: '204', floor_number: 2, front_desk_status: 'vacant', housekeeping_status: 'inspected', base_rate: 1100000, amenities: ['Balcony', 'Bathtub'], owner_name: 'Investor Unit B', connected_room_number: '205' },
            { id: 'rm-205', room_number: '205', room_type_name: 'King Suite', room_type_alias: 'KNG', alias: '205', floor_number: 2, front_desk_status: 'vacant', housekeeping_status: 'dirty', base_rate: 1100000, amenities: ['Kitchenette'], owner_name: 'Investor Unit B', connected_room_number: '204' },
            { id: 'rm-302', room_number: '302', room_type_name: 'Presidential', room_type_alias: 'PRS', alias: '302', floor_number: 3, front_desk_status: 'vacant', housekeeping_status: 'clean', base_rate: 2200000, amenities: ['Balcony', 'Pool View'], owner_name: 'Hotel Core Asset' },
            { id: 'rm-303', room_number: '303', room_type_name: 'Presidential', room_type_alias: 'PRS', alias: '303', floor_number: 3, front_desk_status: 'vacant', housekeeping_status: 'inspected', base_rate: 2200000, amenities: ['Pool View'], owner_name: 'Hotel Core Asset', connected_room_number: '304' },
            { id: 'rm-304', room_number: '304', room_type_name: 'Presidential', room_type_alias: 'PRS', alias: '304', floor_number: 3, front_desk_status: 'vacant', housekeeping_status: 'clean', base_rate: 2200000, amenities: ['Bathtub'], owner_name: 'Hotel Core Asset', connected_room_number: '303' }
          ];
      setAllRooms(rms);

      // Pre-select initial room if provided
      if (initialRoomNumber) {
        const found = rms.find(r => r.room_number === initialRoomNumber);
        if (found) {
          setSelectedRoomId(found.id);
          setSelectedRoom(found);
          if (found.base_rate) {
            setNightlyRate(prev => {
              if (isCompRateRef.current) return 0;
              if (initialReservation) {
                const isResComp = Boolean(
                  initialReservation.is_comp_rate ||
                  initialReservation.rate_mode === 'comp' ||
                  (initialReservation.grand_total === 0 && (initialReservation.nightly_rate === 0 || initialReservation.rate_per_night === 0))
                );
                if (isResComp) return 0;
                const resRate = initialReservation.nightly_rate ?? initialReservation.rate_per_night;
                if (resRate !== undefined && resRate !== null) return Number(resRate);
              }
              if (initialNightlyRate && initialNightlyRate > 0) return initialNightlyRate;
              return found.base_rate ?? prev ?? 0;
            });
          }
        }
      }

      // Normalize Business Sources
      const bsList: BusinessSourceItem[] = Array.isArray(bsRes) ? bsRes : [];
      if (bsList.length === 0) {
        bsList.push(
          {
            id: 'bs-direct',
            code: 'WALKIN',
            name: 'Direct Front Desk Walk-In',
            market_place: 'Direct Walk-In',
            commission_plan: '% of all Nights',
            commission_value: 0,
            sub_sources: ['Front Desk Counter', 'Direct Phone Reservation', 'Official WhatsApp', 'Executive Lounge'],
            has_special_rate: false
          },
          {
            id: 'bs-trv',
            code: 'TRV',
            name: 'Traveloka Indonesia',
            market_place: 'OTA (Online Travel Agent)',
            commission_plan: '% of all Nights',
            commission_value: 15,
            sub_sources: ['Traveloka App', 'Traveloka Web Desktop', 'Traveloka Epik Sale', 'PayLater Partner'],
            has_special_rate: true,
            special_rate: 680000
          },
          {
            id: 'bs-bkg',
            code: 'BKG',
            name: 'Booking.com Global',
            market_place: 'OTA (Online Travel Agent)',
            commission_plan: '% of all Nights',
            commission_value: 18,
            sub_sources: ['Genius Level 2', 'Booking.com Mobile App', 'Direct B2B Affiliate'],
            has_special_rate: true,
            special_rate: 700000
          },
          {
            id: 'bs-txi',
            code: 'TXI',
            name: 'Bluebird Airport Taxi',
            market_place: 'Taxi',
            commission_plan: 'Fixed Amount Per Stay',
            commission_value: 50000,
            sub_sources: ['Bandara Soekarno-Hatta (CGK)', 'Stasiun Gambir', 'Pangkalan Hotel Lobby'],
            has_special_rate: false
          },
          {
            id: 'bs-corp',
            code: 'MDR',
            name: 'PT Bank Mandiri (Corporate)',
            market_place: 'Corporate',
            commission_plan: '% of all Nights',
            commission_value: 10,
            sub_sources: ['Divisi IT & Digital', 'Divisi Human Capital', 'BOD & Exco', 'Kantor Pusat Plaza Mandiri'],
            has_special_rate: true,
            special_rate: 600000
          }
        );
      }
      setBusinessSources(bsList);
      if (bsList[0]) setSelectedBusinessSourceId(bsList[0].id);

      // Normalize Settlement Types
      const stList: SettlementTypeItem[] = Array.isArray(settlementRes) ? settlementRes : [];
      if (stList.length === 0) {
        stList.push(
          { id: 'st-cash', alias: 'CASH', name: 'Cash / Uang Tunai IDR', open_cash_drawer: true },
          { id: 'st-bca', alias: 'BCA_EDC', name: 'BCA EDC Debit / Kredit', is_credit_card: true },
          { id: 'st-mdr', alias: 'MDR_EDC', name: 'Mandiri EDC Debit / Kredit', is_credit_card: true },
          { id: 'st-qris', alias: 'QRIS', name: 'QRIS Dinamis / E-Wallet' },
          { id: 'st-cl', alias: 'CITY_LEDGER', name: 'City Ledger / Corporate Billing' }
        );
      }
      setSettlementTypes(stList);
      if (stList[0]) setSelectedSettlementTypeId(stList[0].id);

      // Amenities & Owners
      if (Array.isArray(amenitiesRes) && amenitiesRes.length > 0) {
        setAmenityList(amenitiesRes.map((a: any) => a.name || a.amenity_name));
      } else {
        setAmenityList(['Balcony', 'City View', 'Bathtub', 'Kitchenette', 'High Floor', 'Pool View']);
      }

      if (Array.isArray(ownersRes) && ownersRes.length > 0) {
        setOwnerList(ownersRes.map((o: any) => o.name || o.owner_name));
      } else {
        setOwnerList(['Hotel Core Asset', 'Investor Unit A', 'Investor Unit B']);
      }

      // Normalize Extra Charge Types — GET /hotel/configuration/extra-charges
      // Response: { data: [{ id, code, name, category, rate, taxes_json, total_tax, is_active }] }
      if (Array.isArray(extraChargesRes?.data) && extraChargesRes.data.length > 0) {
        setExtraChargeTypesCfg(
          extraChargesRes.data
            .filter((c: any) => c.is_active !== false)
            .map((c: any) => ({
              id: String(c.id),
              code: c.code || c.alias || c.name,
              name: c.name,
              category: c.category || 'Other Charges',
              defaultAmount: Number(c.rate ?? c.price ?? 0),
              taxPercent: Number(c.taxes_json?.[0]?.rate_percent ?? 0) || 0,
            }))
        );
      } else {
        setExtraChargeTypesCfg(FALLBACK_EXTRA_CHARGE_TYPES);
      }

      // Normalize Extra Charge Packages — GET /hotel/configuration/packages
      // Response: [{ id, name, items: [{ ... }], is_active }]
      if (Array.isArray(packagesRes) && packagesRes.length > 0) {
        setExtraPackagesCfg(
          packagesRes
            .filter((p: any) => p.is_active !== false)
            .map((p: any) => ({
              id: String(p.id),
              name: p.name,
              chargeIds: Array.isArray(p.items)
                ? p.items
                    .map((it: any) => it.charge_id || it.extra_charge_id || it.id)
                    .filter(Boolean)
                    .map(String)
                : [],
            }))
        );
      } else {
        setExtraPackagesCfg(FALLBACK_EXTRA_PACKAGES);
      }

      // Normalize Payment / Deposit Types dari Settlement Types
      const stPayment = stList
        .filter((s) => s.is_active !== false)
        .map((s) => ({
          id: String(s.id),
          name: s.name,
          requiresCardSwipe: Boolean(s.is_credit_card || s.process_credit_card),
        }));
      setPaymentTypesCfg(stPayment.length > 0 ? stPayment : FALLBACK_PAYMENT_TYPES);
      setDepositTypesCfg(
        stPayment.length > 0
          ? stPayment.map((p) => ({ id: p.id, name: `${p.name} (Deposit)` }))
          : FALLBACK_DEPOSIT_TYPES
      );

      // Normalize City Ledger Accounts — GET /hotel/configuration/city-ledger/accounts
      // Response: { data: [{ id, account_name, credit_limit, ... }] }
      if (Array.isArray(cityLedgerRes?.data) && cityLedgerRes.data.length > 0) {
        setCityLedgerCfg(
          cityLedgerRes.data.map((a: any) => ({
            id: String(a.id),
            name: a.account_name || a.name,
            creditLimit: Number(a.credit_limit ?? a.credit_limit_amount ?? 0),
          }))
        );
      } else {
        setCityLedgerCfg(FALLBACK_CITY_LEDGER);
      }

      // Normalize Currencies — GET /hotel/configuration/exchange-rates
      // Response: [{ currency_code, currency_name, rate_to_base, is_base, is_active }]
      if (Array.isArray(exchangeRatesRes) && exchangeRatesRes.length > 0) {
        setCurrenciesCfg(
          exchangeRatesRes
            .filter((c: any) => c.is_active !== false)
            .map((c: any) => ({
              code: c.currency_code,
              name: c.currency_name || c.currency_code,
              rate: Number(c.rate_to_base ?? 0),
            }))
        );
      } else {
        setCurrenciesCfg(FALLBACK_CURRENCIES);
      }

      // Normalize Market Places dari Business Sources ( unik, case-insensitive )
      const mpFromSources = Array.from(
        new Set(
          (Array.isArray(bsRes) ? bsRes : [])
            .map((b: any) => (b.market_place || '').trim())
            .filter(Boolean)
        )
      );
      setMarketPlaces(mpFromSources.length > 0 ? mpFromSources : DEFAULT_MARKET_PLACES);

      // Normalize Rate Matrix — GET /hotel/linear-tariffs + /hotel/nonlinear-charges
      // Response linear: { data: [{ room_type_name, rate_type_name, day_type, rate, ... }] }
      // Response nonlinear: { data: [{ room_type_name, day_category, rate, ... }] }
      const linearRows: any[] = Array.isArray(linearTariffRes?.data)
        ? linearTariffRes.data
        : Array.isArray(linearTariffRes)
        ? linearTariffRes
        : [];
      const nonlinearRows: any[] = Array.isArray(nonlinearRes?.data)
        ? nonlinearRes.data
        : Array.isArray(nonlinearRes)
        ? nonlinearRes
        : [];

      if (linearRows.length > 0 || nonlinearRows.length > 0) {
        const rTypeName = rTypes[0]?.name || '';
        const relevant = linearRows.filter((row) => {
          const rtMatch = !rTypeName || !row.rate_type_name || row.rate_type_name === rTypeName;
          return rtMatch;
        });
        const source = relevant.length > 0 ? relevant : linearRows;
        setRateMatrixRows(
          source.map((row) => ({
            type: row.day_type || row.day_category || row.day_name || 'Daily',
            rate: Number(row.rate ?? row.amount ?? 0),
            extraAdult: Number(row.extra_adult ?? row.extra_adult_rate ?? 0),
            extraChild: Number(row.extra_child ?? row.extra_child_rate ?? 0),
            isWeekend: /weekend|sabtu|minggu|sat|min/i.test(
              String(row.day_type || row.day_category || row.day_name || '')
            ),
          }))
        );
        setRateMatrixFromApi(true);
      } else {
        setRateMatrixFromApi(false);
      }
    } catch (e) {
      console.error('Error fetching master data:', e);
    } finally {
      setMasterDataLoading(false);
      setLoadingMasters(false);
    }
  }, [initialRoomNumber, rateTypes]);

  const prevIsOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      const justOpened = !prevIsOpenRef.current;
      prevIsOpenRef.current = true;

      if (justOpened) {
        fetchAllMasterData();
        setSuccessResult(null);

        if (initialReservation || initialDrawerOpen) {
          setIsDrawerOpen(true);
          const res = initialReservation;
          if (res) {
            const names = (res.guest_name || '').trim().split(' ');
            let salutation = 'Bpk.';
            let fName = res.first_name || '';
            let lName = res.last_name || '';
            const knownSalutations = ['Bpk.', 'Bapak', 'Ibu', 'Sdr.', 'Sdri.', 'Mr.', 'Mrs.', 'Ms.', 'Dr.', 'Prof.'];
            if (knownSalutations.includes(names[0])) {
              salutation = names[0] === 'Bapak' ? 'Bpk.' : names[0];
              fName = fName || names[1] || 'Tamu';
              lName = lName || names.slice(2).join(' ') || '';
            } else {
              fName = fName || names[0] || 'Tamu';
              lName = lName || names.slice(1).join(' ') || '';
            }
            setGuestSalutation(salutation);
            setGuestFirstName(fName);
            setGuestLastName(lName);
            setGuestPhone(res.guest_phone || res.phone || '');
            setGuestEmail(res.guest_email || res.email || '');
            setGuestIdType(res.guest_id_type || 'KTP');
            setGuestIdNumber(res.guest_id_number || '');
            if (res.guest_id) {
              setSelectedGuestId(res.guest_id);
            } else {
              const matchedGuest = (guestDatabaseList || []).find((g: any) =>
                (res.guest_id_number && res.guest_id_number !== '-' && g.identity_number === res.guest_id_number) ||
                (res.guest_phone && res.guest_phone !== '-' && g.phone === res.guest_phone)
              );
              if (matchedGuest) {
                setSelectedGuestId(matchedGuest.id);
              }
            }
            if (res.shared_guests && Array.isArray(res.shared_guests)) {
              setSharedGuests(res.shared_guests);
            } else {
              setSharedGuests([]);
            }
            if (res.other_information && typeof res.other_information === 'object') {
              setOtherInfo(prev => ({ ...prev, ...res.other_information }));
            }
            const resVip = (res.vip_tier && res.vip_tier !== 'REGULAR')
              ? res.vip_tier
              : (res.is_vip
                ? 'VIP1'
                : ((res.guest?.vip_tier && res.guest?.vip_tier !== 'REGULAR')
                  ? res.guest.vip_tier
                  : (res.guest?.is_vip ? 'VIP1' : 'REGULAR')));
            setGuestVipTier(resVip);
            if (
              res.is_vip ||
              res.guest?.is_vip ||
              resVip === 'VVIP' ||
              resVip?.startsWith('VIP')
            ) {
              setIsSpecialGuest(true);
            } else {
              setIsSpecialGuest(false);
            }
            const inD = res.check_in_date || initialCheckInDate || todayStr;
            const outD = res.check_out_date || initialCheckOutDate || tomorrowStr;
            setCheckInDate(inD);
            setCheckOutDate(outD);
            const dur = res.total_nights || res.nights || Math.max(1, diffDaysYmd(inD, outD));
            setNights(dur);
            setRateTypeDuration(dur);
            setAdults(res.pax || res.adults || 1);
            setChildren(res.children || 0);
            const isComp = Boolean(
              res.is_comp_rate ||
              res.rate_mode === 'comp' ||
              res.booking_source?.toLowerCase().includes('comp') ||
              (res.grand_total === 0 && (res.nightly_rate === 0 || res.rate_per_night === 0))
            );
            setIsCompRate(isComp);
            isCompRateRef.current = isComp;

            if (isComp) {
              setRateTypeId('rt-comp');
              setNightlyRate(0);
            } else {
              const total = res.grand_total !== undefined && res.grand_total !== null ? Number(res.grand_total) : (selectedRoom?.base_rate || 500000);
              const rate = res.nightly_rate !== undefined && res.nightly_rate !== null
                ? Number(res.nightly_rate)
                : (res.rate_per_night !== undefined && res.rate_per_night !== null
                    ? Number(res.rate_per_night)
                    : Math.round(total / dur));
              setNightlyRate(rate);
            }
            setDepositAmount(res.deposit_amount || res.paid_amount || 0);
            setAmountPaid(res.paid_amount || 0);
            if (res.round_off !== undefined) {
              const ro = Number(res.round_off);
              setRoundOff(ro);
              setRoundOffStr(fmtMoney(ro));
            }
            if (res.discount !== undefined) {
              setRoomDiscount(Number(res.discount));
            }
            if (res.flat_discount !== undefined) {
              setFlatDiscount(Number(res.flat_discount));
            }
            if (res.extra_charges !== undefined) {
              setExtraCharges(Number(res.extra_charges));
            }
            setDocFolioNo(res.folio_no || (res.status === 'in_house' ? (res.folio_number || `FOL-${res.reservation_no || res.id || ''}`) : ''));
            setDocRegistrationNo(res.registration_no || (res.reservation_no ? `REG-${res.reservation_no}` : ''));
            if (res.booking_source) {
              setSelectedMarketPlace(res.booking_source);
            }
            if (res.stop_room_move !== undefined) {
              setFlagStopRoomMove(Boolean(res.stop_room_move));
            } else if (res.flags?.stop_room_move !== undefined) {
              setFlagStopRoomMove(Boolean(res.flags.stop_room_move));
            } else if (res.is_blocked !== undefined) {
              setFlagStopRoomMove(Boolean(res.is_blocked));
            }
            if (res.rate_mode) setRateMode(res.rate_mode);
            if (res.tax_exempt_luxury !== undefined) setTaxExemptLuxury(Boolean(res.tax_exempt_luxury));
            if (res.tax_exempt_vat !== undefined) setTaxExemptVat(Boolean(res.tax_exempt_vat));
            if (res.tax_exempt_service !== undefined) setTaxExemptService(Boolean(res.tax_exempt_service));
            if (res.commission_plan) setCommissionPlan(res.commission_plan);
            if (res.commission_value !== undefined) setCommissionValue(Number(res.commission_value));
            if (res.sub_source) setSelectedSubSource(res.sub_source);
            if (res.apply_source_rate !== undefined) setApplySourceRate(Boolean(res.apply_source_rate));
            if (res.special_requests) {
              setRemarks(prev => ({ ...prev, res: res.special_requests, guest: res.special_requests }));
            }

            // Operational Actions: Messages
            if (Array.isArray(res.guest_messages) && res.guest_messages.length > 0) {
              setGuestMessages(res.guest_messages);
            } else if (Array.isArray(res.messages) && res.messages.length > 0) {
              setGuestMessages(res.messages);
            } else {
              setGuestMessages([]);
            }

            // Operational Actions: Follow-ups / Wake-Up Calls
            //
            // CATATAN (28 Sep 2026): cabang ini DIHAPUS. `initialReservation`
            // berasal dari timeline Stay View yang tidak menyertakan field
            // follow_ups, sehingga `res.follow_ups` selalu undefined dan kode
            // selalu jatuh ke `setFollowUpList([])` — ikon Follow-Up di Kolom
            // Kanan tidak pernah menyala. Sumber kebenaran sekarang
            // `fetchFollowUps()` → GET /hotel/follow-ups?reservation_id=...
            // yang dipanggil saat drawer dibuka dan setelah setiap penyimpanan.

            // Operational Actions: Group Booking
            const isGrp = Boolean(res.is_group || res.group_code || res.group_name || res.group_id);
            setIsGroupBooking(isGrp);
            if (isGrp) {
              setGroupData(prev => ({
                ...prev,
                groupCode: res.group_code || prev.groupCode,
                groupName: res.group_name || prev.groupName,
                totalRooms: res.group_total_rooms || prev.totalRooms,
                masterFolio: res.group_master_folio || prev.masterFolio
              }));
            }

            // Operational Actions: Housekeeping Note
            if (res.remarks?.hk || res.hk_notes || res.housekeeping_notes) {
              setRemarks(prev => ({
                ...prev,
                hk: res.remarks?.hk || res.hk_notes || res.housekeeping_notes || ''
              }));
            }
            const sourceRooms = (timelineRooms && timelineRooms.length > 0) ? timelineRooms : allRooms;
            const matchedSourceRoom = sourceRooms.find(r => (res.room_id && r.id === res.room_id) || (res.room_number && r.room_number === res.room_number));
            if (matchedSourceRoom) {
              setSelectedRoom(matchedSourceRoom);
              setSelectedRoomId(matchedSourceRoom.id);
              if (matchedSourceRoom.room_type_name) {
                setStayRoomTypeFilter(matchedSourceRoom.room_type_name);
              }
            } else {
              setSelectedRoom({
                id: res.room_id || 'room-selected',
                room_number: res.room_number || initialRoomNumber || '101',
                room_type_name: res.room_type_name || 'Standard Room',
                front_desk_status: res.status === 'in_house' ? 'occupied' : 'reserved',
                housekeeping_status: 'clean'
              });
              setSelectedRoomId(res.room_id || 'room-selected');
              if (res.room_type_name) {
                setStayRoomTypeFilter(res.room_type_name);
              }
            }
          }
        } else {
          setGuestMessages([]);
          setFollowUpList([]);
          setSharedGuests([]);
          setIsGroupBooking(false);
          setRemarks({ guest: '', res: '', in: '', out: '', cancel: '', hk: '' });

          const bDate = hotelBusinessDate || todayStr;
          const inD = initialCheckInDate || bDate;
          const outD = initialCheckOutDate || addDaysToYmd(inD, nights || 1);
          setCheckInDate(inD);
          setCheckOutDate(outD);

          const calcNights = Math.max(1, diffDaysYmd(inD, outD));
          setNights(calcNights);
          setRateTypeDuration(calcNights);

          setIsCompRate(false);
          isCompRateRef.current = false;
          setWizardStep(1);
          setIsDrawerOpen(false);

          const sourceRooms = (timelineRooms && timelineRooms.length > 0) ? timelineRooms : allRooms;
          if (initialRoomNumber && sourceRooms.length > 0) {
            const found = sourceRooms.find(r => r.room_number === initialRoomNumber);
            if (found) {
              setSelectedRoomId(found.id);
              setSelectedRoom(found);
              if (found.room_type_name) {
                setStayRoomTypeFilter(found.room_type_name);
              }
              const targetRate = (initialNightlyRate && initialNightlyRate > 0) ? initialNightlyRate : (found.base_rate || 0);
              setNightlyRate(targetRate);
            }
          } else if (initialNightlyRate && initialNightlyRate > 0) {
            setNightlyRate(initialNightlyRate);
          } else {
            setNightlyRate(0);
          }
        }
      }
    } else {
      prevIsOpenRef.current = false;
    }
  }, [isOpen, initialReservation, initialDrawerOpen, fetchAllMasterData, initialCheckInDate, initialCheckOutDate, initialRoomNumber, initialNightlyRate, timelineRooms, todayStr, tomorrowStr, hotelBusinessDate]);

  // Dedicated helper to toggle Complimentary Rate
  const handleToggleCompRate = (checked: boolean) => {
    setIsCompRate(checked);
    isCompRateRef.current = checked;
    if (checked) {
      setNightlyRate(0);
      setRateTypeId('rt-comp');
    } else {
      const fallbackRate = selectedRoom?.base_rate || (initialNightlyRate && initialNightlyRate > 0 ? initialNightlyRate : 500000);
      setNightlyRate(prev => (prev > 0 ? prev : fallbackRate));
      setRateTypeId(prev => (prev === 'rt-comp' ? 'rt-daily' : prev));
    }
  };

  // Sync Rate Type duration on change
  const handleRateTypeChange = (rtId: string) => {
    setRateTypeId(rtId);
    if (rtId === 'rt-comp') {
      handleToggleCompRate(true);
      return;
    }
    if (isCompRate) {
      handleToggleCompRate(false);
    }
    const rt = rateTypes.find(r => r.id === rtId);
    if (rt && rt.duration && rt.duration > 1) {
      setRateTypeDuration(rt.duration);
      setNights(rt.duration);
      setCheckOutDate(addDaysToYmd(checkInDate, rt.duration));
    }
  };

  // Sync Nights and Departure Date (safe against timezone shifts)
  const handleNightsChange = (val: number | string) => {
    if (readOnly) return;
    const num = typeof val === 'number' ? val : parseInt(val, 10);
    const n = Math.max(1, Math.min(365, isNaN(num) ? 1 : num));
    setNights(n);
    setRateTypeDuration(n);
    setCheckOutDate(addDaysToYmd(checkInDate, n));
  };

  const handleDepartureDateChange = (val: string) => {
    if (readOnly) return;
    setCheckOutDate(val);
    if (!val || !checkInDate) return;
    const diff = diffDaysYmd(checkInDate, val);
    const n = Math.max(1, diff);
    setNights(n);
    setRateTypeDuration(n);
  };

  const handleCheckInDateChange = (val: string) => {
    if (readOnly) return;
    setCheckInDate(val);
    if (!val) return;
    setCheckOutDate(addDaysToYmd(val, nights));
  };

  // Reactive available rooms for Step 2 evaluated on target stay dates
  const filteredRooms = useMemo(() => {
    return allRooms.filter(r => {
      const periodStatus = getRoomPeriodStatus(r, checkInDate, checkOutDate);

      // Filter availability on target stay dates
      if (filterAvailability === 'available' && !periodStatus.isAvailable) return false;
      if (filterAvailability === 'occupied' && periodStatus.isAvailable) return false;

      // Filter Housekeeping Status
      if (filterHkStatus !== 'all') {
        if ((r.housekeeping_status || '').toLowerCase() !== filterHkStatus.toLowerCase()) return false;
      }

      // Filter Room Type
      if (filterRoomType !== 'all' && r.room_type_name !== filterRoomType && r.room_type_id !== filterRoomType) {
        return false;
      }

      // Filter Amenity
      if (filterAmenity !== 'all') {
        if (!r.amenities || !r.amenities.includes(filterAmenity)) return false;
      }

      // Filter Owner
      if (filterOwner !== 'all') {
        if (r.owner_name !== filterOwner) return false;
      }

      // Filter Search (Room Name / Number / Alias)
      if (filterSearch.trim()) {
        const q = filterSearch.toLowerCase().trim();
        const matchNumber = r.room_number.toLowerCase().includes(q);
        const matchName = (r.room_type_name || '').toLowerCase().includes(q);
        const matchAlias = (r.room_type_alias || r.alias || '').toLowerCase().includes(q);
        if (!matchNumber && !matchName && !matchAlias) return false;
      }

      return true;
    });
  }, [allRooms, checkInDate, checkOutDate, getRoomPeriodStatus, filterAvailability, filterHkStatus, filterRoomType, filterAmenity, filterOwner, filterSearch]);

  // Group filtered rooms by room type for hierarchical display
  const groupedRooms = useMemo(() => {
    const map: Record<string, RoomItem[]> = {};
    filteredRooms.forEach(room => {
      const typeKey = room.room_type_name || 'Standard Room';
      if (!map[typeKey]) map[typeKey] = [];
      map[typeKey].push(room);
    });
    return map;
  }, [filteredRooms]);

  // Reset Step 2 filters — jika ada initialRoomNumber dari timeline block,
  // reset kembali ke kondisi pre-filtered (bukan blank total)
  const handleResetStep2Filters = () => {
    setFilterRoomType('all');
    setFilterSearch(initialRoomNumber || '');
    setFilterAmenity('all');
    setFilterOwner('all');
    setFilterHkStatus('all');
    setFilterAvailability(initialRoomNumber ? 'available' : 'all');
  };

  // Triggered when a room is selected in Step 2
  const handleSelectRoom = (room: RoomItem) => {
    const periodStatus = getRoomPeriodStatus(room, checkInDate, checkOutDate);
    if (!periodStatus.isAvailable) {
      notify(
        `Perhatian: Kamar ${room.room_number} ${periodStatus.label} pada periode ${checkInDate} s/d ${checkOutDate}. Anda tetap dapat memilihnya (overbooking / force-assign).`,
        'warning'
      );
    }
    setSelectedRoomId(room.id);
    setSelectedRoom(room);
    if (!isCompRate && room.base_rate) {
      setNightlyRate(room.base_rate);
    }
  };

  // Screening DNR on KTP input
  const handleIdNumberChange = (val: string) => {
    setGuestIdNumber(val);
    if (val === '3171012345670001' || val.endsWith('9999') || val.toLowerCase().includes('blacklist')) {
      setIsDnrBlocked(true);
      setDnrWarning('PERINGATAN STRICT_BLOCK: Tamu tercatat dalam daftar hitam DNR (Kerusakan Fasilitas / Skipper). Check-In Dilarang!');
    } else {
      setIsDnrBlocked(false);
      setDnrWarning('');
    }
  };

  // Device Scanner Integration — Direct eSCL & Scan polling
  const SCAN_TIMEOUT_SEC = 60;

  const _stopScanPolling = () => {
    if (scanPollingRef.current) { clearInterval(scanPollingRef.current); scanPollingRef.current = null; }
    if (scanTimeoutRef.current) { clearTimeout(scanTimeoutRef.current); scanTimeoutRef.current = null; }
    if (scanCountdownRef.current) { clearInterval(scanCountdownRef.current); scanCountdownRef.current = null; }
  };

  useEffect(() => {
    return () => {
      _stopScanPolling();
    };
  }, []);

  // Countdown timer hook — menjamin detik selalu berkurang mundur saat modal aktif
  useEffect(() => {
    if (!showScanCardModal || scanCountdown <= 0) return;

    const timer = setInterval(() => {
      setScanCountdown((prev) => {
        if (prev <= 1) {
          _stopScanPolling();
          setScanningEffect(false);
          setScanError('Waktu scan habis. Device belum mengirim file.');
          notify('Waktu scan habis. Silakan klik Mulai Listen Lagi atau pilih file manual.', false, 'Timeout Scan');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showScanCardModal, scanCountdown > 0]);

  const triggerScanCard = () => {
    _stopScanPolling();
    setScanError('');
    setScanningEffect(true);
    setShowScanCardModal(true);
    setScanCountdown(SCAN_TIMEOUT_SEC);

    // 1. Cek integrasi Anvieo Bridge Browser Extension (Direct eSCL Scan async non-blocking)
    if (typeof window !== 'undefined' && (window as any).AnvieoBridge) {
      (window as any).AnvieoBridge.scan({
        colorMode: 'RGB24',
        resolution: 200,
        source: 'Platen'
      }).then((bridgeRes: any) => {
        if (bridgeRes?.imageBase64) {
          _stopScanPolling();
          setScanningEffect(false);
          setShowScanCardModal(false);
          setGuestPhoto(bridgeRes.imageBase64);
          notify('Dokumen berhasil discan dari Device!', true, 'Scan Berhasil');
        }
      }).catch((err: any) => {
        console.warn('[Anvieo Bridge] Direct scan error, fallback to polling:', err);
      });
    }

    // 2. Polling backend /hotel/scan/latest setiap 2 detik
    const ts = Date.now() / 1000;
    setScanSinceTs(ts);
    scanPollingRef.current = setInterval(async () => {
      try {
        const resp = await api.get(`/hotel/scan/latest?since_ts=${ts}`);
        if (resp.data?.status === 'ok' && resp.data?.image_base64) {
          _stopScanPolling();
          setScanningEffect(false);
          setShowScanCardModal(false);
          setGuestPhoto(resp.data.image_base64);
          notify('Dokumen berhasil discan dari Device! Gambar muncul di foto tamu.', true, 'Scan Berhasil');
        }
      } catch {
        // Network error — continue polling
      }
    }, 2000);
  };

  // ----------------------------------------------------
  // Billing Formula Calculations (Sync with Hotel Configuration Master)
  // ----------------------------------------------------
  const billingCalculations = useMemo(() => {
    const effectiveRate = isCompRate ? 0 : nightlyRate;
    const standardRate = isCompRate ? 0 : (selectedRoom?.base_rate ?? effectiveRate);
    const baseRoomCharge =
      overrideRateWholeStay || nights <= 1
        ? effectiveRate * nights
        : effectiveRate + standardRate * (nights - 1);

    // Taxes (retrieved from master /hotel/configuration/rental-tax)
    const serviceRate = taxExemptService ? 0 : serviceRatePercent / 100;
    const vatRate = taxExemptVat ? 0 : vatRatePercent / 100;
    const luxuryRate = taxExemptLuxury ? 0 : luxuryRatePercent / 100;

    let totalService = 0;
    let totalVat = 0;
    let totalLuxury = 0;
    let totalRoomNet = 0;

    const discountedRoomCharge = Math.max(0, baseRoomCharge - roomDiscount);

    if (rateMode === 'inclusive') {
      // Inclusive formula: Rate offered is gross (already includes service, luxury & VAT)
      // e.g., Rate = $100 with 10% tax -> Net = $90.91, Tax = $9.09, Total Rate = $100.00
      const combinedMultiplier = (1 + serviceRate + luxuryRate) * (1 + vatRate);
      totalRoomNet = Math.round(discountedRoomCharge / (combinedMultiplier || 1));
      totalService = Math.round(totalRoomNet * serviceRate);
      totalLuxury = Math.round(totalRoomNet * luxuryRate);
      totalVat = Math.round((totalRoomNet + totalService + totalLuxury) * vatRate);
      // Reconcile rounding so totalRoomNet + totalTax equals discountedRoomCharge exactly
      const calcTax = totalService + totalVat + totalLuxury;
      if (totalRoomNet + calcTax !== discountedRoomCharge) {
        totalRoomNet = discountedRoomCharge - calcTax;
      }
    } else {
      // Exclusive formula: Rate offered is net, tax is added on top
      // e.g., Rate = $100 with 10% tax -> Net = $100, Tax = $10, Total Rate = $110.00
      totalRoomNet = discountedRoomCharge;
      totalService = Math.round(discountedRoomCharge * serviceRate);
      totalLuxury = Math.round(discountedRoomCharge * luxuryRate);
      totalVat = Math.round((discountedRoomCharge + totalService + totalLuxury) * vatRate);
    }

    const totalTax = totalService + totalVat + totalLuxury;
    const totalRate = rateMode === 'inclusive' ? discountedRoomCharge : (discountedRoomCharge + totalTax);
    const totalCharges = totalRate + extraCharges;
    const total = totalCharges;
    const totalWithDiscount = Math.max(0, total - flatDiscount);
    const balance = Math.round((totalWithDiscount - amountPaid - depositAmount + roundOff) * 100) / 100;

    return {
      baseRoomCharge,
      roomDiscount,
      totalRoomNet,
      totalService,
      totalLuxury,
      totalVat,
      totalTax,
      totalRate,
      extraCharges,
      total,
      totalCharges,
      flatDiscount,
      amountPaid,
      depositAmount,
      roundOff,
      totalWithDiscount,
      grandTotal: totalWithDiscount,
      balance
    };
  }, [
    isCompRate,
    nightlyRate,
    nights,
    overrideRateWholeStay,
    selectedRoom,
    taxExemptService,
    taxExemptVat,
    taxExemptLuxury,
    serviceRatePercent,
    vatRatePercent,
    luxuryRatePercent,
    rateMode,
    roomDiscount,
    extraCharges,
    flatDiscount,
    amountPaid,
    depositAmount,
    roundOff
  ]);

  // ----------------------------------------------------
  // Navigation between Wizard and Drawer
  // ----------------------------------------------------
  const handleWizardNext = () => {
    if (wizardStep === 1) {
      if (nights <= 0) {
        notify('Durasi inap minimal 1 malam', 'warning');
        return;
      }
      if (nightlyRate <= 0 || isCompRate || rateTypeId === 'rt-comp') {
        handleToggleCompRate(true);
      }
      // Saat masuk Step 2: jika ada initialRoomNumber dan filterSearch masih kosong,
      // otomatis isi filterSearch dengan nomor kamar dari timeline block
      if (initialRoomNumber && !filterSearch.trim()) {
        setFilterSearch(initialRoomNumber);
      }
      // Aktifkan filter available jika ada pre-selected room
      if (initialRoomNumber && filterAvailability === 'all') {
        setFilterAvailability('available');
      }
      setWizardStep(2);
    } else if (wizardStep === 2) {
      if (!selectedRoomId) {
        notify('Silakan pilih salah satu kamar bersih sebelum melanjutkan', 'warning');
        return;
      }
      setWizardStep(3);
    } else if (wizardStep === 3) {
      // Finish Wizard -> Open 95% Slider Drawer
      setIsDrawerOpen(true);
    }
  };

  const handleWizardBack = () => {
    if (wizardStep === 2) setWizardStep(1);
    if (wizardStep === 3) setWizardStep(2);
  };

  // ----------------------------------------------------
  // Check-In Execution (Final Submit)
  // ----------------------------------------------------
  const handleExecuteCheckIn = async () => {
    if (isDnrBlocked) {
      notify('Check-In Ditolak: Tamu berstatus Daftar Hitam (DNR Strict Block)', false);
      return;
    }
    if (!guestFirstName.trim() && !guestLastName.trim()) {
      notify('Nama tamu wajib diisi', false);
      return;
    }
    if (!selectedRoom) {
      notify('Kamar belum dipilih', false);
      return;
    }

    const nowIso = new Date().toISOString();
    const updatedAuditTrail = {
      ...(otherInfo?.audit_trail || initialReservation?.other_information?.audit_trail || {}),
      booked_by: (otherInfo?.audit_trail?.booked_by || initialReservation?.other_information?.audit_trail?.booked_by) || {
        ...currentUserStaff,
        timestamp: initialReservation?.created_at || nowIso
      },
      reserved_by: (otherInfo?.audit_trail?.reserved_by || initialReservation?.other_information?.audit_trail?.reserved_by) || {
        ...currentUserStaff,
        timestamp: initialReservation?.created_at || nowIso
      },
      check_in_by: {
        ...currentUserStaff,
        timestamp: nowIso
      }
    };
    const finalOtherInfo = {
      ...otherInfo,
      audit_trail: updatedAuditTrail
    };
    setOtherInfo(finalOtherInfo);

    if (initialReservation && initialReservation.status === 'confirmed') {
      setSubmitting(true);
      try {
        await api.post('/hotel/front-desk/check-in', {
          reservation_id: initialReservation.id,
          room_id: selectedRoom.id,
          other_information: finalOtherInfo
        });
      } catch (e) {
        notify(apiErrorMessage(e, 'Server menolak check-in. Status tamu tidak berubah.'), false, 'Check-In Gagal');
        return;
      } finally {
        setSubmitting(false);
      }
      notify(`Tamu ${guestFirstName} ${guestLastName} berhasil Check-In!`, 'success');
      if (onSuccess) onSuccess({ status: 'in_house' });
      handleCloseAll();
      return;
    }

    if (initialReservation && initialReservation.status === 'in_house') {
      try {
        await api.patch(`/hotel/reservations/${initialReservation.id}`, {
          shared_guests: sharedGuests,
          other_information: finalOtherInfo
        });
      } catch (e) {
        console.warn('Failed to update shared guests in database', e);
      }
      notify(`Data reservasi Kamar ${selectedRoom.room_number || initialReservation.room_number} berhasil diperbarui!`, 'success');
      if (onSuccess) onSuccess({ status: 'updated' });
      handleCloseAll();
      return;
    }

    setSubmitting(true);
    try {
      let currentGuestId = selectedGuestId;

      // Automatically register new guest in Guest Database if not already mapped
      if (!currentGuestId && (guestFirstName.trim() || guestLastName.trim())) {
        const fullName = `${guestSalutation ? guestSalutation + ' ' : ''}${guestFirstName.trim()} ${guestLastName.trim()}`.trim();
        const newGuestObj = {
          id: `gst-${Date.now()}`,
          salutation: guestSalutation || 'Bpk.',
          first_name: guestFirstName.trim(),
          last_name: guestLastName.trim(),
          full_name: fullName,
          identity_type: guestIdType || 'KTP',
          identity_number: guestIdNumber.trim() || '-',
          phone: guestPhone.trim() || '-',
          email: guestEmail.trim() || '-',
          vip_tier: 'REGULAR',
          is_blacklisted: false,
          lifetime_nights: nights || 1,
          lifetime_revenue: billingCalculations.grandTotal || 0,
          notes: `Tamu Baru dari Reservasi/Check-In Kamar ${selectedRoom.room_number}`
        };

        try {
          const guestRes: any = await api.post('/hotel/guests', {
            salutation: newGuestObj.salutation,
            first_name: newGuestObj.first_name,
            last_name: newGuestObj.last_name,
            phone: newGuestObj.phone !== '-' ? newGuestObj.phone : '',
            email: newGuestObj.email !== '-' ? newGuestObj.email : '',
            identity_type: newGuestObj.identity_type,
            identity_number: newGuestObj.identity_number !== '-' ? newGuestObj.identity_number : '',
            vip_tier: 'REGULAR',
            notes: newGuestObj.notes
          });
          if (guestRes && guestRes.id) {
            newGuestObj.id = guestRes.id;
            currentGuestId = guestRes.id;
          }
        } catch (apiErr) {
          console.warn('Auto-save to /hotel/guests saved locally', apiErr);
        }

        setGuestDatabaseList(prev => [newGuestObj, ...prev]);
        setSelectedGuestId(newGuestObj.id);
        currentGuestId = newGuestObj.id;
      }

      const payload = {
        guest_salutation: guestSalutation,
        guest_name: `${guestSalutation ? guestSalutation + ' ' : ''}${guestFirstName} ${guestLastName}`.trim(),
        guest_first_name: guestFirstName.trim(),
        guest_last_name: guestLastName.trim(),
        guest_id: currentGuestId || undefined,
        guest_phone: guestPhone,
        guest_email: guestEmail,
        guest_id_type: guestIdType,
        guest_id_number: guestIdNumber,
        guest_notes: selectedGuestId ? (remarks?.guest || '') : `Tamu Baru dari Reservasi/Check-In Kamar ${selectedRoom.room_number}`,
        room_id: selectedRoom.id,
        room_number: selectedRoom.room_number,
        room_type_name: selectedRoom.room_type_name,
        rate_type_id: rateTypeId,
        check_in_date: checkInDate,
        check_in_time: checkInTime,
        check_out_date: checkOutDate,
        check_out_time: checkOutTime,
        nights,
        adults,
        children,
        infants,
        nightly_rate: isCompRate ? 0 : nightlyRate,
        rate_mode: rateMode,
        override_rate_whole_stay: overrideRateWholeStay,
        tax_exempt: {
          luxury: taxExemptLuxury,
          vat: taxExemptVat,
          service: taxExemptService
        },
        market_place: selectedMarketPlace,
        business_source_id: selectedBusinessSourceId,
        commission_plan: commissionPlan,
        commission_value: commissionValue,
        settlement_category: settlementCategory,
        settlement_type_id: selectedSettlementTypeId,
        card_number: cardNumber,
        deposit_amount: depositAmount,
        flat_discount: flatDiscount,
        discount: roomDiscount,
        extra_charges: extraCharges,
        amount_paid: amountPaid,
        round_off: roundOff,
        balance_amount: billingCalculations.balance,
        stop_room_move: flagStopRoomMove,
        is_blocked: flagStopRoomMove,
        is_comp_rate: isCompRate,
        sub_source: selectedSubSource,
        apply_source_rate: applySourceRate,
        registration_no: docRegistrationNo,
        voucher_no: docVoucherNo,
        cancellation_no: docCancellationNo,
        remarks: remarks,
        bill_to: billTo,
        folio_no: folioNo,
        folio_transfer_target: folioTransferTarget,
        release_enabled: releaseEnabled,
        release_date: releaseDate,
        release_amount: releaseAmount,
        min_payment_extend: minPaymentExtend,
        shared_guests: sharedGuests,
        other_information: finalOtherInfo,
        cashier_name: typeof window !== 'undefined' ? (localStorage.getItem('anvieo_hotel_active_cashier') || 'Resepsionis 1 (Ahmad Fauzi)') : 'Resepsionis 1 (Ahmad Fauzi)',
        shift_name: 'Shift Pagi (07:00 - 15:00)',
        flags: {
          generate_bill_no: flagGenerateBill,
          show_rate_on_reg_card: flagShowRateOnReg,
          stop_room_move: flagStopRoomMove,
          is_blocked: flagStopRoomMove,
          suite_with: suiteWith,
          registration_no: docRegistrationNo,
          voucher_no: docVoucherNo
        }
      };

      const res: any = await api.post('/hotel/front-desk/walk-in', payload);
      if (res && res.guest_id && !selectedGuestId) {
        setSelectedGuestId(res.guest_id);
      }
      setSuccessResult(res || {
        status: 'success',
        reservation_no: `RSV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        room_number: selectedRoom.room_number,
        guest_name: payload.guest_name,
        balance: billingCalculations.balance
      });
      notify(payload.stop_room_move ? 'Bloking kamar berhasil dibuat!' : 'Reservasi / Check-In berhasil diproses! Data tamu tersimpan di database.');
      if (onSuccess) onSuccess(res);
    } catch (err: any) {
      console.error(err);
      const rawMsg = err?.message || 'Gagal memproses reservasi / check-in.';
      const cleanMsg = rawMsg
        .replace(/^Error:\s*/, '')
        .replace(/^[0-9]{3}\s+[A-Za-z\s]+:\s*/, '')
        .replace(/\s*\([A-Z]+\s+\/[^)]+\)$/, '');
      notify(cleanMsg || 'Gagal memproses reservasi.', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseAll = () => {
    setIsDrawerOpen(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Toast Notification (Bottom-Right Slide-in, Solid Colored Box, Word-Wrapping, High Z-Index 120000) */}
      {/* Standar Anvieo: LoadingOverlay saat fetch master data */}
      <LoadingOverlay loading={loadingMasters} text="Memuat master data hotel & tarif..." />

      {toast && (
        <div
          className={`erp-toast erp-toast-${toast.type} ${toast.type}`}
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            top: 'auto',
            left: 'auto',
            zIndex: 120000,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            width: 'auto',
            minWidth: 300,
            maxWidth: 'min(92vw, 560px)',
            height: 'auto',
            minHeight: 44,
            padding: '10px 16px',
            borderRadius: 8,
            boxSizing: 'border-box',
            background:
              toast.type === 'success' ? '#10b981' :
              toast.type === 'warning' ? '#f59e0b' :
              toast.type === 'info' ? '#3b82f6' :
              toast.type === 'purple' ? '#8b5cf6' :
              toast.type === 'neutral' ? '#475569' : '#ef4444',
            border:
              toast.type === 'success' ? '1px solid #059669' :
              toast.type === 'warning' ? '1px solid #d97706' :
              toast.type === 'info' ? '1px solid #2563eb' :
              toast.type === 'purple' ? '1px solid #7c3aed' :
              toast.type === 'neutral' ? '1px solid #334155' : '1px solid #dc2626',
            boxShadow: '0 10px 30px -5px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.2)',
            animation: 'erp-toast-slide-in 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
            pointerEvents: 'auto',
            cursor: 'pointer'
          }}
          onClick={() => setToast(null)}
        >
          <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, color: '#ffffff' }}>
            {toast.type === 'success' && <CheckCircle2 size={18} color="#ffffff" />}
            {toast.type === 'warning' && <AlertTriangle size={18} color="#ffffff" />}
            {toast.type === 'info' && <Info size={18} color="#ffffff" />}
            {(toast.type === 'error' || toast.type === 'danger') && <AlertCircle size={18} color="#ffffff" />}
            {toast.type === 'purple' && <Sparkles size={18} color="#ffffff" />}
            {toast.type === 'neutral' && <Info size={18} color="#ffffff" />}
          </div>
          <div
            className="erp-toast-message"
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              color: '#ffffff',
              whiteSpace: 'normal',
              wordBreak: 'break-word',
              overflowWrap: 'break-word',
              lineHeight: 1.4,
              flex: '1 1 auto'
            }}
          >
            {toast.msg}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setToast(null);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              cursor: 'pointer',
              padding: 0,
              marginLeft: 8,
              display: 'flex',
              alignItems: 'center',
              flexShrink: 0,
              opacity: 0.85
            }}
            title="Tutup"
          >
            <X size={15} color="#ffffff" />
          </button>
        </div>
      )}

      {/* Animation Style for Slide-in Toast from Bottom-Right */}
      <style>{`
        @keyframes erp-toast-slide-in {
          from {
            transform: translateX(120%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .folio-calc-table {
          width: 100%;
          border-collapse: collapse;
          border: 1px solid var(--border-strong, #b8c4ce);
          font-size: 11px;
          margin: 0;
        }
        .folio-calc-table td {
          border: 1px solid var(--border, #c5cbd2);
          padding: 3px 8px;
          line-height: 1.35;
        }
        .folio-calc-label {
          text-align: left;
          color: var(--text-main, #1e293b);
          background: var(--surface, #ffffff);
          white-space: nowrap;
        }
        .folio-calc-val {
          text-align: right;
          font-variant-numeric: tabular-nums;
          font-family: inherit;
          color: var(--text-main, #0f172a);
          background: #fffdf0;
        }
        :is(.dark, .dark *) .folio-calc-val {
          background: rgba(254, 252, 232, 0.05);
          color: #f1f5f9;
        }
        :is(.dark, .dark *) .folio-calc-label {
          background: var(--surface, #1e293b);
          color: #cbd5e1;
        }
        .folio-calc-roundoff-val {
          background: #ececec !important;
        }
        :is(.dark, .dark *) .folio-calc-roundoff-val {
          background: rgba(148, 163, 184, 0.18) !important;
        }
        .folio-calc-bold {
          font-weight: 700;
        }
        .folio-calc-balance {
          font-weight: 800;
        }
        .stay-info-locked-input:disabled {
          color: var(--text-main, #0f172a) !important;
          -webkit-text-fill-color: var(--text-main, #0f172a) !important;
          opacity: 1 !important;
          font-weight: 700 !important;
          border-color: var(--border, #cbd5e1) !important;
          background: var(--surface-hover, #f1f5f9) !important;
        }
        :is(.dark, .dark *) .stay-info-locked-input:disabled {
          color: #f8fafc !important;
          -webkit-text-fill-color: #f8fafc !important;
          background: rgba(255, 255, 255, 0.06) !important;
          border-color: #334155 !important;
        }
        .stay-info-locked-input::-webkit-datetime-edit,
        .stay-info-locked-input::-webkit-datetime-edit-fields-wrapper,
        .stay-info-locked-input::-webkit-datetime-edit-text,
        .stay-info-locked-input::-webkit-datetime-edit-month-field,
        .stay-info-locked-input::-webkit-datetime-edit-day-field,
        .stay-info-locked-input::-webkit-datetime-edit-year-field,
        .stay-info-locked-input::-webkit-datetime-edit-hour-field,
        .stay-info-locked-input::-webkit-datetime-edit-minute-field {
          color: var(--text-main, #0f172a) !important;
          -webkit-text-fill-color: var(--text-main, #0f172a) !important;
          opacity: 1 !important;
          font-weight: 700 !important;
        }
        :is(.dark, .dark *) .stay-info-locked-input::-webkit-datetime-edit,
        :is(.dark, .dark *) .stay-info-locked-input::-webkit-datetime-edit-fields-wrapper,
        :is(.dark, .dark *) .stay-info-locked-input::-webkit-datetime-edit-text,
        :is(.dark, .dark *) .stay-info-locked-input::-webkit-datetime-edit-month-field,
        :is(.dark, .dark *) .stay-info-locked-input::-webkit-datetime-edit-day-field,
        :is(.dark, .dark *) .stay-info-locked-input::-webkit-datetime-edit-year-field,
        :is(.dark, .dark *) .stay-info-locked-input::-webkit-datetime-edit-hour-field,
        :is(.dark, .dark *) .stay-info-locked-input::-webkit-datetime-edit-minute-field {
          color: #f8fafc !important;
          -webkit-text-fill-color: #f8fafc !important;
        }

        /* ═══════════════════════════════════════════════════════════
           GOLDEN CROWN VIP BADGE (MENGKILAT / SHIMMERING GLOSS)
           ═══════════════════════════════════════════════════════════ */
        @keyframes goldShineSweep {
          0% {
            transform: translateX(-160%) skewX(-25deg);
            opacity: 0;
          }
          15% {
            opacity: 1;
          }
          45% {
            transform: translateX(280%) skewX(-25deg);
            opacity: 1;
          }
          46%, 100% {
            transform: translateX(280%) skewX(-25deg);
            opacity: 0;
          }
        }

        @keyframes goldPulseGlow {
          0%, 100% {
            box-shadow: 0 0 6px rgba(245, 158, 11, 0.45), 0 1px 3px rgba(0, 0, 0, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.7);
            border-color: #f59e0b;
          }
          50% {
            box-shadow: 0 0 16px rgba(245, 158, 11, 0.9), 0 0 5px rgba(251, 191, 36, 1), 0 1px 4px rgba(0, 0, 0, 0.4), inset 0 1px 2px rgba(255, 255, 255, 0.95);
            border-color: #fbbf24;
          }
        }

        @keyframes crownFloat {
          0%, 100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-1px) rotate(-4deg);
          }
        }

        @keyframes sparkleTwinkle {
          0%, 100% {
            opacity: 0.35;
            transform: scale(0.85) rotate(0deg);
          }
          50% {
            opacity: 1;
            transform: scale(1.2) rotate(45deg);
          }
        }

        .golden-crown-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 1.5px 7px 1.5px 6px;
          border-radius: 20px;
          background: linear-gradient(135deg, #78350f 0%, #b45309 25%, #d97706 60%, #f59e0b 85%, #fbbf24 100%);
          border: 1px solid #f59e0b;
          color: #ffffff;
          font-size: 9.5px;
          font-weight: 800;
          letter-spacing: 0.4px;
          text-transform: uppercase;
          position: relative;
          overflow: hidden;
          cursor: pointer;
          user-select: none;
          animation: goldPulseGlow 2.8s infinite ease-in-out;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.7);
          flex-shrink: 0;
          transition: transform 0.15s ease, filter 0.15s ease;
          line-height: 1.3;
        }

        .golden-crown-badge:hover {
          transform: translateY(-1px) scale(1.03);
          filter: brightness(1.15);
        }

        .golden-crown-badge:active {
          transform: translateY(0) scale(0.98);
        }

        .golden-crown-badge-nowording {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 3px;
          height: 20px;
          padding: 0 6px;
          border-radius: 9999px;
          background: linear-gradient(135deg, #78350f 0%, #b45309 25%, #d97706 60%, #f59e0b 85%, #fbbf24 100%);
          border: 1px solid #fde047;
          box-shadow: 0 0 10px rgba(245, 158, 11, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.6);
          position: relative;
          overflow: hidden;
          cursor: pointer;
          user-select: none;
          animation: goldPulseGlow 2.8s infinite ease-in-out;
          flex-shrink: 0;
          transition: transform 0.15s ease, filter 0.15s ease, box-shadow 0.15s ease;
        }

        .golden-crown-badge-nowording:hover {
          transform: translateY(-1px) scale(1.08);
          filter: brightness(1.2);
          box-shadow: 0 0 14px rgba(245, 158, 11, 0.65), inset 0 1px 2px rgba(255, 255, 255, 0.8);
        }

        .golden-crown-badge-nowording:active {
          transform: translateY(0) scale(0.96);
        }

        .gold-shine-sweep {
          position: absolute;
          top: -40%;
          left: -40%;
          width: 50%;
          height: 180%;
          background: linear-gradient(
            90deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(255, 255, 255, 0.45) 30%,
            rgba(255, 255, 255, 0.95) 50%,
            rgba(255, 255, 255, 0.45) 70%,
            rgba(255, 255, 255, 0) 100%
          );
          filter: blur(0.5px);
          animation: goldShineSweep 2.5s infinite cubic-bezier(0.4, 0, 0.2, 1);
          pointer-events: none;
        }

        .golden-crown-icon {
          color: #fef08a;
          filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.8));
          animation: crownFloat 2.2s ease-in-out infinite;
          flex-shrink: 0;
        }

        .golden-crown-text {
          font-weight: 800;
          color: #ffffff;
          letter-spacing: 0.3px;
          white-space: nowrap;
        }

        .golden-sparkle-icon {
          color: #fef08a;
          filter: drop-shadow(0 0 2px rgba(251, 191, 36, 0.9));
          animation: sparkleTwinkle 1.8s ease-in-out infinite;
          flex-shrink: 0;
        }

        .btn-mark-vip-subtle {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 1.5px 7px;
          border-radius: 12px;
          border: 1px dashed rgba(217, 119, 6, 0.45);
          background: rgba(245, 158, 11, 0.08);
          color: #d97706;
          font-size: 9.5px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
          line-height: 1.2;
        }

        .btn-mark-vip-subtle:hover {
          background: rgba(245, 158, 11, 0.2);
          border-color: #d97706;
          color: #b45309;
          transform: translateY(-0.5px);
        }

        :is(.dark, .dark *) .btn-mark-vip-subtle {
          background: rgba(245, 158, 11, 0.12);
          color: #fbbf24;
          border-color: rgba(245, 158, 11, 0.5);
        }

        :is(.dark, .dark *) .btn-mark-vip-subtle:hover {
          background: rgba(245, 158, 11, 0.25);
          color: #fef08a;
          border-color: #fbbf24;
        }
      `}</style>

      {/* Centered Alert Modal (for explicit confirmation modals) */}
      {alertModal && alertModal.isOpen && (
        <div
          className="erp-overlay"
          style={{
            zIndex: 11000,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 440,
              width: '100%',
              borderRadius: 12,
              padding: 0,
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              border: '1px solid var(--border)',
              background: 'var(--surface)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div
              style={{
                padding: '18px 22px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 14,
                background: 'var(--surface)'
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: alertModal.ok ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                  color: alertModal.ok ? '#10b981' : '#ef4444'
                }}
              >
                {alertModal.ok ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
              </div>
              <div style={{ flex: 1 }}>
                <h4
                  style={{
                    margin: '0 0 6px',
                    fontSize: 15,
                    fontWeight: 700,
                    color: 'var(--text-main)'
                  }}
                >
                  {alertModal.title}
                </h4>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    lineHeight: 1.5,
                    color: 'var(--text-sub)'
                  }}
                >
                  {alertModal.message}
                </p>
              </div>
            </div>
            <div
              style={{
                padding: '12px 22px',
                background: 'var(--surface-hover)',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8
              }}
            >
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                style={{ height: 32, padding: '0 22px', fontSize: 13, fontWeight: 600 }}
                autoFocus
                onClick={() => setAlertModal(null)}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          TAHAP 1: MODAL DIALOG WIZARD (CENTER, WIDTH: ~900PX)
          ════════════════════════════════════════════════════════════════ */}
      {!effectiveDrawerOpen && (
        <div className="erp-overlay" style={{ zIndex: 9999 }}>
          <div
            className="erp-modal"
            style={{
              maxWidth: 1012,
              width: '94vw',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              padding: 0,
              overflow: 'hidden',
              borderRadius: 12,
              border: '1px solid var(--border)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Wizard Header */}
            <div
              className="erp-modal-header"
              style={{
                padding: '14px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: 'rgba(37, 99, 235, 0.12)',
                      color: 'var(--brand)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <DoorOpen size={18} />
                  </div>
                  <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                    {isInsertTransaction ? 'Insert Transaction Wizard (Check-in Tanggal Lampau / Backdate)' : 'Walk In Wizard'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={onClose}
                title="Tutup Modal"
                style={{ width: 32, height: 32 }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Wizard Container: Sidebar + Content */}
            <div style={{ display: 'flex', flex: 1, minHeight: 460, overflow: 'hidden' }}>
              {/* Stepper Sidebar */}
              <div
                style={{
                  width: 220,
                  background: 'var(--surface-hover, rgba(0,0,0,0.03))',
                  borderRight: '1px solid var(--border)',
                  padding: '20px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  flexShrink: 0
                }}
              >
                {[
                  { step: 1, title: 'Walk In Info', desc: 'Durasi, tamu, pajak', icon: Calendar },
                  { step: 2, title: 'Select Room', desc: 'Kamar bersih & siap', icon: BedDouble },
                  { step: 3, title: 'Business Source', desc: 'Pasar & komisi agen', icon: Globe }
                ].map(s => {
                  const Icon = s.icon;
                  const isActive = wizardStep === s.step;
                  const isCompleted = wizardStep > s.step;
                  return (
                    <div
                      key={s.step}
                      onClick={() => {
                        if (isCompleted) setWizardStep(s.step as any);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: isActive ? 'var(--brand)' : isCompleted ? 'rgba(37, 99, 235, 0.08)' : 'transparent',
                        color: isActive ? '#ffffff' : 'var(--text-main)',
                        cursor: isCompleted ? 'pointer' : 'default',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          background: isActive ? '#ffffff' : isCompleted ? 'var(--brand)' : 'var(--border)',
                          color: isActive ? 'var(--brand)' : isCompleted ? '#ffffff' : 'var(--text-sub)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 11,
                          fontWeight: 700,
                          flexShrink: 0,
                          marginTop: 1
                        }}
                      >
                        {isCompleted ? <Check size={13} /> : s.step}
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>Step {s.step}</div>
                        <div style={{ fontSize: 11, opacity: isActive ? 0.9 : 0.7 }}>{s.title}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Wizard Body Content */}
              <div
                style={{
                  flex: 1,
                  padding: '14px 18px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10
                }}
              >
                {/* ────────────────────────────────────────────────────────
                    STEP 1: SELECT WALK IN INFO (COMPACT PMS DESKTOP STYLE - BALANCED 2-ROW)
                    ──────────────────────────────────────────────────────── */}
                {wizardStep === 1 && (
                  <div
                    style={{
                      width: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                      padding: '4px 0'
                    }}
                  >
                    {/* Row 1: Stay & Occupancy (Left, Expanded) + Tax Exempt (Right, Compact) */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 240px', gap: 14, alignItems: 'stretch' }}>
                      {/* Left: Stay & Occupancy Controls */}
                      <div
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: 6,
                          background: 'var(--surface)',
                          padding: '10px 14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 9,
                          justifyContent: 'space-between'
                        }}
                      >
                        {/* Row 0: Arrival Date (Pop-up Calendar - Allows past dates for Insert Transaction) */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <label style={{ width: 85, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                            Arrival
                          </label>
                          <input
                            type="date"
                            className="erp-input"
                            style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 8px' }}
                            value={checkInDate}
                            disabled={readOnly}
                            onChange={e => handleCheckInDateChange(e.target.value)}
                            title="Tanggal Kedatangan (Pilih tanggal lampau untuk Insert Transaction)"
                            required
                          />
                          {isInsertTransaction && (
                            <span className="chip chip-warning" style={{ fontSize: 10, height: 24, padding: '0 6px', flexShrink: 0, fontWeight: 600 }}>
                              Backdate
                            </span>
                          )}
                        </div>

                        {/* Row 1: Rate Type */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <label style={{ width: 85, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                            Rate Type
                          </label>
                          <select
                            className="erp-select"
                            style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 8px' }}
                            value={rateTypeId}
                            onChange={e => handleRateTypeChange(e.target.value)}
                          >
                            {rateTypes.map(rt => (
                              <option key={rt.id} value={rt.id}>
                                {rt.name}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            className="erp-input"
                            readOnly
                            value={rateTypeDuration}
                            title="Durasi Hari"
                            style={{
                              width: 38,
                              height: 28,
                              textAlign: 'center',
                              fontSize: 12,
                              padding: '0 2px',
                              background: 'var(--surface-hover)',
                              cursor: 'not-allowed',
                              flexShrink: 0
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleToggleCompRate(!isCompRate)}
                            className="erp-btn"
                            style={{
                              height: 28,
                              fontSize: 11.5,
                              padding: '0 8px',
                              background: isCompRate ? 'rgba(16, 185, 129, 0.15)' : 'var(--surface-hover)',
                              color: isCompRate ? '#059669' : 'var(--text-sub)',
                              border: isCompRate ? '1.5px solid #10b981' : '1px solid var(--border-color)',
                              fontWeight: 600,
                              borderRadius: 6,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              flexShrink: 0
                            }}
                            title="Klik untuk memilih / membatalkan Complimentary Rate (Bebas Biaya Kamar)"
                          >
                            <span>🎁 Comp. Rate</span>
                            {isCompRate && (
                              <span style={{ fontSize: 9.5, background: '#10b981', color: '#fff', padding: '1px 4px', borderRadius: 4 }}>
                                AKTIF
                              </span>
                            )}
                          </button>
                        </div>

                        {/* Row 2: Departure Date & Nights */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <label style={{ width: 85, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                            Departure
                          </label>
                          <input
                            type="date"
                            className="erp-input"
                            style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 8px' }}
                            value={checkOutDate}
                            min={checkInDate}
                            disabled={readOnly}
                            onChange={e => handleDepartureDateChange(e.target.value)}
                            required
                          />
                          <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-main)', marginLeft: 8, flexShrink: 0 }}>
                            Nights
                          </label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                            <button
                              type="button"
                              onClick={() => handleNightsChange(nights - 1)}
                              disabled={readOnly || nights <= 1}
                              title="Kurangi 1 Malam"
                              style={{
                                width: 24,
                                height: 28,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: '1px solid var(--border)',
                                borderRadius: 4,
                                background: (readOnly || nights <= 1) ? 'var(--surface-hover)' : 'var(--surface)',
                                color: (readOnly || nights <= 1) ? 'var(--text-muted)' : 'var(--text-main)',
                                cursor: (readOnly || nights <= 1) ? 'not-allowed' : 'pointer',
                                padding: 0
                              }}
                            >
                              <Minus size={12} />
                            </button>
                            <input
                              type="number"
                              className="erp-input"
                              style={{ width: 44, height: 28, textAlign: 'center', fontSize: 12, padding: '2px 2px' }}
                              value={nights}
                              min={1}
                              max={365}
                              disabled={readOnly}
                              onChange={e => handleNightsChange(e.target.value)}
                            />
                            <button
                              type="button"
                              onClick={() => handleNightsChange(nights + 1)}
                              disabled={readOnly}
                              title="Tambah 1 Malam"
                              style={{
                                width: 24,
                                height: 28,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: '1px solid var(--border)',
                                borderRadius: 4,
                                background: readOnly ? 'var(--surface-hover)' : 'var(--surface)',
                                color: readOnly ? 'var(--text-muted)' : 'var(--text-main)',
                                cursor: readOnly ? 'not-allowed' : 'pointer',
                                padding: 0
                              }}
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                        </div>

                        {/* Row 3: No of Adult, Child (> 5 th), Balita (<= 5 th) */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                              Adult
                            </label>
                            <input
                              type="number"
                              className="erp-input"
                              style={{ width: 52, height: 28, textAlign: 'center', fontSize: 12, padding: '2px 4px', flexShrink: 0 }}
                              value={adults}
                              min={1}
                              onChange={e => setAdults(Math.max(1, parseInt(e.target.value) || 1))}
                              title="Dewasa (Minimal 1)"
                            />
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                              Anak (&gt;5 th)
                            </label>
                            <input
                              type="number"
                              className="erp-input"
                              style={{ width: 52, height: 28, textAlign: 'center', fontSize: 12, padding: '2px 4px', flexShrink: 0 }}
                              value={children}
                              min={0}
                              onChange={e => setChildren(Math.max(0, parseInt(e.target.value) || 0))}
                              title="Anak di atas 5 tahun"
                            />
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                              Balita (&le;5 th)
                            </label>
                            <input
                              type="number"
                              className="erp-input"
                              style={{ width: 52, height: 28, textAlign: 'center', fontSize: 12, padding: '2px 4px', flexShrink: 0 }}
                              value={infants}
                              min={0}
                              onChange={e => setInfants(Math.max(0, parseInt(e.target.value) || 0))}
                              title="Balita / Bayi (<= 5 tahun)"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Right: Tax Exempt Group Box (Compact Width) */}
                      <div
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: 6,
                          overflow: 'hidden',
                          background: 'var(--surface)',
                          display: 'flex',
                          flexDirection: 'column'
                        }}
                      >
                        <div
                          style={{
                            padding: '5px 10px',
                            background: 'var(--surface-hover)',
                            borderBottom: '1px solid var(--border)',
                            fontSize: 12,
                            fontWeight: 700,
                            color: 'var(--text-main)'
                          }}
                        >
                          Tax Exempt
                        </div>
                        <div
                          style={{
                            padding: '10px 12px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                            flex: 1,
                            justifyContent: 'center'
                          }}
                        >
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                            <input
                              type="checkbox"
                              checked={taxExemptLuxury}
                              onChange={e => setTaxExemptLuxury(e.target.checked)}
                              style={{ margin: 0, cursor: 'pointer' }}
                            />
                            <span>Luxury Tax</span>
                          </label>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                            <input
                              type="checkbox"
                              checked={taxExemptVat}
                              onChange={e => setTaxExemptVat(e.target.checked)}
                              style={{ margin: 0, cursor: 'pointer' }}
                            />
                            <span>VAT</span>
                          </label>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                            <input
                              type="checkbox"
                              checked={taxExemptService}
                              onChange={e => setTaxExemptService(e.target.checked)}
                              style={{ margin: 0, cursor: 'pointer' }}
                            />
                            <span>Service Charge</span>
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Row 2: Inclusive/Exclusive Tax Group Box (Full Width) */}
                    <div
                      style={{
                        border: '1px solid var(--border)',
                        borderRadius: 6,
                        overflow: 'hidden',
                        background: 'var(--surface)'
                      }}
                    >
                      <div
                        style={{
                          padding: '5px 10px',
                          background: 'var(--surface-hover)',
                          borderBottom: '1px solid var(--border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between'
                        }}
                      >
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                          Inclusive/Exclusive Tax
                        </span>
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 11.5,
                            cursor: 'pointer',
                            userSelect: 'none',
                            fontWeight: 600,
                            color: isCompRate ? '#10b981' : 'var(--text-main)'
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isCompRate}
                            onChange={e => handleToggleCompRate(e.target.checked)}
                            style={{ margin: 0, accentColor: '#10b981', cursor: 'pointer' }}
                          />
                          <span>Comp. Rate</span>
                        </label>
                      </div>
                      <div
                        style={{
                          padding: '8px 12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                          ...(isCompRate
                            ? {
                                opacity: 0.85
                              }
                            : {})
                        }}
                      >
                        {/* Radio options */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: isCompRate ? 'not-allowed' : 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                            <input
                              type="radio"
                              name="rateMode"
                              disabled={isCompRate}
                              checked={rateMode === 'inclusive'}
                              onChange={() => setRateMode('inclusive')}
                              style={{ margin: 0, cursor: isCompRate ? 'not-allowed' : 'pointer', accentColor: 'var(--brand)' }}
                            />
                            <span>Rate Inclusive Tax</span>
                          </label>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: isCompRate ? 'not-allowed' : 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                            <input
                              type="radio"
                              name="rateMode"
                              disabled={isCompRate}
                              checked={rateMode === 'exclusive'}
                              onChange={() => setRateMode('exclusive')}
                              style={{ margin: 0, cursor: isCompRate ? 'not-allowed' : 'pointer', accentColor: 'var(--brand)' }}
                            />
                            <span>Rate Exclusive Tax</span>
                          </label>
                        </div>

                        {/* Rate input row */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <label style={{ width: 45, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                            Rate
                          </label>
                          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: 170, flexShrink: 0 }}>
                            <span
                              style={{
                                position: 'absolute',
                                left: 8,
                                fontSize: 11,
                                fontWeight: 700,
                                color: 'var(--text-sub)',
                                pointerEvents: 'none',
                                userSelect: 'none'
                              }}
                            >
                              Rp
                            </span>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="0"
                              value={isCompRate ? '0' : (nightlyRate > 0 ? new Intl.NumberFormat('id-ID').format(nightlyRate) : '')}
                              disabled={isCompRate}
                              onChange={e => {
                                const raw = e.target.value.replace(/[^0-9]/g, '');
                                const parsed = raw ? parseInt(raw, 10) : 0;
                                setNightlyRate(parsed);
                                if (parsed <= 0) {
                                  handleToggleCompRate(true);
                                }
                              }}
                              style={{
                                height: 28,
                                paddingLeft: 28,
                                paddingRight: 8,
                                fontSize: 12,
                                fontWeight: 600,
                                textAlign: 'right',
                                width: '100%',
                                borderColor: isCompRate ? '#10b981' : undefined,
                                background: isCompRate ? 'rgba(16, 185, 129, 0.06)' : undefined,
                                cursor: isCompRate ? 'not-allowed' : 'text',
                                fontVariantNumeric: 'tabular-nums'
                              }}
                            />
                          </div>
                          {isCompRate ? (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#059669', fontWeight: 600 }}>
                              <span>✓ Complimentary / Gratis (Rp 0)</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleToggleCompRate(false);
                                }}
                                style={{
                                  background: '#eff6ff',
                                  border: '1px solid #bfdbfe',
                                  borderRadius: 4,
                                  color: '#1d4ed8',
                                  cursor: 'pointer',
                                  fontSize: 11,
                                  fontWeight: 600,
                                  padding: '2px 8px'
                                }}
                              >
                                Ganti Tarif
                              </button>
                            </div>
                          ) : nightlyRate <= 0 ? (
                            <span style={{ fontSize: 11, color: '#d97706', fontWeight: 500 }}>
                              * Tarif 0 otomatis diproses sebagai Complimentary Rate
                            </span>
                          ) : null}
                        </div>

                        {/* Live calculation breakdown preview for Inclusive vs Exclusive */}
                        {!isCompRate && nightlyRate > 0 && (
                          <div
                            style={{
                              fontSize: 11,
                              background: rateMode === 'inclusive' ? 'rgba(59, 130, 246, 0.06)' : 'rgba(16, 185, 129, 0.06)',
                              border: `1px solid ${rateMode === 'inclusive' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(16, 185, 129, 0.2)'}`,
                              borderRadius: 4,
                              padding: '4px 8px',
                              marginTop: 2,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6
                            }}
                          >
                            <span style={{ fontWeight: 700, color: rateMode === 'inclusive' ? 'var(--brand)' : '#059669' }}>
                              {rateMode === 'inclusive' ? 'Formula Inclusive Tax:' : 'Formula Exclusive Tax:'}
                            </span>
                            {rateMode === 'inclusive' ? (
                              <span style={{ color: 'var(--text-main)' }}>
                                Tarif Netto <strong>Rp {billingCalculations.totalRoomNet.toLocaleString('id-ID')}</strong> + Pajak ({billingCalculations.totalTax.toLocaleString('id-ID')}) = Total Rate <strong>Rp {nightlyRate.toLocaleString('id-ID')}</strong> (Termasuk Pajak)
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-main)' }}>
                                Tarif Dasar <strong>Rp {nightlyRate.toLocaleString('id-ID')}</strong> + Pajak ({billingCalculations.totalTax.toLocaleString('id-ID')}) = Total Rate <strong>Rp {billingCalculations.totalRate.toLocaleString('id-ID')}</strong> (Sebelum Pajak)
                              </span>
                            )}
                          </div>
                        )}

                        {/* Checklist Override Rate for Whole Stay */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                          <label
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              fontSize: 12,
                              cursor: isCompRate ? 'not-allowed' : 'pointer',
                              userSelect: 'none',
                              color: 'var(--text-main)'
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={overrideRateWholeStay}
                              disabled={isCompRate}
                              onChange={e => setOverrideRateWholeStay(e.target.checked)}
                              style={{ margin: 0, cursor: isCompRate ? 'not-allowed' : 'pointer', accentColor: 'var(--brand)' }}
                            />
                            <span style={{ fontWeight: 500 }}>Override rate for whole stay</span>
                          </label>
                          <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                            {overrideRateWholeStay
                              ? '(Tarif ini berlaku untuk seluruh malam menginap)'
                              : '(Tarif ini hanya berlaku untuk malam pertama)'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ────────────────────────────────────────────────────────
                    STEP 2: SELECT ROOM
                    ──────────────────────────────────────────────────────── */}
                {wizardStep === 2 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {/* Search Criteria Box (No reload/search buttons - fully reactive onchange) */}
                    <div
                      className="erp-card"
                      style={{
                        padding: 0,
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        overflow: 'hidden',
                        background: 'var(--surface)'
                      }}
                    >
                      {/* Search Criteria Header */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '6px 12px',
                          background: 'var(--surface-hover)',
                          borderBottom: '1px solid var(--border)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                            Pencarian Kamar
                          </span>
                          <span className="chip chip-info" style={{ fontSize: 10, padding: '1px 7px' }}>
                            Periode Inap: {checkInDate} s/d {checkOutDate} ({nights} Malam)
                          </span>
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          Tersedia: <strong style={{ color: 'var(--brand)' }}>
                            {filteredRooms.filter(r => getRoomPeriodStatus(r, checkInDate, checkOutDate).isAvailable).length}
                          </strong> dari {filteredRooms.length} Kamar
                        </span>
                      </div>

                      {/* Search Criteria Form Fields */}
                      <div
                        style={{
                          padding: '8px 12px',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                          gap: '6px 16px',
                          alignItems: 'center'
                        }}
                      >
                        {/* Row 1, Col 1: Room Type */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <label style={{ width: 85, fontSize: 11.5, fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                            Room Type
                          </label>
                          <select
                            className="erp-select"
                            style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 8px' }}
                            value={filterRoomType}
                            onChange={e => setFilterRoomType(e.target.value)}
                          >
                            <option value="all">-- All --</option>
                            {roomTypes.map(rt => (
                              <option key={rt.id} value={rt.name}>
                                {rt.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Row 1, Col 2: Room Name / No */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <label style={{ width: 85, fontSize: 11.5, fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                            No. Kamar
                          </label>
                          <input
                            type="text"
                            className="erp-input"
                            style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 8px' }}
                            placeholder="Cari nomor kamar..."
                            value={filterSearch}
                            onChange={e => setFilterSearch(e.target.value)}
                          />
                        </div>

                        {/* Row 2, Col 1: Room Amenity */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <label style={{ width: 85, fontSize: 11.5, fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                            Amenity
                          </label>
                          <select
                            className="erp-select"
                            style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 8px' }}
                            value={filterAmenity}
                            onChange={e => setFilterAmenity(e.target.value)}
                          >
                            <option value="all">Semua Fasilitas</option>
                            {amenityList.map(a => (
                              <option key={a} value={a}>
                                {a}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Row 2, Col 2: Room Owner */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <label style={{ width: 85, fontSize: 11.5, fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                            Room Owner
                          </label>
                          <select
                            className="erp-select"
                            style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 8px' }}
                            value={filterOwner}
                            onChange={e => setFilterOwner(e.target.value)}
                          >
                            <option value="all">Semua Pemilik</option>
                            {ownerList.map(o => (
                              <option key={o} value={o}>
                                {o}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Row 3, Col 1: HK Status */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <label style={{ width: 85, fontSize: 11.5, fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                            HK Status
                          </label>
                          <select
                            className="erp-select"
                            style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 8px' }}
                            value={filterHkStatus}
                            onChange={e => setFilterHkStatus(e.target.value)}
                          >
                            <option value="all">-- All HK Status --</option>
                            <option value="clean">Clean</option>
                            <option value="inspected">Inspected</option>
                            <option value="dirty">Dirty</option>
                          </select>
                        </div>

                        {/* Row 3, Col 2: Availability Status for selected stay period */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <label style={{ width: 85, fontSize: 11.5, fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                            Status Inap
                          </label>
                          <select
                            className="erp-select"
                            style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 8px' }}
                            value={filterAvailability}
                            onChange={e => setFilterAvailability(e.target.value as 'all' | 'available' | 'occupied')}
                          >
                            <option value="all">Semua Kamar (Tersedia & Terisi)</option>
                            <option value="available">Hanya Kamar Tersedia</option>
                            <option value="occupied">Kamar Terisi / Dipesan</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Room Availability Hierarchical Table */}
                    <div
                      className="erp-card"
                      style={{
                        maxHeight: 280,
                        overflowY: 'auto',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        padding: 0,
                        background: 'var(--surface)'
                      }}
                    >
                      <table className="erp-table" style={{ margin: 0, width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)' }}>
                            <th style={{ padding: '6px 12px', fontSize: 11.5, textAlign: 'left', fontWeight: 700, width: '22%' }}>
                              Room Type
                            </th>
                            <th style={{ padding: '6px 12px', fontSize: 11.5, textAlign: 'left', fontWeight: 700, width: '15%' }}>
                              No. Kamar
                            </th>
                            <th style={{ padding: '6px 12px', fontSize: 11.5, textAlign: 'left', fontWeight: 700, width: '15%' }}>
                              Lantai / Alias
                            </th>
                            <th style={{ padding: '6px 12px', fontSize: 11.5, textAlign: 'left', fontWeight: 700, width: '20%' }}>
                              Status Tgl Inap
                            </th>
                            <th style={{ padding: '6px 12px', fontSize: 11.5, textAlign: 'left', fontWeight: 700, width: '16%' }}>
                              Tarif / Malam
                            </th>
                            <th style={{ padding: '6px 12px', fontSize: 11.5, textAlign: 'left', fontWeight: 700, width: '12%' }}>
                              HK Status
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.keys(groupedRooms).length === 0 ? (
                            <tr>
                              <td colSpan={6} style={{ textAlign: 'center', padding: '24px 10px', color: 'var(--text-sub)', fontSize: 12 }}>
                                Tidak ada kamar yang cocok dengan kriteria pencarian.
                              </td>
                            </tr>
                          ) : (
                            Object.entries(groupedRooms).map(([typeName, rList]) => (
                              <React.Fragment key={typeName}>
                                {/* Room Type Section Header Divider */}
                                <tr key={`group-${typeName}`} style={{ background: 'transparent' }}>
                                  <td colSpan={6} style={{ padding: '6px 12px 2px 12px', border: 'none' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                      <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--brand)', whiteSpace: 'nowrap' }}>
                                        {typeName}
                                      </span>
                                      <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                                    </div>
                                  </td>
                                </tr>

                                {/* Room Rows */}
                                {rList.map(r => {
                                  const isSelected = selectedRoomId === r.id;
                                  const periodStatus = getRoomPeriodStatus(r, checkInDate, checkOutDate);
                                  return (
                                    <tr
                                      key={r.id}
                                      onClick={() => handleSelectRoom(r)}
                                      onDoubleClick={() => {
                                        handleSelectRoom(r);
                                        setWizardStep(3);
                                      }}
                                      style={{
                                        cursor: 'pointer',
                                        background: isSelected ? 'rgba(37, 99, 235, 0.12)' : (!periodStatus.isAvailable ? 'rgba(239, 68, 68, 0.04)' : undefined),
                                        userSelect: 'none',
                                        transition: 'background 0.1s ease'
                                      }}
                                    >
                                      <td style={{
                                        padding: '6px 12px',
                                        fontSize: 12,
                                        fontWeight: isSelected ? 600 : 400,
                                        color: isSelected ? 'var(--brand)' : 'var(--text-main)',
                                        borderLeft: isSelected ? '3px solid var(--brand)' : '3px solid transparent'
                                      }}>
                                        {r.room_type_name}
                                      </td>
                                      <td style={{
                                        padding: '6px 12px',
                                        fontSize: 12,
                                        fontWeight: 700,
                                        color: isSelected ? 'var(--brand)' : 'var(--text-main)'
                                      }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                          <span>{r.room_number}</span>
                                          {isSelected && (
                                            <span className="chip chip-info" style={{ fontSize: 9.5, padding: '0 5px', height: 16, lineHeight: '16px' }}>
                                              Terpilih
                                            </span>
                                          )}
                                        </div>
                                      </td>
                                      <td style={{ padding: '6px 12px', fontSize: 12, color: 'var(--text-sub)' }}>
                                        {r.alias || (r.floor_number ? `Lt. ${r.floor_number}` : '-')}
                                      </td>
                                      <td style={{ padding: '6px 12px', fontSize: 11 }}>
                                        <span
                                          className={`chip ${periodStatus.badgeClass}`}
                                          style={{ fontSize: 10, padding: '1px 7px' }}
                                        >
                                          {periodStatus.label}
                                        </span>
                                      </td>
                                      <td style={{
                                        padding: '6px 12px',
                                        fontSize: 12,
                                        fontWeight: 600,
                                        color: isSelected ? 'var(--brand)' : 'var(--text-main)'
                                      }}>
                                        Rp {(r.base_rate || 0).toLocaleString('id-ID')}
                                      </td>
                                      <td style={{ padding: '6px 12px', fontSize: 11 }}>
                                        <span
                                          className={`chip ${
                                            r.housekeeping_status === 'inspected'
                                              ? 'chip-purple'
                                              : r.housekeeping_status === 'clean'
                                              ? 'chip-success'
                                              : 'chip-warning'
                                          }`}
                                          style={{ fontSize: 10, padding: '1px 7px' }}
                                        >
                                          {r.housekeeping_status}
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </React.Fragment>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Selected Room Feedback Strip */}
                    {selectedRoom && (
                      <div
                        style={{
                          padding: '7px 12px',
                          background: 'rgba(37, 99, 235, 0.08)',
                          borderRadius: 6,
                          border: '1px solid rgba(37, 99, 235, 0.25)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: 12,
                          color: '#2563eb'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                          <CheckCircle2 size={14} />
                          <span>
                            Kamar Terpilih: <strong>{selectedRoom.room_number}</strong> ({selectedRoom.room_type_name})
                          </span>
                        </div>
                        <div style={{ fontSize: 11, fontWeight: 600 }}>
                          Tarif: Rp {(selectedRoom.base_rate || nightlyRate).toLocaleString('id-ID')} / malam
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ────────────────────────────────────────────────────────
                    STEP 3: SELECT BUSINESS SOURCE
                    ──────────────────────────────────────────────────────── */}
                {wizardStep === 3 && (
                  <div
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      padding: 12,
                      background: 'var(--surface)',
                      display: 'grid',
                      gridTemplateColumns: '340px 1fr',
                      gap: 12,
                      minHeight: 380
                    }}
                  >
                    {/* LEFT COLUMN */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {/* Hidden File Input for Manual Explorer Selection */}
                      <input
                        type="file"
                        ref={cardFileInputRef}
                        accept="image/*,.pdf"
                        style={{ display: 'none' }}
                        onChange={handleFileUpload}
                      />

                      {/* Single Scan / Upload Button */}
                      <button
                        type="button"
                        onClick={triggerScanCard}
                        data-keep-color="true"
                        className="keep-black-text"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          background: 'linear-gradient(180deg, #f2f2f2 0%, #dcdcdc 50%, #c8c8c8 100%)',
                          border: '1px solid #999',
                          borderRadius: 3,
                          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 2px rgba(0,0,0,0.15)',
                          color: '#000000',
                          fontWeight: 700,
                          fontSize: 13,
                          cursor: 'pointer',
                          textAlign: 'center',
                          letterSpacing: '0.2px',
                          textShadow: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6
                        }}
                      >
                        <Upload size={14} /> Pilih File KTP / Identitas (Explorer)
                      </button>

                      {/* Device status feedback (keterangan generik 'Device' tanpa merek) */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="chip chip-info" style={{ fontSize: 9.5, padding: '1px 6px' }}>
                          Device
                        </span>
                        <span style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>
                          {isBridgeInstalled
                            ? 'Device terhubung (Direct Scan aktif & upload explorer)'
                            : 'Menunggu scan dari Device atau upload file explorer'}
                        </span>
                      </div>

                      {/* Scan error alert */}
                      {scanError && (
                        <div style={{
                          padding: '6px 10px',
                          background: 'rgba(239, 68, 68, 0.08)',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          borderRadius: 5,
                          fontSize: 11,
                          color: '#b91c1c',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 6
                        }}>
                          <AlertCircle size={13} style={{ flexShrink: 0, marginTop: 1 }} />
                          <span>{scanError}</span>
                        </div>
                      )}

                      {/* Market Place Row */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-main)', minWidth: 95 }}>
                          Market Place
                        </label>
                        <select
                          className="erp-select"
                          value={selectedMarketPlace}
                          onChange={e => setSelectedMarketPlace(e.target.value)}
                          style={{ flex: 1, height: 26, fontSize: 12, padding: '2px 6px' }}
                        >
                          {marketPlaces.map(mp => (
                            <option key={mp} value={mp}>
                              {mp}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Filter / Search Business Source */}
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
                          <Search
                            size={12}
                            style={{
                              position: 'absolute',
                              left: 8,
                              color: 'var(--text-muted)',
                              pointerEvents: 'none'
                            }}
                          />
                          <input
                            type="text"
                            placeholder="Filter Business Source (nama / kode)..."
                            value={bsFilterQuery}
                            onChange={e => setBsFilterQuery(e.target.value)}
                            style={{
                              width: '100%',
                              height: 26,
                              fontSize: 11,
                              paddingLeft: 26,
                              paddingRight: bsFilterQuery ? 22 : 8,
                              border: '1px solid var(--border)',
                              borderRadius: 2,
                              background: 'var(--surface)',
                              color: 'var(--text-main)',
                              outline: 'none'
                            }}
                          />
                          {bsFilterQuery && (
                            <button
                              type="button"
                              onClick={() => setBsFilterQuery('')}
                              title="Hapus filter"
                              style={{
                                position: 'absolute',
                                right: 4,
                                background: 'none',
                                border: 'none',
                                color: 'var(--text-muted)',
                                cursor: 'pointer',
                                padding: 2,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              <X size={11} />
                            </button>
                          )}
                        </div>
                        {/* Spacer aligning with side action buttons */}
                        <div style={{ width: 26 }} />
                      </div>

                      {/* Listbox with side action buttons */}
                      <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                        <div
                          style={{
                            flex: 1,
                            height: 160,
                            border: '1px solid var(--border)',
                            borderRadius: 2,
                            background: 'var(--surface-hover)',
                            overflowY: 'auto',
                            padding: '1px 0'
                          }}
                        >
                          {filteredDisplayBusinessSources.length === 0 ? (
                            <div
                              style={{
                                padding: '16px 8px',
                                textAlign: 'center',
                                fontSize: 11,
                                color: 'var(--text-muted)'
                              }}
                            >
                              Tidak ada hasil untuk &quot;{bsFilterQuery}&quot;
                            </div>
                          ) : (
                            filteredDisplayBusinessSources.map(bs => {
                              const isSelected =
                                selectedBusinessSourceId === bs.id ||
                                (!selectedBusinessSourceId && bs.id === 'na');
                              return (
                                <div
                                  key={bs.id}
                                  onClick={() => handleSelectBusinessSource(bs.id)}
                                  style={{
                                    padding: '4px 8px',
                                    fontSize: 12,
                                    cursor: 'pointer',
                                    backgroundColor: isSelected ? '#0078d7' : 'transparent',
                                    color: isSelected ? '#ffffff' : 'var(--text-main)',
                                    fontWeight: isSelected ? 600 : 400,
                                    userSelect: 'none',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                  }}
                                >
                                  <span>{bs.name}</span>
                                  {bs.code && bs.id !== 'na' && (
                                    <span
                                      style={{
                                        fontSize: 10,
                                        opacity: isSelected ? 0.9 : 0.6,
                                        fontFamily: 'monospace',
                                        marginLeft: 6
                                      }}
                                    >
                                      {bs.code}
                                    </span>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>

                        {/* Side Action Buttons */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <button
                            type="button"
                            title="Lookup Business Source (Cari dari Master)"
                            onClick={() => setShowBsLookupModal(true)}
                            style={{
                              width: 26,
                              height: 26,
                              border: '1px solid var(--border)',
                              background: 'var(--surface)',
                              borderRadius: 2,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              padding: 0
                            }}
                          >
                            <FileText size={13} color="var(--brand)" />
                          </button>
                          <button
                            type="button"
                            title="Tambah Business Source Baru"
                            onClick={() => setShowAddBsModal(true)}
                            style={{
                              width: 26,
                              height: 26,
                              border: '1px solid var(--border)',
                              background: 'var(--surface)',
                              borderRadius: 2,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              padding: 0
                            }}
                          >
                            <PlusCircle size={13} color="#16a34a" />
                          </button>
                        </div>
                      </div>

                      {/* Commission Plan Row */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-main)', minWidth: 95 }}>
                          Commission Plan
                        </label>
                        <select
                          className="erp-select"
                          value={commissionPlan}
                          onChange={e => setCommissionPlan(e.target.value)}
                          style={{ flex: 1, height: 26, fontSize: 12, padding: '2px 6px' }}
                        >
                          {COMMISSION_PLAN_OPTIONS.map(cp => (
                            <option key={cp.value} value={cp.value}>
                              {cp.value}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Value Row */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-main)', minWidth: 95 }}>
                          Value
                        </label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <input
                            type="number"
                            className="erp-input"
                            value={commissionValue}
                            onChange={e => setCommissionValue(parseFloat(e.target.value) || 0)}
                            style={{ width: 85, height: 26, fontSize: 12, textAlign: 'center', padding: '2px 6px' }}
                          />
                          <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                            {commissionPlan.includes('%') ? '%' : 'IDR'}
                          </span>
                        </div>
                      </div>

                      {/* Sub Source Row (NEW - Under Value) */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-main)', minWidth: 95 }}>
                          Sub Source
                        </label>
                        <select
                          className="erp-select"
                          value={selectedSubSource}
                          onChange={e => setSelectedSubSource(e.target.value)}
                          style={{ flex: 1, height: 26, fontSize: 12, padding: '2px 6px' }}
                        >
                          <option value="">-- Select Sub Source --</option>
                          {activeSubSources.map(ss => (
                            <option key={ss} value={ss}>
                              {ss}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Checkboxes & Business Rules */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                        {/* Apply Source Rate Option */}
                        {selectedBs?.has_special_rate ? (
                          <div
                            style={{
                              padding: '6px 8px',
                              background: 'rgba(37, 99, 235, 0.08)',
                              borderRadius: 4,
                              border: '1px solid rgba(37, 99, 235, 0.25)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between'
                            }}
                          >
                            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer', color: 'var(--text-main)', fontWeight: 600 }}>
                              <input
                                type="checkbox"
                                checked={applySourceRate}
                                onChange={e => {
                                  const checked = e.target.checked;
                                  setApplySourceRate(checked);
                                  if (checked && selectedBs.special_rate) {
                                    setNightlyRate(selectedBs.special_rate);
                                    notify(`Tarif khusus Rp ${selectedBs.special_rate.toLocaleString('id-ID')} diterapkan!`, true, 'Tarif Khusus');
                                  }
                                }}
                                style={{ cursor: 'pointer', accentColor: 'var(--brand)' }}
                              />
                              <span>Apply Source Rate</span>
                            </label>
                            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand)' }}>
                              Rp {(selectedBs.special_rate || 0).toLocaleString('id-ID')}
                            </span>
                          </div>
                        ) : (
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', fontStyle: 'italic', padding: '2px 4px' }}>
                            * Sumber bisnis ini tidak memiliki tarif khusus (Define Special Room Rate belum dikonfigurasi).
                          </div>
                        )}

                        {/* Suite With (Inter-connected rooms) */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer', color: 'var(--text-main)' }}>
                            <input
                              type="checkbox"
                              checked={suiteWith}
                              onChange={e => setSuiteWith(e.target.checked)}
                              style={{ cursor: 'pointer' }}
                            />
                            <span style={{ fontWeight: 500 }}>Suite With (Inter-Connected Room)</span>
                          </label>
                          {suiteWith && (
                            connectedRoom ? (
                              <div
                                style={{
                                  padding: '6px 10px',
                                  background: 'rgba(16, 185, 129, 0.08)',
                                  border: '1px solid rgba(16, 185, 129, 0.3)',
                                  borderRadius: 4,
                                  fontSize: 11.5,
                                  color: '#065f46',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6
                                }}
                              >
                                <span>🔗</span>
                                <span>
                                  Terhubung dengan <strong>Kamar {connectedRoom.room_number}</strong> ({connectedRoom.room_type_name}) — Dual-room check-in aktif.
                                </span>
                              </div>
                            ) : (
                              <div
                                style={{
                                  padding: '6px 10px',
                                  background: 'rgba(245, 158, 11, 0.08)',
                                  border: '1px solid rgba(245, 158, 11, 0.3)',
                                  borderRadius: 4,
                                  fontSize: 11,
                                  color: '#92400e'
                                }}
                              >
                                ⚠️ Kamar {selectedRoom?.room_number || '-'} belum memiliki konfigurasi Connect Room di modul Property Setup.
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    </div>

                    {/* RIGHT COLUMN */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%', minHeight: 0, overflow: 'hidden' }}>
                      {/* Top Box: Date & Inventory (Max-Height 50% with Scroll when overflowing) */}
                      <div
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: 2,
                          background: 'var(--surface)',
                          display: 'flex',
                          flexDirection: 'column',
                          maxHeight: 'calc(50% - 5px)',
                          overflow: 'hidden'
                        }}
                      >
                        {/* Table Header */}
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            padding: '6px 12px',
                            background: 'var(--surface-hover)',
                            borderBottom: '1px solid var(--border)',
                            fontSize: 12,
                            fontWeight: 600,
                            color: 'var(--text-main)',
                            flexShrink: 0
                          }}
                        >
                          <span>Date [{selectedRoomTypeName}]</span>
                          <span>Inventory</span>
                        </div>

                        {/* Daily Stay Inventory Rows (Scrollable when exceeding 50% max-height) */}
                        <div style={{ flex: '1 1 auto', overflowY: 'auto', minHeight: 0 }}>
                          {dailyInventoryList.map((item, idx) => (
                            <div
                              key={idx}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                padding: '6px 12px',
                                fontSize: 12,
                                color: 'var(--text-main)',
                                borderBottom: idx < dailyInventoryList.length - 1 ? '1px solid var(--border)' : undefined,
                                background: idx % 2 === 1 ? 'var(--surface-hover)' : 'transparent'
                              }}
                            >
                              <span>{item.dateStr}</span>
                              <span style={{ fontWeight: 600 }}>{item.count}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Bottom Box: Rate Matrix Table (Fit Remaining Height with Scroll) */}
                      <div
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: 2,
                          background: 'var(--surface)',
                          display: 'flex',
                          flexDirection: 'column',
                          overflow: 'hidden',
                          flex: 1,
                          minHeight: 0
                        }}
                      >
                        <div style={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>
                          {!rateMatrixFromApi && !masterDataLoading && (
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '5px 10px',
                                marginBottom: 6,
                                fontSize: 10.5,
                                fontWeight: 600,
                                color: '#b45309',
                                background: 'rgba(234, 179, 8, 0.12)',
                                border: '1px solid rgba(234, 179, 8, 0.25)',
                                borderRadius: 5,
                              }}
                            >
                              <AlertTriangle size={11} />
                              Belum ada Rate Matrix di master tarif — menampilkan estimasi default. Isi data di
                              Hotel Configuration &rarr; Linear / Non-Linear Tariff.
                            </div>
                          )}
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                            <thead>
                              <tr
                                style={{
                                  background: 'var(--surface-hover)',
                                  borderBottom: '1px solid var(--border)',
                                  position: 'sticky',
                                  top: 0,
                                  zIndex: 1
                                }}
                              >
                                <th style={{ textAlign: 'left', padding: '6px 10px', fontWeight: 600, color: 'var(--text-main)', borderRight: '1px solid var(--border)' }}>
                                  Rate Type
                                </th>
                                <th style={{ textAlign: 'right', padding: '6px 10px', fontWeight: 600, color: 'var(--text-main)', borderRight: '1px solid var(--border)' }}>
                                  Rate
                                </th>
                                <th style={{ textAlign: 'right', padding: '6px 10px', fontWeight: 600, color: 'var(--text-main)', borderRight: '1px solid var(--border)' }}>
                                  Extra Adult
                                </th>
                                <th style={{ textAlign: 'right', padding: '6px 10px', fontWeight: 600, color: 'var(--text-main)' }}>
                                  Extra Child
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {rateMatrixRows.map((row, idx) => (
                                <tr
                                  key={idx}
                                  style={{
                                    borderBottom: '1px solid var(--border)',
                                    background: idx % 2 === 1 ? 'var(--surface-hover)' : 'transparent'
                                  }}
                                >
                                  <td style={{ padding: '5px 10px', color: 'var(--text-main)', borderRight: '1px solid var(--border)', whiteSpace: 'nowrap' }}>
                                    {row.isWeekend && <span style={{ marginRight: 4, fontWeight: 700 }}>*</span>}
                                    {row.type}
                                  </td>
                                  <td style={{ textAlign: 'right', padding: '5px 10px', color: 'var(--text-main)', borderRight: '1px solid var(--border)', fontFamily: 'monospace' }}>
                                    {row.rate.toFixed(4)}
                                  </td>
                                  <td style={{ textAlign: 'right', padding: '5px 10px', color: 'var(--text-main)', borderRight: '1px solid var(--border)', fontFamily: 'monospace' }}>
                                    {row.extraAdult.toFixed(4)}
                                  </td>
                                  <td style={{ textAlign: 'right', padding: '5px 10px', color: 'var(--text-main)', fontFamily: 'monospace' }}>
                                    {row.extraChild.toFixed(4)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* Footer Note */}
                        <div
                          style={{
                            padding: '6px 10px',
                            background: 'var(--surface-hover)',
                            borderTop: '1px solid var(--border)',
                            fontSize: 11,
                            color: 'var(--text-sub)',
                            flexShrink: 0
                          }}
                        >
                          * WeekEnd Rates
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Wizard Footer Navigation */}
            <div
              className="erp-modal-footer"
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <button type="button" className="erp-btn" onClick={onClose}>
                Batal
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                {wizardStep > 1 && (
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={handleWizardBack}
                  >
                    <ArrowLeft size={14} /> Kembali
                  </button>
                )}

                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleWizardNext}
                  disabled={wizardStep === 2 && !selectedRoomId}
                >
                  {wizardStep === 3 ? (
                    <>
                      <span>Finish / Proceed to Check-In</span>
                      <ChevronRight size={14} />
                    </>
                  ) : (
                    <>
                      <span>Lanjut</span>
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Device Scanner Waiting Modal */}
      {showScanCardModal && (
        <div className="erp-overlay" style={{ zIndex: 10150 }}>
          <div
            className="erp-modal"
            style={{ maxWidth: 460, padding: '28px 28px 24px', textAlign: 'center' }}
          >
            {/* Centered Scan / Reload Icon */}
            <div style={{
              width: 68,
              height: 68,
              borderRadius: '50%',
              background: scanCountdown > 0 ? 'rgba(37, 99, 235, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              color: scanCountdown > 0 ? 'var(--brand)' : '#ef4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px',
              boxShadow: scanCountdown > 0 ? '0 0 0 6px rgba(37, 99, 235, 0.05)' : '0 0 0 6px rgba(239, 68, 68, 0.05)'
            }}>
              {scanCountdown > 0 ? (
                <ScanLine size={32} className="animate-pulse" />
              ) : (
                <button
                  type="button"
                  onClick={triggerScanCard}
                  title="Klik untuk listen / scan ulang"
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    color: 'inherit',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <RotateCcw size={30} />
                </button>
              )}
            </div>

            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 6px', color: 'var(--text-main)', textAlign: 'center' }}>
              {scanCountdown > 0 ? 'Menunggu Scan dari Device...' : 'Waktu Scan Habis'}
            </h3>

            {/* Step instructions - Modern card list */}
            <div style={{
              background: 'var(--surface-hover)',
              borderRadius: 8,
              padding: '12px 16px',
              margin: '12px 0 16px',
              textAlign: 'left',
              border: '1px solid var(--border)'
            }}>
              <p style={{ fontSize: 12, fontWeight: 700, margin: '0 0 10px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={13} style={{ color: 'var(--brand)' }} />
                <span>Petunjuk Scan Dokumen Identitas:</span>
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.5 }}>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    width: 19, height: 19, borderRadius: '50%',
                    background: 'rgba(37, 99, 235, 0.15)', color: 'var(--brand)',
                    fontSize: 10.5, fontWeight: 700, flexShrink: 0
                  }}>1</span>
                  <span>Letakkan <strong>KTP / Passport</strong> menghadap ke bawah di atas kaca scanner Device.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.5 }}>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    width: 19, height: 19, borderRadius: '50%',
                    background: 'rgba(37, 99, 235, 0.15)', color: 'var(--brand)',
                    fontSize: 10.5, fontWeight: 700, flexShrink: 0
                  }}>2</span>
                  <span>Tutup penutup scanner Device dengan rapat.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.5 }}>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    width: 19, height: 19, borderRadius: '50%',
                    background: 'rgba(37, 99, 235, 0.15)', color: 'var(--brand)',
                    fontSize: 10.5, fontWeight: 700, flexShrink: 0
                  }}>3</span>
                  <span>Sistem membaca scan secara otomatis (atau tekan tombol SCAN di panel Device).</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.5 }}>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    width: 19, height: 19, borderRadius: '50%',
                    background: 'rgba(37, 99, 235, 0.15)', color: 'var(--brand)',
                    fontSize: 10.5, fontWeight: 700, flexShrink: 0
                  }}>4</span>
                  <span>Atau klik tombol <strong>"Pilih File dari Explorer"</strong> di bawah untuk memilih file manual.</span>
                </div>
              </div>
            </div>

            {/* Progress bar */}
            <div style={{ height: 5, width: '100%', background: 'var(--border)', borderRadius: 3, overflow: 'hidden', marginBottom: 10 }}>
              <div style={{
                height: '100%',
                background: scanCountdown > 15 ? 'linear-gradient(90deg, var(--brand), #60a5fa)' : '#ef4444',
                width: `${Math.max(0, (scanCountdown / SCAN_TIMEOUT_SEC) * 100)}%`,
                transition: 'width 1s linear, background 0.3s ease'
              }} />
            </div>

            {/* Countdown / Timeout Feedback */}
            <div style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 16, minHeight: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              {scanCountdown > 0 ? (
                <>
                  <Clock size={13} style={{ color: 'var(--brand)' }} />
                  <span>Menunggu scan dokumen... timeout dalam </span>
                  <strong style={{ color: scanCountdown < 15 ? '#ef4444' : 'var(--brand)', fontSize: 13 }}>
                    {scanCountdown}s
                  </strong>
                </>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#ef4444', fontWeight: 600 }}>
                  <AlertCircle size={14} />
                  <span>Waktu scan habis. Device belum mengirim file.</span>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              {scanCountdown === 0 && (
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  style={{ fontSize: 12, padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 6 }}
                  onClick={triggerScanCard}
                >
                  <RotateCcw size={13} /> Mulai Listen Lagi
                </button>
              )}

              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                style={{ fontSize: 12, padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 6 }}
                onClick={() => {
                  _stopScanPolling();
                  setScanningEffect(false);
                  setShowScanCardModal(false);
                  if (cardFileInputRef.current) {
                    cardFileInputRef.current.click();
                  }
                }}
              >
                <Upload size={13} /> Pilih File dari Explorer
              </button>

              <button
                type="button"
                className="erp-btn"
                style={{ fontSize: 12, padding: '6px 16px' }}
                onClick={() => {
                  _stopScanPolling();
                  setScanningEffect(false);
                  setShowScanCardModal(false);
                }}
              >
                {scanCountdown === 0 ? 'Tutup' : 'Batal'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          TAHAP 2: MAIN CHECK-IN PAGE (SLIDER DRAWER 95% WIDTH DARI KANAN KE KIRI)
          ════════════════════════════════════════════════════════════════ */}
      {effectiveDrawerOpen && (
        <div
          className="erp-drawer-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            zIndex: 10000,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'stretch',
            padding: 0,
            margin: 0,
            overflow: 'hidden'
          }}
        >
          <div
            className="erp-drawer"
            style={{
              width: '95vw',
              minWidth: '95vw',
              maxWidth: '95vw',
              height: '100vh',
              background: 'var(--surface)',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-12px 0 36px rgba(0, 0, 0, 0.4)',
              position: 'relative',
              overflow: 'hidden',
              margin: 0,
              padding: 0,
              borderTopRightRadius: 0,
              borderBottomRightRadius: 0,
              borderTopLeftRadius: 0,
              borderBottomLeftRadius: 0,
              borderRadius: 0,
              borderRight: 'none',
              animation: 'erp-drawer-in 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Header (Compact) */}
            <div
              className="erp-drawer-header"
              style={{
                height: 46,
                padding: '0 18px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0,
                background: 'var(--surface)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 6,
                    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <DoorOpen size={16} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-main)' }}>
                      Kamar: {selectedRoom?.room_number || initialReservation?.room_number || '101'} &middot; {selectedRoom?.room_type_name || initialReservation?.room_type_name || 'Standard'}
                    </span>
                    <span
                      className={`chip ${
                        initialReservation
                          ? initialReservation.status === 'in_house'
                            ? 'chip-success'
                            : initialReservation.status === 'confirmed'
                            ? 'chip-info'
                            : 'chip-neutral'
                          : 'chip-success'
                      }`}
                      style={{ fontSize: 9.5, padding: '1px 6px' }}
                    >
                      {initialReservation
                        ? initialReservation.status === 'in_house'
                          ? 'IN-HOUSE'
                          : initialReservation.status === 'confirmed'
                          ? 'CONFIRMED RESERVATION'
                          : (initialReservation.status || 'RESERVATION').toUpperCase()
                        : 'WALK-IN CHECK IN'}
                    </span>
                    {initialReservation && (
                      <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>
                        #{initialReservation.reservation_no || initialReservation.id}
                      </span>
                    )}

                    {readOnly && (
                      <span
                        className="chip chip-neutral"
                        style={{
                          fontSize: 9.5,
                          padding: '1px 8px',
                          background: 'rgba(100, 116, 139, 0.2)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-sub)',
                          fontWeight: 800,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4
                        }}
                      >
                        🔒 LIHAT SAJA (READ-ONLY)
                      </span>
                    )}

                    {/* Next Reservation Warning Badge */}
                    {nextReservation && (
                      <button
                        type="button"
                        onClick={() => setShowNextResModal(true)}
                        className="chip chip-warning"
                        style={{
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          border: '1px solid #f59e0b',
                          background: 'rgba(245, 158, 11, 0.15)',
                          fontWeight: 700,
                          fontSize: 10,
                          padding: '1px 6px'
                        }}
                        title="Klik untuk melihat antrean reservasi kamar berikutnya"
                      >
                        <CalendarClock size={11} color="#d97706" />
                        <span>Next Res: {nextReservation.check_in_date} ({nextReservation.guest_name})</span>
                        <ChevronRight size={10} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="erp-drawer-close"
                  onClick={handleCloseAll}
                  title="Tutup Formulir"
                  style={{ width: 28, height: 28 }}
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {readOnly && (
              <div
                style={{
                  margin: '8px 18px 0',
                  padding: '7px 12px',
                  borderRadius: 6,
                  background: 'rgba(234, 179, 8, 0.1)',
                  border: '1px solid rgba(234, 179, 8, 0.3)',
                  color: 'var(--text-main)',
                  fontSize: 11.5,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  flexShrink: 0
                }}
              >
                <AlertCircle size={15} color="#eab308" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Mode Lihat Saja (Read-Only):</strong> Reservasi ini berada di tanggal lampau dengan status selain <em>Confirmed</em> atau <em>In-House</em>, sehingga data hanya dapat dipantau dan tidak dapat diubah.
                </span>
              </div>
            )}

            {/* Tab Bar Navigation (Compact) */}
            <div
              style={{
                display: 'flex',
                gap: 2,
                padding: '0 18px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface-hover)',
                flexShrink: 0
              }}
            >
              {[
                { key: 'general', label: 'General Information' },
                { key: 'sharing', label: 'Room Sharing' },
                { key: 'other', label: 'Other Information' },
                { key: 'rates', label: 'Rate Information' },
                { key: 'extra', label: 'Extra Charges' },
                { key: 'payment', label: 'Payment Details' },
                { key: 'folio', label: 'Folio Summary' }
              ].map(t => {
                const isActive = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setActiveTab(t.key as any)}
                    style={{
                      padding: '6px 12px',
                      fontSize: 11.5,
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? 'var(--brand)' : 'var(--text-sub)',
                      borderBottom: isActive ? '2px solid var(--brand)' : '2px solid transparent',
                      background: 'transparent',
                      borderTop: 'none',
                      borderLeft: 'none',
                      borderRight: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <span>{t.label}</span>
                    {t.key === 'sharing' && sharedGuests.length > 0 && (
                      <span
                        className="chip chip-info"
                        style={{
                          fontSize: 9,
                          padding: '1px 5px',
                          marginLeft: 5,
                          borderRadius: 8,
                          fontWeight: 700
                        }}
                      >
                        {sharedGuests.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tab Body: Compact 3-Column Layout */}
            <div
              className="erp-drawer-body"
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: activeTab === 'general' ? 'auto' : 'hidden',
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {activeTab === 'general' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1.12fr 1.12fr 0.96fr', gap: 10, alignItems: 'start' }}>
                  {/* ──────────────────────────────────────────────────
                      KOLOM 1: GUEST INFORMATION & SETTLEMENT OPTION
                      ────────────────────────────────────────────────── */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {/* Guest Information Card */}
                    <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700 }}>
                          <User size={14} color="var(--brand)" />
                          <span>Guest Information</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: '2px 4px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--brand)',
                              borderRadius: 4
                            }}
                            onClick={() => {
                              setIsGuestSliderOpen(true);
                              loadGuestDatabase();
                            }}
                            title="Pilih Tamu dari Master Database Tamu"
                          >
                            <Users size={15} />
                          </button>
                        </div>
                      </div>

                      {/* Guest Mode Indicator (Database Tamu) */}
                      {selectedGuestId ? (
                        (() => {
                          const currentGuest = guestDatabaseList.find(g => g.id === selectedGuestId);
                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '6px 8px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: 5 }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#059669', fontWeight: 600 }}>
                                  <CheckCircle2 size={13} color="#10b981" />
                                  <span>Data Tamu: <strong>{guestSalutation} {guestFirstName} {guestLastName}</strong></span>
                                  {currentGuest?.vip_tier === 'VVIP' ? (
                                    <span className="chip" style={{ fontSize: 9, padding: '0 4px', background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', fontWeight: 800 }}>
                                      👑 VVIP
                                    </span>
                                  ) : currentGuest?.vip_tier && currentGuest.vip_tier !== 'REGULAR' ? (
                                    <span className="chip chip-info" style={{ fontSize: 9, padding: '0 4px' }}>
                                      ⭐ {currentGuest.vip_tier}
                                    </span>
                                  ) : null}
                                </div>
                                <button
                                  type="button"
                                  style={{ background: 'none', border: 'none', color: 'var(--brand)', cursor: 'pointer', fontSize: 10.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                  onClick={() => {
                                    setSelectedGuestId(null);
                                    notify('Data tamu dilepas & kolom input dibuka kunci.');
                                  }}
                                  title="Lepas data tamu terpilih dan buka kunci formulir"
                                >
                                  <Unlock size={11} /> Ganti / Buka Kunci
                                </button>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 10, color: 'var(--text-sub)', flexWrap: 'wrap' }}>
                                <span>📞 {guestPhone || currentGuest?.phone || '-'}</span>
                                <span>✉️ {guestEmail || currentGuest?.email || '-'}</span>
                                <span>ID: {guestIdType || currentGuest?.identity_type || 'KTP'} ({guestIdNumber || currentGuest?.identity_number || '-'})</span>
                                {currentGuest?.lifetime_nights ? (
                                  <span>Total Stay: <strong>{currentGuest.lifetime_nights} malam</strong></span>
                                ) : null}
                              </div>
                            </div>
                          );
                        })()
                      ) : null}

                      {/* DNR Alert */}
                      {isDnrBlocked && (
                        <div
                          style={{
                            background: 'rgba(239, 68, 68, 0.12)',
                            border: '1px solid #ef4444',
                            borderRadius: 4,
                            padding: '4px 8px',
                            fontSize: 11,
                            color: '#ef4444',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6
                          }}
                        >
                          <ShieldAlert size={14} />
                          <span>{dnrWarning}</span>
                        </div>
                      )}

                      {/* Baris 1: Salutation, Last Name, First Name dalam 1 Baris Presisi */}
                      <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'nowrap', gap: 6, marginBottom: 0, alignItems: 'flex-start' }}>
                        <div className="erp-field" style={{ width: 78, flexShrink: 0, minWidth: 70 }}>
                          <label className="erp-label" style={{ fontSize: 10.5, marginBottom: 2, whiteSpace: 'nowrap' }}>Salutation</label>
                          <select
                            className="erp-select"
                            value={guestSalutation}
                            onChange={e => setGuestSalutation(e.target.value)}
                            disabled={Boolean(selectedGuestId)}
                            style={{
                              height: 26,
                              fontSize: 11,
                              padding: '2px 4px',
                              width: '100%',
                              cursor: selectedGuestId ? 'not-allowed' : undefined,
                              opacity: selectedGuestId ? 0.8 : 1,
                              background: selectedGuestId ? 'var(--surface-hover)' : undefined
                            }}
                          >
                            <option value="Bpk.">Bpk.</option>
                            <option value="Ibu">Ibu</option>
                            <option value="Sdr.">Sdr.</option>
                            <option value="Sdri.">Sdri.</option>
                            <option value="Mr.">Mr.</option>
                            <option value="Mrs.">Mrs.</option>
                            <option value="Ms.">Ms.</option>
                            <option value="Dr.">Dr.</option>
                            <option value="Prof.">Prof.</option>
                          </select>
                        </div>
                        <div className="erp-field" style={{ flex: 1, minWidth: 0 }}>
                          <label className="erp-label" style={{ fontSize: 10.5, marginBottom: 2, whiteSpace: 'nowrap' }}>Last Name *</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="Nama Belakang..."
                            value={guestLastName}
                            onChange={e => setGuestLastName(e.target.value)}
                            disabled={Boolean(selectedGuestId)}
                            style={{
                              height: 26,
                              fontSize: 11.5,
                              padding: '2px 6px',
                              width: '100%',
                              cursor: selectedGuestId ? 'not-allowed' : undefined,
                              opacity: selectedGuestId ? 0.8 : 1,
                              background: selectedGuestId ? 'var(--surface-hover)' : undefined
                            }}
                            required
                          />
                        </div>
                        <div className="erp-field" style={{ flex: 1.15, minWidth: 0 }}>
                          <label className="erp-label" style={{ fontSize: 10.5, marginBottom: 2, whiteSpace: 'nowrap' }}>First Name *</label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="Nama Depan..."
                              value={guestFirstName}
                              onChange={e => setGuestFirstName(e.target.value)}
                              disabled={Boolean(selectedGuestId)}
                              style={{
                                height: 26,
                                fontSize: 11.5,
                                padding: '2px 6px',
                                flex: 1,
                                minWidth: 0,
                                cursor: selectedGuestId ? 'not-allowed' : undefined,
                                opacity: selectedGuestId ? 0.8 : 1,
                                background: selectedGuestId ? 'var(--surface-hover)' : undefined
                              }}
                              required
                            />
                            {/* Jika tamu sudah dimuat / terpilih dari database, tombol disamping adalah tombol EDIT saja */}
                            {selectedGuestId ? (
                              <button
                                type="button"
                                className="erp-btn"
                                style={{
                                  height: 26,
                                  width: 26,
                                  minWidth: 26,
                                  padding: 0,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  borderRadius: 4,
                                  background: 'var(--brand)',
                                  color: '#fff',
                                  border: 'none',
                                  cursor: 'pointer',
                                  flexShrink: 0
                                }}
                                onClick={(e) => {
                                  const currentGuest = guestDatabaseList.find(g => g.id === selectedGuestId) || {
                                    id: selectedGuestId,
                                    salutation: guestSalutation,
                                    first_name: guestFirstName,
                                    last_name: guestLastName,
                                    phone: guestPhone,
                                    email: guestEmail,
                                    identity_type: guestIdType,
                                    identity_number: guestIdNumber,
                                    vip_tier: guestVipTier,
                                    notes: remarks?.guest || ''
                                  };
                                  handleOpenEditGuest(currentGuest, e);
                                }}
                                title="Edit Profil Tamu (Buka Slider Edit Tamu Kanan)"
                              >
                                <Pencil size={13} />
                              </button>
                            ) : (
                              /* Jika belum ada tamu terpilih, tombol aksi membuka prompt: Tamu Baru vs Pernah Menginap */
                              <button
                                type="button"
                                className="erp-btn"
                                style={{
                                  height: 26,
                                  width: 26,
                                  minWidth: 26,
                                  padding: 0,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  borderRadius: 4,
                                  background: 'var(--brand)',
                                  color: '#fff',
                                  border: 'none',
                                  cursor: 'pointer',
                                  flexShrink: 0
                                }}
                                onClick={() => {
                                  setIsGuestStatusPromptOpen(true);
                                }}
                                title="Verifikasi Tamu: Tamu Baru atau Pernah Menginap?"
                              >
                                <Plus size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>


                    {/* Settlement Option Card */}
                    <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                        <CreditCard size={14} color="var(--brand)" />
                        <span>Settlement Option</span>
                      </div>

                      {/* Payment Category Radio */}
                      <div style={{ display: 'flex', gap: 12 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name="settleCat"
                            checked={settlementCategory === 'CASH'}
                            onChange={() => setSettlementCategory('CASH')}
                          />
                          <span>Cash</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name="settleCat"
                            checked={settlementCategory === 'CREDIT'}
                            onChange={() => setSettlementCategory('CREDIT')}
                          />
                          <span>Credit/EDC</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name="settleCat"
                            checked={settlementCategory === 'PARTIAL'}
                            onChange={() => setSettlementCategory('PARTIAL')}
                          />
                          <span>Partial</span>
                        </label>
                      </div>

                      <div className="erp-form-row" style={{ gap: 6, marginBottom: 0 }}>
                        <div className="erp-field" style={{ flex: 1.4 }}>
                          <label className="erp-label" style={{ fontSize: 11, marginBottom: 2 }}>Settlement Type *</label>
                          <select
                            className="erp-select"
                            value={selectedSettlementTypeId}
                            onChange={e => setSelectedSettlementTypeId(e.target.value)}
                            style={{ height: 26, fontSize: 11.5, padding: '2px 6px' }}
                          >
                            {settlementTypes.map(st => (
                              <option key={st.id} value={st.id}>
                                {st.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="erp-field" style={{ flex: 1 }}>
                          <label className="erp-label" style={{ fontSize: 11, marginBottom: 2 }}>Deposit Dibayar</label>
                          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                            <span
                              style={{
                                position: 'absolute',
                                left: 7,
                                fontSize: 11,
                                fontWeight: 700,
                                color: 'var(--text-sub)',
                                pointerEvents: 'none',
                                userSelect: 'none'
                              }}
                            >
                              Rp
                            </span>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="0"
                              value={depositAmount > 0 ? new Intl.NumberFormat('id-ID').format(depositAmount) : ''}
                              onChange={e => {
                                const raw = e.target.value.replace(/[^0-9]/g, '');
                                setDepositAmount(raw ? parseInt(raw, 10) : 0);
                              }}
                              style={{
                                height: 26,
                                fontSize: 11.5,
                                padding: '2px 6px 2px 26px',
                                textAlign: 'right',
                                fontWeight: 600,
                                fontVariantNumeric: 'tabular-nums'
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      {(settlementCategory === 'CREDIT' || settlementCategory === 'PARTIAL') && (
                        <div className="erp-form-row" style={{ gap: 6, marginBottom: 0 }}>
                          <div className="erp-field" style={{ flex: 2 }}>
                            <label className="erp-label" style={{ fontSize: 11, marginBottom: 2 }}>Card No</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="4111-xxxx-xxxx-4444"
                              value={cardNumber}
                              onChange={e => setCardNumber(e.target.value)}
                              style={{ height: 26, fontSize: 11.5, padding: '2px 6px' }}
                            />
                          </div>
                          <div className="erp-field" style={{ flex: 1 }}>
                            <label className="erp-label" style={{ fontSize: 11, marginBottom: 2 }}>Expire</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="MM/YY"
                              value={cardExpiry}
                              onChange={e => setCardExpiry(e.target.value)}
                              style={{ height: 26, fontSize: 11.5, padding: '2px 6px' }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="erp-form-row" style={{ gap: 6, marginBottom: 0 }}>
                        <div className="erp-field" style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                            <label className="erp-label" style={{ fontSize: 11, margin: 0 }}>Bill To</label>
                            <span
                              style={{ fontSize: 9.5, color: 'var(--brand)', cursor: 'help' }}
                              title="City Ledger Account OR Direct Billing. Corporation is offered a specific credit limit cleared periodically (e.g. monthly). BackOffice > City Ledger > New"
                            >
                              City Ledger / Direct Billing
                            </span>
                          </div>
                          <input
                            type="text"
                            list="city-ledger-company-list"
                            className="erp-input"
                            placeholder="Guest / Corporate (Direct Billing)"
                            value={billTo}
                            onChange={e => setBillTo(e.target.value)}
                            title="Select pre-configured company or enter corporate account to post room folio under company account"
                            style={{ height: 26, fontSize: 11.5, padding: '2px 6px' }}
                          />
                          <datalist id="city-ledger-company-list">
                            <option value="Guest (Personal Folio)" />
                            <option value="PT Bank Mandiri (Corporate Direct Billing - Net 30)" />
                            <option value="PT Pertamina Persero (City Ledger Account - Monthly)" />
                            <option value="PT Telkom Indonesia (Corporate Account)" />
                            <option value="Kementerian Keuangan RI (Government Account)" />
                            <option value="PT Astra International (Direct Billing)" />
                            <option value="Traveloka Indonesia (OTA City Ledger)" />
                          </datalist>
                        </div>
                        <div className="erp-field" style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                            <label className="erp-label" style={{ fontSize: 11, margin: 0 }}>Folio No</label>
                            {folioTransferTarget ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setFolioTransferTarget(null);
                                  notify('Transfer saldo folio dibatalkan (Undo selection).');
                                }}
                                title="Undo the selection of room (Batalkan transfer saldo)"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 2,
                                  border: 'none',
                                  background: 'transparent',
                                  color: '#ef4444',
                                  fontSize: 10,
                                  cursor: 'pointer',
                                  padding: 0,
                                  fontWeight: 600
                                }}
                              >
                                <RotateCcw size={10} /> Undo
                              </button>
                            ) : (
                              <span style={{ fontSize: 9.5, color: 'var(--text-sub)' }}>Post / Transfer</span>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: 3 }}>
                            <input
                              type="text"
                              className="erp-input"
                              readOnly={Boolean(folioTransferTarget)}
                              placeholder={
                                folioTransferTarget
                                  ? `-> Rm ${folioTransferTarget.roomNumber} (${folioTransferTarget.folioNumber})`
                                  : initialReservation?.status === 'in_house'
                                  ? (initialReservation?.folio_number || 'FOL-...')
                                  : '(Generated after Check In)'
                              }
                              value={
                                folioTransferTarget
                                  ? `-> Rm ${folioTransferTarget.roomNumber} (${folioTransferTarget.folioNumber})`
                                  : initialReservation?.status === 'in_house'
                                  ? (folioNo || initialReservation?.folio_number || '')
                                  : ''
                              }
                              disabled={!folioTransferTarget && (!initialReservation || initialReservation.status !== 'in_house')}
                              onChange={e => setFolioNo(e.target.value)}
                              title={
                                folioTransferTarget
                                  ? `Saldo folio ini akan ditransfer ke Kamar ${folioTransferTarget.roomNumber} (${folioTransferTarget.guestName}) saat checkout.`
                                  : (!initialReservation || initialReservation.status !== 'in_house')
                                  ? 'Folio number will be generated automatically after Check In.'
                                  : 'Nomor Folio Kamar'
                              }
                              style={{
                                flex: 1,
                                height: 26,
                                fontSize: 11,
                                padding: '2px 6px',
                                cursor: (!folioTransferTarget && (!initialReservation || initialReservation.status !== 'in_house')) ? 'not-allowed' : 'text',
                                color: folioTransferTarget ? 'var(--brand)' : 'var(--text-main)',
                                WebkitTextFillColor: folioTransferTarget ? 'var(--brand)' : 'var(--text-main)',
                                fontWeight: folioTransferTarget ? 700 : 500,
                                opacity: 1,
                                background: folioTransferTarget ? 'rgba(37,99,235,0.06)' : (!initialReservation || initialReservation.status !== 'in_house') ? 'var(--surface-hover)' : undefined
                              }}
                            />
                            {/* Search icon button to search room & transfer/post folio balance */}
                            <button
                              type="button"
                              className="erp-btn"
                              onClick={() => {
                                setHighlightedTargetRoom(folioTransferTarget);
                                setFolioSearchKeyword('');
                                setShowFolioSearchModal(true);
                              }}
                              title="Cari & Pilih Kamar untuk Transfer Saldo Folio (Search Icon)"
                              style={{
                                height: 26,
                                width: 26,
                                padding: 0,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}
                            >
                              <Search size={12} />
                            </button>
                            {/* Undo icon button */}
                            {folioTransferTarget && (
                              <button
                                type="button"
                                className="erp-btn"
                                onClick={() => {
                                  setFolioTransferTarget(null);
                                  notify('Transfer saldo folio dibatalkan (Undo selection).');
                                }}
                                title="To undo the selection of room, click this Undo icon"
                                style={{
                                  height: 26,
                                  width: 26,
                                  padding: 0,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                  color: '#ef4444'
                                }}
                              >
                                <RotateCcw size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Informational Callout when Folio Transfer is Active */}
                      {folioTransferTarget && (
                        <div
                          style={{
                            fontSize: 10,
                            color: 'var(--brand)',
                            background: 'rgba(37,99,235,0.08)',
                            border: '1px solid rgba(37,99,235,0.2)',
                            borderRadius: 4,
                            padding: '4px 6px',
                            lineHeight: 1.35
                          }}
                        >
                          <strong>Transfer Saldo Aktif:</strong> The balance amount of this folio will be transferred to <strong>Kamar {folioTransferTarget.roomNumber} ({folioTransferTarget.guestName} - {folioTransferTarget.folioNumber})</strong> when you check out this folio. You can see the balance amount of this folio in <em>&ldquo;Extra Charge&rdquo;</em> of selected folio.
                        </div>
                      )}
                    </div>

                    {/* Tabbed Communication & Remarks Box */}
                    <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 3 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700 }}>
                          <MessageSquare size={13} color="var(--brand)" />
                          <span>Communication & Remarks</span>
                        </div>
                        <button
                          type="button"
                          className="erp-btn"
                          style={{ height: 20, fontSize: 10, padding: '0 6px', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                          onClick={handleOpenTemplateModal}
                          title="Kelola & Pilih Catatan Template Standar"
                        >
                          <FileText size={10} /> Template
                        </button>
                      </div>

                      {/* Horizontal Sub-Tabs */}
                      <div style={{ display: 'flex', gap: 2, overflowX: 'auto', paddingBottom: 2, borderBottom: '1px solid var(--border)' }}>
                        {[
                          { key: 'guest', label: 'Guest' },
                          { key: 'res', label: 'Resv' },
                          { key: 'in', label: 'Check In' },
                          { key: 'out', label: 'Check Out' },
                          { key: 'cancel', label: 'Cancel' },
                          { key: 'hk', label: 'HK' }
                        ].map(st => {
                          const isActive = activeRemarkTab === st.key;
                          return (
                            <button
                              key={st.key}
                              type="button"
                              onClick={() => setActiveRemarkTab(st.key as any)}
                              style={{
                                padding: '2px 6px',
                                fontSize: 10.5,
                                fontWeight: isActive ? 700 : 500,
                                borderRadius: '3px 3px 0 0',
                                border: 'none',
                                background: isActive ? 'rgba(37, 99, 235, 0.1)' : 'transparent',
                                color: isActive ? 'var(--brand)' : 'var(--text-sub)',
                                borderBottom: isActive ? '2px solid var(--brand)' : '2px solid transparent',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {st.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Contextual Textarea */}
                      <textarea
                        className="erp-input"
                        rows={2}
                        style={{ width: '100%', resize: 'none', padding: '4px 6px', fontSize: 11 }}
                        placeholder="Ketik catatan di sini..."
                        value={(remarks as any)[activeRemarkTab]}
                        onChange={e =>
                          setRemarks({ ...remarks, [activeRemarkTab]: e.target.value })
                        }
                      />
                    </div>

                    {/* Release & Extension Rules */}
                    <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 3 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700 }}>
                          <Clock size={13} color="var(--brand)" />
                          <span>Release &amp; Extension Rules</span>
                        </div>
                        <span style={{ fontSize: 9.5, color: 'var(--text-sub)' }}>Hold &amp; Extend Policy</span>
                      </div>

                      <div className="erp-form-row" style={{ gap: 6, marginBottom: 0 }}>
                        <div className="erp-field" style={{ flex: 1.3 }}>
                          <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, marginBottom: 2 }}>
                            <input
                              type="checkbox"
                              checked={releaseEnabled}
                              onChange={e => setReleaseEnabled(e.target.checked)}
                            />
                            <span>Release Date</span>
                          </label>
                          <input
                            type="date"
                            className="erp-input"
                            value={releaseDate}
                            disabled={!releaseEnabled}
                            onChange={e => setReleaseDate(e.target.value)}
                            title="These features are associated with Reservation and Booking hold deadlines."
                            style={{ height: 24, fontSize: 11, padding: '1px 6px' }}
                          />
                        </div>

                        <div className="erp-field" style={{ flex: 1 }}>
                          <label className="erp-label" style={{ fontSize: 11, marginBottom: 2 }}>Release Amt/%</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={releaseAmount}
                            disabled={!releaseEnabled}
                            onChange={e => setReleaseAmount(parseFloat(e.target.value) || 0)}
                            placeholder="0"
                            title="Release amount or percentage required for booking guarantee"
                            style={{ height: 24, fontSize: 11, padding: '1px 6px' }}
                          />
                        </div>
                      </div>

                      <div className="erp-field">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                          <label className="erp-label" style={{ fontSize: 11, margin: 0 }}>Min. Payment/Day To extend Stay</label>
                          <span style={{ fontSize: 9.5, color: 'var(--text-sub)' }}>Extend Requirement</span>
                        </div>
                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                          <span
                            style={{
                              position: 'absolute',
                              left: 7,
                              fontSize: 11,
                              fontWeight: 700,
                              color: 'var(--text-sub)',
                              pointerEvents: 'none',
                              userSelect: 'none'
                            }}
                          >
                            Rp
                          </span>
                          <input
                            type="text"
                            className="erp-input"
                            value={minPaymentExtend > 0 ? new Intl.NumberFormat('id-ID').format(minPaymentExtend) : ''}
                            onChange={e => {
                              const raw = e.target.value.replace(/[^0-9]/g, '');
                              setMinPaymentExtend(raw ? parseInt(raw, 10) : 0);
                            }}
                            placeholder="0"
                            title="This option can be used to define the minimum payment required from the guest before extending the stay period of the guest."
                            style={{ height: 24, fontSize: 11, padding: '1px 6px 1px 26px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ──────────────────────────────────────────────────
                      KOLOM 2: STAY INFORMATION, SEASON & BUSINESS FLAGS
                      ────────────────────────────────────────────────── */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {/* Stay Information Card with Read-Only Guard */}
                    <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700 }}>
                          <Calendar size={14} color="var(--brand)" />
                          <span>Stay Information</span>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--text-sub)',
                              cursor: 'help',
                              borderRadius: '50%',
                              padding: 2
                            }}
                            title="This information is not editable from here. To edit any information in this tab, see options available in 'More' button located on left bottom corner of the screen."
                          >
                            <Info size={12} />
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className={`chip ${readOnly ? 'chip-neutral' : isStayInfoLocked ? 'chip-info' : 'chip-warning'}`} style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, padding: '1px 6px' }}>
                            {readOnly || isStayInfoLocked ? <Lock size={10} /> : <Unlock size={10} />}
                            {readOnly ? 'TERKUNCI' : isStayInfoLocked ? 'LOCKED' : 'EDITABLE'}
                          </span>
                          {!readOnly && (
                            isStayInfoLocked ? (
                              <button
                                type="button"
                                className="erp-btn"
                                style={{ height: 22, fontSize: 10.5, padding: '0 6px', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                onClick={() => setShowStayInfoAuthModal(true)}
                                title="Otorisasi Edit Data Stay"
                              >
                                <Edit3 size={11} /> Edit...
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="erp-btn erp-btn-primary"
                                style={{ height: 22, fontSize: 10.5, padding: '0 6px', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                onClick={() => setIsStayInfoLocked(true)}
                              >
                                <Lock size={11} /> Kunci
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      <div className="erp-form-row" style={{ gap: 6, marginBottom: 0 }}>
                        <div className="erp-field" style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                            <label className="erp-label" style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Arrival</label>
                            {checkInDayName && (
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  color: 'var(--text-main, #000000)',
                                  background: 'transparent',
                                  border: '1px solid var(--border)',
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  lineHeight: '15px',
                                  letterSpacing: '0.2px'
                                }}
                                title={`Hari Kedatangan: ${checkInDayName}`}
                              >
                                {checkInDayName}
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: 3 }}>
                            <input
                              type="date"
                              className="erp-input stay-info-locked-input"
                              value={checkInDate}
                              disabled={isStayInfoLocked}
                              onChange={e => handleCheckInDateChange(e.target.value)}
                              style={{
                                flex: 1,
                                height: 26,
                                fontSize: 11.5,
                                padding: '2px 4px',
                                background: isStayInfoLocked ? 'var(--surface-hover)' : undefined,
                                color: 'var(--text-main)',
                                WebkitTextFillColor: 'var(--text-main)',
                                opacity: 1,
                                fontWeight: 700,
                                cursor: isStayInfoLocked ? 'default' : 'text'
                              }}
                            />
                            <input
                              type="time"
                              className="erp-input stay-info-locked-input"
                              style={{
                                width: 70,
                                height: 26,
                                fontSize: 11.5,
                                padding: '2px 4px',
                                background: isStayInfoLocked ? 'var(--surface-hover)' : undefined,
                                color: 'var(--text-main)',
                                WebkitTextFillColor: 'var(--text-main)',
                                opacity: 1,
                                fontWeight: 700,
                                cursor: isStayInfoLocked ? 'default' : 'text'
                              }}
                              value={checkInTime}
                              disabled={isStayInfoLocked}
                              onChange={e => setCheckInTime(e.target.value)}
                            />
                          </div>
                        </div>

                        <div className="erp-field" style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                            <label className="erp-label" style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Departure</label>
                            {checkOutDayName && (
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  color: 'var(--text-main, #000000)',
                                  background: 'transparent',
                                  border: '1px solid var(--border)',
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  lineHeight: '15px',
                                  letterSpacing: '0.2px'
                                }}
                                title={`Hari Keberangkatan: ${checkOutDayName}`}
                              >
                                {checkOutDayName}
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: 3 }}>
                            <input
                              type="date"
                              className="erp-input stay-info-locked-input"
                              value={checkOutDate}
                              disabled={isStayInfoLocked}
                              onChange={e => handleDepartureDateChange(e.target.value)}
                              style={{
                                flex: 1,
                                height: 26,
                                fontSize: 11.5,
                                padding: '2px 4px',
                                background: isStayInfoLocked ? 'var(--surface-hover)' : undefined,
                                color: 'var(--text-main)',
                                WebkitTextFillColor: 'var(--text-main)',
                                opacity: 1,
                                fontWeight: 700,
                                cursor: isStayInfoLocked ? 'default' : 'text'
                              }}
                            />
                            <input
                              type="time"
                              className="erp-input stay-info-locked-input"
                              style={{
                                width: 70,
                                height: 26,
                                fontSize: 11.5,
                                padding: '2px 4px',
                                background: isStayInfoLocked ? 'var(--surface-hover)' : undefined,
                                color: 'var(--text-main)',
                                WebkitTextFillColor: 'var(--text-main)',
                                opacity: 1,
                                fontWeight: 700,
                                cursor: isStayInfoLocked ? 'default' : 'text'
                              }}
                              value={checkOutTime}
                              disabled={isStayInfoLocked}
                              onChange={e => setCheckOutTime(e.target.value)}
                            />
                          </div>
                        </div>
                      </div>

                      {/* 1 Baris Penuh: Nights, Adult, Anak >5, Balita */}
                      <div className="erp-form-row" style={{ gap: 6, marginBottom: 0, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>
                        <div className="erp-field">
                          <label className="erp-label" style={{ fontSize: 11, marginBottom: 2, fontWeight: 600 }}>Nights</label>
                          <input
                            type="number"
                            className="erp-input stay-info-locked-input"
                            value={nights}
                            disabled={isStayInfoLocked}
                            onChange={e => handleNightsChange(e.target.value)}
                            style={{
                              height: 26,
                              fontSize: 11.5,
                              textAlign: 'center',
                              background: isStayInfoLocked ? 'var(--surface-hover)' : undefined,
                              color: 'var(--text-main)',
                              WebkitTextFillColor: 'var(--text-main)',
                              opacity: 1,
                              fontWeight: 700,
                              cursor: isStayInfoLocked ? 'default' : 'text'
                            }}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label" style={{ fontSize: 11, marginBottom: 2, fontWeight: 600 }}>Adult</label>
                          <input
                            type="number"
                            className="erp-input stay-info-locked-input"
                            value={adults}
                            disabled={isStayInfoLocked}
                            onChange={e => setAdults(Math.max(1, parseInt(e.target.value) || 1))}
                            style={{
                              height: 26,
                              fontSize: 11.5,
                              textAlign: 'center',
                              background: isStayInfoLocked ? 'var(--surface-hover)' : undefined,
                              color: 'var(--text-main)',
                              WebkitTextFillColor: 'var(--text-main)',
                              opacity: 1,
                              fontWeight: 700,
                              cursor: isStayInfoLocked ? 'default' : 'text'
                            }}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label" style={{ fontSize: 11, marginBottom: 2, fontWeight: 600 }}>Anak &gt;5</label>
                          <input
                            type="number"
                            className="erp-input stay-info-locked-input"
                            value={children}
                            disabled={isStayInfoLocked}
                            onChange={e => setChildren(Math.max(0, parseInt(e.target.value) || 0))}
                            style={{
                              height: 26,
                              fontSize: 11.5,
                              textAlign: 'center',
                              background: isStayInfoLocked ? 'var(--surface-hover)' : undefined,
                              color: 'var(--text-main)',
                              WebkitTextFillColor: 'var(--text-main)',
                              opacity: 1,
                              fontWeight: 700,
                              cursor: isStayInfoLocked ? 'default' : 'text'
                            }}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label" style={{ fontSize: 11, marginBottom: 2, fontWeight: 600 }}>Balita</label>
                          <input
                            type="number"
                            className="erp-input stay-info-locked-input"
                            value={infants}
                            disabled={isStayInfoLocked}
                            onChange={e => setInfants(Math.max(0, parseInt(e.target.value) || 0))}
                            style={{
                              height: 26,
                              fontSize: 11.5,
                              textAlign: 'center',
                              background: isStayInfoLocked ? 'var(--surface-hover)' : undefined,
                              color: 'var(--text-main)',
                              WebkitTextFillColor: 'var(--text-main)',
                              opacity: 1,
                              fontWeight: 700,
                              cursor: isStayInfoLocked ? 'default' : 'text'
                            }}
                          />
                        </div>
                      </div>

                      {/* Baris Room Type & Room No Comboboxes */}
                      <div className="erp-form-row" style={{ gap: 6, marginTop: 6, marginBottom: 0, display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1.3fr)' }}>
                        <div className="erp-field">
                          <label
                            className="erp-label"
                            style={{
                              fontSize: 11,
                              marginBottom: 2,
                              fontWeight: 600,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between'
                            }}
                          >
                            <span>Room Type</span>
                            {isReservationInHouse && (
                              <span className="chip chip-neutral" style={{ fontSize: 8.5, padding: '0 4px', textTransform: 'uppercase' }}>
                                In-House
                              </span>
                            )}
                          </label>
                          <select
                            className="erp-select stay-info-locked-input"
                            value={stayRoomTypeFilter}
                            disabled={isStayRoomSelectionDisabled}
                            onChange={e => handleStayRoomTypeChange(e.target.value)}
                            title={
                              isReservationInHouse
                                ? 'Tamu sudah In-House. Perubahan kamar tidak dapat dilakukan di sini.'
                                : isStayInfoLocked
                                  ? 'Terkunci. Klik "Edit..." di kanan atas untuk mengubah data.'
                                  : 'Pilih Tipe Kamar'
                            }
                            style={{
                              height: 26,
                              fontSize: 11.5,
                              padding: '2px 6px',
                              background: isStayRoomSelectionDisabled ? 'var(--surface-hover)' : undefined,
                              color: 'var(--text-main)',
                              WebkitTextFillColor: 'var(--text-main)',
                              opacity: isStayRoomSelectionDisabled ? 0.75 : 1,
                              fontWeight: 600,
                              cursor: isStayRoomSelectionDisabled ? 'not-allowed' : 'pointer'
                            }}
                          >
                            <option value="all">-- Semua Tipe Kamar --</option>
                            {stayRoomTypes.map(tName => (
                              <option key={tName} value={tName}>
                                {tName}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="erp-field">
                          <label
                            className="erp-label"
                            style={{
                              fontSize: 11,
                              marginBottom: 2,
                              fontWeight: 600,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between'
                            }}
                          >
                            <span>Room No</span>
                            {selectedRoom?.floor_number && (
                              <span style={{ fontSize: 9.5, color: 'var(--text-sub)', fontWeight: 500 }}>
                                Lt. {selectedRoom.floor_number}
                              </span>
                            )}
                          </label>
                          <select
                            className="erp-select stay-info-locked-input"
                            value={
                              availableRoomsForStay.some(r => r.id === selectedRoom?.id || r.id === selectedRoomId)
                                ? (selectedRoom?.id || selectedRoomId || '')
                                : ''
                            }
                            disabled={isStayRoomSelectionDisabled || availableRoomsForStay.length === 0}
                            onChange={e => handleStayRoomChange(e.target.value)}
                            title={
                              isReservationInHouse
                                ? 'Tamu sudah In-House. Perubahan kamar tidak dapat dilakukan di sini.'
                                : isStayInfoLocked
                                  ? 'Terkunci. Klik "Edit..." di kanan atas untuk mengubah data.'
                                  : 'Pilih Nomor Kamar'
                            }
                            style={{
                              height: 26,
                              fontSize: 11.5,
                              padding: '2px 6px',
                              background: (isStayRoomSelectionDisabled || availableRoomsForStay.length === 0) ? 'var(--surface-hover)' : undefined,
                              color: 'var(--text-main)',
                              WebkitTextFillColor: 'var(--text-main)',
                              opacity: (isStayRoomSelectionDisabled || availableRoomsForStay.length === 0) ? 0.75 : 1,
                              fontWeight: 600,
                              cursor: (isStayRoomSelectionDisabled || availableRoomsForStay.length === 0) ? 'not-allowed' : 'pointer'
                            }}
                          >
                            {availableRoomsForStay.length === 0 ? (
                              <option value="" disabled>-- Tidak Ada Kamar Tersedia --</option>
                            ) : (
                              <>
                                {!availableRoomsForStay.some(r => r.id === selectedRoom?.id || r.id === selectedRoomId) && (
                                  <option value="" disabled>-- Pilih Kamar --</option>
                                )}
                                {availableRoomsForStay.map(r => (
                                  <option key={r.id} value={r.id}>
                                    Kamar {r.room_number} {stayRoomTypeFilter === 'all' ? `(${r.room_type_name})` : ''}
                                  </option>
                                ))}
                              </>
                            )}
                          </select>
                        </div>
                      </div>

                      {/* Group Box: Tax Exempt (Sesuai Referensi PMS) */}
                      <div
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: 6,
                          overflow: 'hidden',
                          background: 'var(--surface)'
                        }}
                      >
                        <div
                          style={{
                            padding: '3px 8px',
                            background: 'var(--surface-hover)',
                            borderBottom: '1px solid var(--border)',
                            fontSize: 11,
                            fontWeight: 700,
                            color: 'var(--text-main)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <Shield size={12} color="var(--brand)" />
                            <span>Tax Exempt</span>
                          </div>
                          <button
                            type="button"
                            className="erp-btn erp-btn-primary"
                            style={{
                              height: 20,
                              fontSize: 10,
                              padding: '0 8px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              fontWeight: 600
                            }}
                            onClick={() => {
                              const exempts = [];
                              if (taxExemptLuxury) exempts.push('Luxury Tax');
                              if (taxExemptVat) exempts.push('VAT 10%');
                              if (taxExemptService) exempts.push('Service Charge 5%');
                              const desc = exempts.length > 0 ? exempts.join(', ') : 'None (Semua Pajak Aktif)';
                              notify(`Pengecualian Pajak (Tax Exempt) diperbarui: ${desc}. Perubahan tarif telah diterapkan!`, true);
                            }}
                            title="Hit on update button to implement the changes made in Tax Exempt"
                          >
                            <Check size={10} /> Update
                          </button>
                        </div>
                        <div
                          style={{
                            padding: '5px 8px',
                            display: 'flex',
                            gap: 14,
                            alignItems: 'center',
                            flexWrap: 'wrap'
                          }}
                        >
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                            <input
                              type="checkbox"
                              checked={taxExemptLuxury}
                              onChange={e => setTaxExemptLuxury(e.target.checked)}
                              style={{ margin: 0, cursor: 'pointer' }}
                            />
                            <span>Luxury Tax</span>
                          </label>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                            <input
                              type="checkbox"
                              checked={taxExemptVat}
                              onChange={e => setTaxExemptVat(e.target.checked)}
                              style={{ margin: 0, cursor: 'pointer' }}
                            />
                            <span>VAT (10%)</span>
                          </label>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                            <input
                              type="checkbox"
                              checked={taxExemptService}
                              onChange={e => setTaxExemptService(e.target.checked)}
                              style={{ margin: 0, cursor: 'pointer' }}
                            />
                            <span>Service Charge (5%)</span>
                          </label>
                        </div>
                      </div>

                      {/* Section Title: Season & Rate Type Information */}
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <CalendarClock size={12} color="var(--brand)" />
                        <span>Season &amp; Rate Type Information</span>
                      </div>

                      {/* 1 Baris: Season, Rate Type, Days */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1.4fr) 56px', gap: 6, marginBottom: 0, alignItems: 'flex-start' }}>
                        <div className="erp-field" style={{ minWidth: 0, gap: 2 }}>
                          <label className="erp-label" style={{ fontSize: 10.5, marginBottom: 0, whiteSpace: 'nowrap' }}>Season</label>
                          <input
                            type="text"
                            className="erp-input"
                            readOnly
                            value={detectedSeason}
                            title={detectedSeason}
                            style={{ height: 26, fontSize: 11, background: 'var(--surface-hover)', fontWeight: 600, color: 'var(--brand)', padding: '1px 6px', width: '100%', textOverflow: 'ellipsis' }}
                          />
                        </div>

                        <div className="erp-field" style={{ minWidth: 0, gap: 2 }}>
                          <label className="erp-label" style={{ fontSize: 10.5, marginBottom: 0, whiteSpace: 'nowrap' }}>Rate Type</label>
                          <select
                            className="erp-select"
                            value={rateTypeId}
                            onChange={e => handleRateTypeChange(e.target.value)}
                            style={{ height: 26, fontSize: 11, padding: '1px 4px', width: '100%' }}
                          >
                            {rateTypes.map(rt => (
                              <option key={rt.id} value={rt.id}>
                                {rt.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="erp-field" style={{ width: 56, minWidth: 0, gap: 2 }}>
                          <label className="erp-label" style={{ fontSize: 10.5, marginBottom: 0, whiteSpace: 'nowrap' }}>Days</label>
                          <input
                            type="text"
                            className="erp-input"
                            readOnly
                            value={`${rateTypeDuration}d`}
                            style={{ height: 26, fontSize: 11, background: 'var(--surface-hover)', textAlign: 'center', fontWeight: 600, padding: '1px 2px', width: '100%' }}
                          />
                        </div>
                      </div>

                      {/* Season & Rate Type PMS Manual Note */}
                      <div style={{ fontSize: 9.5, color: 'var(--text-sub)', fontStyle: 'italic', marginTop: 2 }}>
                        * Note: Room Rate can be based on season&apos;s defined date Define Tariff.
                      </div>
                    </div>

                    {/* Business Source Settings & Flags Card (Matching Step 3) */}
                    <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700 }}>
                          <Globe size={14} color="var(--brand)" />
                          <span>Business Source &amp; Flags</span>
                        </div>
                      </div>

                      {/* Market Place with Lookup & Add buttons */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <label style={{ width: 85, fontSize: 11, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                          Market Place
                        </label>
                        <select
                          className="erp-select"
                          value={selectedMarketPlace}
                          onChange={e => setSelectedMarketPlace(e.target.value)}
                          style={{ flex: 1, height: 26, fontSize: 11, padding: '1px 6px' }}
                        >
                          {!marketPlaces.includes(selectedMarketPlace) && selectedMarketPlace && (
                            <option value={selectedMarketPlace}>{selectedMarketPlace}</option>
                          )}
                          {marketPlaces.map(mp => (
                            <option key={mp} value={mp}>
                              {mp}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          title="Lookup Business Source dari Master"
                          onClick={() => setShowBsLookupModal(true)}
                          className="erp-btn"
                          style={{ width: 26, height: 26, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <FileText size={12} color="var(--brand)" />
                        </button>
                        <button
                          type="button"
                          title="Tambah Business Source Baru"
                          onClick={() => setShowAddBsModal(true)}
                          className="erp-btn"
                          style={{ width: 26, height: 26, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <PlusCircle size={12} color="#16a34a" />
                        </button>
                      </div>

                      {/* Commission Plan */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <label style={{ width: 85, fontSize: 11, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                          Commission
                        </label>
                        <select
                          className="erp-select"
                          value={commissionPlan}
                          onChange={e => setCommissionPlan(e.target.value)}
                          style={{ flex: 1, height: 26, fontSize: 11, padding: '1px 4px' }}
                        >
                          {COMMISSION_PLAN_OPTIONS.map(cp => (
                            <option key={cp.value} value={cp.value}>
                              {cp.value}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Val & Sub Source Row: Sub Source di samping kanan Val */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.05fr) minmax(0, 1.45fr)', gap: 6, alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <label style={{ width: 85, fontSize: 11, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                            Val
                          </label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
                            <input
                              type="number"
                              className="erp-input"
                              value={commissionValue}
                              onChange={e => setCommissionValue(parseFloat(e.target.value) || 0)}
                              style={{ width: '100%', height: 26, fontSize: 11, textAlign: 'center', padding: '1px 4px' }}
                            />
                            <span style={{ fontSize: 10, color: 'var(--text-sub)', flexShrink: 0 }}>
                              {commissionPlan.includes('%') ? '%' : 'IDR'}
                            </span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <label style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                            Sub Source
                          </label>
                          <select
                            className="erp-select"
                            value={selectedSubSource}
                            onChange={e => setSelectedSubSource(e.target.value)}
                            style={{ flex: 1, height: 26, fontSize: 11, padding: '1px 4px' }}
                          >
                            <option value="">-- Sub Source --</option>
                            {activeSubSources.map(ss => (
                              <option key={ss} value={ss}>
                                {ss}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Checkboxes & Flags (Sesuai Spesifikasi PMS Manual) */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, paddingTop: 4, borderTop: '1px dashed var(--border)' }}>
                        <label
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, cursor: 'pointer', color: 'var(--text-main)' }}
                          title="Apply the negotiated special rate from this business source"
                        >
                          <input
                            type="checkbox"
                            checked={applySourceRate}
                            onChange={e => setApplySourceRate(e.target.checked)}
                            style={{ margin: 0 }}
                          />
                          <span>Apply Source Rate</span>
                        </label>

                        <label
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, cursor: 'pointer', color: 'var(--text-main)' }}
                          title="After Check out, if you wish to have Bill Number to be generated, then check mark on the check box."
                        >
                          <input
                            type="checkbox"
                            checked={flagGenerateBill}
                            onChange={e => setFlagGenerateBill(e.target.checked)}
                            style={{ margin: 0 }}
                          />
                          <span>Generate Bill No.</span>
                        </label>

                        <label
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, cursor: 'pointer', color: 'var(--text-main)' }}
                          title="If you wish to show the room rate and tax on the Registration, then check mark on the check box."
                        >
                          <input
                            type="checkbox"
                            checked={flagShowRateOnReg}
                            onChange={e => setFlagShowRateOnReg(e.target.checked)}
                            style={{ margin: 0 }}
                          />
                          <span>Show Rate on the Registration Card</span>
                        </label>

                        <label
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, cursor: 'pointer', fontWeight: 600, color: flagStopRoomMove ? '#7c3aed' : 'var(--text-main)' }}
                          title="User can keep a tick on this option, if you do not want to move the guest to any other Room."
                        >
                          <input
                            type="checkbox"
                            checked={flagStopRoomMove}
                            onChange={e => setFlagStopRoomMove(e.target.checked)}
                            style={{ margin: 0, accentColor: '#7c3aed' }}
                          />
                          <span>Stop Room Move</span>
                        </label>

                        <label
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, cursor: 'pointer', color: 'var(--text-main)' }}
                          title="Suite With: Inter-connecting room dual check-in link"
                        >
                          <input
                            type="checkbox"
                            checked={suiteWith}
                            onChange={e => setSuiteWith(e.target.checked)}
                            style={{ margin: 0 }}
                          />
                          <span>Suite With</span>
                        </label>
                      </div>

                      {/* Informative Indicator Badges */}
                      {(suiteWith || flagStopRoomMove) && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 2 }}>
                          {suiteWith && (
                            <div
                              style={{
                                padding: '4px 8px',
                                background: 'rgba(16, 185, 129, 0.08)',
                                border: '1px solid rgba(16, 185, 129, 0.3)',
                                borderRadius: 4,
                                fontSize: 10.5,
                                color: '#065f46',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 5
                              }}
                            >
                              <span>🔗</span>
                              <span>
                                <strong>Suite With:</strong> Terhubung dengan{' '}
                                {connectedRoom ? (
                                  <strong>Kamar {connectedRoom.room_number} ({connectedRoom.room_type_name})</strong>
                                ) : (
                                  <span>kamar inter-connecting yang ditentukan</span>
                                )}.
                              </span>
                            </div>
                          )}

                          {flagStopRoomMove && (
                            <div
                              style={{
                                padding: '4px 8px',
                                background: 'rgba(124, 58, 237, 0.08)',
                                border: '1px solid rgba(124, 58, 237, 0.3)',
                                borderRadius: 4,
                                fontSize: 10.5,
                                color: '#6d28d9',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 5
                              }}
                            >
                              <span>🔒</span>
                              <span>
                                <strong>Stop Room Move:</strong> Kamar ini dikunci dan dilarang dipindahkan ke kamar lain oleh resepsionis.
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ──────────────────────────────────────────────────
                      KOLOM 3: BILLING, DOCUMENTATION & OPERATIONAL STATUS
                      ────────────────────────────────────────────────── */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {/* Billing & Folio Calculation Sheet (Compact - PALING ATAS) */}
                    <div
                      className="erp-card"
                      style={{
                        padding: '8px 10px',
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 5
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 12,
                          fontWeight: 700,
                          color: 'var(--brand)',
                          borderBottom: '1px solid var(--border)',
                          paddingBottom: 4
                        }}
                      >
                        <DollarSign size={13} />
                        <span>Rate Summary</span>
                      </div>

                      {/* 2-Column Bordered Calculation Sheet Grid (Matching Reference Accounting Image) */}
                      <table className="folio-calc-table">
                        <tbody>
                          <tr>
                            <td className="folio-calc-label">Total Charges</td>
                            <td className="folio-calc-val">Rp {fmtMoney(rateMode === 'inclusive' ? billingCalculations.totalRoomNet : billingCalculations.baseRoomCharge)}</td>
                          </tr>
                          <tr>
                            <td className="folio-calc-label">Discount</td>
                            <td className="folio-calc-val">Rp {fmtMoney(roomDiscount)}</td>
                          </tr>
                          <tr>
                            <td className="folio-calc-label">Total Tax</td>
                            <td className="folio-calc-val">Rp {fmtMoney(billingCalculations.totalTax)}</td>
                          </tr>
                          <tr>
                            <td className="folio-calc-label">Total Rate</td>
                            <td className="folio-calc-val">Rp {fmtMoney(billingCalculations.totalRate)}</td>
                          </tr>
                          <tr>
                            <td className="folio-calc-label">Extra Charges</td>
                            <td className="folio-calc-val">Rp {fmtMoney(extraCharges)}</td>
                          </tr>
                          <tr className="folio-calc-bold">
                            <td className="folio-calc-label folio-calc-bold">Total</td>
                            <td className="folio-calc-val folio-calc-bold">Rp {fmtMoney(billingCalculations.total)}</td>
                          </tr>
                          <tr>
                            <td className="folio-calc-label">Flat Discount</td>
                            <td className="folio-calc-val">Rp {fmtMoney(flatDiscount)}</td>
                          </tr>
                          <tr>
                            <td className="folio-calc-label">Amount Paid</td>
                            <td className="folio-calc-val">Rp {fmtMoney(amountPaid)}</td>
                          </tr>
                          <tr>
                            <td className="folio-calc-label">Deposit</td>
                            <td className="folio-calc-val">Rp {fmtMoney(depositAmount)}</td>
                          </tr>
                          <tr>
                            <td className="folio-calc-label">Round Off</td>
                            <td className="folio-calc-val folio-calc-roundoff-val" style={{ padding: '1px 6px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 3 }}>
                                <span style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 600 }}>Rp</span>
                                <input
                                  type="text"
                                  value={roundOffStr}
                                  onFocus={() => {
                                    if (roundOff === 0) setRoundOffStr('');
                                    else setRoundOffStr(String(roundOff));
                                  }}
                                  onChange={e => {
                                    setRoundOffStr(e.target.value);
                                    const val = parseFloat(e.target.value);
                                    setRoundOff(isNaN(val) ? 0 : val);
                                  }}
                                  onBlur={() => {
                                    setRoundOffStr(fmtMoney(roundOff));
                                  }}
                                  style={{
                                    width: '100%',
                                    border: 'none',
                                    background: 'transparent',
                                    textAlign: 'right',
                                    fontSize: 11,
                                    fontFamily: 'inherit',
                                    fontWeight: 500,
                                    outline: 'none',
                                    padding: 0,
                                    color: 'inherit',
                                    fontVariantNumeric: 'tabular-nums'
                                  }}
                                  title="Klik & ketik untuk mengubah nilai Round Off penyesuaian tagihan"
                                />
                              </div>
                            </td>
                          </tr>
                          <tr className="folio-calc-balance">
                            <td className="folio-calc-label folio-calc-balance">Balance</td>
                            <td className="folio-calc-val folio-calc-balance">Rp {fmtMoney(billingCalculations.balance)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Documentation Information Box */}
                    <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 3 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700 }}>
                          <FileText size={13} color="var(--brand)" />
                          <span>Documentation Info</span>
                        </div>
                      </div>

                      {/* Row 1: Folio # & Voucher # */}
                      <div className="erp-form-row" style={{ gap: 6, marginBottom: 0 }}>
                        <div className="erp-field" style={{ flex: 1 }}>
                          <label
                            className="erp-label"
                            style={{ fontSize: 10.5, marginBottom: 1, display: 'flex', alignItems: 'center', gap: 4 }}
                          >
                            Folio #
                            {(!initialReservation || initialReservation.status !== 'in_house') && (
                              <span
                                style={{ fontSize: 9, background: 'rgba(239,68,68,0.1)', color: '#dc2626', borderRadius: 3, padding: '0 4px', fontWeight: 600 }}
                                title="Folio number will be generated automatically after Check In."
                              >
                                After C/I
                              </span>
                            )}
                          </label>
                          <input
                            type="text"
                            className="erp-input"
                            value={initialReservation?.status === 'in_house' ? docFolioNo : ''}
                            disabled={!initialReservation || initialReservation.status !== 'in_house'}
                            onChange={e => setDocFolioNo(e.target.value)}
                            placeholder={initialReservation?.status === 'in_house' ? 'FOL-...' : '(Generated after Check In)'}
                            title="Folio number will be generated automatically after Check In."
                            style={{ height: 24, fontSize: 11, fontWeight: 600, padding: '1px 6px', cursor: (!initialReservation || initialReservation.status !== 'in_house') ? 'not-allowed' : 'text', color: 'var(--text-main)', WebkitTextFillColor: 'var(--text-main)', opacity: 1, background: (!initialReservation || initialReservation.status !== 'in_house') ? 'var(--surface-hover)' : undefined }}
                          />
                        </div>
                        <div className="erp-field" style={{ flex: 1 }}>
                          <label className="erp-label" style={{ fontSize: 10.5, marginBottom: 1 }}>Voucher # (Agent / Corporate)</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={docVoucherNo}
                            onChange={e => setDocVoucherNo(e.target.value)}
                            placeholder="AGD-99812-JKT"
                            style={{ height: 24, fontSize: 11, padding: '1px 6px' }}
                          />
                        </div>
                      </div>

                      {/* Row 2: Cancellation # & Reg # (di samping kanannya Cancellation #) */}
                      <div className="erp-form-row" style={{ gap: 6, marginBottom: 0 }}>
                        <div className="erp-field" style={{ flex: 1 }}>
                          <label className="erp-label" style={{ fontSize: 10.5, marginBottom: 1, display: 'flex', alignItems: 'center', gap: 4 }}>
                            Cancellation #
                            {initialReservation?.status === 'cancelled' && (
                              <span style={{ fontSize: 9, background: 'rgba(239,68,68,0.12)', color: '#dc2626', borderRadius: 3, padding: '0 4px', fontWeight: 700 }}>CANCELLED</span>
                            )}
                          </label>
                          <input
                            type="text"
                            className="erp-input"
                            value={docCancellationNo || (initialReservation?.status === 'cancelled' ? (initialReservation?.cancellation_number || initialReservation?.cancellation_no || '') : '')}
                            disabled={initialReservation?.status !== 'cancelled'}
                            onChange={e => setDocCancellationNo(e.target.value)}
                            placeholder={initialReservation?.status === 'cancelled' ? 'CNL-...' : '(N/A — Not Cancelled)'}
                            title="Cancellation number is displayed when a reservation has been cancelled."
                            style={{ height: 24, fontSize: 11, padding: '1px 6px', cursor: initialReservation?.status === 'cancelled' ? 'text' : 'not-allowed', color: initialReservation?.status === 'cancelled' ? '#dc2626' : 'var(--text-main)', WebkitTextFillColor: initialReservation?.status === 'cancelled' ? '#dc2626' : 'var(--text-main)', opacity: 1, fontWeight: initialReservation?.status === 'cancelled' ? 700 : 500, background: initialReservation?.status === 'cancelled' ? undefined : 'var(--surface-hover)' }}
                          />
                        </div>
                        <div className="erp-field" style={{ flex: 1 }}>
                          <label className="erp-label" style={{ fontSize: 10.5, marginBottom: 1 }}>Reg #</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={docRegistrationNo}
                            onChange={e => setDocRegistrationNo(e.target.value)}
                            placeholder="REG-..."
                            style={{ height: 24, fontSize: 11, fontWeight: 600, padding: '1px 6px' }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Operational Status Indicators (4 Action Icons Grid - Compact) */}
                    <div className="erp-card" style={{ padding: '6px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 2 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 700 }}>
                          <Sparkles size={12} color="var(--brand)" />
                          <span>Operational Actions</span>
                        </div>
                        {hasHariHWakeUp && (
                          <span
                            style={{
                              fontSize: 9,
                              color: '#b45309',
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 3,
                              background: 'rgba(245, 158, 11, 0.12)',
                              padding: '1px 6px',
                              borderRadius: 4,
                              border: '1px solid rgba(245, 158, 11, 0.3)'
                            }}
                            title={`Hari H: ${todayWakeUpAlert?.type} - ${todayWakeUpAlert?.time || '04:00 WIB'}`}
                          >
                            <AlertTriangle size={10} color="#d97706" />
                            <span>Hari H: {todayWakeUpAlert?.type || 'Wake-Up Call'}</span>
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, paddingTop: 2 }}>
                        {/* Icon 1: Guest Message */}
                        {(() => {
                          const hasMsg = guestMessages.length > 0;
                          const hasUnread = guestMessages.some(m => m.unread);
                          const isMsgDisabled = readOnly;

                          return (
                            <button
                              type="button"
                              disabled={isMsgDisabled}
                              onClick={isMsgDisabled ? undefined : () => setShowGuestMessageModal(true)}
                              style={{
                                position: 'relative',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 3,
                                padding: '5px 2px',
                                borderRadius: 6,
                                border: hasMsg ? '1px solid rgba(37, 99, 235, 0.45)' : '1px dashed var(--border)',
                                background: hasMsg
                                  ? (hasUnread ? 'rgba(37, 99, 235, 0.12)' : 'rgba(37, 99, 235, 0.05)')
                                  : 'rgba(148, 163, 184, 0.06)',
                                opacity: isMsgDisabled ? 0.35 : 1,
                                filter: hasMsg ? 'none' : 'grayscale(1)',
                                cursor: isMsgDisabled ? 'not-allowed' : 'pointer',
                                transition: 'all 0.15s ease',
                                animation: (hasUnread || hasMsg) ? 'operationalSonarPulse 1.8s infinite ease-out' : 'none'
                              }}
                              title={hasMsg ? `${guestMessages.length} Pesan Tamu (${guestMessages.filter(m => m.unread).length} belum dibaca)` : 'Klik untuk kelola / tulis pesan tamu'}
                            >
                              {hasMsg && (
                                <span
                                  style={{
                                    position: 'absolute',
                                    top: -3,
                                    right: -3,
                                    minWidth: 14,
                                    height: 14,
                                    padding: '0 3px',
                                    borderRadius: 9999,
                                    background: hasUnread ? '#ef4444' : '#2563eb',
                                    color: '#ffffff',
                                    fontSize: 8.5,
                                    fontWeight: 800,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    border: '1.5px solid #ffffff',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                                    zIndex: 2
                                  }}
                                >
                                  {hasUnread ? guestMessages.filter(m => m.unread).length : guestMessages.length}
                                </span>
                              )}
                              <MessageCircle size={15} color={hasMsg ? '#2563eb' : 'var(--text-sub)'} />
                              <span style={{ fontSize: 9.5, fontWeight: hasMsg ? 700 : 500, color: hasMsg ? 'var(--text-main)' : 'var(--text-sub)', textAlign: 'center', lineHeight: 1.1 }}>
                                Message
                              </span>
                            </button>
                          );
                        })()}

                        {/* Icon 2: Follow-up Event & Wake-Up Call */}
                        {(() => {
                          const hasFu = followUpList.some(f => f.status !== 'VOID');
                          const pendingCount = followUpList.filter(f => f.status === 'PENDING').length;
                          const isFuDisabled = readOnly;

                          return (
                            <button
                              type="button"
                              disabled={isFuDisabled}
                              onClick={isFuDisabled ? undefined : () => setShowFollowUpModal(true)}
                              style={{
                                position: 'relative',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 3,
                                padding: '5px 2px',
                                borderRadius: 6,
                                border: hasHariHWakeUp
                                  ? '1.5px solid #f59e0b'
                                  : hasFu
                                  ? '1px solid rgba(245, 158, 11, 0.45)'
                                  : '1px dashed var(--border)',
                                background: hasHariHWakeUp
                                  ? 'linear-gradient(135deg, rgba(254, 240, 138, 0.28) 0%, rgba(245, 158, 11, 0.14) 100%)'
                                  : hasFu
                                  ? 'rgba(245, 158, 11, 0.08)'
                                  : 'rgba(148, 163, 184, 0.06)',
                                opacity: isFuDisabled ? 0.35 : 1,
                                filter: hasFu ? 'none' : 'grayscale(1)',
                                cursor: isFuDisabled ? 'not-allowed' : 'pointer',
                                transition: 'all 0.15s ease',
                                animation: (hasHariHWakeUp || (hasFu && pendingCount > 0)) ? 'operationalSonarPulse 1.8s infinite ease-out' : 'none'
                              }}
                              title={
                                hasHariHWakeUp
                                  ? `⚠️ PERINGATAN HARI H: ${todayWakeUpAlert?.type} (${todayWakeUpAlert?.time || '04:00 WIB'}) — ${todayWakeUpAlert?.note || 'Minta dibangunkan'} (Klik untuk kelola)`
                                  : hasFu
                                  ? `${followUpList.length} Jadwal Follow Up (${pendingCount} pending, ${followUpDeletionLogs.length} log hapus)`
                                  : 'Klik untuk kelola / tambah jadwal follow up'
                              }
                            >
                              {hasHariHWakeUp ? (
                                <span
                                  style={{
                                    position: 'absolute',
                                    top: -5,
                                    right: -5,
                                    width: 16,
                                    height: 16,
                                    borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #fef08a 0%, #f59e0b 100%)',
                                    border: '1.5px solid #ffffff',
                                    boxShadow: '0 1px 4px rgba(180, 83, 9, 0.45)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    animation: 'operationalBadgePulse 1.8s infinite ease-in-out',
                                    zIndex: 5
                                  }}
                                  title={`⚠️ Hari H: ${todayWakeUpAlert?.type} - ${todayWakeUpAlert?.time || '04:00 WIB'}`}
                                >
                                  <AlertTriangle size={9} color="#78350f" fill="#fef08a" />
                                </span>
                              ) : hasFu ? (
                                <span
                                  style={{
                                    position: 'absolute',
                                    top: -3,
                                    right: -3,
                                    minWidth: 14,
                                    height: 14,
                                    padding: '0 3px',
                                    borderRadius: 9999,
                                    background: '#f59e0b',
                                    color: '#ffffff',
                                    fontSize: 8.5,
                                    fontWeight: 800,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    border: '1.5px solid #ffffff',
                                    zIndex: 2
                                  }}
                                >
                                  {pendingCount || followUpList.length}
                                </span>
                              ) : null}
                              <CalendarClock size={15} color={hasHariHWakeUp ? '#b45309' : hasFu ? '#d97706' : 'var(--text-sub)'} />
                              <span style={{ fontSize: 9.5, fontWeight: hasFu ? 700 : 500, color: hasHariHWakeUp ? '#92400e' : hasFu ? 'var(--text-main)' : 'var(--text-sub)', textAlign: 'center', lineHeight: 1.1 }}>
                                Follow Up
                              </span>
                            </button>
                          );
                        })()}

                        {/* Icon 3: Group Booking Indicator */}
                        {(() => {
                          const hasGrp = Boolean(
                            isGroupBooking ||
                            groupData?.groupCode ||
                            groupData?.groupName ||
                            initialReservation?.is_group ||
                            initialReservation?.group_code ||
                            initialReservation?.group_name
                          );
                          const isGrpDisabled = readOnly;

                          return (
                            <button
                              type="button"
                              disabled={isGrpDisabled}
                              onClick={isGrpDisabled ? undefined : () => setShowGroupModal(true)}
                              style={{
                                position: 'relative',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 3,
                                padding: '5px 2px',
                                borderRadius: 6,
                                border: hasGrp ? '1px solid rgba(16, 185, 129, 0.45)' : '1px dashed var(--border)',
                                background: hasGrp ? 'rgba(16, 185, 129, 0.08)' : 'rgba(148, 163, 184, 0.06)',
                                opacity: isGrpDisabled ? 0.35 : 1,
                                filter: hasGrp ? 'none' : 'grayscale(1)',
                                cursor: isGrpDisabled ? 'not-allowed' : 'pointer',
                                transition: 'all 0.15s ease',
                                animation: hasGrp ? 'operationalSonarPulse 1.8s infinite ease-out' : 'none'
                              }}
                              title={hasGrp ? `Group: ${groupData.groupName || 'Rombongan'} (${groupData.groupCode || 'GRP'})` : 'Klik untuk kelola / jadikan rombongan'}
                            >
                              {hasGrp && (
                                <span
                                  style={{
                                    position: 'absolute',
                                    top: -3,
                                    right: -3,
                                    minWidth: 14,
                                    height: 14,
                                    padding: '0 3px',
                                    borderRadius: 9999,
                                    background: '#10b981',
                                    color: '#ffffff',
                                    fontSize: 8.5,
                                    fontWeight: 800,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    border: '1.5px solid #ffffff',
                                    zIndex: 2
                                  }}
                                >
                                  {groupData.totalRooms || 'GRP'}
                                </span>
                              )}
                              <Users size={15} color={hasGrp ? '#059669' : 'var(--text-sub)'} />
                              <span style={{ fontSize: 9.5, fontWeight: hasGrp ? 700 : 500, color: hasGrp ? 'var(--text-main)' : 'var(--text-sub)', textAlign: 'center', lineHeight: 1.1 }}>
                                Group
                              </span>
                            </button>
                          );
                        })()}

                        {/* Icon 4: Housekeeping Note/Status */}
                        {(() => {
                          const hasHk = Boolean(
                            (remarks.hk && remarks.hk.trim()) ||
                            (otherInfo?.pref_special_notes && otherInfo.pref_special_notes.trim()) ||
                            ((selectedRoom as any)?.remark && (selectedRoom as any).remark.trim()) ||
                            (initialReservation?.hk_notes && String(initialReservation.hk_notes).trim()) ||
                            (initialReservation?.housekeeping_notes && String(initialReservation.housekeeping_notes).trim())
                          );
                          const isHkDisabled = readOnly;

                          return (
                            <button
                              type="button"
                              disabled={isHkDisabled}
                              onClick={isHkDisabled ? undefined : () => {
                                setActiveRemarkTab('hk');
                                notify('Tab Housekeeping Remark di Kolom Kiri diaktifkan!');
                              }}
                              style={{
                                position: 'relative',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 3,
                                padding: '5px 2px',
                                borderRadius: 6,
                                border: hasHk ? '1px solid rgba(168, 85, 247, 0.45)' : '1px dashed var(--border)',
                                background: hasHk ? 'rgba(168, 85, 247, 0.08)' : 'rgba(148, 163, 184, 0.06)',
                                opacity: isHkDisabled ? 0.35 : 1,
                                filter: hasHk ? 'none' : 'grayscale(1)',
                                cursor: isHkDisabled ? 'not-allowed' : 'pointer',
                                transition: 'all 0.15s ease',
                                animation: hasHk ? 'operationalSonarPulse 1.8s infinite ease-out' : 'none'
                              }}
                              title={hasHk ? `Catatan Housekeeping: ${remarks.hk || otherInfo?.pref_special_notes || (selectedRoom as any)?.remark || initialReservation?.hk_notes}` : 'Klik untuk buka / tambah catatan housekeeping'}
                            >
                              {hasHk && (
                                <span
                                  style={{
                                    position: 'absolute',
                                    top: -3,
                                    right: -3,
                                    width: 8,
                                    height: 8,
                                    borderRadius: '50%',
                                    background: '#a855f7',
                                    border: '1.5px solid #ffffff',
                                    zIndex: 2
                                  }}
                                />
                              )}
                              <Sparkles size={15} color={hasHk ? '#9333ea' : 'var(--text-sub)'} />
                              <span style={{ fontSize: 9.5, fontWeight: hasHk ? 700 : 500, color: hasHk ? 'var(--text-main)' : 'var(--text-sub)', textAlign: 'center', lineHeight: 1.1 }}>
                                HK Note
                              </span>
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Room Sharing Tab */}
              {activeTab === 'sharing' && (
                <RoomSharingTab
                  roomNumber={selectedRoom?.room_number || initialReservation?.room_number || '101'}
                  roomTypeName={selectedRoom?.room_type_name || initialReservation?.room_type_name || 'Standard'}
                  maxAdults={(selectedRoom as any)?.max_adults || 3}
                  maxChildren={(selectedRoom as any)?.max_children || 2}
                  mainGuest={{
                    id: selectedGuestId,
                    salutation: guestSalutation,
                    first_name: guestFirstName,
                    last_name: guestLastName,
                    full_name: `${guestSalutation ? guestSalutation + ' ' : ''}${guestFirstName} ${guestLastName}`.trim(),
                    phone: guestPhone,
                    email: guestEmail,
                    identity_type: guestIdType,
                    identity_number: guestIdNumber,
                    address: extendedProfile?.address || '',
                    city: extendedProfile?.city || '',
                    country: extendedProfile?.country || 'Indonesia',
                    postal_code: extendedProfile?.postalCode || ''
                  }}
                  stayDates={{
                    check_in_date: checkInDate,
                    check_in_time: checkInTime,
                    check_out_date: checkOutDate,
                    check_out_time: checkOutTime,
                    nights: nights
                  }}
                  guestDatabaseList={guestDatabaseList}
                  sharedGuests={sharedGuests}
                  onUpdateSharedGuests={setSharedGuests}
                  notify={notify}
                  readOnly={readOnly}
                />
              )}

              {/* Other Information Tab */}
              {activeTab === 'other' && (
                <OtherInformationTab
                  roomNumber={selectedRoom?.room_number || initialReservation?.room_number || initialRoomNumber || '101'}
                  roomTypeName={selectedRoom?.room_type_name || initialReservation?.room_type_name || 'Standard'}
                  floorNumber={selectedRoom?.floor_number || (initialReservation as any)?.floor_number || 1}
                  checkInDate={checkInDate}
                  checkInTime={checkInTime}
                  checkOutDate={checkOutDate}
                  checkOutTime={checkOutTime}
                  nights={nights}
                  guestName={`${guestSalutation || ''} ${guestFirstName || ''} ${guestLastName || ''}`.trim() || 'Tamu Terdaftar'}
                  guestIdType={guestIdType}
                  guestIdNumber={guestIdNumber}
                  guestPhone={guestPhone}
                  guestEmail={guestEmail}
                  guestAddress={extendedProfile?.address || ''}
                  guestNationality={extendedProfile?.nationality || 'Indonesia'}
                  readOnly={readOnly}
                  data={otherInfo}
                  onChange={setOtherInfo}
                  onDnrChange={(isBlocked, reason) => {
                    setIsDnrBlocked(isBlocked);
                    setDnrWarning(isBlocked ? `Tamu masuk status DNR (${reason})` : '');
                  }}
                  notify={notify}
                />
              )}

              {/* Rate Information Tab */}
              {activeTab === 'rates' && (
                <RateInformationTab
                  roomNumber={selectedRoom?.room_number || initialReservation?.room_number || initialRoomNumber || '101'}
                  roomTypeName={selectedRoom?.room_type_name || initialReservation?.room_type_name || 'Standard'}
                  checkInDate={checkInDate}
                  checkInTime={checkInTime}
                  checkOutDate={checkOutDate}
                  checkOutTime={checkOutTime}
                  nights={nights}
                  adults={adults}
                  numChildren={children}
                  infants={infants}
                  baseNightlyRate={nightlyRate}
                  rateTypeId={rateTypeId}
                  rateTypes={rateTypes}
                  taxExemptLuxury={taxExemptLuxury}
                  taxExemptVat={taxExemptVat}
                  taxExemptService={taxExemptService}
                  luxuryRatePercent={luxuryRatePercent}
                  vatRatePercent={vatRatePercent}
                  serviceRatePercent={serviceRatePercent}
                  rateMode={rateMode}
                  readOnly={readOnly}
                  sharedGuests={sharedGuests}
                  onRateChange={newRate => setNightlyRate(newRate)}
                  onRateTypeChange={newRtId => setRateTypeId(newRtId)}
                  onDiscountChange={newDisc => {
                    setRoomDiscount(newDisc);
                  }}
                  onTaxExemptChange={exempts => {
                    setTaxExemptLuxury(exempts.luxury);
                    setTaxExemptVat(exempts.vat);
                    setTaxExemptService(exempts.service);
                  }}
                  onPaxChange={(newAdults, newChildren, newInfants) => {
                    setAdults(newAdults);
                    setChildren(newChildren);
                    setInfants(newInfants ?? 0);
                  }}
                  onBreakdownChange={handleBreakdownChange}
                  notify={notify}
                />
              )}

              {/* ── Extra Charges Tab ── */}
              {activeTab === 'extra' && (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
                  <ExtraChargesTab
                    guestName={`${guestFirstName} ${guestLastName}`.trim() || 'Guest'}
                    checkInDate={checkInDate}
                    checkOutDate={checkOutDate}
                    nights={nights}
                    folioList={wizardFolioList.length > 0 ? wizardFolioList : [{ id: 'FN1', label: 'Master Folio' }]}
                    extraChargeTypes={extraChargeTypesCfg}
                    packages={extraPackagesCfg}
                    items={extraChargeItems}
                    onChange={setExtraChargeItems}
                    businessDate={todayStr}
                    notify={(msg, ok) => notify(msg, ok !== false)}
                  />
                </div>
              )}

              {/* ── Payment Details Tab ── */}
              {activeTab === 'payment' && (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
                  <PaymentDetailsTab
                    guestName={`${guestFirstName} ${guestLastName}`.trim() || 'Guest'}
                    balanceDue={billingCalculations?.balance ?? 0}
                    folioList={wizardFolioList.length > 0 ? wizardFolioList : [{ id: 'FN1', label: 'Master Folio' }]}
                    paymentTypes={paymentTypesCfg}
                    depositTypes={depositTypesCfg}
                    cityLedgerAccounts={cityLedgerCfg}
                    currencies={currenciesCfg}
                    payments={paymentItems}
                    onChange={setPaymentItems}
                    businessDate={todayStr}
                    notify={(msg, ok) => notify(msg, ok !== false)}
                  />
                </div>
              )}

              {/* ── Folio Summary Tab ── */}
              {activeTab === 'folio' && (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
                  <FolioSummaryTab
                    guestName={`${guestFirstName} ${guestLastName}`.trim() || 'Guest'}
                    checkInDate={checkInDate}
                    checkOutDate={checkOutDate}
                    folios={folioEntries}
                    onChange={setFolioEntries}
                    businessDate={todayStr}
                    notify={(msg, ok) => notify(msg, ok !== false)}
                    onOpenFolioPrint={(mode) => {
                      setFolioDrawerMode(mode);
                      setFolioDrawerOpen(true);
                    }}
                  />
                </div>
              )}
            </div>

            {/* Drawer Footer Actions (Compact) */}
            <div
              className="erp-drawer-footer"
              style={{
                height: 48,
                padding: '0 18px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0,
                background: 'var(--surface)'
              }}
            >
              {/* Audit Trail Info */}
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', fontSize: 11, color: 'var(--text-sub)', flexWrap: 'nowrap', overflow: 'hidden' }}>
                {/* Booked By */}
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0, whiteSpace: 'nowrap' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>Booked By:</span>
                  <button
                    type="button"
                    onClick={(e) => handleClickAuditUser('booked_by', e)}
                    title={`Klik untuk melihat detail profil: ${resolvedAuditTrail.booked_by.name} (${resolvedAuditTrail.booked_by.jabatan})`}
                    style={{
                      background: 'var(--surface-hover)',
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      padding: '2px 7px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      cursor: 'pointer',
                      color: 'var(--text-main)',
                      fontSize: 11,
                      fontWeight: 600,
                      maxWidth: 125,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--brand)';
                      e.currentTarget.style.color = 'var(--brand)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border)';
                      e.currentTarget.style.color = 'var(--text-main)';
                    }}
                  >
                    <span style={{ display: 'inline-block', maxWidth: 115, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {formatAuditName(resolvedAuditTrail.booked_by.name, 18)}
                    </span>
                  </button>
                </div>

                {/* Reserved By */}
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0, whiteSpace: 'nowrap' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>Reserved By:</span>
                  <button
                    type="button"
                    onClick={(e) => handleClickAuditUser('reserved_by', e)}
                    title={`Klik untuk melihat detail profil: ${resolvedAuditTrail.reserved_by.name} (${resolvedAuditTrail.reserved_by.jabatan})`}
                    style={{
                      background: 'var(--surface-hover)',
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      padding: '2px 7px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      cursor: 'pointer',
                      color: 'var(--text-main)',
                      fontSize: 11,
                      fontWeight: 600,
                      maxWidth: 125,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--brand)';
                      e.currentTarget.style.color = 'var(--brand)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border)';
                      e.currentTarget.style.color = 'var(--text-main)';
                    }}
                  >
                    <span style={{ display: 'inline-block', maxWidth: 115, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {formatAuditName(resolvedAuditTrail.reserved_by.name, 18)}
                    </span>
                  </button>
                </div>

                {/* Check In By */}
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0, whiteSpace: 'nowrap' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>Check In By:</span>
                  {resolvedAuditTrail.check_in_by ? (
                    <button
                      type="button"
                      onClick={(e) => handleClickAuditUser('check_in_by', e)}
                      title={`Klik untuk melihat detail profil: ${resolvedAuditTrail.check_in_by.name} (${resolvedAuditTrail.check_in_by.jabatan})`}
                      style={{
                        background: 'var(--surface-hover)',
                        border: '1px solid var(--border)',
                        borderRadius: 4,
                        padding: '2px 7px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        cursor: 'pointer',
                        color: 'var(--text-main)',
                        fontSize: 11,
                        fontWeight: 600,
                        maxWidth: 125,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'var(--brand)';
                        e.currentTarget.style.color = 'var(--brand)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border)';
                        e.currentTarget.style.color = 'var(--text-main)';
                      }}
                    >
                      <span style={{ display: 'inline-block', maxWidth: 115, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {formatAuditName(resolvedAuditTrail.check_in_by.name, 18)}
                      </span>
                    </button>
                  ) : (
                    <span style={{ color: 'var(--text-sub)', fontWeight: 500, padding: '2px 4px', whiteSpace: 'nowrap' }}>--</span>
                  )}
                </div>

                {/* Check Out By */}
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0, whiteSpace: 'nowrap' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>Check Out By:</span>
                  {resolvedAuditTrail.check_out_by ? (
                    <button
                      type="button"
                      onClick={(e) => handleClickAuditUser('check_out_by', e)}
                      title={`Klik untuk melihat detail profil: ${resolvedAuditTrail.check_out_by.name} (${resolvedAuditTrail.check_out_by.jabatan})`}
                      style={{
                        background: 'var(--surface-hover)',
                        border: '1px solid var(--border)',
                        borderRadius: 4,
                        padding: '2px 7px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        cursor: 'pointer',
                        color: 'var(--text-main)',
                        fontSize: 11,
                        fontWeight: 600,
                        maxWidth: 125,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'var(--brand)';
                        e.currentTarget.style.color = 'var(--brand)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border)';
                        e.currentTarget.style.color = 'var(--text-main)';
                      }}
                    >
                      <span style={{ display: 'inline-block', maxWidth: 115, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {formatAuditName(resolvedAuditTrail.check_out_by.name, 18)}
                      </span>
                    </button>
                  ) : (
                    <span style={{ color: 'var(--text-sub)', fontWeight: 500, padding: '2px 4px', whiteSpace: 'nowrap' }}>--</span>
                  )}
                </div>
              </div>

              {/* Action Buttons with Dropdowns */}
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', position: 'relative' }}>
                {/* 1. PRINT DROPDOWN BUTTON */}
                <div style={{ position: 'relative' }}>
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={() => {
                      setShowPrintMenu(!showPrintMenu);
                      setShowMoreMenu(false);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontWeight: 600
                    }}
                  >
                    <Printer size={14} />
                    <span>Print</span>
                    <ChevronDown size={13} />
                  </button>

                  {/* Print Dropdown Menu */}
                  {showPrintMenu && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '100%',
                        left: 0,
                        marginBottom: 6,
                        width: 220,
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        boxShadow: '0 -4px 16px rgba(0,0,0,0.15)',
                        padding: '6px 0',
                        zIndex: 10100,
                        display: 'flex',
                        flexDirection: 'column'
                      }}
                    >
                      <div style={{ padding: '6px 12px', fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        Pilihan Cetak / Print
                      </div>
                      {[
                        { key: 'master_summary', label: 'Master Folio: Summary' },
                        { key: 'master_details', label: 'Master Folio: Details' },
                        { key: 'folio_summary', label: 'Folio: Summary' },
                        { key: 'folio_details', label: 'Folio: Details' },
                        { key: 'foreign_currency', label: 'Foreign Currency (Kurs)' },
                        { key: 'reg_card', label: 'Registration Card' },
                        { key: 'settlement_details', label: 'Settlement Details' },
                        { key: 'extra_charge_details', label: 'Extra Charge Details' },
                        { key: 'commission_form', label: 'Commission Form' },
                        { key: 'key_card', label: 'Key Card (RFID Encoder)' }
                      ].map(item => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => handlePrintDocument(item.key)}
                          style={{
                            padding: '8px 14px',
                            fontSize: 12,
                            textAlign: 'left',
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--text-main)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            transition: 'background 0.1s'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          <FileText size={13} color="var(--brand)" />
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. MORE OPERATIONS DROPDOWN BUTTON */}
                <div style={{ position: 'relative' }}>
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={() => {
                      setShowMoreMenu(!showMoreMenu);
                      setShowPrintMenu(false);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontWeight: 600
                    }}
                  >
                    <Layers size={14} />
                    <span>More</span>
                    <ChevronDown size={13} />
                  </button>

                  {/* More Dropdown Menu */}
                  {showMoreMenu && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '100%',
                        left: 0,
                        marginBottom: 6,
                        width: 250,
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        boxShadow: '0 -4px 16px rgba(0,0,0,0.15)',
                        padding: '6px 0',
                        zIndex: 10100,
                        display: 'flex',
                        flexDirection: 'column',
                        maxHeight: 380,
                        overflowY: 'auto'
                      }}
                    >
                      <div style={{ padding: '6px 12px', fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        Room & Stay Operations
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          setNewChangeStayDeparture(checkOutDate);
                          setNewChangeStayDays(nights);
                          setShowChangeStayModal(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <Calendar size={13} color="#2563eb" />
                        <span>Change Stay (Ubah Durasi)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          if (flagStopRoomMove) {
                            notify('Stop Room Move Aktif: Kamar ini dilarang dipindahkan karena opsi "Stop Room Move" aktif.', false, 'Pindah Kamar Dilarang');
                            return;
                          }
                          setShowChangeRoomModal(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: flagStopRoomMove ? 'var(--text-sub)' : 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        title={flagStopRoomMove ? 'Stop Room Move aktif: Dilarang memindahkan kamar' : 'Pindah ke kamar lain'}
                      >
                        <ArrowLeftRight size={13} color={flagStopRoomMove ? '#9ca3af' : '#2563eb'} />
                        <span>Change Room (Pindah Kamar){flagStopRoomMove ? ' [Blocked]' : ''}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          if (flagStopRoomMove) {
                            notify('Stop Room Move Aktif: Kamar ini dilarang ditukar karena opsi "Stop Room Move" aktif.', false, 'Tukar Kamar Dilarang');
                            return;
                          }
                          setShowExchangeRoomModal(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: flagStopRoomMove ? 'var(--text-sub)' : 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        title={flagStopRoomMove ? 'Stop Room Move aktif: Dilarang menukar kamar' : 'Tukar alokasi kamar dengan tamu lain'}
                      >
                        <Shuffle size={13} color={flagStopRoomMove ? '#9ca3af' : '#2563eb'} />
                        <span>Exchange Room (Tukar Kamar){flagStopRoomMove ? ' [Blocked]' : ''}</span>
                      </button>

                      <div style={{ padding: '6px 12px', fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5, borderTop: '1px solid var(--border)', marginTop: 4, paddingTop: 6 }}>
                        Financial & Folio Operations
                      </div>
                      <button
                        type="button"
                        onClick={() => { setShowMoreMenu(false); setShowAddSettlementModal(true); }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <CreditCard size={13} color="#10b981" />
                        <span>Add Settlement (Deposit Cepat)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowMoreMenu(false); setShowAddExtraChargeModal(true); }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <PlusCircle size={13} color="#10b981" />
                        <span>Add Extra Charge (Layanan)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowMoreMenu(false); setShowAddAllowanceModal(true); }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <Percent size={13} color="#10b981" />
                        <span>Add Allowance (Kredit Koreksi)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowMoreMenu(false); setShowFolioRoutingModal(true); }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <Split size={13} color="#10b981" />
                        <span>Automatic Folio Routing</span>
                      </button>

                      <div style={{ padding: '6px 12px', fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5, borderTop: '1px solid var(--border)', marginTop: 4, paddingTop: 6 }}>
                        Reminders & Operations
                      </div>
                      <button
                        type="button"
                        onClick={() => { setShowMoreMenu(false); setShowFollowUpModal(true); }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <Clock size={13} color="#f59e0b" />
                        <span>Add Follow Up</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          setWakeUpRoom(selectedRoom?.room_number || '101');
                          setShowWakeUpCallModal(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <Bell size={13} color="#f59e0b" />
                        <span>Add Wakeup Call</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          setUndoCheckOutModalOpen(true);
                        }}
                        // SOP (WALK_IN_PROCESS.md 3.10): greyed out / disabled permanen bila
                        // night audit sudah dijalankan atau tamu belum check-out.
                        disabled={!undoCheckOutLock.allowed || !!opBusy}
                        title={
                          undoCheckOutLock.allowed
                            ? 'Batalkan check-out yang sudah diproses: kembalikan reservasi ke in_house, buka kembali folio, dan kembalikan kamar.'
                            : undoCheckOutLock.reason
                        }
                        style={{
                          padding: '7px 14px',
                          fontSize: 12,
                          textAlign: 'left',
                          background: 'transparent',
                          border: 'none',
                          cursor: (!undoCheckOutLock.allowed || opBusy) ? 'not-allowed' : 'pointer',
                          color: undoCheckOutLock.allowed ? 'var(--text-main)' : 'var(--text-sub)',
                          opacity: undoCheckOutLock.allowed ? 1 : 0.5,
                          display: 'flex', alignItems: 'center', gap: 8,
                        }}
                        onMouseEnter={e => { if (undoCheckOutLock.allowed) e.currentTarget.style.background = 'var(--surface-hover)'; }}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <RotateCcw size={13} color={undoCheckOutLock.allowed ? '#f59e0b' : 'var(--text-sub)'} />
                        <span>Undo Check Out</span>
                        {!undoCheckOutLock.allowed && <Lock size={11} color="var(--text-sub)" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => { void openAuditTrail(); }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <History size={13} color="#6366f1" />
                        <span>Audit Trail History</span>
                      </button>
                    </div>
                  )}
                </div>

                {initialReservation && initialReservation.status === 'in_house' && (
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ background: '#dc2626', color: '#ffffff', minWidth: 140 }}
                    disabled={submitting}
                    onClick={async () => {
                      setSubmitting(true);
                      try {
                        const billNumber = flagGenerateBill
                          ? (initialReservation?.bill_number || `BILL-${selectedRoom?.room_number || '101'}-${Date.now().toString().slice(-4)}`)
                          : undefined;

                        const checkOutResult = await api.post<{ settled_amount?: number; refund_due?: number }>('/hotel/front-desk/check-out', {
                          reservation_id: initialReservation.id,
                          generate_bill_no: flagGenerateBill,
                          bill_number: billNumber,
                          folio_transfer_target: folioTransferTarget,
                          balance_to_extra_charge: billingCalculations.balance
                        });

                        const billMsg = flagGenerateBill && billNumber ? ` (Nomor Tagihan: ${billNumber})` : '';
                        const settled = Number(checkOutResult?.settled_amount || 0);
                        const refund = Number(checkOutResult?.refund_due || 0);
                        const paymentMsg = refund > 0
                          ? ` Kelebihan bayar Rp ${fmtMoney(refund)} harus dikembalikan ke tamu.`
                          : settled > 0
                            ? ` Pelunasan Rp ${fmtMoney(settled)} dicatat ke folio.`
                            : '';

                        notify(`Tamu ${guestFirstName} ${guestLastName} berhasil Check-Out!${billMsg}${paymentMsg}`, refund > 0 ? 'warning' : 'success');
                        if (onSuccess) onSuccess({ status: 'checked_out', bill_number: billNumber });
                        handleCloseAll();
                      } catch (e: any) {
                        const rawMsg = e?.message || 'Gagal memproses Check-Out.';
                        const cleanMsg = rawMsg
                          .replace(/^Error:\s*/, '')
                          .replace(/^[0-9]{3}\s+[A-Za-z\s]+:\s*/, '')
                          .replace(/\s*\([A-Z]+\s+\/[^)]+\)$/, '');
                        notify(cleanMsg, false, 'Check-Out Ditolak');
                      } finally {
                        setSubmitting(false);
                      }
                    }}
                  >
                    Check Out & Folio
                  </button>
                )}

                {readOnly ? (
                  <button
                    type="button"
                    className="erp-btn erp-btn-secondary"
                    onClick={handleCloseAll}
                    style={{ minWidth: 120 }}
                  >
                    Tutup (Read-Only)
                  </button>
                ) : (
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={handleExecuteCheckIn}
                    disabled={submitting || isDnrBlocked}
                    style={{
                      minWidth: 140,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6
                    }}
                  >
                    {submitting ? (
                      <>
                        <div className="animate-spin" style={{ width: 14, height: 14, border: '2px solid #fff', borderTopColor: 'transparent', borderRadius: '50%' }} />
                        <span>Memproses...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={16} />
                        <span>
                          {initialReservation
                            ? initialReservation.status === 'confirmed'
                              ? 'Check In Sekarang'
                              : 'Simpan / Update'
                            : flagStopRoomMove
                              ? 'Simpan Bloking Kamar'
                              : checkInDate > todayStr
                                ? 'Simpan Reservasi'
                                : 'Check In'}
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STAFF AUDIT DETAIL FLOATING DIALOG (POPOVER) */}
      {auditPopover && typeof window !== 'undefined' && createPortal(
        <>
          {/* Click-outside transparent overlay */}
          <div
            onClick={() => setAuditPopover(null)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10400,
              background: 'rgba(0, 0, 0, 0.25)',
              backdropFilter: 'blur(2px)'
            }}
          />

          {/* Popover Card */}
          {(() => {
            const coords = getPopoverCoords(auditPopover.rect);
            const staff = auditPopover.staff;
            const initials = getStaffInitials(staff.name);

            return (
              <div
                role="dialog"
                aria-label="Detail Petugas Operasional"
                style={{
                  position: 'fixed',
                  bottom: coords.bottom,
                  left: coords.left,
                  width: 280,
                  zIndex: 10401,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  boxShadow: '0 16px 24px -4px rgba(0, 0, 0, 0.2), 0 8px 10px -4px rgba(0, 0, 0, 0.1)',
                  overflow: 'visible'
                }}
              >
                {/* Arrow Caret pointing down */}
                <div
                  style={{
                    position: 'absolute',
                    bottom: -6,
                    left: coords.arrowLeft,
                    width: 12,
                    height: 12,
                    transform: 'rotate(45deg)',
                    background: 'var(--surface)',
                    borderRight: '1px solid var(--border)',
                    borderBottom: '1px solid var(--border)',
                    zIndex: 2
                  }}
                />

                {/* Header Bar */}
                <div
                  style={{
                    padding: '8px 12px',
                    borderBottom: '1px solid var(--border)',
                    background: 'var(--surface-hover)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderTopLeftRadius: 8,
                    borderTopRightRadius: 8
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        padding: '2px 8px',
                        borderRadius: 4,
                        textTransform: 'uppercase',
                        background: auditPopover.badgeColor.bg,
                        color: auditPopover.badgeColor.text,
                        border: `1px solid ${auditPopover.badgeColor.border}`
                      }}
                    >
                      {auditPopover.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAuditPopover(null)}
                    aria-label="Tutup Dialog"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 4,
                      borderRadius: 4,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-sub)'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-main)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-sub)')}
                  >
                    <X size={15} />
                  </button>
                </div>

                {/* Body Content */}
                <div style={{ padding: '12px 14px' }}>
                  {/* Identity Hero */}
                  <div style={{ display: 'flex', gap: 11, alignItems: 'center' }}>
                    <div style={{ position: 'relative', width: 44, height: 44, flexShrink: 0 }}>
                      {staff.avatar_url ? (
                        <img
                          src={staff.avatar_url}
                          alt={staff.name}
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '2px solid var(--border)'
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#ffffff',
                            fontSize: 16,
                            fontWeight: 700,
                            boxShadow: '0 4px 10px rgba(59, 130, 246, 0.25)'
                          }}
                        >
                          {initials}
                        </div>
                      )}
                      {/* Active status pulse dot */}
                      <div
                        title="Staf Aktif"
                        style={{
                          position: 'absolute',
                          bottom: 1,
                          right: 1,
                          width: 11,
                          height: 11,
                          borderRadius: '50%',
                          background: '#10b981',
                          border: '2px solid var(--surface)'
                        }}
                      />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 13.5,
                          fontWeight: 700,
                          color: 'var(--text-main)',
                          lineHeight: 1.25,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {staff.name}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: 'var(--brand)',
                          marginTop: 2,
                          lineHeight: 1.3
                        }}
                      >
                        {staff.jabatan}
                      </div>
                      <div
                        style={{
                          fontSize: 10.5,
                          color: 'var(--text-sub)',
                          marginTop: 2,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4
                        }}
                      >
                        <Building2 size={11} style={{ flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {staff.department}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Transaction Timestamp */}
                  {staff.timestamp && (
                    <div
                      style={{
                        marginTop: 10,
                        padding: '6px 9px',
                        background: 'var(--surface-hover)',
                        border: '1px solid var(--border)',
                        borderRadius: 6,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 10.5,
                        gap: 6
                      }}
                    >
                      <span style={{ color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Clock size={12} style={{ color: 'var(--brand)' }} />
                        Waktu Transaksi
                      </span>
                      <span style={{ fontWeight: 600, color: 'var(--brand)' }}>
                        {formatAuditTimestamp(staff.timestamp)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </>,
        document.body
      )}

      {/* Success Confirmation Modal */}
      {successResult && (
        <div className="erp-overlay" style={{ zIndex: 10300 }}>
          <div
            className="erp-modal"
            style={{
              maxWidth: 480,
              textAlign: 'center',
              padding: '30px 24px',
              borderRadius: 12
            }}
          >
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: 'rgba(16, 185, 129, 0.12)',
                color: '#10b981',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 16
              }}
            >
              <CheckCircle2 size={32} />
            </div>

            <h3 style={{ fontSize: 18, fontWeight: 800, margin: '0 0 6px', color: 'var(--text-main)' }}>
              Check-In Berhasil!
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-sub)', margin: '0 0 20px' }}>
              Tamu <strong>{successResult.guest_name || 'Walk-In'}</strong> telah berhasil didaftarkan di{' '}
              <strong>Kamar {successResult.room_number}</strong>.
            </p>

            <div
              style={{
                background: 'var(--surface-hover)',
                padding: '12px 16px',
                borderRadius: 8,
                fontSize: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                marginBottom: 20,
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>No. Reservasi:</span>
                <span style={{ fontWeight: 700 }}>{successResult.reservation_no}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Status Kamar:</span>
                <span className="chip chip-success">OCCUPIED</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Sisa Saldo (Balance):</span>
                <span style={{ fontWeight: 800, color: 'var(--brand)' }}>
                  Rp {(successResult.balance || 0).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => {
                  window.print();
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Printer size={14} /> Cetak Reg Card
              </button>

              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  setSuccessResult(null);
                  handleCloseAll();
                }}
              >
                Selesai / Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Template Lookup & Management Modal */}
      {showTemplateModal && (
        <div className="erp-overlay" style={{ zIndex: 10250 }}>
          <div className="erp-modal" style={{ maxWidth: 580, width: '100%', padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', maxHeight: '88vh' }}>
            {/* Modal Header */}
            <div className="erp-modal-header" style={{ padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MessageSquare size={16} color="var(--brand)" />
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                    Kelola Template Catatan
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                    Pilih atau kelola template catatan
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={handleResetDefaultTemplates}
                  title="Reset Standar (Kembalikan semua template ke default)"
                  style={{ width: 28, height: 28, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-sub)' }}
                >
                  <RotateCcw size={13} />
                </button>
                {templateFormMode === 'none' && (
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={handleStartAddTemplate}
                    title="Tambah Template Baru"
                    style={{ width: 28, height: 28, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Plus size={14} />
                  </button>
                )}
                <button
                  type="button"
                  className="erp-modal-close"
                  onClick={() => {
                    handleCancelTemplateForm();
                    setShowTemplateModal(false);
                  }}
                  title="Tutup Modal"
                  style={{ marginLeft: 2 }}
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Category Tabs */}
            <div style={{ display: 'flex', gap: 4, padding: '8px 18px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', overflowX: 'auto' }}>
              {[
                { key: 'guest', label: 'Guest' },
                { key: 'res', label: 'Resv' },
                { key: 'in', label: 'Check In' },
                { key: 'out', label: 'Check Out' },
                { key: 'cancel', label: 'Cancel' },
                { key: 'hk', label: 'HK' }
              ].map(st => {
                const isCurrent = modalTemplateTab === st.key;
                const count = (customTemplates[st.key] || []).length;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => {
                      setModalTemplateTab(st.key as any);
                      handleCancelTemplateForm();
                    }}
                    style={{
                      padding: '4px 10px',
                      fontSize: 11,
                      fontWeight: isCurrent ? 700 : 500,
                      borderRadius: 6,
                      border: isCurrent ? '1px solid var(--brand)' : '1px solid transparent',
                      background: isCurrent ? 'rgba(37, 99, 235, 0.12)' : 'transparent',
                      color: isCurrent ? 'var(--brand)' : 'var(--text-sub)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <span>{st.label}</span>
                    <span style={{ fontSize: 9.5, padding: '0 5px', borderRadius: 10, background: isCurrent ? 'var(--brand)' : 'var(--border)', color: isCurrent ? '#fff' : 'var(--text-sub)' }}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Modal Body */}
            <div style={{ padding: '14px 18px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* Add / Edit Form Card */}
              {templateFormMode !== 'none' && (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    border: '1px solid var(--brand)',
                    background: 'rgba(37, 99, 235, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      {templateFormMode === 'add' ? (
                        <>
                          <Plus size={13} /> Tambah Template Baru ({modalTemplateTab.toUpperCase()})
                        </>
                      ) : (
                        <>
                          <Edit3 size={13} /> Edit Template ({modalTemplateTab.toUpperCase()})
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelTemplateForm}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-sub)', padding: 2 }}
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 10.5, marginBottom: 2 }}>Judul / Label Template</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="cth: Minuman Sambutan VIP"
                      value={templateLabelInput}
                      onChange={e => setTemplateLabelInput(e.target.value)}
                      style={{ height: 26, fontSize: 11.5 }}
                      autoFocus
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 10.5, marginBottom: 2 }}>Isi Catatan Template</label>
                    <textarea
                      className="erp-input"
                      rows={3}
                      placeholder="Tuliskan catatan template di sini..."
                      value={templateTextInput}
                      onChange={e => setTemplateTextInput(e.target.value)}
                      style={{ resize: 'vertical', fontSize: 11.5, padding: '4px 6px' }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 2 }}>
                    <button
                      type="button"
                      className="erp-btn"
                      onClick={handleCancelTemplateForm}
                      style={{ height: 26, fontSize: 11, padding: '0 10px' }}
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      className="erp-btn erp-btn-primary"
                      onClick={() => handleSaveTemplateForm()}
                      style={{ height: 26, fontSize: 11, padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Check size={12} /> {templateFormMode === 'add' ? 'Simpan Template' : 'Perbarui Template'}
                    </button>
                  </div>
                </div>
              )}

              {/* Template Items List */}
              {(!customTemplates[modalTemplateTab] || customTemplates[modalTemplateTab].length === 0) ? (
                <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-sub)', fontSize: 12 }}>
                  Belum ada template untuk kategori ini.
                  <div style={{ marginTop: 8 }}>
                    <button
                      type="button"
                      className="erp-btn erp-btn-primary"
                      onClick={handleStartAddTemplate}
                      style={{ height: 24, fontSize: 11, padding: '0 10px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <Plus size={12} /> Buat Template Pertama
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(customTemplates[modalTemplateTab] || []).map(tpl => (
                    <div
                      key={tpl.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: 'var(--surface)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 12,
                        transition: 'border-color 0.15s, background 0.15s'
                      }}
                      onMouseEnter={e => {
                        (e.currentTarget as HTMLElement).style.background = 'var(--surface-hover)';
                        (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-hover, var(--brand))';
                      }}
                      onMouseLeave={e => {
                        (e.currentTarget as HTMLElement).style.background = 'var(--surface)';
                        (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
                      }}
                    >
                      {/* Text content (click to apply) */}
                      <div
                        onClick={() => handleApplyTemplate(tpl)}
                        style={{ cursor: 'pointer', flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}
                        title="Klik untuk terapkan ke catatan"
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--brand)' }}>{tpl.label}</span>
                          <span style={{ fontSize: 9.5, color: 'var(--text-sub)', background: 'var(--surface-hover)', border: '1px solid var(--border)', padding: '0 4px', borderRadius: 3 }}>
                            Klik untuk terapkan
                          </span>
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-main)', lineHeight: 1.4 }}>
                          {tpl.text}
                        </div>
                      </div>

                      {/* Action buttons (Apply, Edit, Delete) */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                        <button
                          type="button"
                          className="erp-btn erp-btn-primary"
                          onClick={() => handleApplyTemplate(tpl)}
                          title="Terapkan ke catatan"
                          style={{ height: 24, fontSize: 10.5, padding: '0 8px', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                        >
                          <Check size={11} /> Terapkan
                        </button>
                        <button
                          type="button"
                          className="erp-btn"
                          onClick={e => handleStartEditTemplate(tpl, e)}
                          title="Edit template ini"
                          style={{ height: 24, width: 24, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Edit3 size={12} color="var(--text-main)" />
                        </button>
                        <button
                          type="button"
                          className="erp-btn"
                          onClick={e => handleDeleteTemplate(tpl.id, tpl.label, e)}
                          title="Hapus template ini"
                          style={{ height: 24, width: 24, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '10px 18px', borderTop: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Target Tab Aktif di Form: <strong>{activeRemarkTab.toUpperCase()}</strong>
              </span>
              <button
                type="button"
                className="erp-btn"
                onClick={() => {
                  handleCancelTemplateForm();
                  setShowTemplateModal(false);
                }}
                style={{ height: 26, fontSize: 11, padding: '0 14px' }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stay Info Auth Modal (More...) */}
      {showStayInfoAuthModal && (
        <div className="erp-overlay" style={{ zIndex: 10250 }}>
          <div className="erp-modal" style={{ maxWidth: 400, padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Shield size={18} color="var(--brand)" />
              <span style={{ fontSize: 14, fontWeight: 700 }}>Otorisasi Perubahan Data Menginap</span>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: '0 0 14px' }}>
              Field kedatangan, durasi, dan kapasitas dikunci untuk menjaga integritas data wizard. Masukkan PIN Supervisor atau klik <strong>Buka Kunci</strong> untuk mengedit.
            </p>
            <div className="erp-field" style={{ marginBottom: 16 }}>
              <label className="erp-label">PIN Supervisor (Opsional)</label>
              <input
                type="password"
                className="erp-input"
                placeholder="Masukkan PIN (Default: bebas)..."
                value={authPin}
                onChange={e => setAuthPin(e.target.value)}
                autoFocus
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setShowStayInfoAuthModal(false)}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  setIsStayInfoLocked(false);
                  setShowStayInfoAuthModal(false);
                  notify('Mode edit stay information aktif!');
                }}
              >
                <Unlock size={13} /> Buka Kunci
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. Next Reservation Alert Modal */}
      {showNextResModal && (
        <div className="erp-overlay" style={{ zIndex: 10300 }} onClick={() => setShowNextResModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 520, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CalendarClock size={18} color="#d97706" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Antrean Reservasi Mendatang (Room {selectedRoom?.room_number || '101'})</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowNextResModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid #f59e0b', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: 'var(--text-main)' }}>
                <strong>Peringatan Jadwal:</strong> Kamar ini memiliki reservasi lanjutan dalam beberapa hari ke depan. Pastikan durasi menginap walk-in tamu saat ini tidak bertabrakan dengan jadwal berikut:
              </div>

              <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: 'var(--surface-hover)', fontSize: 12, fontWeight: 700 }}>
                  <span>No. Reservasi</span>
                  <span>Tamu & Durasi</span>
                  <span>Status</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderTop: '1px solid var(--border)', fontSize: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--brand)' }}>{nextReservation?.reservation_no}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Booking Source: Corporate Direct</div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 600 }}>{nextReservation?.guest_name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                      {nextReservation?.check_in_date} s/d {nextReservation?.check_out_date}
                    </div>
                  </div>
                  <span className="chip chip-warning">{nextReservation?.status}</span>
                </div>
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', background: 'var(--surface)' }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={() => setShowNextResModal(false)}>
                Tutup / Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Extended Guest Profile Modal */}
      {showExtendedProfileModal && (
        <div className="erp-overlay" style={{ zIndex: 10300 }} onClick={() => setShowExtendedProfileModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 640, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <User size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Extended Guest Profile (Biodata Lengkap)</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowExtendedProfileModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '75vh', overflowY: 'auto' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Informasi Kelahiran & Kewarganegaraan
              </div>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Tempat Lahir</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={extendedProfile.birthPlace}
                    onChange={e => setExtendedProfile({ ...extendedProfile, birthPlace: e.target.value })}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tanggal Lahir</label>
                  <input
                    type="date"
                    className="erp-input"
                    value={extendedProfile.birthDate}
                    onChange={e => setExtendedProfile({ ...extendedProfile, birthDate: e.target.value })}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Jenis Kelamin</label>
                  <select
                    className="erp-select"
                    value={extendedProfile.gender}
                    onChange={e => setExtendedProfile({ ...extendedProfile, gender: e.target.value })}
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
              </div>

              <div className="erp-field">
                <label className="erp-label">Kewarganegaraan (Nationality)</label>
                <input
                  type="text"
                  className="erp-input"
                  value={extendedProfile.nationality}
                  onChange={e => setExtendedProfile({ ...extendedProfile, nationality: e.target.value })}
                />
              </div>

              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 6 }}>
                Alamat Tempat Tinggal (Residential Address)
              </div>
              <div className="erp-field">
                <label className="erp-label">Alamat Jalan / Gedung</label>
                <input
                  type="text"
                  className="erp-input"
                  value={extendedProfile.address}
                  onChange={e => setExtendedProfile({ ...extendedProfile, address: e.target.value })}
                />
              </div>

              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Kota</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={extendedProfile.city}
                    onChange={e => setExtendedProfile({ ...extendedProfile, city: e.target.value })}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Negara</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={extendedProfile.country}
                    onChange={e => setExtendedProfile({ ...extendedProfile, country: e.target.value })}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Kode Pos</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={extendedProfile.postalCode}
                    onChange={e => setExtendedProfile({ ...extendedProfile, postalCode: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 6 }}>
                Informasi Pekerjaan & Instansi
              </div>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Nama Perusahaan / Instansi</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={extendedProfile.company}
                    onChange={e => setExtendedProfile({ ...extendedProfile, company: e.target.value })}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Jabatan / Profesi</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={extendedProfile.jobTitle}
                    onChange={e => setExtendedProfile({ ...extendedProfile, jobTitle: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowExtendedProfileModal(false)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  setShowExtendedProfileModal(false);
                  notify('Biodata lengkap tamu berhasil disimpan!');
                }}
              >
                <Save size={14} /> Simpan Biodata
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Guest Image Management Modal (Webcam / Upload / Scan) */}
      {showImageModal && (
        <div className="erp-overlay" style={{ zIndex: 10300 }} onClick={() => { stopCamera(); setShowImageModal(false); }}>
          <div className="erp-modal" style={{ maxWidth: 540, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Camera size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Guest Image & Identity Scan</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => { stopCamera(); setShowImageModal(false); }}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Preview Box */}
              <div
                style={{
                  width: '100%',
                  height: 240,
                  borderRadius: 8,
                  border: '2px dashed var(--border)',
                  background: '#0f172a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  position: 'relative'
                }}
              >
                {isCameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    style={{ width: '100%', height: '100%', objectFit: fitImageToFrame ? 'cover' : 'contain' }}
                  />
                ) : guestPhoto ? (
                  <img
                    src={guestPhoto}
                    alt="Guest Snapshot"
                    style={{ width: '100%', height: '100%', objectFit: fitImageToFrame ? 'cover' : 'contain' }}
                  />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, color: '#94a3b8' }}>
                    <Camera size={36} />
                    <span style={{ fontSize: 12 }}>Belum ada foto profil tamu</span>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={fitImageToFrame}
                    onChange={e => setFitImageToFrame(e.target.checked)}
                  />
                  <span>Fit Image to Frame</span>
                </label>

                {guestPhoto && (
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ height: 26, fontSize: 11, color: '#ef4444' }}
                    onClick={() => { setGuestPhoto(null); notify('Foto tamu dihapus.'); }}
                  >
                    Hapus Foto
                  </button>
                )}
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                {!isCameraActive ? (
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={startCamera}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  >
                    <Video size={14} /> Start Camera
                  </button>
                ) : (
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={capturePhoto}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  >
                    <Camera size={14} /> Capture
                  </button>
                )}

                <label
                  className="erp-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    cursor: 'pointer',
                    margin: 0
                  }}
                >
                  <Upload size={14} /> Browse / Add
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleFileUpload}
                  />
                </label>

                <button
                  type="button"
                  className="erp-btn"
                  onClick={handleSimulateScan}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                >
                  <ScanLine size={14} /> Scan ID
                </button>
              </div>
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', background: 'var(--surface)' }}>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  stopCamera();
                  setShowImageModal(false);
                }}
              >
                Selesai / Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Electronic Sign Pad Modal */}
      {showSignPadModal && (
        <div className="erp-overlay" style={{ zIndex: 10300 }} onClick={() => setShowSignPadModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 540, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <PenTool size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Electronic Signature Pad (Tanda Tangan Digital)</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowSignPadModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                Silakan bubuhkan tanda tangan tamu di area kanvas di bawah ini menggunakan mouse, touchpad, atau stylus / touch screen:
              </div>

              {/* Canvas Container */}
              <div
                style={{
                  width: '100%',
                  height: 200,
                  border: '2px solid var(--border)',
                  borderRadius: 8,
                  background: '#ffffff',
                  position: 'relative',
                  overflow: 'hidden',
                  touchAction: 'none'
                }}
              >
                <canvas
                  ref={canvasRef}
                  width={500}
                  height={200}
                  style={{ width: '100%', height: '100%', cursor: 'crosshair' }}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                />
                <div
                  style={{
                    position: 'absolute',
                    bottom: 12,
                    left: 20,
                    right: 20,
                    borderBottom: '1px dashed #94a3b8',
                    pointerEvents: 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 11,
                    color: '#94a3b8'
                  }}
                >
                  <span>Tanda Tangan Tamu (Guest Signature)</span>
                  <span>X</span>
                </div>
              </div>
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface)' }}>
              <button
                type="button"
                className="erp-btn"
                onClick={clearSignatureCanvas}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <RotateCcw size={14} /> Clear Canvas
              </button>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setShowSignPadModal(false)}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={saveSignature}
                  style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Check size={14} /> Simpan Tanda Tangan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Guest Messages Modal */}
      {showGuestMessageModal && (
        <div className="erp-overlay" style={{ zIndex: 10300 }} onClick={() => setShowGuestMessageModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 540, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MessageCircle size={18} color="#2563eb" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Guest Messages (Pesan Tamu)</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowGuestMessageModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '60vh', overflowY: 'auto' }}>
              {guestMessages.map(msg => (
                <div
                  key={msg.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: msg.unread ? 'rgba(37, 99, 235, 0.05)' : 'var(--surface-hover)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: 12, color: 'var(--brand)' }}>{msg.sender}</span>
                    <span style={{ fontSize: 10, color: 'var(--text-sub)' }}>{msg.time}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-main)' }}>{msg.text}</div>
                </div>
              ))}

              <div style={{ marginTop: 8 }}>
                <label className="erp-label">Kirim / Tambah Pesan Baru</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Tulis pesan untuk staf / tamu..."
                    value={newMessageText}
                    onChange={e => setNewMessageText(e.target.value)}
                  />
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={async () => {
                      if (!newMessageText.trim()) return;
                      const textVal = newMessageText.trim();
                      const tempId = `msg-${Date.now()}`;
                      setGuestMessages((prev) => [
                        ...prev,
                        {
                          id: tempId,
                          sender: 'Front Desk Duty',
                          text: textVal,
                          time: 'Baru saja',
                          unread: true
                        }
                      ]);
                      setNewMessageText('');
                      notify('Pesan tamu ditambahkan!');

                      try {
                        const targetRoom = selectedRoom?.room_number || initialReservation?.room_number || initialRoomNumber || '-';
                        const resId = activeReservationId || (targetRoom !== '-' ? `ROOM-${targetRoom}` : undefined);
                        await api.post('/hotel/follow-ups', {
                          reservation_id: resId,
                          guest_name: `${guestFirstName} ${guestLastName}`.trim() || initialReservation?.guest_name || 'Tamu',
                          room_number: targetRoom,
                          type_name: 'Pesan Tamu / FO Message',
                          priority: 'NORMAL',
                          instruction: textVal,
                          trigger_events: ['CHECK_OUT'],
                          is_blocking: false,
                          created_by_staff: 'Front Desk Duty'
                        });
                        if (typeof window !== 'undefined') {
                          window.dispatchEvent(new CustomEvent('hotel_guest_message_changed'));
                        }
                        void fetchFollowUps();
                      } catch (err) {
                        console.warn('Failed to save message to backend:', err);
                      }
                    }}
                  >
                    Kirim
                  </button>
                </div>
              </div>
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface)' }}>
              <button
                type="button"
                className="erp-btn"
                onClick={async () => {
                  setGuestMessages(guestMessages.map(m => ({ ...m, unread: false })));
                  notify('Semua pesan telah ditandai sudah dibaca.');
                  for (const msg of guestMessages) {
                    if (msg.unread && msg.id && !msg.id.startsWith('msg-')) {
                      try {
                        await api.put(`/hotel/follow-ups/${msg.id}/resolve`, { resolution_notes: 'Dibaca oleh staf front desk' });
                      } catch {}
                    }
                  }
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('hotel_guest_message_changed'));
                  }
                }}
              >
                Tandai Sudah Dibaca
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => setShowGuestMessageModal(false)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Follow-Up Information Slider Kanan (60% Width) */}
      {showFollowUpModal && (
        <div
          className="erp-drawer-overlay"
          style={{ zIndex: 10450 }}
          onClick={() => setShowFollowUpModal(false)}
        >
          <div
            className="erp-drawer erp-drawer-60"
            style={{
              zIndex: 10451,
              width: '60vw',
              minWidth: '60vw',
              maxWidth: '60vw',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              background: 'var(--surface)',
              boxShadow: '-10px 0 30px -5px rgba(0, 0, 0, 0.3)'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div
              className="erp-drawer-header"
              style={{
                padding: '16px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      background: 'rgba(217, 119, 6, 0.12)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <CalendarClock size={20} color="#d97706" />
                  </div>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)', lineHeight: 1.2 }}>
                      Follow Up Information
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>
                      Kamar: <strong>{selectedRoom?.room_number || '101'}</strong> ({selectedRoom?.room_type_name || 'Standard'}) &bull; Tamu: <strong>{guestLastName || 'Guest'}, {guestFirstName || 'Walk-In'}</strong>
                    </div>
                  </div>
                </div>

                {/* Switcher Tab: Jadwal Follow Up vs Log Penghapusan Audit */}
                <div style={{ display: 'flex', gap: 4, background: 'var(--surface-hover)', padding: '3px', borderRadius: 8, border: '1px solid var(--border)', marginLeft: 12 }}>
                  <button
                    type="button"
                    onClick={() => setFollowUpModalTab('list')}
                    style={{
                      border: 'none',
                      background: followUpModalTab === 'list' ? 'var(--surface)' : 'transparent',
                      color: followUpModalTab === 'list' ? 'var(--brand)' : 'var(--text-sub)',
                      fontSize: 12,
                      fontWeight: 700,
                      padding: '5px 12px',
                      borderRadius: 6,
                      cursor: 'pointer',
                      boxShadow: followUpModalTab === 'list' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <span>📋 Jadwal Follow Up</span>
                    <span className="chip" style={{ fontSize: 10, padding: '0 6px', height: 18 }}>{followUpList.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFollowUpModalTab('logs')}
                    style={{
                      border: 'none',
                      background: followUpModalTab === 'logs' ? 'var(--surface)' : 'transparent',
                      color: followUpModalTab === 'logs' ? '#dc2626' : 'var(--text-sub)',
                      fontSize: 12,
                      fontWeight: 700,
                      padding: '5px 12px',
                      borderRadius: 6,
                      cursor: 'pointer',
                      boxShadow: followUpModalTab === 'logs' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <span>📜 Log Penghapusan</span>
                    {followUpDeletionLogs.length > 0 && (
                      <span className="chip chip-danger" style={{ fontSize: 10, padding: '0 6px', height: 18, background: '#ef4444', color: '#fff' }}>
                        {followUpDeletionLogs.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="erp-drawer-close"
                onClick={() => setShowFollowUpModal(false)}
                title="Tutup slider"
              >
                <X size={18} />
              </button>
            </div>

            {/* Drawer Body */}
            <div
              className="erp-drawer-body"
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '20px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: 16
              }}
            >
              {/* TAB 1: Jadwal Follow Up */}
              {followUpModalTab === 'list' && (
                <>
                  {/* Existing Follow-ups Header & List */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                        Daftar Follow Up Aktif ({followUpList.length})
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                        Kamar {selectedRoom?.room_number || '101'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: '34vh', overflowY: 'auto', paddingRight: 4 }}>
                      {followUpList.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-sub)', fontSize: 12.5, border: '1px dashed var(--border)', borderRadius: 8, background: 'var(--surface-hover)' }}>
                          Belum ada follow up atau wake-up call aktif untuk reservasi ini. Gunakan form di bawah untuk membuat instruksi baru.
                        </div>
                      ) : (
                        followUpList.map(fu => {
                          const isWake = fu.type === 'Wake-Up Call' || /bangun|wake.?up|subuh|04:00|jam 4/i.test(`${fu.note} ${fu.time}`);
                          const isTodayAlert = fu.status === 'PENDING' && (fu.date === todayStr || (!fu.date && isWake));

                          return (
                            <div
                              key={fu.id}
                              style={{
                                padding: '12px 16px',
                                borderRadius: 8,
                                border: isTodayAlert ? '1.5px solid #f59e0b' : '1px solid var(--border)',
                                background: isTodayAlert
                                  ? 'rgba(245, 158, 11, 0.10)'
                                  : fu.status === 'PENDING'
                                  ? 'rgba(245, 158, 11, 0.04)'
                                  : 'var(--surface-hover)',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                fontSize: 12.5,
                                gap: 12
                              }}
                            >
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                                  {isWake ? '⏰ ' : ''}<span>{fu.type}</span> &middot;{' '}
                                  <span style={{ color: isTodayAlert ? '#b45309' : 'var(--brand)', fontWeight: 700 }}>
                                    {fu.time || 'Hari ini'} {fu.date ? `(${fu.date === todayStr ? 'Hari Ini' : fu.date})` : ''}
                                  </span>
                                  {isTodayAlert && (
                                    <span style={{ fontSize: 9.5, padding: '2px 6px', borderRadius: 4, background: '#f59e0b', color: '#fff', fontWeight: 800 }}>
                                      HARI H
                                    </span>
                                  )}
                                </div>
                                <div style={{ color: 'var(--text-main)', marginTop: 4, fontSize: 12.5, lineHeight: 1.4 }}>{fu.note}</div>
                                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                                  Event: <strong>{fu.event}</strong> | Petugas: <strong>{fu.user}</strong>
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                {fu.status === 'PENDING' && (
                                  <button
                                    type="button"
                                    className="erp-btn"
                                    style={{ fontSize: 11, padding: '3px 9px', color: '#059669', borderColor: 'rgba(5, 150, 105, 0.3)', fontWeight: 600, height: 26 }}
                                    onClick={() => {
                                      setFollowUpList(followUpList.map(f => f.id === fu.id ? { ...f, status: 'DONE' } : f));
                                      notify(`Follow up "${fu.type}" telah diselesaikan!`);
                                    }}
                                    title="Tandai instruksi ini telah selesai dilaksanakan"
                                  >
                                    <Check size={12} /> Selesai
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="erp-btn"
                                  style={{ height: 26, fontSize: 11, padding: '0 8px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                  onClick={() => handleOpenEditFollowUpItem(fu)}
                                  title="Edit jadwal follow up ini"
                                >
                                  <Pencil size={11} /> Edit
                                </button>
                                <button
                                  type="button"
                                  className="erp-btn"
                                  style={{ height: 26, fontSize: 11, padding: '0 8px', color: '#ef4444', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                  onClick={() => handlePromptDeleteFollowUpItem(fu)}
                                  title="Hapus follow up ini (Wajib tulis nama user & alasan)"
                                >
                                  <Trash2 size={11} /> Hapus
                                </button>
                                <span className={`chip ${fu.status === 'PENDING' ? 'chip-warning' : fu.status === 'DONE' ? 'chip-success' : 'chip-neutral'}`} style={{ height: 22, fontSize: 10.5 }}>
                                  {fu.status}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Add New Follow-Up Form Card */}
                  <div
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: '16px 18px',
                      background: 'var(--surface-hover)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>Tambah Follow Up Baru:</span>
                    </div>

                    <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      {/* Field TYPE dengan Tambah, Edit, dan Delete */}
                      <div className="erp-field" style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <label className="erp-label" style={{ margin: 0, fontSize: 11.5, fontWeight: 600 }}>Type</label>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ height: 20, fontSize: 10, padding: '0 6px', color: 'var(--brand)', display: 'inline-flex', alignItems: 'center', gap: 2 }}
                              onClick={handleOpenAddType}
                              title="Tambah Type Follow-Up baru"
                            >
                              <Plus size={10} /> Type
                            </button>
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ height: 20, fontSize: 10, padding: '0 6px', display: 'inline-flex', alignItems: 'center', gap: 2 }}
                              onClick={handleOpenEditType}
                              title="Edit Type yang sedang dipilih"
                            >
                              <Pencil size={10} /> Edit
                            </button>
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ height: 20, fontSize: 10, padding: '0 6px', color: '#ef4444', display: 'inline-flex', alignItems: 'center', gap: 2 }}
                              onClick={handlePromptDeleteType}
                              title="Hapus Type yang sedang dipilih (Wajib isi alasan & nama user)"
                            >
                              <Trash2 size={10} /> Hapus
                            </button>
                          </div>
                        </div>
                        <select
                          className="erp-select"
                          value={newFollowUp.type}
                          onChange={e => setNewFollowUp({ ...newFollowUp, type: e.target.value })}
                          style={{ height: 32, fontSize: 12 }}
                        >
                          {followUpTypes.map(t => (
                            <option key={t.id} value={t.label}>
                              {t.icon ? `${t.icon} ` : ''}{t.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Field EVENT dengan Tambah, Edit, dan Delete */}
                      <div className="erp-field" style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <label className="erp-label" style={{ margin: 0, fontSize: 11.5, fontWeight: 600 }}>Event</label>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ height: 20, fontSize: 10, padding: '0 6px', color: 'var(--brand)', display: 'inline-flex', alignItems: 'center', gap: 2 }}
                              onClick={handleOpenAddEvent}
                              title="Tambah Event baru"
                            >
                              <Plus size={10} /> Event
                            </button>
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ height: 20, fontSize: 10, padding: '0 6px', display: 'inline-flex', alignItems: 'center', gap: 2 }}
                              onClick={handleOpenEditEvent}
                              title="Edit Event yang sedang dipilih"
                            >
                              <Pencil size={10} /> Edit
                            </button>
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ height: 20, fontSize: 10, padding: '0 6px', color: '#ef4444', display: 'inline-flex', alignItems: 'center', gap: 2 }}
                              onClick={handlePromptDeleteEvent}
                              title="Hapus Event yang sedang dipilih (Wajib isi alasan & nama user)"
                            >
                              <Trash2 size={10} /> Hapus
                            </button>
                          </div>
                        </div>
                        <select
                          className="erp-select"
                          value={newFollowUp.event}
                          onChange={e => setNewFollowUp({ ...newFollowUp, event: e.target.value })}
                          style={{ height: 32, fontSize: 12 }}
                        >
                          {followUpEvents.map(ev => (
                            <option key={ev.id} value={ev.label}>
                              {ev.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11.5, fontWeight: 600 }}>Tanggal Pelaksanaan (Hari H)</label>
                        <input
                          type="date"
                          className="erp-input"
                          value={newFollowUp.date || todayStr}
                          onChange={e => setNewFollowUp({ ...newFollowUp, date: e.target.value })}
                          style={{ height: 32, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11.5, fontWeight: 600 }}>Target Jam / Waktu Bangunkan</label>
                        <input
                          type="time"
                          className="erp-input"
                          value={newFollowUp.time || '04:00'}
                          onChange={e => setNewFollowUp({ ...newFollowUp, time: e.target.value })}
                          style={{ height: 32, fontSize: 12 }}
                        />
                        <div style={{ display: 'flex', gap: 5, marginTop: 4, flexWrap: 'wrap' }}>
                          {[
                            { label: '04:00 (Subuh)', val: '04:00' },
                            { label: '05:00', val: '05:00' },
                            { label: '06:00', val: '06:00' },
                            { label: '07:00', val: '07:00' }
                          ].map(preset => (
                            <button
                              key={preset.val}
                              type="button"
                              onClick={() => setNewFollowUp({ ...newFollowUp, time: preset.val })}
                              style={{
                                fontSize: 10,
                                padding: '2px 7px',
                                borderRadius: 4,
                                border: newFollowUp.time === preset.val ? '1px solid var(--brand)' : '1px solid var(--border)',
                                background: newFollowUp.time === preset.val ? 'rgba(37, 99, 235, 0.12)' : 'var(--surface)',
                                color: newFollowUp.time === preset.val ? 'var(--brand)' : 'var(--text-sub)',
                                cursor: 'pointer',
                                fontWeight: newFollowUp.time === preset.val ? 700 : 500
                              }}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 11.5, fontWeight: 600 }}>Catatan / Detail Instruksi *</label>
                      <textarea
                        className="erp-input"
                        rows={2}
                        placeholder={newFollowUp.type === 'Wake-Up Call' ? 'Contoh: Minta dibangunkan jam 4 pagi untuk persiapan penerbangan subuh...' : 'Tulis detail instruksi follow up...'}
                        value={newFollowUp.note}
                        onChange={e => setNewFollowUp({ ...newFollowUp, note: e.target.value })}
                        style={{ fontSize: 12 }}
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 2 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={newFollowUp.showToAll}
                          onChange={e => setNewFollowUp({ ...newFollowUp, showToAll: e.target.checked })}
                        />
                        <span>Show to all departments (Bagikan ke seluruh departemen)</span>
                      </label>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>Petugas:</span>
                        <input
                          type="text"
                          className="erp-input"
                          value={newFollowUp.user}
                          readOnly
                          style={{ background: 'var(--surface)', fontSize: 11.5, height: 28, width: 150 }}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: Riwayat Log Penghapusan Audit */}
              {followUpModalTab === 'logs' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                    <span style={{ color: 'var(--text-sub)' }}>
                      Total tercatat: <strong>{followUpDeletionLogs.length}</strong> riwayat penghapusan
                    </span>
                    <span style={{ fontSize: 11, color: '#ef4444', fontWeight: 600, background: 'rgba(239, 68, 68, 0.08)', padding: '2px 8px', borderRadius: 4, border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                      🛡️ Audit Trail Terproteksi
                    </span>
                  </div>

                  {followUpDeletionLogs.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--text-sub)', fontSize: 12.5, border: '1px dashed var(--border)', borderRadius: 8, background: 'var(--surface-hover)' }}>
                      <History size={36} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
                      <p style={{ margin: 0, fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>Belum ada riwayat penghapusan</p>
                      <p style={{ margin: '6px 0 0', fontSize: 11.5, maxWidth: 440, marginLeft: 'auto', marginRight: 'auto' }}>
                        Setiap kali ada Type, Event, atau Follow-Up yang dihapus, sistem mewajibkan staf mencatat nama user dan alasan, lalu menyimpannya secara permanen di log ini.
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 'calc(100vh - 220px)', overflowY: 'auto', paddingRight: 4 }}>
                      {followUpDeletionLogs.map(log => {
                        const isType = log.category === 'TYPE';
                        const isEvent = log.category === 'EVENT';

                        return (
                          <div
                            key={log.id}
                            style={{
                              padding: '12px 16px',
                              borderRadius: 8,
                              border: '1px solid var(--border)',
                              background: 'var(--surface)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 6,
                              fontSize: 12.5
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span
                                  className="chip"
                                  style={{
                                    fontSize: 10,
                                    padding: '2px 7px',
                                    fontWeight: 700,
                                    background: isType ? '#f3e8ff' : isEvent ? '#e0e7ff' : '#fee2e2',
                                    color: isType ? '#7e22ce' : isEvent ? '#3730a3' : '#991b1b',
                                    border: `1px solid ${isType ? '#d8b4fe' : isEvent ? '#c7d2fe' : '#fca5a5'}`
                                  }}
                                >
                                  {log.categoryLabel}
                                </span>
                                <strong style={{ color: 'var(--text-main)' }}>{log.itemName}</strong>
                              </div>
                              <span style={{ fontSize: 11, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                                ⏰ {log.timestamp}
                              </span>
                            </div>

                            {log.details && (
                              <div style={{ fontSize: 11.5, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                                {log.details}
                              </div>
                            )}

                            <div
                              style={{
                                padding: '8px 12px',
                                borderRadius: 6,
                                background: 'rgba(239, 68, 68, 0.06)',
                                border: '1px solid rgba(239, 68, 68, 0.2)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 3,
                                marginTop: 3
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, color: '#991b1b' }}>
                                <User size={12} /> Dihapus oleh: {log.deletedBy}
                              </div>
                              <div style={{ fontSize: 11.5, color: 'var(--text-main)', fontStyle: 'italic' }}>
                                &ldquo;{log.reason}&rdquo;
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Drawer Footer */}
            <div
              className="erp-drawer-footer"
              style={{
                padding: '14px 24px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface)',
                flexShrink: 0
              }}
            >
              {followUpModalTab === 'list' ? (
                <button
                  type="button"
                  className="erp-btn"
                  style={{ color: '#ef4444', fontSize: 11.5, padding: '0 12px', height: 32 }}
                  onClick={handlePromptVoidAllFollowUps}
                  title="Batalkan seluruh follow up yang masih PENDING untuk stay ini"
                >
                  Batalkan Semua
                </button>
              ) : (
                <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                  Log Audit Penghapusan Follow-Up Terproteksi
                </div>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setShowFollowUpModal(false)}
                  disabled={!!opBusy}
                  style={{ height: 32, fontSize: 12, padding: '0 14px' }}
                >
                  Tutup
                </button>
                {followUpModalTab === 'list' && (
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={handleAddFollowUpModalSubmit}
                    disabled={!!opBusy || !newFollowUp.note.trim()}
                    title={newFollowUp.note.trim()
                      ? 'Simpan follow up ke server'
                      : 'Isi catatan follow up terlebih dahulu'}
                    style={{ height: 32, fontSize: 12, padding: '0 18px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    {opBusy === 'follow_up'
                      ? <RefreshCw size={14} className="animate-spin" />
                      : <Save size={14} />}
                    {opBusy === 'follow_up' ? 'Menyimpan...' : 'Simpan Follow Up'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Follow-Up Type */}
      {isTypeModalOpen && (
        <div className="erp-overlay" style={{ zIndex: 10700 }} onClick={() => setIsTypeModalOpen(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 420, width: '92%', padding: 0, overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            <div
              className="erp-modal-header"
              style={{
                padding: '12px 18px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CalendarClock size={16} color="var(--brand)" />
                <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 700 }}>
                  {typeModalMode === 'add' ? 'Tambah Type Follow-Up Baru' : 'Edit Type Follow-Up'}
                </h4>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setIsTypeModalOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveTypeModal}>
              <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Nama Type *</label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Contoh: Doctor On Call, Wheelchair Support, VIP Setup..."
                    value={typeInputLabel}
                    onChange={e => setTypeInputLabel(e.target.value)}
                    required
                    autoFocus
                    style={{ height: 28, fontSize: 11.5 }}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Pilih Icon / Emoji</label>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 4 }}>
                    {['⏰', '🛎️', '🚗', '💳', '🔧', '🏥', '♿', '🎂', '🧺', '✈️', '📞', '📌', '🌸', '🧹'].map(em => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setTypeInputIcon(em)}
                        style={{
                          width: 28,
                          height: 28,
                          fontSize: 14,
                          borderRadius: 4,
                          border: typeInputIcon === em ? '1.5px solid var(--brand)' : '1px solid var(--border)',
                          background: typeInputIcon === em ? 'rgba(37, 99, 235, 0.15)' : 'var(--surface-hover)',
                          cursor: 'pointer'
                        }}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Atau ketik emoji sendiri..."
                    value={typeInputIcon}
                    onChange={e => setTypeInputIcon(e.target.value)}
                    style={{ height: 26, fontSize: 12, width: 80 }}
                  />
                </div>
              </div>

              <div
                className="erp-modal-footer"
                style={{
                  padding: '10px 18px',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 8,
                  background: 'var(--surface-hover)'
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsTypeModalOpen(false)}
                  style={{ height: 28, fontSize: 11 }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  style={{ height: 28, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <Save size={12} /> Simpan Type
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Follow-Up Event */}
      {isEventModalOpen && (
        <div className="erp-overlay" style={{ zIndex: 10700 }} onClick={() => setIsEventModalOpen(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 420, width: '92%', padding: 0, overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            <div
              className="erp-modal-header"
              style={{
                padding: '12px 18px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={16} color="var(--brand)" />
                <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 700 }}>
                  {eventModalMode === 'add' ? 'Tambah Event Baru' : 'Edit Event'}
                </h4>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setIsEventModalOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveEventModal}>
              <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Nama Event *</label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Contoh: Pre-Arrival, Room Service, Late Night, Post-Departure..."
                    value={eventInputLabel}
                    onChange={e => setEventInputLabel(e.target.value)}
                    required
                    autoFocus
                    style={{ height: 28, fontSize: 11.5 }}
                  />
                </div>
              </div>

              <div
                className="erp-modal-footer"
                style={{
                  padding: '10px 18px',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 8,
                  background: 'var(--surface-hover)'
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsEventModalOpen(false)}
                  style={{ height: 28, fontSize: 11 }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  style={{ height: 28, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <Save size={12} /> Simpan Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Jadwal Follow-Up Item */}
      {editingFollowUpItem && (
        <div className="erp-overlay" style={{ zIndex: 10700 }} onClick={() => setEditingFollowUpItem(null)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 480, width: '92%', padding: 0, overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            <div
              className="erp-modal-header"
              style={{
                padding: '12px 18px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Pencil size={16} color="var(--brand)" />
                <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 700 }}>
                  Edit Jadwal Follow-Up
                </h4>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setEditingFollowUpItem(null)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveEditFollowUpItem}>
              <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Type</label>
                    <select
                      className="erp-select"
                      value={editingFollowUpItem.type}
                      onChange={e => setEditingFollowUpItem({ ...editingFollowUpItem, type: e.target.value })}
                      style={{ height: 28, fontSize: 11.5 }}
                    >
                      {followUpTypes.map(t => (
                        <option key={t.id} value={t.label}>
                          {t.icon ? `${t.icon} ` : ''}{t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Event</label>
                    <select
                      className="erp-select"
                      value={editingFollowUpItem.event}
                      onChange={e => setEditingFollowUpItem({ ...editingFollowUpItem, event: e.target.value })}
                      style={{ height: 28, fontSize: 11.5 }}
                    >
                      {followUpEvents.map(ev => (
                        <option key={ev.id} value={ev.label}>
                          {ev.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Tanggal Pelaksanaan</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={editingFollowUpItem.date}
                      onChange={e => setEditingFollowUpItem({ ...editingFollowUpItem, date: e.target.value })}
                      style={{ height: 28, fontSize: 11.5 }}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Target Jam / Waktu</label>
                    <input
                      type="time"
                      className="erp-input"
                      value={editingFollowUpItem.time}
                      onChange={e => setEditingFollowUpItem({ ...editingFollowUpItem, time: e.target.value })}
                      style={{ height: 28, fontSize: 11.5 }}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Status</label>
                  <select
                    className="erp-select"
                    value={editingFollowUpItem.status}
                    onChange={e => setEditingFollowUpItem({ ...editingFollowUpItem, status: e.target.value as any })}
                    style={{ height: 28, fontSize: 11.5 }}
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="DONE">DONE (Selesai)</option>
                    <option value="VOID">VOID (Dibatalkan)</option>
                  </select>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Catatan / Note *</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    value={editingFollowUpItem.note}
                    onChange={e => setEditingFollowUpItem({ ...editingFollowUpItem, note: e.target.value })}
                    required
                    style={{ fontSize: 11.5 }}
                  />
                </div>
              </div>

              <div
                className="erp-modal-footer"
                style={{
                  padding: '10px 18px',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 8,
                  background: 'var(--surface-hover)'
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setEditingFollowUpItem(null)}
                  style={{ height: 28, fontSize: 11 }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  style={{ height: 28, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <Save size={12} /> Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Universal Deletion Confirmation Modal with Mandatory Reason & User Name */}
      {deletionTarget && (
        <div className="erp-overlay" style={{ zIndex: 10800 }} onClick={() => setDeletionTarget(null)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 460, width: '92%', padding: 0, overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            <div
              className="erp-modal-header"
              style={{
                padding: '12px 18px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Trash2 size={16} color="#ef4444" />
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#ef4444' }}>
                  Konfirmasi Hapus {deletionTarget.categoryLabel}
                </h4>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setDeletionTarget(null)}
              >
                <X size={15} />
              </button>
            </div>

            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: 6, fontSize: 11.5, color: 'var(--text-main)' }}>
                <div>Penghapusan akan dicatat secara permanen di <strong>Log Audit Sistem</strong>.</div>
                <div style={{ marginTop: 4, fontWeight: 700, color: '#b91c1c' }}>
                  Item yang akan dihapus: {deletionTarget.name}
                </div>
                {deletionTarget.details && (
                  <div style={{ marginTop: 2, fontSize: 10.5, color: 'var(--text-sub)' }}>
                    {deletionTarget.details}
                  </div>
                )}
              </div>

              {deletionReasonError && (
                <div style={{ padding: '6px 10px', background: '#fee2e2', border: '1px solid #f87171', color: '#b91c1c', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
                  ⚠️ {deletionReasonError}
                </div>
              )}

              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 11 }}>
                  Nama Petugas / User yang Menghapus <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  className="erp-input"
                  value={deletionUserName}
                  onChange={e => {
                    setDeletionUserName(e.target.value);
                    if (deletionReasonError) setDeletionReasonError('');
                  }}
                  placeholder="Nama staf (misal: Bpk. Bambang - Front Desk)..."
                  required
                  style={{ height: 28, fontSize: 11.5 }}
                />
              </div>

              <div className="erp-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="erp-label" style={{ fontSize: 11 }}>
                    Alasan Penghapusan (Wajib Diisi) <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <span style={{ fontSize: 9.5, color: '#ef4444', fontWeight: 600 }}>Mandatory Reason</span>
                </div>
                <textarea
                  className="erp-input"
                  rows={2}
                  value={deletionReason}
                  onChange={e => {
                    setDeletionReason(e.target.value);
                    if (deletionReasonError) setDeletionReasonError('');
                  }}
                  placeholder="Contoh: Tamu membatalkan permintaan, salah input tipe permintaan, atau tidak diperlukan lagi..."
                  required
                  autoFocus
                  style={{
                    fontSize: 11.5,
                    borderColor: deletionReasonError ? '#ef4444' : undefined,
                    padding: '6px 8px',
                    resize: 'none'
                  }}
                />
              </div>
            </div>

            <div
              className="erp-modal-footer"
              style={{
                padding: '10px 18px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                background: 'var(--surface-hover)'
              }}
            >
              <button
                type="button"
                className="erp-btn"
                onClick={() => setDeletionTarget(null)}
                style={{ height: 28, fontSize: 11, padding: '0 12px' }}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn"
                onClick={handleConfirmDeletion}
                style={{
                  height: 28,
                  fontSize: 11,
                  padding: '0 14px',
                  background: '#ef4444',
                  color: '#ffffff',
                  border: '1px solid #dc2626',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontWeight: 600
                }}
              >
                <Trash2 size={12} /> Ya, Hapus &amp; Simpan ke Log
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Group Booking Wizard Modal */}
      {showGroupModal && (
        <div className="erp-overlay" style={{ zIndex: 10300 }} onClick={() => setShowGroupModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 540, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={18} color="#059669" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Group Booking Wizard</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowGroupModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={isGroupBooking}
                  onChange={e => setIsGroupBooking(e.target.checked)}
                />
                <span>Kamar ini merupakan bagian dari Group / Rombongan</span>
              </label>

              {isGroupBooking && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--surface-hover)', padding: '14px 16px', borderRadius: 8 }}>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Group Code</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={groupData.groupCode}
                        onChange={e => setGroupData({ ...groupData, groupCode: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Total Kamar Group</label>
                      <input
                        type="number"
                        className="erp-input"
                        value={groupData.totalRooms}
                        onChange={e => setGroupData({ ...groupData, totalRooms: parseInt(e.target.value) || 1 })}
                      />
                    </div>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Nama Rombongan / Acara</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={groupData.groupName}
                      onChange={e => setGroupData({ ...groupData, groupName: e.target.value })}
                    />
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Master Folio #</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={groupData.masterFolio}
                        onChange={e => setGroupData({ ...groupData, masterFolio: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Kontak Koordinator</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={groupData.contactPerson}
                        onChange={e => setGroupData({ ...groupData, contactPerson: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setShowGroupModal(false)}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  setShowGroupModal(false);
                  notify(isGroupBooking ? 'Data group booking disimpan!' : 'Pengaturan group dinonaktifkan.');
                }}
              >
                <Save size={14} /> Simpan Pengaturan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. 95% Slider Kanan Folio Print Preview Drawer */}
      <FolioPrintPreviewDrawer
        isOpen={folioDrawerOpen}
        onClose={() => setFolioDrawerOpen(false)}
        initialMode={folioDrawerMode}
        data={{
          reservationNo: activeReservationId || docRegistrationNo || 'WALK-IN',
          voucherNo: docVoucherNo,
          folioNo: docFolioNo || (folioEntries?.[0]?.folioNo ?? 'FN1'),
          registrationNo: docRegistrationNo,
          billNo: folioEntries?.[0]?.billNo,
          guestFirstName,
          guestLastName,
          guestPhone,
          guestEmail,
          guestAddress: extendedProfile.address,
          guestCity: extendedProfile.city,
          guestCountry: extendedProfile.country,
          guestIdType,
          guestIdNumber,
          roomNumber: selectedRoom?.room_number || initialRoomNumber || '101',
          roomTypeName: selectedRoom?.room_type_name || 'Standard',
          checkInDate,
          checkInTime: checkInTime || '14:00',
          checkOutDate,
          checkOutTime: checkOutTime || '12:00',
          nights,
          adults,
          children,
          nightlyRate,
          rateMode,
          billTo,
          isGroupBooking,
          groupData,
          billingCalculations,
          extraCharges: extraChargeItems,
          payments: paymentItems,
          folios: folioEntries,
          currencies: currenciesCfg,
          businessDate: todayStr,
          cashierName: getCurrentUserLabel(),
          propertyName: 'ANVIEO HOTEL & RESORTS',
          propertyAddress: 'Kawasan Pariwisata Terpadu, Jl. Sunset Boulevard No. 88, Kuta, Bali - Indonesia',
          propertyPhone: '+62 361 890 5500',
          propertyEmail: 'frontdesk@anvieohotel.com',
          propertyNpwp: '01.345.678.9-023.000'
        }}
      />

      {/* 8b. Registration Card 95% Drawer */}
      <ReservationPrintPreview
        open={showReservationPrintDrawer}
        data={reservationPrintData}
        onClose={() => setShowReservationPrintDrawer(false)}
      />

      {/* 8c. Print Document Preview Modal (Non-Folio documents fallback) */}
      {printDocType && (
        <div className="erp-overlay" style={{ zIndex: 10400 }} onClick={() => setPrintDocType(null)}>
          <div className="erp-modal" style={{ maxWidth: 580, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Printer size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>{printDocType.title}</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setPrintDocType(null)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>{printDocType.subtitle}</div>
              <div
                style={{
                  background: 'var(--surface-hover)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 16,
                  fontFamily: 'monospace',
                  fontSize: 12,
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.6,
                  color: 'var(--text-main)'
                }}
              >
                {printDocType.content}
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setPrintDocType(null)}>
                Tutup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  window.print();
                  setPrintDocType(null);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Printer size={14} /> Cetak Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. Foreign Currency Modal */}
      {showForeignCurrencyModal && (
        <div className="erp-overlay" style={{ zIndex: 10400 }} onClick={() => setShowForeignCurrencyModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 520, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <DollarSign size={18} color="#10b981" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Foreign Currency Folio Conversion</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowForeignCurrencyModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                Total tagihan kamar (Balance: <strong>Rp {billingCalculations.balance.toLocaleString('id-ID')}</strong>) dikonversi ke mata uang asing berdasarkan Master Exchange Rate hotel hari ini:
              </div>

              <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '8px 12px' }}>Currency</th>
                      <th style={{ padding: '8px 12px' }}>Exchange Rate</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right' }}>Converted Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { code: 'USD', name: 'US Dollar', rate: 15800, symbol: '$' },
                      { code: 'EUR', name: 'Euro', rate: 17100, symbol: '€' },
                      { code: 'SGD', name: 'Singapore Dollar', rate: 11900, symbol: 'S$' },
                      { code: 'JPY', name: 'Japanese Yen', rate: 106, symbol: '¥' },
                      { code: 'AUD', name: 'Australian Dollar', rate: 10300, symbol: 'A$' }
                    ].map(c => (
                      <tr key={c.code} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '8px 12px', fontWeight: 600 }}>{c.code} - {c.name}</td>
                        <td style={{ padding: '8px 12px', color: 'var(--text-sub)' }}>Rp {c.rate.toLocaleString('id-ID')}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>
                          {c.symbol} {(billingCalculations.balance / c.rate).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowForeignCurrencyModal(false)}>
                Tutup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  window.print();
                  setShowForeignCurrencyModal(false);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Printer size={14} /> Cetak Folio Kurs
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. Key Card RFID Encoder Modal */}
      {showKeyCardModal && (
        <div className="erp-overlay" style={{ zIndex: 10400 }} onClick={() => setShowKeyCardModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 440, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <KeyRound size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Key Card RFID Encoder Interface</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowKeyCardModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, textAlign: 'center' }}>
              <div
                style={{
                  width: 200,
                  height: 120,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                  border: '2px solid rgba(255,255,255,0.1)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  color: '#ffffff',
                  textAlign: 'left',
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>ANVIEO RFID KEY</span>
                  <KeyRound size={16} color="#38bdf8" />
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#38bdf8' }}>
                    ROOM {selectedRoom?.room_number || '101'}
                  </div>
                  <div style={{ fontSize: 10, color: '#94a3b8' }}>
                    Valid: {checkOutDate} 12:00 WIB
                  </div>
                </div>
              </div>

              {keyCardStatus === 'IDLE' && (
                <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: 0 }}>
                  Letakkan kartu RFID tamu pada hardware encoder, lalu klik <strong>Encode Key Card</strong>.
                </p>
              )}

              {keyCardStatus === 'ENCODING' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--brand)', fontSize: 13, fontWeight: 600 }}>
                  <div className="animate-spin" style={{ width: 16, height: 16, border: '2px solid var(--brand)', borderTopColor: 'transparent', borderRadius: '50%' }} />
                  <span>Menulis data ke enkripsi RFID kartu...</span>
                </div>
              )}

              {keyCardStatus === 'SUCCESS' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#10b981', fontSize: 13, fontWeight: 700 }}>
                  <CheckCircle2 size={16} />
                  <span>Kunci RFID Berhasil Dibuat!</span>
                </div>
              )}
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowKeyCardModal(false)}>
                Tutup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleEncodeKeyCard}
                disabled={keyCardStatus === 'ENCODING'}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <KeyRound size={14} /> Encode Key Card
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. Change Stay Modal */}
      {showChangeStayModal && (
        <div className="erp-overlay" style={{ zIndex: 10400 }} onClick={() => setShowChangeStayModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 440, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calendar size={18} color="#2563eb" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Change Stay Period</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowChangeStayModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Departure Date Baru</label>
                <input
                  type="date"
                  className="erp-input"
                  value={newChangeStayDeparture}
                  onChange={e => {
                    const val = e.target.value;
                    setNewChangeStayDeparture(val);
                    if (val && checkInDate) {
                      setNewChangeStayDays(Math.max(1, diffDaysYmd(checkInDate, val)));
                    }
                  }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label">No of Days / Nights</label>
                <input
                  type="number"
                  className="erp-input"
                  min={1}
                  value={newChangeStayDays}
                  onChange={e => {
                    const n = Math.max(1, parseInt(e.target.value) || 1);
                    setNewChangeStayDays(n);
                    if (checkInDate) {
                      setNewChangeStayDeparture(addDaysToYmd(checkInDate, n));
                    }
                  }}
                />
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowChangeStayModal(false)}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleChangeStay}>
                Change Stay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 12. Change Room Modal (Pindah Kamar Kosong) */}
      {showChangeRoomModal && (
        <div className="erp-overlay" style={{ zIndex: 10400 }} onClick={() => setShowChangeRoomModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 540, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ArrowLeftRight size={18} color="#2563eb" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Change Room (Pindah Kamar Kosong)</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowChangeRoomModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                Kamar saat ini: <strong>{selectedRoom?.room_number || '101'} ({selectedRoom?.room_type_name || 'Standard'})</strong>
              </div>

              <div className="erp-field">
                <label className="erp-label">Pilih Kamar Pengganti (Vacant & Clean)</label>
                <select
                  className="erp-select"
                  value={targetChangeRoomId}
                  onChange={e => setTargetChangeRoomId(e.target.value)}
                >
                  <option value="">-- Pilih Kamar Tersedia --</option>
                  {allRooms
                    .filter(r => r.front_desk_status === 'vacant' && (r.housekeeping_status === 'clean' || r.housekeeping_status === 'inspected') && r.id !== selectedRoom?.id)
                    .map(r => (
                      <option key={r.id} value={r.id}>
                        Kamar {r.room_number} - {r.room_type_name} (Rp {(r.base_rate || nightlyRate).toLocaleString('id-ID')}) [{r.housekeeping_status.toUpperCase()}]
                      </option>
                    ))}
                </select>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer', marginTop: 4 }}>
                <input
                  type="checkbox"
                  checked={overrideRateChangeRoom}
                  onChange={e => setOverrideRateChangeRoom(e.target.checked)}
                />
                <span><strong>Override Rate:</strong> Terapkan tarif kamar baru ke folio tagihan</span>
              </label>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowChangeRoomModal(false)}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleChangeRoom}>
                Pindahkan Kamar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 13. Exchange Room Modal (Tukar Kamar Terisi) */}
      {showExchangeRoomModal && (
        <div className="erp-overlay" style={{ zIndex: 10400 }} onClick={() => setShowExchangeRoomModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 540, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shuffle size={18} color="#2563eb" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Exchange Room (Tukar Kamar Terisi)</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowExchangeRoomModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                Tukar alokasi tamu antara 2 kamar terisi. Kamar saat ini: <strong>{selectedRoom?.room_number || '101'}</strong>.
              </div>

              <div className="erp-field">
                <label className="erp-label">Pilih Kamar Pasangan Tukar (Occupied)</label>
                <select
                  className="erp-select"
                  value={targetExchangeRoomId}
                  onChange={e => setTargetExchangeRoomId(e.target.value)}
                >
                  <option value="">-- Pilih Kamar Terisi --</option>
                  {allRooms
                    .filter(r => r.id !== selectedRoom?.id && r.front_desk_status === 'occupied')
                    .map(r => (
                      <option key={r.id} value={r.id}>
                        Kamar {r.room_number} - {r.room_type_name} (Status: OCCUPIED)
                      </option>
                    ))}
                  {allRooms.filter(r => r.id !== selectedRoom?.id && r.front_desk_status === 'occupied').length === 0 && (
                    <option value="" disabled>-- Tidak ada kamar terisi (Occupied) lain --</option>
                  )}
                </select>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer', marginTop: 4 }}>
                <input
                  type="checkbox"
                  checked={overrideRateExchangeRoom}
                  onChange={e => setOverrideRateExchangeRoom(e.target.checked)}
                />
                <span><strong>Override Rate:</strong> Sesuaikan harga kontrak dengan kamar pasangan</span>
              </label>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowExchangeRoomModal(false)}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleExchangeRoom}>
                Tukar Kamar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 14. Add Settlement Modal */}
      {showAddSettlementModal && (
        <div className="erp-overlay" style={{ zIndex: 10400 }} onClick={() => setShowAddSettlementModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 460, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CreditCard size={18} color="#10b981" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Add Settlement / Deposit Cepat</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowAddSettlementModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Nominal Pembayaran / Deposit (IDR) *</label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <span style={{ position: 'absolute', left: 10, fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', pointerEvents: 'none', userSelect: 'none' }}>Rp</span>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="0"
                    value={quickSettlementAmount > 0 ? new Intl.NumberFormat('id-ID').format(quickSettlementAmount) : ''}
                    onChange={e => {
                      const raw = e.target.value.replace(/[^0-9]/g, '');
                      setQuickSettlementAmount(raw ? parseInt(raw, 10) : 0);
                    }}
                    style={{ height: 32, fontSize: 13, padding: '4px 10px 4px 34px', textAlign: 'right', fontWeight: 700 }}
                  />
                </div>
              </div>

              <div className="erp-field">
                <label className="erp-label">Metode Pembayaran</label>
                <select
                  className="erp-select"
                  value={quickSettlementType}
                  onChange={e => setQuickSettlementType(e.target.value)}
                >
                  <option value="Cash">Cash (Tunai)</option>
                  <option value="Credit Card">Credit Card (EDC)</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="QRIS">QRIS Statis/Dinamis</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <div className="erp-field">
                <label className="erp-label">Nomor Referensi / Approval Code</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Contoh: APPR-998124"
                  value={quickSettlementRef}
                  onChange={e => setQuickSettlementRef(e.target.value)}
                />
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowAddSettlementModal(false)}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleAddSettlement}>
                Posting Pembayaran
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 15. Add Extra Charge Modal */}
      {showAddExtraChargeModal && (
        <div className="erp-overlay" style={{ zIndex: 10400 }} onClick={() => setShowAddExtraChargeModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 460, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <PlusCircle size={18} color="#10b981" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Add Extra Charge (Layanan Tambahan)</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowAddExtraChargeModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Pilih Item Layanan</label>
                <select
                  className="erp-select"
                  value={extraChargeItem}
                  onChange={e => {
                    setExtraChargeItem(e.target.value);
                    if (e.target.value === 'Extra Bed') setExtraChargePrice(250000);
                    if (e.target.value === 'Airport Shuttle') setExtraChargePrice(350000);
                    if (e.target.value === 'Laundry Express') setExtraChargePrice(120000);
                    if (e.target.value === 'Minibar Snack') setExtraChargePrice(50000);
                  }}
                >
                  <option value="Extra Bed">Extra Bed (Rp 250.000)</option>
                  <option value="Airport Shuttle">Airport Shuttle (Rp 350.000)</option>
                  <option value="Laundry Express">Laundry Express (Rp 120.000)</option>
                  <option value="Minibar Snack">Minibar Snack (Rp 50.000)</option>
                </select>
              </div>

              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Harga Satuan (IDR)</label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <span style={{ position: 'absolute', left: 8, fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', pointerEvents: 'none', userSelect: 'none' }}>Rp</span>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="0"
                      value={extraChargePrice > 0 ? new Intl.NumberFormat('id-ID').format(extraChargePrice) : ''}
                      onChange={e => {
                        const raw = e.target.value.replace(/[^0-9]/g, '');
                        setExtraChargePrice(raw ? parseInt(raw, 10) : 0);
                      }}
                      style={{ height: 28, fontSize: 12, padding: '2px 6px 2px 28px', textAlign: 'right', fontWeight: 600 }}
                    />
                  </div>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Jumlah / Qty</label>
                  <input
                    type="number"
                    className="erp-input"
                    min={1}
                    value={extraChargeQty}
                    onChange={e => setExtraChargeQty(parseInt(e.target.value) || 1)}
                  />
                </div>
              </div>

              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)', textAlign: 'right' }}>
                Total: Rp {(extraChargePrice * extraChargeQty).toLocaleString('id-ID')}
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowAddExtraChargeModal(false)}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleAddExtraCharge}>
                Tambah Extra Charge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 16. Add Allowance Modal */}
      {showAddAllowanceModal && (
        <div className="erp-overlay" style={{ zIndex: 10400 }} onClick={() => setShowAddAllowanceModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 460, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Percent size={18} color="#10b981" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Add Allowance (Kredit Koreksi)</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowAddAllowanceModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Nominal Potongan / Allowance (IDR) *</label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <span style={{ position: 'absolute', left: 10, fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', pointerEvents: 'none', userSelect: 'none' }}>Rp</span>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="0"
                    value={allowanceAmount > 0 ? new Intl.NumberFormat('id-ID').format(allowanceAmount) : ''}
                    onChange={e => {
                      const raw = e.target.value.replace(/[^0-9]/g, '');
                      setAllowanceAmount(raw ? parseInt(raw, 10) : 0);
                    }}
                    style={{ height: 32, fontSize: 13, padding: '4px 10px 4px 34px', textAlign: 'right', fontWeight: 700 }}
                  />
                </div>
              </div>

              <div className="erp-field">
                <label className="erp-label">Alasan Kredit Koreksi *</label>
                <textarea
                  className="erp-input"
                  rows={2}
                  placeholder="Misal: Kompensasi AC kurang dingin / GM Discretionary Discount"
                  value={allowanceReason}
                  onChange={e => setAllowanceReason(e.target.value)}
                />
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowAddAllowanceModal(false)}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleAddAllowance}>
                Posting Allowance
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 17. Automatic Folio Routing Modal */}
      {showFolioRoutingModal && (
        <div className="erp-overlay" style={{ zIndex: 10400 }} onClick={() => setShowFolioRoutingModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 500, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Split size={18} color="#10b981" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Automatic Folio Routing</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowFolioRoutingModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                Pisahkan tagihan kamar dan layanan ke folio perusahaan atau folio sekunder secara otomatis:
              </div>

              <div className="erp-field">
                <label className="erp-label">Target Folio Perusahaan / Rombongan</label>
                <select
                  className="erp-select"
                  value={routingTargetFolio}
                  onChange={e => setRoutingTargetFolio(e.target.value)}
                >
                  <option value="Master Folio (Corporate)">Master Folio #FOL-GRP-0089 (PT Pertamina)</option>
                  <option value="City Ledger PT Mandiri">City Ledger PT Mandiri</option>
                  <option value="Sub-Folio B (Personal)">Sub-Folio B (Personal Guest Expense)</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700 }}>Kategori Biaya yang Dirouting:</div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={routeRoomRent}
                    onChange={e => setRouteRoomRent(e.target.checked)}
                  />
                  <span>Room Rent & Service Tax (Dibebankan ke Perusahaan)</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={routeExtraCharges}
                    onChange={e => setRouteExtraCharges(e.target.checked)}
                  />
                  <span>Extra Charges & F&B (Dibebankan ke Perusahaan)</span>
                </label>
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowFolioRoutingModal(false)}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleSaveFolioRouting}>
                Apply Routing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 17b. Search Room / Folio for Balance Transfer Modal */}
      {showFolioSearchModal && (
        <div className="erp-overlay" style={{ zIndex: 10500 }} onClick={() => setShowFolioSearchModal(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 540, width: '95%', padding: 0, overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            <div
              className="erp-modal-header"
              style={{
                padding: '12px 18px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid var(--border)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Search size={16} color="var(--brand)" />
                <span style={{ fontSize: 14, fontWeight: 700 }}>Select Room / Folio to Post Bill</span>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setShowFolioSearchModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                Pilih kamar atau nomor folio yang akan menerima posting tagihan kamar ini:
              </div>

              {/* Search Filter */}
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-sub)' }} />
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Ketik nomor kamar, nama tamu, atau folio..."
                  value={folioSearchKeyword}
                  onChange={e => setFolioSearchKeyword(e.target.value)}
                  style={{ paddingLeft: 30, height: 30, fontSize: 12 }}
                  autoFocus
                />
              </div>

              {/* Room Table */}
              <div
                style={{
                  maxHeight: 280,
                  overflowY: 'auto',
                  border: '1px solid var(--border)',
                  borderRadius: 6
                }}
              >
                <table className="erp-table" style={{ width: '100%', fontSize: 11.5 }}>
                  <thead>
                    <tr style={{ background: 'var(--surface-hover)' }}>
                      <th style={{ padding: '6px 10px', textAlign: 'left' }}>Room</th>
                      <th style={{ padding: '6px 10px', textAlign: 'left' }}>Guest Name</th>
                      <th style={{ padding: '6px 10px', textAlign: 'left' }}>Folio No</th>
                      <th style={{ padding: '6px 10px', textAlign: 'center' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inHouseFolioCandidates.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ padding: 16, textAlign: 'center', color: 'var(--text-sub)' }}>
                          Tidak ada kamar in-house yang cocok dengan pencarian
                        </td>
                      </tr>
                    ) : (
                      inHouseFolioCandidates.map(candidate => {
                        const isHighlighted = highlightedTargetRoom?.roomId === candidate.roomId;
                        return (
                          <tr
                            key={candidate.roomId}
                            onClick={() => setHighlightedTargetRoom(candidate)}
                            onDoubleClick={() => {
                              setFolioTransferTarget(candidate);
                              setShowFolioSearchModal(false);
                              notify(`Kamar ${candidate.roomNumber} (${candidate.folioNumber}) dipilih untuk transfer saldo folio.`);
                            }}
                            style={{
                              cursor: 'pointer',
                              background: isHighlighted ? 'rgba(37,99,235,0.12)' : undefined,
                              borderLeft: isHighlighted ? '3px solid var(--brand)' : '3px solid transparent',
                              transition: 'background 0.15s ease'
                            }}
                          >
                            <td style={{ padding: '6px 10px', fontWeight: 700 }}>
                              Kamar {candidate.roomNumber}
                            </td>
                            <td style={{ padding: '6px 10px' }}>
                              {candidate.guestName}
                            </td>
                            <td style={{ padding: '6px 10px', fontFamily: 'monospace', color: 'var(--brand)' }}>
                              {candidate.folioNumber}
                            </td>
                            <td style={{ padding: '6px 10px', textAlign: 'center' }}>
                              <span className="chip chip-success" style={{ fontSize: 10, padding: '1px 6px' }}>
                                In-House
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Highlighted Room Summary */}
              {highlightedTargetRoom && (
                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 6,
                    background: 'var(--surface-hover)',
                    border: '1px solid var(--border)',
                    fontSize: 11,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <strong>Kamar Terpilih:</strong> Kamar {highlightedTargetRoom.roomNumber} &bull; {highlightedTargetRoom.guestName} ({highlightedTargetRoom.folioNumber})
                  </div>
                  <span className="chip chip-info" style={{ fontSize: 10 }}>Highlighted</span>
                </div>
              )}

              <div style={{ fontSize: 10.5, color: 'var(--text-sub)', fontStyle: 'italic', lineHeight: 1.3 }}>
                * Highlight the Room &bull; hit on select button. The balance amount of this folio will be transferred in other folio when you check out this folio (visible in Extra Charge).
              </div>
            </div>

            <div
              className="erp-modal-footer"
              style={{
                padding: '10px 18px',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)'
              }}
            >
              <button
                type="button"
                className="erp-btn"
                onClick={() => setShowFolioSearchModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                disabled={!highlightedTargetRoom}
                onClick={() => {
                  if (highlightedTargetRoom) {
                    setFolioTransferTarget(highlightedTargetRoom);
                    setShowFolioSearchModal(false);
                    notify(`Kamar ${highlightedTargetRoom.roomNumber} (${highlightedTargetRoom.folioNumber}) dipilih untuk transfer saldo folio.`);
                  }
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <Check size={13} /> Select
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 18. Wake Up Call Modal */}
      {showWakeUpCallModal && (
        <div className="erp-overlay" style={{ zIndex: 10400 }} onClick={() => setShowWakeUpCallModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 440, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={18} color="#f59e0b" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Wake Up Call Schedule</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowWakeUpCallModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Judul / Title</label>
                <input
                  type="text"
                  className="erp-input"
                  value={wakeUpTitle}
                  onChange={e => setWakeUpTitle(e.target.value)}
                />
              </div>

              <div className="erp-field">
                <label className="erp-label">Tanggal & Jam (Date & Time)</label>
                <input
                  type="datetime-local"
                  className="erp-input"
                  value={wakeUpDateTime}
                  onChange={e => setWakeUpDateTime(e.target.value)}
                />
              </div>

              <div className="erp-field">
                <label className="erp-label">Kamar (Room)</label>
                <input
                  type="text"
                  className="erp-input"
                  value={wakeUpRoom}
                  readOnly
                  style={{ background: 'var(--surface-hover)' }}
                />
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowWakeUpCallModal(false)}>
                Cancel
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleScheduleWakeUpCall}>
                Schedule Call
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 19. Undo Check-Out Modal (28 Sep 2026 - dulu "Terkunci", sekarang punya endpoint) */}
      {undoCheckOutModalOpen && (
        <div
          className="erp-drawer-overlay"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10500 }}
          onClick={() => !opBusy && setUndoCheckOutModalOpen(false)}
        >
          <div
            className="erp-modal"
            style={{ width: 480, maxWidth: '94vw' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="erp-modal-header">
              <span className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <RotateCcw size={18} color="#f59e0b" />
                <span>Undo Check-Out</span>
              </span>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  padding: '9px 11px',
                  borderRadius: 6,
                  background: 'rgba(245, 158, 11, 0.10)',
                  border: '1px solid rgba(245, 158, 11, 0.25)',
                  fontSize: 11.5,
                  color: '#92400e',
                  lineHeight: 1.5,
                }}
              >
                <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  Tindakan ini membatalkan check-out yang sudah diproses. Reservasi
                  kembali menjadi <strong>In-House</strong>, folio dibuka kembali, dan
                  kamar dikembalikan menjadi <strong>Occupied</strong>. Semua tercatat
                  permanen di Audit Trail.
                </div>
              </div>

              <div className="erp-field">
                <label className="erp-label">Alasan Undo Check-Out *</label>
                <textarea
                  className="erp-textarea"
                  rows={3}
                  value={undoCheckOutReason}
                  onChange={(e) => setUndoCheckOutReason(e.target.value)}
                  placeholder="Contoh: Tamu check-out tanpa sengaja, masih perlu inap dua malam."
                  maxLength={500}
                />
                <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                  {undoCheckOutReason.trim().length < 3
                    ? 'Minimal 3 karakter — wajib diisi.'
                    : `${undoCheckOutReason.trim().length}/500`}
                </div>
              </div>

              <div style={{ fontSize: 11, color: 'var(--text-sub)', display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div>Kamar: <strong>{selectedRoom?.room_number || '-'}</strong></div>
                <div>Tamu: <strong>{`${guestFirstName} ${guestLastName}`.trim() || '-'}</strong></div>
              </div>
            </div>
            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                background: 'var(--surface)',
              }}
            >
              <button
                type="button"
                className="erp-btn"
                onClick={() => setUndoCheckOutModalOpen(false)}
                disabled={!!opBusy}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleUndoCheckOut}
                disabled={!!opBusy || undoCheckOutReason.trim().length < 3}
                style={{
                  background: '#f59e0b',
                  borderColor: '#f59e0b',
                  color: '#fff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {opBusy === 'undo_checkout' ? <RefreshCw size={13} className="animate-spin" /> : <RotateCcw size={13} />}
                {opBusy === 'undo_checkout' ? 'Memproses...' : 'Ya, Batalkan Check-Out'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 19b. Audit Trail History (28 Sep 2026 — data dari GET /hotel/stay-audit-logs) */}
      {showAuditTrailModal && (
        <div
          className="erp-drawer-overlay"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10500 }}
          onClick={() => setShowAuditTrailModal(false)}
        >
          <div
            className="erp-modal"
            style={{ width: 820, maxWidth: '94vw', maxHeight: '88vh', display: 'flex', flexDirection: 'column' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="erp-modal-header">
              <span className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <History size={18} color="#6366f1" />
                <span>Audit Trail History</span>
              </span>
            </div>
            <div className="erp-modal-body" style={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>
              {(() => {
                const displayAuditLogs = auditLogsFromServer.length > 0
                  ? auditLogsFromServer
                  : auditLogs.map(l => ({
                      id: l.id,
                      action: l.action,
                      action_label: l.action,
                      details: l.details,
                      performed_at: l.timestamp,
                      performed_by: l.user || getCurrentUserLabel(),
                    }));

                if (auditTrailLoading) {
                  return (
                    <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-sub)', fontSize: 12 }}>
                      <RefreshCw size={20} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                      Memuat riwayat dari server...
                    </div>
                  );
                }

                if (displayAuditLogs.length === 0) {
                  return (
                    <div style={{ textAlign: 'center', padding: 40 }}>
                      <History size={28} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                      <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-main)' }}>Belum ada riwayat aksi</p>
                      <p style={{ margin: '4px 0 0', fontSize: 11, color: 'var(--text-sub)' }}>
                        Riwayat akan terisi setiap kali ada perubahan durasi, pindah/tukar kamar,
                        settlement, extra charge, allowance, routing, follow-up, atau check-in/out.
                      </p>
                    </div>
                  );
                }

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {displayAuditLogs.map((log) => {
                      const tone = String(log.action || '');
                      const color =
                        tone === 'UNDO_CHECK_OUT' ? '#f59e0b'
                        : tone === 'CHECK_OUT' ? '#dc2626'
                        : tone === 'ADD_ALLOWANCE' ? '#7c3aed'
                        : tone === 'ADD_SETTLEMENT' ? '#059669'
                        : tone === 'ADD_EXTRA_CHARGE' ? '#0891b2'
                        : tone === 'CHANGE_ROOM' || tone === 'EXCHANGE_ROOM' ? '#2563eb'
                        : tone === 'VOID_RESERVATION' || tone === 'CANCEL_RESERVATION' ? '#dc2626'
                        : '#64748b';
                      return (
                        <div
                          key={log.id}
                          style={{
                            display: 'flex',
                            gap: 10,
                            padding: '9px 11px',
                            borderRadius: 6,
                            border: '1px solid var(--border)',
                            borderLeft: `3px solid ${color}`,
                            background: 'var(--surface)',
                          }}
                        >
                          <div
                            style={{
                              fontSize: 10,
                              fontFamily: 'monospace',
                              color: 'var(--text-sub)',
                              whiteSpace: 'nowrap',
                              paddingTop: 1,
                              minWidth: 118,
                            }}
                          >
                            {log.performed_at ? String(log.performed_at).slice(0, 19).replace('T', ' ') : '-'}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 12, fontWeight: 700, color: color }}>
                              {log.action_label || log.action}
                            </div>
                            {log.details && (
                              <div style={{ fontSize: 11.5, color: 'var(--text-main)', marginTop: 2, lineHeight: 1.45 }}>
                                {log.details}
                              </div>
                            )}
                            {(log.old_value || log.new_value) && (
                              <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 3, fontFamily: 'monospace' }}>
                                {log.old_value ? `${log.old_value}  →  ` : ''}{log.new_value || ''}
                              </div>
                            )}
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                            {log.performed_by || 'System'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface)',
              }}
            >
              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Total <strong>{auditLogsFromServer.length > 0 ? auditLogsFromServer.length : auditLogs.length}</strong> entri riwayat ({auditLogsFromServer.length > 0 ? 'Database PMS' : 'Sesi Ini'})
              </div>
              <button type="button" className="erp-btn" onClick={() => setShowAuditTrailModal(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}


      {/* 20. Lookup Business Source (Slider Kanan 50% Width) */}
      {showBsLookupModal && (
        <div
          className="erp-drawer-overlay"
          style={{ zIndex: 10600 }}
          onClick={() => setShowBsLookupModal(false)}
        >
          <div
            className="erp-drawer erp-drawer-half"
            style={{
              zIndex: 10601,
              width: '50vw',
              minWidth: '50vw',
              maxWidth: '50vw',
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div
              className="erp-drawer-header"
              style={{
                padding: '14px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
                  Lookup Master Business Source
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  style={{ height: 28, fontSize: 12, padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  onClick={() => setShowAddBsModal(true)}
                >
                  <Plus size={14} /> Tambah Baru
                </button>
                <button type="button" className="erp-drawer-close" onClick={() => setShowBsLookupModal(false)}>
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Filter Controls */}
            <div
              style={{
                padding: '12px 20px',
                background: 'var(--surface-hover)',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                gap: 12,
                alignItems: 'center'
              }}
            >
              <div style={{ flex: 1, position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: 8, color: 'var(--text-sub)' }} />
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Cari kode atau nama business source..."
                  value={bsLookupSearch}
                  onChange={e => setBsLookupSearch(e.target.value)}
                  style={{ paddingLeft: 30, height: 30, fontSize: 12 }}
                />
              </div>
              <div style={{ width: 190 }}>
                <select
                  className="erp-select"
                  value={bsLookupMarketPlace}
                  onChange={e => setBsLookupMarketPlace(e.target.value)}
                  style={{ height: 30, fontSize: 12 }}
                >
                  <option value="all">-- Semua Market Place --</option>
                  {marketPlaces.map(mp => (
                    <option key={mp} value={mp}>
                      {mp}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Table: Combined Kode & Nama Business Source */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 0 }}>
              <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, zIndex: 2 }}>
                    <th style={{ padding: '8px 14px', textAlign: 'left' }}>Business Source (Kode & Nama)</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', width: 130 }}>Market Place</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', width: 130 }}>Commission</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', width: 100 }}>Tarif Khusus</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', width: 80 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBsLookup.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-sub)' }}>
                        Tidak ada business source yang sesuai kriteria pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredBsLookup.map(bs => {
                      const isCurrent = selectedBusinessSourceId === bs.id;
                      return (
                        <tr
                          key={bs.id}
                          style={{
                            borderBottom: '1px solid var(--border)',
                            background: isCurrent ? 'rgba(37, 99, 235, 0.08)' : undefined
                          }}
                        >
                          {/* Combined Kode & Nama Column */}
                          <td style={{ padding: '8px 14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                              <span
                                className="chip chip-info"
                                style={{
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  padding: '1px 6px',
                                  borderRadius: 4
                                }}
                              >
                                {bs.code}
                              </span>
                              <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{bs.name}</span>
                            </div>
                            {bs.sub_sources && bs.sub_sources.length > 0 && (
                              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 3 }}>
                                Sub: {bs.sub_sources.join(', ')}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '8px 12px', color: 'var(--text-main)' }}>{bs.market_place || '-'}</td>
                          <td style={{ padding: '8px 12px', color: 'var(--text-main)' }}>
                            <div style={{ fontWeight: 600 }}>
                              {bs.commission_value
                                ? `${bs.commission_value.toLocaleString('id-ID')} ${bs.commission_plan?.includes('%') ? '%' : 'Rp'}`
                                : '0'}
                            </div>
                            {bs.commission_plan && (
                              <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>{bs.commission_plan}</div>
                            )}
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                            {bs.has_special_rate && bs.special_rate ? (
                              <span className="chip chip-success" style={{ fontSize: 10 }}>
                                Rp {bs.special_rate.toLocaleString('id-ID')}
                              </span>
                            ) : (
                              <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>-</span>
                            )}
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                            <button
                              type="button"
                              className="erp-btn erp-btn-primary"
                              style={{ height: 26, fontSize: 11, padding: '0 12px' }}
                              onClick={() => {
                                handleSelectBusinessSource(bs.id);
                                setShowBsLookupModal(false);
                              }}
                            >
                              Pilih
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div
              className="erp-drawer-footer"
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'flex-end',
                background: 'var(--surface)'
              }}
            >
              <button type="button" className="erp-btn" onClick={() => setShowBsLookupModal(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 21. Add Business Source Modal */}
      {showAddBsModal && (
        <div className="erp-overlay" style={{ zIndex: 10500 }}>
          <div
            className="erp-modal"
            style={{ maxWidth: 540, width: '92vw', padding: 0, overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            <div
              className="erp-modal-header"
              style={{
                padding: '14px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <PlusCircle size={18} color="#16a34a" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Tambah Master Business Source Baru</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowAddBsModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 10 }}>
                <div className="erp-field">
                  <label className="erp-label">Kode (Code) *</label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="mis. AGD"
                    value={newBsCode}
                    onChange={e => setNewBsCode(e.target.value.toUpperCase())}
                    maxLength={10}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nama Business Source *</label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="mis. Agoda Company Pte Ltd"
                    value={newBsName}
                    onChange={e => setNewBsName(e.target.value)}
                  />
                </div>
              </div>

              <div className="erp-field">
                <label className="erp-label">Market Place</label>
                <select
                  className="erp-select"
                  value={newBsMarketPlace}
                  onChange={e => setNewBsMarketPlace(e.target.value)}
                >
                  {marketPlaces.map(mp => (
                    <option key={mp} value={mp}>
                      {mp}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 10 }}>
                <div className="erp-field">
                  <label className="erp-label">Commission Plan</label>
                  <select
                    className="erp-select"
                    value={newBsCommissionPlan}
                    onChange={e => setNewBsCommissionPlan(e.target.value)}
                  >
                    {COMMISSION_PLAN_OPTIONS.map(cp => (
                      <option key={cp.value} value={cp.value}>
                        {cp.value}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">
                    Value ({newBsCommissionPlan.includes('%') ? '%' : 'Rp'})
                  </label>
                  <input
                    type="number"
                    className="erp-input"
                    value={newBsCommissionValue}
                    onChange={e => setNewBsCommissionValue(parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="erp-field">
                <label className="erp-label">Sub Sources (Pisahkan dengan koma)</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="mis. Agoda Mobile App, Agoda VIP Promo, Agoda B2B"
                  value={newBsSubSources}
                  onChange={e => setNewBsSubSources(e.target.value)}
                />
              </div>

              {/* Define Special Room Rate Section */}
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: '10px 12px',
                  background: 'var(--surface-hover)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={newBsDefineSpecialRate}
                    onChange={e => setNewBsDefineSpecialRate(e.target.checked)}
                    style={{ accentColor: 'var(--brand)' }}
                  />
                  <span>Define Special Room Rate (Tarif Khusus Business Source)</span>
                </label>
                {newBsDefineSpecialRate && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 24 }}>
                    <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-main)', width: 110 }}>
                      Tarif Khusus (Rp):
                    </label>
                    <input
                      type="number"
                      className="erp-input"
                      value={newBsSpecialRate}
                      onChange={e => setNewBsSpecialRate(parseFloat(e.target.value) || 0)}
                      style={{ width: 140, height: 28, fontSize: 12 }}
                    />
                  </div>
                )}
                <span style={{ fontSize: 11, color: 'var(--text-sub)', marginLeft: 24 }}>
                  Aturan: Opsi Tariff Apply hanya muncul jika tarif khusus telah didefinisikan untuk Business Source ini.
                </span>
              </div>
            </div>

            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                background: 'var(--surface)'
              }}
            >
              <button type="button" className="erp-btn" onClick={() => setShowAddBsModal(false)}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleSaveNewBusinessSource}>
                Simpan Business Source
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 22. Database Tamu Hotel (Slider Kanan / Drawer Kanan) */}
      {isGuestSliderOpen && (
        <div
          className="erp-drawer-overlay"
          style={{ zIndex: 10600 }}
          onClick={() => setIsGuestSliderOpen(false)}
        >
          <div
            className="erp-drawer erp-drawer-half"
            style={{
              zIndex: 10601,
              width: '50vw',
              minWidth: '50vw',
              maxWidth: '50vw',
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header Drawer */}
            <div
              className="erp-drawer-header"
              style={{
                padding: '12px 18px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={16} color="var(--brand)" />
                <div>
                  <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                    Database Tamu Terdaftar
                  </h4>
                  <p style={{ margin: 0, fontSize: 10.5, color: 'var(--text-sub)' }}>
                    Pilih profil tamu untuk memuat data ke formulir check-in
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className={`erp-btn ${isMergeMode ? 'erp-btn-primary' : ''}`}
                  style={{
                    height: 24,
                    fontSize: 11,
                    padding: '0 8px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    background: isMergeMode ? '#d97706' : undefined,
                    borderColor: isMergeMode ? '#b45309' : undefined,
                    color: isMergeMode ? '#fff' : undefined
                  }}
                  onClick={() => {
                    setIsMergeMode(prev => !prev);
                    setSelectedMergeGuestIds([]);
                  }}
                  title="Mode penggabungan data tamu yang redudan / duplikat"
                >
                  <GitMerge size={12} /> {isMergeMode ? 'Batal Merge' : 'Merge Tamu'}
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  style={{ height: 24, fontSize: 11, padding: '0 8px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  onClick={() => {
                    setNewGuestSalutation(guestSalutation || 'Bpk.');
                    setNewGuestFirstName(guestFirstName || '');
                    setNewGuestLastName(guestLastName || '');
                    setNewGuestPhone(guestPhone && guestPhone !== '-' ? guestPhone : '');
                    setNewGuestEmail(guestEmail && guestEmail !== '-' ? guestEmail : '');
                    setNewGuestIdType(guestIdType || 'KTP');
                    setNewGuestIdNumber(guestIdNumber && guestIdNumber !== '-' ? guestIdNumber : '');
                    setNewGuestNotes(remarks?.guest || '');
                    setIsAddGuestModalOpen(true);
                  }}
                  title="Tambah Profil Tamu Baru (+)"
                >
                  <Plus size={12} /> Tambah Tamu
                </button>
                <button
                  type="button"
                  className="erp-btn-icon"
                  onClick={() => {
                    setIsGuestSliderOpen(false);
                    setIsMergeMode(false);
                    setSelectedMergeGuestIds([]);
                  }}
                  title="Tutup Database Tamu"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div
              style={{
                padding: '10px 18px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface-hover)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 9, top: 8, color: 'var(--text-sub)' }} />
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Cari nama depan, nama belakang, telepon, KTP, email..."
                  value={guestSearchKeyword}
                  onChange={e => setGuestSearchKeyword(e.target.value)}
                  style={{ paddingLeft: 30, paddingRight: guestSearchKeyword ? 26 : 8, height: 30, fontSize: 11.5 }}
                  autoFocus
                />
                {guestSearchKeyword && (
                  <button
                    type="button"
                    onClick={() => setGuestSearchKeyword('')}
                    style={{ position: 'absolute', right: 7, top: 7, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-sub)', padding: 0 }}
                    title="Hapus kata kunci pencarian"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* VIP Filters */}
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: 10.5, color: 'var(--text-sub)', fontWeight: 600 }}>Filter:</span>
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'VVIP', label: 'VVIP' },
                  { id: 'VIP1', label: 'VIP 1' },
                  { id: 'VIP2', label: 'VIP 2' },
                  { id: 'REGULAR', label: 'Regular' }
                ].map(f => (
                  <button
                    key={f.id}
                    type="button"
                    className={`erp-btn ${guestVipFilter === f.id ? 'erp-btn-primary' : ''}`}
                    style={{ height: 21, fontSize: 10, padding: '0 6px' }}
                    onClick={() => setGuestVipFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Guest List Body */}
            <div
              className="erp-drawer-body"
              style={{
                padding: '12px 18px',
                overflowY: 'auto',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              {loadingGuestDb ? (
                <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-sub)', fontSize: 12 }}>
                  <RefreshCw size={18} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                  <span>Memuat database tamu hotel...</span>
                </div>
              ) : filteredGuestsFromDb.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-sub)', fontSize: 12 }}>
                  <User size={24} style={{ margin: '0 auto 6px', opacity: 0.5 }} />
                  <p style={{ margin: 0, fontWeight: 600 }}>Tamu tidak ditemukan</p>
                  <p style={{ margin: '3px 0 10px', fontSize: 11 }}>Tidak ada data yang cocok dengan &quot;{guestSearchKeyword}&quot;</p>
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    style={{ height: 26, fontSize: 11, padding: '0 10px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    onClick={() => {
                      const parts = guestSearchKeyword.trim().split(/\s+/);
                      if (parts.length > 1) {
                        setNewGuestFirstName(parts.slice(0, -1).join(' '));
                        setNewGuestLastName(parts[parts.length - 1]);
                      } else if (parts.length === 1) {
                        setNewGuestFirstName(parts[0]);
                        setNewGuestLastName(guestLastName || '');
                      }
                      setIsAddGuestModalOpen(true);
                    }}
                  >
                    <Plus size={12} /> Buat Tamu Baru
                  </button>
                </div>
              ) : (
                <>
                  {isMergeMode && (
                    <div
                      style={{
                        padding: '7px 10px',
                        background: 'rgba(245, 158, 11, 0.12)',
                        border: '1px solid #f59e0b',
                        borderRadius: 4,
                        fontSize: 11,
                        color: '#b45309',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexShrink: 0
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <GitMerge size={14} />
                        <span>Centang 2 atau lebih data tamu duplikat untuk digabungkan menjadi 1 profil utama.</span>
                      </div>
                      <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{selectedMergeGuestIds.length} dipilih</span>
                    </div>
                  )}
                  {paginatedGuests.map(g => {
                    const initials = ((g.first_name?.[0] || '') + (g.last_name?.[0] || g.first_name?.[1] || '')).toUpperCase() || 'G';
                    const vipGradient =
                      g.vip_tier === 'VVIP'
                        ? 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)'
                        : g.vip_tier?.startsWith('VIP')
                        ? 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)'
                        : 'linear-gradient(135deg, var(--brand, #2563eb) 0%, #1d4ed8 100%)';
                    const isMergeSelected = selectedMergeGuestIds.includes(g.id);

                    return (
                      <div
                        key={g.id}
                        className="erp-card"
                        onClick={isMergeMode ? () => {
                          setSelectedMergeGuestIds(prev => prev.includes(g.id) ? prev.filter(id => id !== g.id) : [...prev, g.id]);
                        } : undefined}
                        style={{
                          padding: '10px 14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                          border: isMergeMode
                            ? (isMergeSelected ? '1.5px solid #d97706' : '1px solid var(--border)')
                            : (selectedGuestId === g.id ? '1.5px solid var(--brand)' : '1px solid var(--border)'),
                          background: isMergeMode
                            ? (isMergeSelected ? 'rgba(245, 158, 11, 0.08)' : 'var(--surface)')
                            : (selectedGuestId === g.id ? 'rgba(37, 99, 235, 0.04)' : 'var(--surface)'),
                          cursor: isMergeMode ? 'pointer' : 'default',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                            {/* Checkbox jika mode Merge aktif */}
                            {isMergeMode && (
                              <input
                                type="checkbox"
                                checked={isMergeSelected}
                                onChange={(e) => {
                                  e.stopPropagation();
                                  setSelectedMergeGuestIds(prev => prev.includes(g.id) ? prev.filter(id => id !== g.id) : [...prev, g.id]);
                                }}
                                style={{ width: 16, height: 16, accentColor: '#d97706', cursor: 'pointer', flexShrink: 0 }}
                              />
                            )}

                            {/* Avatar Tamu: Foto jika ada, atau Initials Badge */}
                            <div
                              style={{
                                width: 42,
                                height: 42,
                                minWidth: 42,
                                minHeight: 42,
                                borderRadius: '50%',
                                overflow: 'hidden',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: g.avatar_url ? 'var(--surface-hover)' : vipGradient,
                                color: '#ffffff',
                                fontWeight: 800,
                                fontSize: 13,
                                border: '1.5px solid var(--border)',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                                flexShrink: 0
                              }}
                            >
                              {g.avatar_url ? (
                                <img
                                  src={g.avatar_url}
                                  alt={g.full_name}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = 'none';
                                  }}
                                />
                              ) : (
                                <span>{initials}</span>
                              )}
                            </div>

                            {/* Detail Informasi Tamu */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                                  {g.salutation ? `${g.salutation} ` : ''}{g.first_name} {g.last_name}
                                </span>

                                {/* Checklist / Quick VIP Toggle */}
                                <label
                                  onClick={(e) => e.stopPropagation()}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    cursor: 'pointer',
                                    padding: '1.5px 7px',
                                    borderRadius: 12,
                                    background: (g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR')) ? 'rgba(245, 158, 11, 0.15)' : 'var(--surface-hover)',
                                    border: (g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR')) ? '1px solid #f59e0b' : '1px solid var(--border)',
                                    fontSize: 10,
                                    fontWeight: 700,
                                    color: (g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR')) ? '#d97706' : 'var(--text-sub)'
                                  }}
                                  title="Klik checklist untuk menandai sebagai Tamu Spesial / VIP"
                                >
                                  <input
                                    type="checkbox"
                                    checked={Boolean(g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR'))}
                                    onChange={(e) => handleToggleGuestVipInDrawer(g, e as any)}
                                    style={{ width: 12, height: 12, accentColor: '#f59e0b', cursor: 'pointer' }}
                                  />
                                  <Crown size={11} color={(g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR')) ? '#d97706' : 'var(--text-sub)'} fill={(g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR')) ? '#d97706' : 'none'} />
                                  <span>{(g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR')) ? (g.vip_tier && g.vip_tier !== 'REGULAR' ? g.vip_tier : 'VIP') : 'VIP'}</span>
                                </label>

                                {Boolean(g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR')) && (
                                  <div
                                    className="golden-crown-badge-nowording"
                                    title={`Tamu Spesial / VIP: ${g.vip_tier && g.vip_tier !== 'REGULAR' ? g.vip_tier : 'VIP'}`}
                                    style={{ cursor: 'default' }}
                                  >
                                    <div className="gold-shine-sweep" />
                                    <Crown size={11} className="golden-crown-icon" fill="currentColor" />
                                    <Sparkles size={8} className="golden-sparkle-icon" />
                                  </div>
                                )}
                              </div>
                              <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--text-sub)', marginTop: 2, flexWrap: 'wrap' }}>
                                <span>📞 {g.phone || '-'}</span>
                                <span>✉️ {g.email || '-'}</span>
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons: Mode Merge vs Mode Normal */}
                          {isMergeMode ? (
                            <button
                              type="button"
                              className={`erp-btn ${isMergeSelected ? 'erp-btn-primary' : ''}`}
                              style={{
                                height: 26,
                                fontSize: 11,
                                padding: '0 8px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                background: isMergeSelected ? '#d97706' : undefined,
                                borderColor: isMergeSelected ? '#b45309' : undefined,
                                color: isMergeSelected ? '#fff' : undefined
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedMergeGuestIds(prev => prev.includes(g.id) ? prev.filter(id => id !== g.id) : [...prev, g.id]);
                              }}
                            >
                              <CheckSquare size={12} /> {isMergeSelected ? 'Terpilih' : 'Pilih Merge'}
                            </button>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                              <button
                                type="button"
                                className="erp-btn erp-btn-primary"
                                style={{ height: 26, fontSize: 11, padding: '0 9px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                onClick={() => handleSelectGuestFromDb(g)}
                                title="Pilih tamu ini untuk formulir check-in"
                              >
                                <Check size={12} /> Pilih
                              </button>
                              <button
                                type="button"
                                className="erp-btn"
                                style={{ height: 26, fontSize: 11, padding: '0 7px', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                onClick={(e) => handleOpenEditGuest(g, e)}
                                title="Edit profil tamu di database"
                              >
                                <Pencil size={11} /> Edit
                              </button>
                              <button
                                type="button"
                                className="erp-btn"
                                style={{ height: 26, fontSize: 11, padding: '0 7px', display: 'inline-flex', alignItems: 'center', gap: 3, color: '#ef4444' }}
                                onClick={(e) => handlePromptDeleteGuest(g, e)}
                                title="Hapus profil tamu dari database"
                              >
                                <Trash2 size={11} /> Hapus
                              </button>
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, color: 'var(--text-sub)', borderTop: '1px dashed var(--border)', paddingTop: 5 }}>
                          <span>ID: <strong>{g.identity_type || 'KTP'}</strong> ({g.identity_number || '-'})</span>
                          <span>Total Menginap: <strong>{g.lifetime_nights || 0} malam</strong></span>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>

            {/* Sticky Merge Action Bar when in Merge Mode */}
            {isMergeMode && (
              <div
                style={{
                  padding: '8px 18px',
                  background: 'rgba(245, 158, 11, 0.12)',
                  borderTop: '1px solid #f59e0b',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexShrink: 0
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 700, color: '#b45309' }}>
                  <CheckSquare size={15} />
                  <span>{selectedMergeGuestIds.length} data tamu dipilih</span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ height: 26, fontSize: 11, padding: '0 8px' }}
                    onClick={() => {
                      setIsMergeMode(false);
                      setSelectedMergeGuestIds([]);
                    }}
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    disabled={selectedMergeGuestIds.length < 2}
                    style={{
                      height: 26,
                      fontSize: 11,
                      padding: '0 10px',
                      background: selectedMergeGuestIds.length >= 2 ? '#d97706' : undefined,
                      borderColor: selectedMergeGuestIds.length >= 2 ? '#b45309' : undefined,
                      color: selectedMergeGuestIds.length >= 2 ? '#fff' : undefined,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      cursor: selectedMergeGuestIds.length >= 2 ? 'pointer' : 'not-allowed'
                    }}
                    onClick={handleOpenMergeConfirm}
                    title={selectedMergeGuestIds.length < 2 ? 'Pilih minimal 2 data tamu untuk digabungkan' : 'Gabungkan data tamu yang dipilih'}
                  >
                    <GitMerge size={12} /> Gabungkan ({selectedMergeGuestIds.length})
                  </button>
                </div>
              </div>
            )}

            {/* Footer Drawer with Pagination Nav Bar */}
            <div
              className="erp-drawer-footer"
              style={{
                padding: '10px 18px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface)',
                gap: 12,
                flexWrap: 'wrap'
              }}
            >
              {/* Left: Total Records & Range & Page Size Selector */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: 'var(--text-sub)' }}>
                <span>
                  Total: <strong>{filteredGuestsFromDb.length}</strong> tamu
                </span>
                {filteredGuestsFromDb.length > 0 && (
                  <span style={{ fontSize: 10.5, opacity: 0.8 }}>
                    ({Math.min(filteredGuestsFromDb.length, (guestPage - 1) * guestPageSize + 1)} - {Math.min(filteredGuestsFromDb.length, guestPage * guestPageSize)})
                  </span>
                )}
                <span style={{ opacity: 0.4 }}>|</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span>Tampil:</span>
                  <select
                    className="erp-select"
                    value={guestPageSize}
                    onChange={(e) => {
                      setGuestPageSize(Number(e.target.value));
                      setGuestPage(1);
                    }}
                    style={{ height: 24, fontSize: 11, padding: '0 4px', width: 56 }}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>

              {/* Center: Pagination Nav Bar Controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <button
                  type="button"
                  className="erp-btn"
                  disabled={guestPage <= 1}
                  onClick={() => setGuestPage(1)}
                  style={{ height: 25, padding: '0 6px', fontSize: 11 }}
                  title="Halaman Pertama"
                >
                  <ChevronsLeft size={13} />
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  disabled={guestPage <= 1}
                  onClick={() => setGuestPage(p => Math.max(1, p - 1))}
                  style={{ height: 25, padding: '0 6px', fontSize: 11 }}
                  title="Halaman Sebelumnya"
                >
                  <ChevronLeft size={13} />
                </button>

                <span style={{ fontSize: 11, fontWeight: 600, padding: '0 8px', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                  Hal {guestPage} / {totalGuestPages}
                </span>

                <button
                  type="button"
                  className="erp-btn"
                  disabled={guestPage >= totalGuestPages}
                  onClick={() => setGuestPage(p => Math.min(totalGuestPages, p + 1))}
                  style={{ height: 25, padding: '0 6px', fontSize: 11 }}
                  title="Halaman Selanjutnya"
                >
                  <ChevronRight size={13} />
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  disabled={guestPage >= totalGuestPages}
                  onClick={() => setGuestPage(totalGuestPages)}
                  style={{ height: 25, padding: '0 6px', fontSize: 11 }}
                  title="Halaman Terakhir"
                >
                  <ChevronsRight size={13} />
                </button>
              </div>

              {/* Right: Close Button */}
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsGuestSliderOpen(false)}
                style={{ height: 26, fontSize: 11, padding: '0 12px' }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 23. Slider Kanan Tambah Profil Tamu Baru */}
      {isAddGuestModalOpen && (
        <div
          className="erp-drawer-overlay"
          style={{ zIndex: 10700 }}
          onClick={() => setIsAddGuestModalOpen(false)}
        >
          <div
            className="erp-drawer"
            style={{
              zIndex: 10701,
              width: '460px',
              minWidth: '400px',
              maxWidth: '92vw',
              height: '100%',
              background: 'var(--surface)',
              borderRadius: 0,
              borderTopLeftRadius: 0,
              borderBottomLeftRadius: 0,
              borderTopRightRadius: 0,
              borderBottomRightRadius: 0,
              overflow: 'hidden',
              boxShadow: '-10px 0 30px rgba(0, 0, 0, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              animation: 'erp-drawer-in 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header Drawer */}
            <div
              className="erp-drawer-header"
              style={{
                padding: '14px 20px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface)',
                flexShrink: 0
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div style={{ width: 32, height: 32, borderRadius: 0, background: 'rgba(37, 99, 235, 0.1)', color: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UserPlus size={18} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                    Tambah Profil Tamu Baru
                  </h4>
                  <p style={{ margin: 0, fontSize: 10.5, color: 'var(--text-sub)' }}>
                    Simpan ke master database &amp; kaitkan ID ke reservasi
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="erp-drawer-close"
                onClick={() => setIsAddGuestModalOpen(false)}
                title="Tutup Slider"
              >
                <X size={16} />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSaveNewGuest} style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
              <div className="erp-drawer-body" style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12, flex: 1, overflowY: 'auto' }}>
                {/* Row 1: Salutation, First Name, Last Name */}
                <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr', gap: 8 }}>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Salutation</label>
                    <select
                      className="erp-select"
                      value={newGuestSalutation}
                      onChange={e => setNewGuestSalutation(e.target.value)}
                      style={{ height: 28, fontSize: 11.5 }}
                    >
                      <option value="Bpk.">Bpk.</option>
                      <option value="Ibu">Ibu</option>
                      <option value="Sdr.">Sdr.</option>
                      <option value="Sdri.">Sdri.</option>
                      <option value="Mr.">Mr.</option>
                      <option value="Mrs.">Mrs.</option>
                      <option value="Ms.">Ms.</option>
                      <option value="Dr.">Dr.</option>
                      <option value="Prof.">Prof.</option>
                    </select>
                  </div>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Nama Depan *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Nama Depan..."
                      value={newGuestFirstName}
                      onChange={e => setNewGuestFirstName(e.target.value)}
                      required
                      style={{ height: 28, fontSize: 11.5 }}
                      autoFocus
                    />
                  </div>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Nama Belakang *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Nama Belakang..."
                      value={newGuestLastName}
                      onChange={e => setNewGuestLastName(e.target.value)}
                      required
                      style={{ height: 28, fontSize: 11.5 }}
                    />
                  </div>
                </div>

                {/* Row 2: Telepon & Email */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Telepon / WhatsApp</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="0812xxxxxxx"
                      value={newGuestPhone}
                      onChange={e => setNewGuestPhone(e.target.value)}
                      style={{ height: 28, fontSize: 11.5 }}
                    />
                  </div>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Email</label>
                    <input
                      type="email"
                      className="erp-input"
                      placeholder="tamu@email.com"
                      value={newGuestEmail}
                      onChange={e => setNewGuestEmail(e.target.value)}
                      style={{ height: 28, fontSize: 11.5 }}
                    />
                  </div>
                </div>

                {/* Row 3: Tipe ID, Nomor Identitas & VIP Tier */}
                <div style={{ display: 'grid', gridTemplateColumns: '85px 1.2fr 95px', gap: 8 }}>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Tipe ID</label>
                    <select
                      className="erp-select"
                      value={newGuestIdType}
                      onChange={e => setNewGuestIdType(e.target.value)}
                      style={{ height: 28, fontSize: 11.5 }}
                    >
                      <option value="KTP">KTP</option>
                      <option value="PASSPORT">Passport</option>
                      <option value="SIM">SIM</option>
                    </select>
                  </div>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Nomor Identitas</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="317xxxxxxxxxxxxx"
                      value={newGuestIdNumber}
                      onChange={e => setNewGuestIdNumber(e.target.value)}
                      style={{ height: 28, fontSize: 11.5 }}
                    />
                  </div>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>VIP Tier</label>
                    <select
                      className="erp-select"
                      value={newGuestVipTier}
                      onChange={e => {
                        const val = e.target.value;
                        setNewGuestVipTier(val);
                        setNewGuestIsVip(val !== 'REGULAR');
                      }}
                      style={{ height: 28, fontSize: 11.5 }}
                    >
                      <option value="REGULAR">Regular</option>
                      <option value="VIP1">VIP 1</option>
                      <option value="VIP2">VIP 2</option>
                      <option value="VVIP">VVIP</option>
                    </select>
                  </div>
                </div>

                {/* Marking Checklist: Tamu Spesial / VIP */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 12px',
                    background: newGuestIsVip ? 'rgba(245, 158, 11, 0.12)' : 'var(--surface)',
                    border: newGuestIsVip ? '1px solid #f59e0b' : '1px solid var(--border)',
                    borderRadius: 0,
                    transition: 'all 0.2s ease'
                  }}
                >
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', margin: 0, userSelect: 'none' }}>
                    <input
                      type="checkbox"
                      checked={newGuestIsVip}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setNewGuestIsVip(checked);
                        if (checked && newGuestVipTier === 'REGULAR') {
                          setNewGuestVipTier('VIP1');
                        } else if (!checked) {
                          setNewGuestVipTier('REGULAR');
                        }
                      }}
                      style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#f59e0b' }}
                    />
                    <span style={{ fontSize: 12, fontWeight: 700, color: newGuestIsVip ? '#d97706' : 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Crown size={14} color="#d97706" fill={newGuestIsVip ? '#d97706' : 'none'} /> Marking Checklist: Tamu Spesial / VIP
                    </span>
                  </label>
                  <span style={{ fontSize: 11, color: 'var(--text-sub)', marginLeft: 'auto' }}>
                    {newGuestIsVip ? 'Ditandai sebagai Tamu VIP di database' : 'Tamu umum / reguler'}
                  </span>
                </div>

                {/* Row 4: Catatan / Preferensi Tamu */}
                <div className="erp-field" style={{ gap: 2 }}>
                  <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Catatan / Preferensi Tamu</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    placeholder="Contoh: Kamar non-smoking, bantal ekstra, alergi bulu angsa..."
                    value={newGuestNotes}
                    onChange={e => setNewGuestNotes(e.target.value)}
                    style={{ resize: 'none', padding: '6px 8px', fontSize: 11.5 }}
                  />
                </div>
              </div>

              {/* Footer Drawer */}
              <div
                className="erp-drawer-footer"
                style={{
                  padding: '12px 20px',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'var(--surface)',
                  flexShrink: 0
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => {
                    setSelectedGuestId(null);
                    setGuestSalutation(newGuestSalutation || 'Bpk.');
                    setGuestFirstName('');
                    setGuestLastName('');
                    setGuestPhone('');
                    setIsAddGuestModalOpen(false);
                    notify('Beralih ke mode input Tamu Baru langsung di formulir');
                  }}
                  style={{ height: 28, fontSize: 11 }}
                >
                  Mode Input Manual Form
                </button>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={() => setIsAddGuestModalOpen(false)}
                    style={{ height: 28, fontSize: 11, padding: '0 12px' }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="erp-btn erp-btn-primary"
                    disabled={savingNewGuest}
                    style={{ height: 28, fontSize: 11, padding: '0 14px', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    {savingNewGuest ? <RefreshCw size={12} className="animate-spin" /> : <Save size={12} />}
                    Simpan &amp; Tautkan ke Reservasi
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 24. Slider Kanan Edit Profil Tamu */}
      {isEditGuestModalOpen && (
        <div
          className="erp-drawer-overlay"
          style={{ zIndex: 10700 }}
          onClick={() => setIsEditGuestModalOpen(false)}
        >
          <div
            className="erp-drawer"
            style={{
              zIndex: 10701,
              width: '460px',
              minWidth: '400px',
              maxWidth: '92vw',
              height: '100%',
              background: 'var(--surface)',
              borderRadius: 0,
              borderTopLeftRadius: 0,
              borderBottomLeftRadius: 0,
              borderTopRightRadius: 0,
              borderBottomRightRadius: 0,
              overflow: 'hidden',
              boxShadow: '-10px 0 30px rgba(0, 0, 0, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              animation: 'erp-drawer-in 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header Drawer */}
            <div
              className="erp-drawer-header"
              style={{
                padding: '14px 20px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface)',
                flexShrink: 0
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div style={{ width: 32, height: 32, borderRadius: 0, background: 'rgba(37, 99, 235, 0.1)', color: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Pencil size={16} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                    Edit Profil Tamu
                  </h4>
                  <p style={{ margin: 0, fontSize: 10.5, color: 'var(--text-sub)' }}>
                    Perbarui profil tamu terdaftar di database hotel
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="erp-drawer-close"
                onClick={() => setIsEditGuestModalOpen(false)}
                title="Tutup Slider"
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-sub)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 4,
                  borderRadius: 0
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSaveEditGuest} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12, flex: 1, overflowY: 'auto' }}>
                {/* Row 1: Salutation, First Name, Last Name */}
                <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr', gap: 8 }}>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Salutation</label>
                    <select
                      className="erp-select"
                      value={editGuestSalutation}
                      onChange={e => setEditGuestSalutation(e.target.value)}
                      style={{ height: 28, fontSize: 11.5, borderRadius: 0 }}
                    >
                      <option value="Bpk.">Bpk.</option>
                      <option value="Ibu">Ibu</option>
                      <option value="Sdr.">Sdr.</option>
                      <option value="Sdri.">Sdri.</option>
                      <option value="Mr.">Mr.</option>
                      <option value="Mrs.">Mrs.</option>
                      <option value="Ms.">Ms.</option>
                      <option value="Dr.">Dr.</option>
                      <option value="Prof.">Prof.</option>
                    </select>
                  </div>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Nama Depan *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Nama Depan..."
                      value={editGuestFirstName}
                      onChange={e => setEditGuestFirstName(e.target.value)}
                      required
                      style={{ height: 28, fontSize: 11.5, borderRadius: 0 }}
                      autoFocus
                    />
                  </div>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Nama Belakang *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Nama Belakang..."
                      value={editGuestLastName}
                      onChange={e => setEditGuestLastName(e.target.value)}
                      required
                      style={{ height: 28, fontSize: 11.5, borderRadius: 0 }}
                    />
                  </div>
                </div>

                {/* Row 2: Telepon & Email */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Telepon / WhatsApp</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="0812xxxxxxx"
                      value={editGuestPhone}
                      onChange={e => setEditGuestPhone(e.target.value)}
                      style={{ height: 28, fontSize: 11.5, borderRadius: 0 }}
                    />
                  </div>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Email</label>
                    <input
                      type="email"
                      className="erp-input"
                      placeholder="tamu@email.com"
                      value={editGuestEmail}
                      onChange={e => setEditGuestEmail(e.target.value)}
                      style={{ height: 28, fontSize: 11.5, borderRadius: 0 }}
                    />
                  </div>
                </div>

                {/* Row 3: Tipe ID, Nomor Identitas & VIP Tier */}
                <div style={{ display: 'grid', gridTemplateColumns: '85px 1.2fr 95px', gap: 8 }}>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Tipe ID</label>
                    <select
                      className="erp-select"
                      value={editGuestIdType}
                      onChange={e => setEditGuestIdType(e.target.value)}
                      style={{ height: 28, fontSize: 11.5, borderRadius: 0 }}
                    >
                      <option value="KTP">KTP</option>
                      <option value="PASSPORT">Passport</option>
                      <option value="SIM">SIM</option>
                    </select>
                  </div>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Nomor Identitas</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="317xxxxxxxxxxxxx"
                      value={editGuestIdNumber}
                      onChange={e => setEditGuestIdNumber(e.target.value)}
                      style={{ height: 28, fontSize: 11.5, borderRadius: 0 }}
                    />
                  </div>
                  <div className="erp-field" style={{ gap: 2 }}>
                    <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>VIP Tier</label>
                    <select
                      className="erp-select"
                      value={editGuestVipTier}
                      onChange={e => {
                        const val = e.target.value;
                        setEditGuestVipTier(val);
                        setEditGuestIsVip(val !== 'REGULAR');
                      }}
                      style={{ height: 28, fontSize: 11.5, borderRadius: 0 }}
                    >
                      <option value="REGULAR">Regular</option>
                      <option value="VIP1">VIP 1</option>
                      <option value="VIP2">VIP 2</option>
                      <option value="VVIP">VVIP</option>
                    </select>
                  </div>
                </div>

                {/* Marking Checklist: Tamu Spesial / VIP */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 12px',
                    background: editGuestIsVip ? 'rgba(245, 158, 11, 0.12)' : 'var(--surface)',
                    border: editGuestIsVip ? '1px solid #f59e0b' : '1px solid var(--border)',
                    borderRadius: 0,
                    transition: 'all 0.2s ease'
                  }}
                >
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', margin: 0, userSelect: 'none' }}>
                    <input
                      type="checkbox"
                      checked={editGuestIsVip}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setEditGuestIsVip(checked);
                        if (checked && editGuestVipTier === 'REGULAR') {
                          setEditGuestVipTier('VIP1');
                        } else if (!checked) {
                          setEditGuestVipTier('REGULAR');
                        }
                      }}
                      style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#f59e0b' }}
                    />
                    <span style={{ fontSize: 12, fontWeight: 700, color: editGuestIsVip ? '#d97706' : 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Crown size={14} color="#d97706" fill={editGuestIsVip ? '#d97706' : 'none'} /> Marking Checklist: Tamu Spesial / VIP
                    </span>
                  </label>
                  <span style={{ fontSize: 11, color: 'var(--text-sub)', marginLeft: 'auto' }}>
                    {editGuestIsVip ? 'Ditandai sebagai Tamu VIP di database & timeline' : 'Tamu umum / reguler'}
                  </span>
                </div>

                {/* Row 4: Catatan / Preferensi Tamu */}
                <div className="erp-field" style={{ gap: 2 }}>
                  <label className="erp-label" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>Catatan / Preferensi Tamu</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Contoh: Kamar non-smoking, bantal ekstra, alergi bulu angsa..."
                    value={editGuestNotes}
                    onChange={e => setEditGuestNotes(e.target.value)}
                    style={{ resize: 'none', padding: '6px 8px', fontSize: 11.5, borderRadius: 0 }}
                  />
                </div>
              </div>

              {/* Footer Drawer */}
              <div
                className="erp-drawer-footer"
                style={{
                  padding: '12px 20px',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  background: 'var(--surface)',
                  flexShrink: 0,
                  gap: 8
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsEditGuestModalOpen(false)}
                  style={{ height: 28, fontSize: 11, padding: '0 12px', borderRadius: 0 }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={savingEditGuest}
                  style={{ height: 28, fontSize: 11, padding: '0 14px', display: 'inline-flex', alignItems: 'center', gap: 5, borderRadius: 0 }}
                >
                  {savingEditGuest ? <RefreshCw size={12} className="animate-spin" /> : <Save size={12} />}
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 25. Dialog Konfirmasi Hapus Tamu */}
      {guestToDelete && (
        <div
          className="erp-modal-overlay"
          style={{ zIndex: 10750 }}
          onClick={() => setGuestToDelete(null)}
        >
          <div
            className="erp-modal"
            style={{ width: '400px', maxWidth: '92vw', background: 'var(--surface)', borderRadius: 8, overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)' }}
            onClick={e => e.stopPropagation()}
          >
            <div
              className="erp-modal-header"
              style={{
                padding: '12px 16px',
                borderTop: '1px solid var(--border)',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Trash2 size={16} color="#ef4444" />
                <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: '#ef4444' }}>
                  Hapus Profil Tamu
                </h4>
              </div>
              <button
                type="button"
                className="erp-btn-icon"
                onClick={() => setGuestToDelete(null)}
                title="Batal"
              >
                <X size={15} />
              </button>
            </div>

            <div style={{ padding: '16px 18px', fontSize: 12, color: 'var(--text-main)', lineHeight: 1.5 }}>
              <p style={{ margin: 0 }}>
                Apakah Anda yakin ingin menghapus data tamu{' '}
                <strong>{guestToDelete.full_name || `${guestToDelete.first_name || ''} ${guestToDelete.last_name || ''}`.trim()}</strong>{' '}
                dari database hotel?
              </p>
              <p style={{ margin: '8px 0 0', fontSize: 11, color: 'var(--text-sub)' }}>
                Tindakan ini tidak dapat dibatalkan. Riwayat reservasi lama tetap tersimpan.
              </p>
            </div>

            <div
              className="erp-modal-footer"
              style={{
                padding: '10px 16px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 8,
                background: 'var(--surface-hover)'
              }}
            >
              <button
                type="button"
                className="erp-btn"
                onClick={() => setGuestToDelete(null)}
                style={{ height: 28, fontSize: 11, padding: '0 12px' }}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn"
                disabled={deletingGuest}
                onClick={handleConfirmDeleteGuest}
                style={{
                  height: 28,
                  fontSize: 11,
                  padding: '0 14px',
                  background: '#ef4444',
                  color: '#ffffff',
                  border: '1px solid #dc2626',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}
              >
                {deletingGuest ? <RefreshCw size={12} className="animate-spin" /> : <Trash2 size={12} />}
                Ya, Hapus Tamu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 26. Dialog Verifikasi Status Tamu: Baru vs Pernah Menginap */}
      {isGuestStatusPromptOpen && (
        <div
          className="erp-modal-overlay"
          style={{ zIndex: 10760 }}
          onClick={() => setIsGuestStatusPromptOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              width: '460px',
              maxWidth: '92vw',
              background: 'var(--surface)',
              borderRadius: 8,
              overflow: 'hidden',
              boxShadow: '0 20px 30px rgba(0, 0, 0, 0.35)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div
              className="erp-modal-header"
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(37, 99, 235, 0.1)', color: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <HelpCircle size={18} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                    Verifikasi Status Tamu
                  </h4>
                  <p style={{ margin: 0, fontSize: 11, color: 'var(--text-sub)' }}>
                    Nama: <strong>{[guestSalutation, guestFirstName, guestLastName].filter(Boolean).join(' ') || '(Belum diketik)'}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="erp-btn-icon"
                onClick={() => setIsGuestStatusPromptOpen(false)}
                title="Tutup"
              >
                <X size={15} />
              </button>
            </div>

            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                Pilih status tamu untuk melanjutkan proses reservasi:
              </p>

              {/* Option 1: Tamu Baru */}
              <div
                onClick={() => {
                  setNewGuestSalutation(guestSalutation || 'Bpk.');
                  setNewGuestFirstName(guestFirstName || '');
                  setNewGuestLastName(guestLastName || '');
                  setNewGuestPhone(guestPhone && guestPhone !== '-' ? guestPhone : '');
                  setNewGuestEmail(guestEmail && guestEmail !== '-' ? guestEmail : '');
                  setNewGuestIdType(guestIdType || 'KTP');
                  setNewGuestIdNumber(guestIdNumber && guestIdNumber !== '-' ? guestIdNumber : '');
                  setNewGuestNotes(remarks?.guest || '');
                  setIsGuestStatusPromptOpen(false);
                  setIsAddGuestModalOpen(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: '12px 14px',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  background: 'var(--surface)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'var(--brand)';
                  (e.currentTarget as HTMLElement).style.background = 'rgba(37, 99, 235, 0.04)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
                  (e.currentTarget as HTMLElement).style.background = 'var(--surface)';
                }}
              >
                <div style={{ width: 36, height: 36, borderRadius: 6, background: 'rgba(37, 99, 235, 0.12)', color: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                  <UserPlus size={18} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}>
                      Tamu Baru (Belum Pernah Menginap)
                    </span>
                    <span className="chip chip-info" style={{ fontSize: 9.5, padding: '1px 6px' }}>Baru</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 11, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                    Buka slider formulir pendaftaran tamu baru di sebelah kanan. Data nama yang sudah diketik akan langsung disalin ke formulir.
                  </p>
                </div>
              </div>

              {/* Option 2: Pernah Menginap / Tamu Existing */}
              <div
                onClick={() => {
                  const query = [guestFirstName, guestLastName].filter(Boolean).join(' ').trim();
                  setGuestSearchKeyword(query);
                  if (guestDatabaseList.length === 0) {
                    loadGuestDatabase();
                  }
                  setIsGuestStatusPromptOpen(false);
                  setIsGuestSliderOpen(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: '12px 14px',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  background: 'var(--surface)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = '#10b981';
                  (e.currentTarget as HTMLElement).style.background = 'rgba(16, 185, 129, 0.04)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
                  (e.currentTarget as HTMLElement).style.background = 'var(--surface)';
                }}
              >
                <div style={{ width: 36, height: 36, borderRadius: 6, background: 'rgba(16, 185, 129, 0.12)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                  <Search size={18} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}>
                      Pernah Menginap (Tamu Terdaftar / Database)
                    </span>
                    <span className="chip chip-success" style={{ fontSize: 9.5, padding: '1px 6px' }}>Database</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 11, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                    Cari data tamu di database berdasarkan nama yang diketik, nomor KTP, telepon, atau riwayat menginap terdahulu.
                  </p>
                </div>
              </div>
            </div>

            <div
              className="erp-modal-footer"
              style={{
                padding: '10px 18px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'flex-end',
                background: 'var(--surface-hover)'
              }}
            >
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsGuestStatusPromptOpen(false)}
                style={{ height: 28, fontSize: 11, padding: '0 14px' }}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 27. Modal Konfirmasi & Pemilihan Tamu Utama untuk Merge */}
      {isMergeConfirmOpen && (
        <div
          className="erp-modal-overlay"
          style={{ zIndex: 10760 }}
          onClick={() => !isMergingGuests && setIsMergeConfirmOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              width: '520px',
              maxWidth: '94vw',
              background: 'var(--surface)',
              borderRadius: 8,
              overflow: 'hidden',
              boxShadow: '0 20px 30px rgba(0, 0, 0, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div
              className="erp-modal-header"
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface)',
                flexShrink: 0
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(245, 158, 11, 0.15)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <GitMerge size={17} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                    Gabungkan Data Tamu Duplikat (Merge)
                  </h4>
                  <p style={{ margin: 0, fontSize: 11, color: 'var(--text-sub)' }}>
                    {selectedMergeGuestIds.length} data tamu akan digabungkan menjadi 1 data profil utama
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="erp-btn-icon"
                onClick={() => !isMergingGuests && setIsMergeConfirmOpen(false)}
                title="Tutup"
              >
                <X size={15} />
              </button>
            </div>

            <div style={{ padding: '14px 18px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  padding: '8px 12px',
                  background: 'rgba(245, 158, 11, 0.08)',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  borderRadius: 6,
                  fontSize: 11,
                  color: 'var(--text-main)',
                  lineHeight: 1.45
                }}
              >
                <strong>Petunjuk Penggabungan:</strong> Pilih 1 profil di bawah sebagai <strong>Data Utama (Primary)</strong>. Seluruh riwayat reservasi, total malam menginap, revenue, dan informasi kontak dari profil duplikat akan dialihkan ke profil utama, dan profil duplikat akan dibersihkan.
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>
                  Pilih Profil Utama yang Dipertahankan:
                </label>
                {selectedMergeGuestIds.map(gid => {
                  const guest = guestDatabaseList.find(g => g.id === gid);
                  if (!guest) return null;
                  const isPrimary = primaryMergeGuestId === gid;

                  return (
                    <div
                      key={gid}
                      onClick={() => setPrimaryMergeGuestId(gid)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 6,
                        border: isPrimary ? '1.5px solid var(--brand)' : '1px solid var(--border)',
                        background: isPrimary ? 'rgba(37, 99, 235, 0.05)' : 'var(--surface)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <input
                        type="radio"
                        name="primaryGuestRadio"
                        checked={isPrimary}
                        onChange={() => setPrimaryMergeGuestId(gid)}
                        style={{ width: 16, height: 16, accentColor: 'var(--brand)', cursor: 'pointer' }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}>
                            {guest.salutation ? `${guest.salutation} ` : ''}{guest.first_name} {guest.last_name}
                          </span>
                          {isPrimary ? (
                            <span className="chip chip-success" style={{ fontSize: 9.5, padding: '0 6px' }}>
                              ⭐ Profil Utama
                            </span>
                          ) : (
                            <span className="chip chip-warning" style={{ fontSize: 9.5, padding: '0 6px' }}>
                              Duplikat (Akan Dihapus)
                            </span>
                          )}
                          {guest.vip_tier && guest.vip_tier !== 'REGULAR' && (
                            <span className="chip chip-info" style={{ fontSize: 9.5, padding: '0 5px' }}>
                              👑 {guest.vip_tier}
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: 10, fontSize: 10.5, color: 'var(--text-sub)', marginTop: 2, flexWrap: 'wrap' }}>
                          <span>📞 {guest.phone || '-'}</span>
                          <span>✉️ {guest.email || '-'}</span>
                          <span>ID: {guest.identity_type || 'KTP'} ({guest.identity_number || '-'})</span>
                          <span>Menginap: {guest.lifetime_nights || 0} malam</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className="erp-modal-footer"
              style={{
                padding: '12px 18px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface-hover)',
                flexShrink: 0
              }}
            >
              <button
                type="button"
                className="erp-btn"
                disabled={isMergingGuests}
                onClick={() => setIsMergeConfirmOpen(false)}
                style={{ height: 28, fontSize: 11, padding: '0 12px' }}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                disabled={isMergingGuests || !primaryMergeGuestId}
                onClick={handleExecuteMergeGuests}
                style={{ height: 28, fontSize: 11, padding: '0 14px', display: 'inline-flex', alignItems: 'center', gap: 5, background: '#d97706', borderColor: '#b45309' }}
              >
                {isMergingGuests ? <RefreshCw size={12} className="animate-spin" /> : <GitMerge size={12} />}
                Konfirmasi &amp; Gabungkan Data
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

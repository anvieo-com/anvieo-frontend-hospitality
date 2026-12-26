'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Calendar, DoorOpen, BedDouble, Globe, Search, RotateCcw, Check, X, ChevronRight,
  ChevronLeft, ArrowLeft, ArrowRight, User, CreditCard, DollarSign, Percent,
  ShieldCheck, AlertCircle, CheckCircle2, Briefcase, Clock, Sparkles,
  Plus, Minus, Phone, Mail, FileText, ScanLine, Save, Printer, KeyRound, Users,
  ShieldAlert, Shield, Layers, Hash, AlertTriangle, Eye, MessageSquare,
  Lock, Unlock, Edit3, Camera, ChevronDown, History, Bell, ArrowLeftRight,
  BookmarkPlus, Info, CheckSquare, RefreshCw, Calculator, Copy, CheckCheck,
  MessageCircle, CalendarClock, PlusCircle, Shuffle, Send, Trash2
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { defaultBusinessSource, getStaffName } from '@/lib/hotelStaff';
import { useStayOccupancy } from '@/lib/useStayOccupancy';
import { useHotelToday } from '@/lib/hotelBusinessDate';
import { paymentMethodOf, uniqueByName } from '@/lib/hotelPayment';
import { DEFAULT_TAX_RATES, priceStay, taxRatesFromConfig } from '@/lib/stayRules';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import ReservationPrintPreview, { ReservationPrintData } from './ReservationPrintPreview';
import RoomSharingTab, { SharedGuest } from './RoomSharingTab';
import OtherInformationTab, { OtherInformationData } from './OtherInformationTab';
import RateInformationTab, { DailyRateItem } from './RateInformationTab';
import ExtraChargesTab, { ExtraChargeItem, ExtraChargeType, ExtraChargePackage } from './ExtraChargesTab';
import PaymentDetailsTab, { PaymentItem, PaymentType, DepositType, CityLedgerAccount, Currency } from './PaymentDetailsTab';
import FolioSummaryTab, { FolioEntry } from './FolioSummaryTab';

// Helper date functions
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
  return Math.max(1, Math.round(ms / 86400000));
};

const fmtMoney = (val: number | undefined | null): string => {
  return new Intl.NumberFormat('id-ID').format(Math.round(Number(val || 0)));
};

export interface ReservationWizardProps {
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
  front_desk_status: string;
  housekeeping_status: string;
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
  open_cash_drawer?: boolean;
  icon_name?: string;
}

export interface FollowUpItem {
  id: string;
  type: string;
  note: string;
  event: string;
  user: string;
  showToAll: boolean;
  status: 'PENDING' | 'DONE' | 'VOID';
  time: string;
  date?: string;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  details: string;
}

export interface FollowUpDeletionLogItem {
  id: string;
  targetName: string;
  deletedBy: string;
  reason: string;
  deletedAt: string;
}

const DEFAULT_FOLLOW_UP_TYPES = [
  'Wake-Up Call',
  'Payment Reminder (Cash Only)',
  'Airport Shuttle Drop-off',
  'VIP Welcome Amenities',
  'Document / Passport Verification',
  'Room Service Order'
];

const DEFAULT_FOLLOW_UP_EVENTS = [
  'Check In',
  'Check Out',
  'Amount Paid',
  'Edit Reservation',
  'Change Room'
];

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

const COMMISSION_PLAN_OPTIONS = [
  { value: '% of all Nights', label: '% of all Nights (Persentase seluruh malam)' },
  { value: '% of First Night', label: '% of First Night (Persentase malam pertama)' },
  { value: 'Fixed Amount Per Night', label: 'Fixed Amount Per Night (Nominal tetap per malam)' },
  { value: 'Fixed Amount Per Stay', label: 'Fixed Amount Per Stay (Nominal tetap per menginap)' }
];

export const DEFAULT_REMARK_TEMPLATES: Record<string, { id: string; label: string; text: string }[]> = {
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

// Tetap satu objek agar hook tidak menganggap datanya berubah di setiap render
const NO_RESERVATIONS: any[] = [];

export default function ReservationWizard({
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
  timelineReservations: onScreenReservations = NO_RESERVATIONS,
  timelineRooms = []
}: ReservationWizardProps) {
  // Permission gate — standar Anvieo ERP
  const { canCreate, canUpdate, canDelete, canPrint, canVoid } = usePerm('/hotel/stay-view');
  // Wizard & Drawer state
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [isDrawerOpen, setIsDrawerOpen] = useState(!!initialDrawerOpen || !!initialReservation);
  const effectiveDrawerOpen = isDrawerOpen || Boolean(initialDrawerOpen || initialReservation);
  const [loadingMasters, setLoadingMasters] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Active Tab inside Main Drawer
  const [activeTab, setActiveTab] = useState<'general' | 'sharing' | 'other' | 'rates' | 'extra' | 'payment' | 'folio'>('general');

  // Master Data state
  const [rateTypes, setRateTypes] = useState<RateTypeItem[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomTypeItem[]>([]);
  const [allRooms, setAllRooms] = useState<RoomItem[]>([]);
  const [businessSources, setBusinessSources] = useState<BusinessSourceItem[]>([]);
  const [marketPlaces, setMarketPlaces] = useState<string[]>(DEFAULT_MARKET_PLACES);
  const [settlementTypes, setSettlementTypes] = useState<SettlementTypeItem[]>([]);
  const [taxRates, setTaxRates] = useState(DEFAULT_TAX_RATES);
  const [extraChargeTypes, setExtraChargeTypes] = useState<ExtraChargeType[]>([]);
  const [extraPackages, setExtraPackages] = useState<ExtraChargePackage[]>([]);
  const [cityLedgerAccounts, setCityLedgerAccounts] = useState<CityLedgerAccount[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([{ code: 'IDR', name: 'Rupiah', rate: 1 }]);
  const [guestDatabaseList, setGuestDatabaseList] = useState<any[]>([]);
  const [amenityList, setAmenityList] = useState<string[]>([]);

  // Toast / Notification state
  const [toast, setToast] = useState<{ msg: string; ok: boolean; title?: string } | null>(null);
  const notify = useCallback((msg: string, isSuccess: boolean | string = true, title?: string) => {
    const ok = isSuccess === true || isSuccess === 'success';
    setToast({ msg, ok, title });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Permission guard — mengembalikan true bila aksi diizinkan
  const guardPerm = useCallback((allowed: boolean | undefined, action: string): boolean => {
    if (allowed) return true;
    notify(
      `Anda tidak memiliki hak akses untuk ${action}. Hubungi administrator untuk memperoleh izin.`,
      false,
      'Akses Ditolak'
    );
    return false;
  }, [notify]);

  // Dates state
  const todayStr = useHotelToday();
  const tomorrowStr = addDaysToYmd(todayStr, 1);

  // Step 1: Select Reservation Info State
  // Sesuai gambar: Arrival Date bisa dipilih bebas (default hari ini / initialCheckInDate)
  const [checkInDate, setCheckInDate] = useState<string>(initialCheckInDate || todayStr);
  const [checkOutDate, setCheckOutDate] = useState<string>(initialCheckOutDate || tomorrowStr);
  const { reservations: timelineReservations, conflictOf } = useStayOccupancy(isOpen, checkInDate, checkOutDate, onScreenReservations);

  const [nights, setNights] = useState<number>(() => diffDaysYmd(initialCheckInDate || todayStr, initialCheckOutDate || tomorrowStr));
  const [rateTypeId, setRateTypeId] = useState<string>('');
  const [rateTypeDuration, setRateTypeDuration] = useState<number>(1);
  const [adults, setAdults] = useState<number>(1);
  const [children, setChildren] = useState<number>(0);
  const [infants, setInfants] = useState<number>(0);

  // Sesuai gambar: Release Before (checkbox + days) & Release Amount (%)
  const [isReleaseBeforeActive, setIsReleaseBeforeActive] = useState<boolean>(false);
  const [releaseBeforeDays, setReleaseBeforeDays] = useState<number>(0);
  const [releaseAmountPercent, setReleaseAmountPercent] = useState<number>(0);

  // Tax Exempt state
  const [taxExemptLuxury, setTaxExemptLuxury] = useState<boolean>(false);
  const [taxExemptVat, setTaxExemptVat] = useState<boolean>(false);
  const [taxExemptService, setTaxExemptService] = useState<boolean>(false);

  // Inclusive / Exclusive Tax & Comp Rate state
  const [rateMode, setRateMode] = useState<'inclusive' | 'exclusive'>('inclusive');
  const [isCompRate, setIsCompRate] = useState<boolean>(false);
  const [nightlyRate, setNightlyRate] = useState<number>(initialNightlyRate || 0);
  const [savedNonCompRate, setSavedNonCompRate] = useState<number>(initialNightlyRate || 0);

  // Step 2: Select Room State
  const [selectedRoom, setSelectedRoom] = useState<RoomItem | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [stayRoomTypeFilter, setStayRoomTypeFilter] = useState<string>('all');
  const [roomSearchQuery, setRoomSearchQuery] = useState<string>('');
  const [roomAmenityFilter, setRoomAmenityFilter] = useState<string>('all');

  // Step 3: Select Business Source State
  const [selectedMarketPlace, setSelectedMarketPlace] = useState<string>('Direct Walk-In');
  const [selectedBusinessSourceId, setSelectedBusinessSourceId] = useState<string>('');
  const [commissionPlan, setCommissionPlan] = useState<string>('% of all Nights');
  const [commissionValue, setCommissionValue] = useState<number>(0);
  const [selectedSubSource, setSelectedSubSource] = useState<string>('');
  const [applySourceRate, setApplySourceRate] = useState<boolean>(false);
  const [voucherNo, setVoucherNo] = useState<string>('');

  // Main Drawer Form: Guest Details
  const [guestSalutation, setGuestSalutation] = useState<string>('Bpk.');
  const [guestFirstName, setGuestFirstName] = useState<string>('');
  const [guestLastName, setGuestLastName] = useState<string>('');
  const [guestPhone, setGuestPhone] = useState<string>('');
  const [guestEmail, setGuestEmail] = useState<string>('');
  const [guestIdType, setGuestIdType] = useState<string>('KTP');
  const [guestIdNumber, setGuestIdNumber] = useState<string>('');
  const [guestAddress, setGuestAddress] = useState<string>('');
  const [guestCity, setGuestCity] = useState<string>('');
  const [guestCountry, setGuestCountry] = useState<string>('Indonesia');
  const [guestBirthDate, setGuestBirthDate] = useState<string>('');

  // Settlement & Billing
  const [selectedSettlementTypeId, setSelectedSettlementTypeId] = useState<string>('');
  const [cityLedgerAccount, setCityLedgerAccount] = useState<string>('');

  // Remarks per category
  const [remarks, setRemarks] = useState<Record<string, string>>({
    res: '',
    in: '',
    out: '',
    cancel: '',
    hk: '',
    guest: ''
  });
  const [activeRemarkTab, setActiveRemarkTab] = useState<'res' | 'in' | 'out' | 'cancel' | 'hk' | 'guest'>('res');

  // Sub-tabs persistent data
  const [sharedGuests, setSharedGuests] = useState<SharedGuest[]>([]);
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

  const [extraChargeItems, setExtraChargeItems] = useState<ExtraChargeItem[]>([]);
  const [paymentItems, setPaymentItems] = useState<PaymentItem[]>([]);

  // Generated document info
  const [docReservationNo, setDocReservationNo] = useState<string>('');
  const [docCancellationNo, setDocCancellationNo] = useState<string>('');
  const [docVoucherNo, setDocVoucherNo] = useState<string>('');

  // Voucher preview / print modal
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState<boolean>(false);

  // Success summary modal
  const [successResult, setSuccessResult] = useState<any>(null);

  // 1. Guest Messages State
  const [guestMessages, setGuestMessages] = useState<Array<{
    id: string;
    sender: string;
    text: string;
    time: string;
    unread: boolean;
  }>>([]);
  const [showGuestMessageModal, setShowGuestMessageModal] = useState(false);
  const [newMessageText, setNewMessageText] = useState('');

  // 2. Follow-Up & Wake-Up Calls State
  const [followUpList, setFollowUpList] = useState<FollowUpItem[]>([]);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [showAddFollowUpModal, setShowAddFollowUpModal] = useState(false);
  const [followUpModalTab, setFollowUpModalTab] = useState<'list' | 'logs'>('list');
  const [followUpDeletionLogs, setFollowUpDeletionLogs] = useState<FollowUpDeletionLogItem[]>([]);
  const [newFollowUp, setNewFollowUp] = useState({
    type: 'Wake-Up Call',
    note: '',
    event: 'Check In',
    user: getStaffName(),
    showToAll: true,
    date: todayStr,
    time: '04:00'
  });
  const [deletionFollowUpTarget, setDeletionFollowUpTarget] = useState<FollowUpItem | null>(null);
  const [deletionUserName, setDeletionUserName] = useState(getStaffName());
  const [deletionReason, setDeletionReason] = useState('');

  // Wake-Up Call Modal State
  const [showWakeUpCallModal, setShowWakeUpCallModal] = useState(false);
  const [wakeUpTitle, setWakeUpTitle] = useState('Morning Call');
  const [wakeUpDateTime, setWakeUpDateTime] = useState(`${todayStr}T06:00`);
  const [wakeUpRoom, setWakeUpRoom] = useState(initialRoomNumber || '101');

  // Detection for Hari H Wake-Up Call / Reminder
  const todayWakeUpAlert = useMemo(() => {
    const pendings = followUpList.filter(f => f.status === 'PENDING');
    if (pendings.length === 0) return null;
    const onToday = pendings.find(f => f.date === todayStr);
    if (onToday) return onToday;
    const wakeUp = pendings.find(f => {
      const isWake = f.type === 'Wake-Up Call' || /bangun|wake.?up|subuh|diingatkan|reminder|04:00|jam 4/i.test(`${f.note} ${f.time}`);
      return isWake && (!f.date || f.date === todayStr);
    });
    if (wakeUp) return wakeUp;
    const fallbackToday = pendings.find(f => !f.date || /hari ini|today/i.test(f.time || ''));
    return fallbackToday || pendings[0];
  }, [followUpList, todayStr]);

  const hasHariHWakeUp = Boolean(todayWakeUpAlert);

  // 3. Group Booking State
  const [isGroupBooking, setIsGroupBooking] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupData, setGroupData] = useState({
    groupCode: '',
    groupName: '',
    totalRooms: 1,
    masterFolio: '',
    contactPerson: ''
  });

  // 4. Dropdown Menu States
  const [showPrintMenu, setShowPrintMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [printPreviewData, setPrintPreviewData] = useState<ReservationPrintData | null>(null);

  // 5. Change Stay Modal State
  const [showChangeStayModal, setShowChangeStayModal] = useState(false);
  const [newChangeStayDeparture, setNewChangeStayDeparture] = useState(checkOutDate);
  const [newChangeStayDays, setNewChangeStayDays] = useState(nights);

  // 6. Change Room (Room Move) Modal State
  const [showChangeRoomModal, setShowChangeRoomModal] = useState(false);
  const [overrideRateChangeRoom, setOverrideRateChangeRoom] = useState(true);
  const [targetChangeRoomId, setTargetChangeRoomId] = useState('');

  // 7. Add Settlement (Deposit) Modal State
  const [showAddSettlementModal, setShowAddSettlementModal] = useState(false);
  const [quickSettlementAmount, setQuickSettlementAmount] = useState<number>(500000);
  const [quickSettlementType, setQuickSettlementType] = useState('Cash');
  const [quickSettlementRef, setQuickSettlementRef] = useState('');

  // 8. Add Extra Charge Modal State
  const [showAddExtraChargeModal, setShowAddExtraChargeModal] = useState(false);
  const [extraChargeItem, setExtraChargeItem] = useState('Extra Bed');
  const [extraChargePrice, setExtraChargePrice] = useState<number>(250000);
  const [extraChargeQty, setExtraChargeQty] = useState<number>(1);

  // 9. Audit Trail History State
  const [showAuditTrailModal, setShowAuditTrailModal] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([
    {
      id: 'log-1',
      timestamp: `${todayStr} 10:00:00`,
      user: getStaffName(),
      action: 'INIT_RESERVATION',
      details: 'Formulir reservasi dibuka'
    }
  ]);

  const addAuditLog = (action: string, details: string) => {
    const now = new Date();
    const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    setAuditLogs(prev => [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        timestamp: ts,
        user: getStaffName(),
        action,
        details
      },
      ...prev
    ]);
  };

  // 10. Foreign Currency Modal State
  const [showForeignCurrencyModal, setShowForeignCurrencyModal] = useState(false);

  // 11. Email Voucher Modal State
  const [showEmailVoucherModal, setShowEmailVoucherModal] = useState(false);
  const [emailTarget, setEmailTarget] = useState(guestEmail);
  const [emailSubject, setEmailSubject] = useState(`Konfirmasi Reservasi Hotel Anvieo - ${docReservationNo || 'DRAFT'}`);

  // 12. Void Reservation Modal State
  const [showVoidModal, setShowVoidModal] = useState(false);

  // Operation Handlers
  const handleChangeStay = () => {
    if (!guardPerm(canUpdate, 'mengubah periode stay')) return;
    if (!newChangeStayDeparture) {
      notify('Departure date tidak boleh kosong.', false);
      return;
    }
    const oldOut = checkOutDate;
    const oldNights = nights;
    setCheckOutDate(newChangeStayDeparture);
    setNights(newChangeStayDays);
    addAuditLog('CHANGE_STAY', `Ubah periode menginap dari ${checkInDate} s/d ${oldOut} (${oldNights} malam) menjadi ${checkInDate} s/d ${newChangeStayDeparture} (${newChangeStayDays} malam)`);
    setShowChangeStayModal(false);
    notify(`Periode menginap berhasil diubah menjadi ${newChangeStayDays} malam!`, true);
  };

  const handleChangeRoom = () => {
    if (!guardPerm(canUpdate, 'mengalokasikan kamar')) return;
    if (!targetChangeRoomId) {
      notify('Silakan pilih kamar pengganti terlebih dahulu.', false);
      return;
    }
    const newRoom = allRooms.find(r => r.id === targetChangeRoomId);
    if (!newRoom) return;

    const oldRoomNo = selectedRoom?.room_number || '-';
    setSelectedRoom(newRoom);
    setSelectedRoomId(newRoom.id);

    if (overrideRateChangeRoom && newRoom.base_rate) {
      setNightlyRate(Number(newRoom.base_rate));
      setSavedNonCompRate(Number(newRoom.base_rate));
    }

    addAuditLog('ROOM_MOVE', `Pindah Kamar dari ${oldRoomNo} ke ${newRoom.room_number} (${newRoom.room_type_name})${overrideRateChangeRoom ? ' [Tarif Di-override]' : ''}`);
    setShowChangeRoomModal(false);
    notify(`Kamar reservasi berhasil dipindahkan ke Kamar ${newRoom.room_number}!`, true);
  };

  const handleAddSettlement = () => {
    if (!guardPerm(canUpdate, 'menambah settlement')) return;
    if (quickSettlementAmount <= 0) {
      notify('Nominal deposit pembayaran harus lebih dari 0.', false);
      return;
    }
    const newPayment: PaymentItem = {
      id: `pay-${Date.now()}`,
      date: todayStr,
      folioNo: 'Deposit Folio',
      paymentTypeId: quickSettlementType.toLowerCase(),
      paymentTypeName: quickSettlementType,
      amount: quickSettlementAmount,
      currency: 'IDR',
      exchangeRate: 1,
      amountIDR: quickSettlementAmount,
      referenceNo: quickSettlementRef || `DEP-${Date.now().toString().slice(-5)}`,
      isDeposit: true,
      depositTypeName: 'Advance Deposit',
      isCityLedger: quickSettlementType === 'City Ledger',
      isRefund: false,
      isVoided: false,
      remark: `Quick Deposit (${quickSettlementType})`
    };
    setPaymentItems(prev => [...prev, newPayment]);
    addAuditLog('ADD_SETTLEMENT', `Deposit sebesar Rp ${quickSettlementAmount.toLocaleString('id-ID')} dicatat via ${quickSettlementType} (Ref: ${quickSettlementRef || '-'})`);
    setShowAddSettlementModal(false);
    setQuickSettlementRef('');
    notify(`Deposit sebesar Rp ${quickSettlementAmount.toLocaleString('id-ID')} berhasil ditambahkan!`, true);
  };

  const handleAddExtraCharge = () => {
    if (!guardPerm(canCreate, 'menambah extra charge')) return;
    if (extraChargePrice <= 0 || extraChargeQty <= 0) {
      notify('Harga dan jumlah layanan harus valid.', false);
      return;
    }
    const itemNet = extraChargePrice * extraChargeQty;
    const newCharge: ExtraChargeItem = {
      id: `ec-${Date.now()}`,
      voucherDate: todayStr,
      category: 'Service',
      chargeCode: extraChargeItem.toUpperCase().replace(/\s+/g, '_'),
      chargeName: extraChargeItem,
      folioNo: 'Folio-1',
      reoccurs: false,
      amount: extraChargePrice,
      discountType: 'flat',
      discountValue: 0,
      tax: 0,
      quantity: extraChargeQty,
      netAmount: itemNet,
      remark: 'Added from Reservation Wizard',
      isVoided: false,
      isAllowance: false
    };
    setExtraChargeItems(prev => [...prev, newCharge]);
    addAuditLog('ADD_EXTRA_CHARGE', `Layanan ekstra ditambahkan: ${extraChargeItem} x${extraChargeQty} (Rp ${itemNet.toLocaleString('id-ID')})`);
    setShowAddExtraChargeModal(false);
    notify(`Layanan ${extraChargeItem} berhasil ditambahkan!`, true);
  };

  const handleAddFollowUp = () => {
    if (!guardPerm(canCreate, 'menambah follow-up')) return;
    if (!newFollowUp.note.trim() && newFollowUp.type !== 'Wake-Up Call') {
      notify('Catatan follow-up wajib diisi.', false);
      return;
    }
    const item: FollowUpItem = {
      id: `fu-${Date.now()}`,
      type: newFollowUp.type,
      note: newFollowUp.note.trim() || 'Follow up operasional',
      event: newFollowUp.event,
      user: getStaffName(),
      showToAll: newFollowUp.showToAll,
      status: 'PENDING',
      time: newFollowUp.time || '08:00',
      date: newFollowUp.date || todayStr
    };
    setFollowUpList(prev => [...prev, item]);
    addAuditLog('ADD_FOLLOW_UP', `Follow Up dibuat: [${item.type}] untuk event [${item.event}] pada ${item.date} ${item.time}`);
    setShowAddFollowUpModal(false);
    setNewFollowUp({
      type: 'Wake-Up Call',
      note: '',
      event: 'Check In',
      user: getStaffName(),
      showToAll: true,
      date: todayStr,
      time: '04:00'
    });
    notify('Jadwal follow-up berhasil ditambahkan!', true);
  };

  const handleScheduleWakeUpCall = () => {
    if (!guardPerm(canCreate, 'menjadwalkan wake-up call')) return;
    const dtParts = wakeUpDateTime.split('T');
    const dStr = dtParts[0] || todayStr;
    const tStr = dtParts[1] || '06:00';
    const item: FollowUpItem = {
      id: `fu-${Date.now()}`,
      type: 'Wake-Up Call',
      note: wakeUpTitle || 'Bangunkan tamu',
      event: 'Check In',
      user: getStaffName(),
      showToAll: true,
      status: 'PENDING',
      time: tStr,
      date: dStr
    };
    setFollowUpList(prev => [...prev, item]);
    addAuditLog('ADD_WAKE_UP', `Wake-Up Call dijadwalkan pada ${dStr} jam ${tStr} untuk Kamar ${wakeUpRoom}`);
    setShowWakeUpCallModal(false);
    notify(`Wake-Up Call berhasil dijadwalkan pada ${dStr} ${tStr}!`, true);
  };

  const confirmDeleteFollowUp = () => {
    if (!guardPerm(canDelete, 'menghapus follow-up')) return;
    if (!deletionReason.trim()) {
      notify('Alasan penghapusan follow up wajib diisi.', false);
      return;
    }
    if (!deletionFollowUpTarget) return;

    const now = new Date();
    const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    setFollowUpDeletionLogs(prev => [
      {
        id: `del-${Date.now()}`,
        targetName: `${deletionFollowUpTarget.type} - ${deletionFollowUpTarget.note}`,
        deletedBy: deletionUserName || getStaffName(),
        reason: deletionReason.trim(),
        deletedAt: ts
      },
      ...prev
    ]);

    setFollowUpList(prev => prev.filter(f => f.id !== deletionFollowUpTarget.id));
    addAuditLog('DELETE_FOLLOW_UP', `Follow up dihapus oleh ${deletionUserName}: ${deletionFollowUpTarget.type} (${deletionReason.trim()})`);
    setDeletionFollowUpTarget(null);
    setDeletionReason('');
    notify('Jadwal follow up telah dihapus dan dicatat di log audit.', true);
  };

  const handleSendEmailVoucher = () => {
    if (!guardPerm(canPrint, 'mengirim / mencetak voucher')) return;
    if (!emailTarget.trim()) {
      notify('Alamat email penerima wajib diisi.', false);
      return;
    }
    if (!docReservationNo) {
      notify('Simpan reservasi terlebih dahulu; voucher membutuhkan nomor reservasi.', false, 'Belum Disimpan');
      return;
    }
    // Server belum memiliki pengiriman email, jadi isinya dibuka di aplikasi email staf
    const body = [
      `Nomor reservasi: ${docReservationNo}`,
      `Tamu: ${guestFirstName} ${guestLastName}`.trim(),
      `Kamar: ${selectedRoom?.room_number || '-'} (${selectedRoom?.room_type_name || '-'})`,
      `Menginap: ${checkInDate} s/d ${checkOutDate} (${nights} malam)`,
      `Total: Rp ${fmtMoney(calculations.grandTotal)}`,
      `Deposit: Rp ${fmtMoney(calculations.depositTotal)}`
    ].join('\n');
    window.location.href = `mailto:${encodeURIComponent(emailTarget.trim())}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(body)}`;
    setShowEmailVoucherModal(false);
    notify('Aplikasi email dibuka. Periksa isinya lalu tekan kirim di sana.', true, 'Email Disiapkan');
  };

  // Formulir ini hanya untuk reservasi baru: membatalkan berarti menutup draf yang belum tersimpan.
  // Reservasi yang sudah tersimpan dibatalkan dari Stay View.
  const handleVoidReservation = () => {
    setShowVoidModal(false);
    setIsDrawerOpen(false);
    onClose();
  };

  // Fetch all master data from backend
  const fetchAllMasterData = useCallback(async () => {
    setLoadingMasters(true);
    try {
      const [rtRes, rtypesRes, roomsRes, bsRes, settlementRes, guestsRes, amenitiesRes, taxRes, extraRes, packagesRes, ledgerRes, ratesRes] = await Promise.all([
        api.get('/hotel/rate-types').catch(() => []),
        api.get('/hotel/room-types').catch(() => []),
        api.get('/hotel/rooms').catch(() => []),
        api.get('/hotel/configuration/business-sources').catch(() => []),
        api.get('/hotel/configuration/settlement-types').catch(() => []),
        api.get('/hotel/guests').catch(() => []),
        api.get('/hotel/configuration/amenities').catch(() => []),
        api.get('/hotel/configuration/rental-tax').catch(() => null),
        api.get('/hotel/configuration/extra-charges').catch(() => null),
        api.get('/hotel/configuration/packages').catch(() => null),
        api.get('/hotel/configuration/city-ledger/accounts?page=1&limit=200&status=active').catch(() => null),
        api.get('/hotel/configuration/exchange-rates').catch(() => null)
      ]);

      setTaxRates(taxRatesFromConfig(taxRes?.active_config?.taxes_json));
      setExtraChargeTypes(
        (Array.isArray(extraRes?.data) ? extraRes.data : [])
          .filter((c: any) => c.is_active !== false)
          .map((c: any) => ({
            id: String(c.id),
            code: c.code || c.alias || c.name,
            name: c.name,
            category: c.category || 'Other Charges',
            defaultAmount: Number(c.rate ?? c.price ?? 0),
            taxPercent: Number(c.taxes_json?.[0]?.rate_percent ?? 0) || 0
          }))
      );
      setExtraPackages(
        (Array.isArray(packagesRes) ? packagesRes : [])
          .filter((p: any) => p.is_active !== false)
          .map((p: any) => ({
            id: String(p.id),
            name: p.name,
            chargeIds: (Array.isArray(p.items) ? p.items : [])
              .map((it: any) => it.charge_id || it.extra_charge_id || it.id)
              .filter(Boolean)
              .map(String)
          }))
      );
      setCityLedgerAccounts(
        (Array.isArray(ledgerRes?.data) ? ledgerRes.data : []).map((a: any) => ({
          id: String(a.id),
          name: a.account_name || a.name,
          creditLimit: Number(a.credit_limit ?? 0)
        }))
      );
      const kurs = (Array.isArray(ratesRes) ? ratesRes : [])
        .filter((c: any) => c.is_active !== false && Number(c.rate_to_base) > 0)
        .map((c: any) => ({ code: c.currency_code, name: c.currency_name || c.currency_code, rate: Number(c.rate_to_base) }));
      if (kurs.length > 0) setCurrencies(kurs);

      // Normalize Rate Types
      const rts: RateTypeItem[] = Array.isArray(rtRes) ? rtRes : [];
      setRateTypes(rts);
      if (rts[0]) {
        setRateTypeId(rts[0].id);
        setRateTypeDuration(rts[0].duration || 1);
      }

      // Normalize Room Types
      const rtypes: RoomTypeItem[] = Array.isArray(rtypesRes) ? rtypesRes : [];
      setRoomTypes(rtypes);

      // Normalize Rooms
      const rms: RoomItem[] = (timelineRooms && timelineRooms.length > 0)
        ? timelineRooms
        : (Array.isArray(roomsRes) ? roomsRes : []);
      setAllRooms(rms);

      // Normalize Business Sources
      const bsList: BusinessSourceItem[] = Array.isArray(bsRes) ? bsRes : [];
      setBusinessSources(bsList);

      // Market Place — unik dari business sources, fallback ke DEFAULT_MARKET_PLACES
      const mpFromSources = Array.from(
        new Set(bsList.map((b) => (b.market_place || '').trim()).filter(Boolean))
      );
      const mpList = mpFromSources.length > 0 ? mpFromSources : DEFAULT_MARKET_PLACES;
      setMarketPlaces(mpList);
      const firstSource = defaultBusinessSource(bsList);
      setSelectedBusinessSourceId(firstSource?.id || '');
      setSelectedMarketPlace(firstSource?.market_place?.trim() || mpList[0]);

      // Normalize Settlement Types
      const stList: SettlementTypeItem[] = uniqueByName(Array.isArray(settlementRes) ? settlementRes : []);
      setSettlementTypes(stList);
      if (stList[0]) setSelectedSettlementTypeId(stList[0].id);

      // Guests Database
      if (Array.isArray(guestsRes)) setGuestDatabaseList(guestsRes);

      // Amenities
      if (Array.isArray(amenitiesRes) && amenitiesRes.length > 0) {
        setAmenityList(amenitiesRes.map((a: any) => a.name || a.amenity_name));
      } else {
        setAmenityList([]);
      }

      // Pre-select Room if initialRoomNumber passed
      if (initialRoomNumber && rms.length > 0) {
        const found = rms.find(r => r.room_number === initialRoomNumber);
        if (found) {
          setSelectedRoom(found);
          setSelectedRoomId(found.id);
          if (found.base_rate && !initialNightlyRate) {
            setNightlyRate(Number(found.base_rate));
            setSavedNonCompRate(Number(found.base_rate));
          }
        }
      }
    } catch (e) {
      console.error('Error fetching master data for ReservationWizard:', e);
    } finally {
      setLoadingMasters(false);
    }
  }, [initialRoomNumber, initialNightlyRate, timelineRooms]);

  // Load masters on open
  const prevIsOpenRef = useRef(false);
  useEffect(() => {
    if (isOpen) {
      if (!prevIsOpenRef.current) {
        fetchAllMasterData();
        setSuccessResult(null);

        // Pre-fill initial reservation if provided (e.g. edit mode)
        if (initialReservation) {
          const res = initialReservation;
          setDocReservationNo(res.reservation_no || `RSV-${res.id?.slice(0, 8) || '001'}`);
          if (res.guest_name) {
            const parts = res.guest_name.trim().split(' ');
            if (parts.length > 1) {
              setGuestLastName(parts[parts.length - 1]);
              setGuestFirstName(parts.slice(0, -1).join(' '));
            } else {
              setGuestLastName(parts[0]);
              setGuestFirstName('');
            }
          }
          if (res.guest_phone) setGuestPhone(res.guest_phone);
          if (res.guest_email) setGuestEmail(res.guest_email);
          if (res.guest_id_number) setGuestIdNumber(res.guest_id_number);
          if (res.check_in_date) setCheckInDate(res.check_in_date);
          if (res.check_out_date) setCheckOutDate(res.check_out_date);
          if (res.check_in_date && res.check_out_date) {
            setNights(diffDaysYmd(res.check_in_date, res.check_out_date));
          }
          if (res.num_adults || res.adults) setAdults(res.num_adults || res.adults);
          if (res.num_children || res.children) setChildren(res.num_children || res.children);
          if (res.nightly_rate || res.rate_per_night) {
            const rate = Number(res.nightly_rate || res.rate_per_night);
            setNightlyRate(rate);
            setSavedNonCompRate(rate);
          }
          if (res.release_before_days !== undefined) {
            setIsReleaseBeforeActive(Number(res.release_before_days) > 0);
            setReleaseBeforeDays(Number(res.release_before_days));
          }
          if (res.release_amount_percent !== undefined) {
            setReleaseAmountPercent(Number(res.release_amount_percent));
          }
          if (res.special_requests) {
            setRemarks(prev => ({ ...prev, res: res.special_requests, guest: res.special_requests }));
          }
          if (res.hk_note || res.housekeeping_remarks) {
            setRemarks(prev => ({ ...prev, hk: res.hk_note || res.housekeeping_remarks }));
          }
          if (res.guest_messages && Array.isArray(res.guest_messages)) {
            setGuestMessages(res.guest_messages);
          }
          if (res.follow_ups && Array.isArray(res.follow_ups)) {
            setFollowUpList(res.follow_ups);
          }
          if (res.is_group_booking || res.group_code || res.group_name) {
            setIsGroupBooking(true);
            setGroupData(prev => ({
              ...prev,
              groupCode: res.group_code || prev.groupCode,
              groupName: res.group_name || prev.groupName,
              totalRooms: Number(res.total_rooms || res.group_rooms || 1),
              masterFolio: res.master_folio || prev.masterFolio,
              contactPerson: res.contact_person || prev.contactPerson
            }));
          }
          if (res.audit_logs && Array.isArray(res.audit_logs)) {
            setAuditLogs(res.audit_logs);
          }
          if (res.room_number || initialRoomNumber) {
            setWakeUpRoom(res.room_number || initialRoomNumber || '101');
          }
          if (res.check_out_date) {
            setNewChangeStayDeparture(res.check_out_date);
          }
          setIsDrawerOpen(true);
        } else {
          setWizardStep(1);
          setIsDrawerOpen(false);
          setDocReservationNo('');
        }
      }
      prevIsOpenRef.current = true;
    } else {
      prevIsOpenRef.current = false;
      setIsDrawerOpen(false);
    }
  }, [isOpen, initialReservation, fetchAllMasterData]);

  // Date Change Handlers
  const handleArrivalDateChange = (newArrival: string) => {
    setCheckInDate(newArrival);
    const newNights = diffDaysYmd(newArrival, checkOutDate);
    if (newNights <= 0) {
      const fixedDep = addDaysToYmd(newArrival, 1);
      setCheckOutDate(fixedDep);
      setNights(1);
    } else {
      setNights(newNights);
    }
  };

  const handleDepartureDateChange = (newDeparture: string) => {
    setCheckOutDate(newDeparture);
    const newNights = diffDaysYmd(checkInDate, newDeparture);
    if (newNights <= 0) {
      setNights(1);
      setCheckOutDate(addDaysToYmd(checkInDate, 1));
    } else {
      setNights(newNights);
    }
  };

  const handleNightsChange = (newNightsVal: number | string) => {
    const n = Math.max(1, typeof newNightsVal === 'number' ? newNightsVal : (parseInt(String(newNightsVal), 10) || 1));
    setNights(n);
    setCheckOutDate(addDaysToYmd(checkInDate, n));
  };

  const handleRateTypeChange = (rtId: string) => {
    setRateTypeId(rtId);
    const found = rateTypes.find(rt => rt.id === rtId);
    if (found && found.duration && found.duration > 1) {
      setRateTypeDuration(found.duration);
      handleNightsChange(found.duration);
    } else {
      setRateTypeDuration(1);
    }
  };

  const handleToggleCompRate = (active: boolean) => {
    if (!guardPerm(canUpdate, 'mengubah tipe tarif (comp rate)')) return;
    setIsCompRate(active);
    if (active) {
      if (nightlyRate > 0) setSavedNonCompRate(nightlyRate);
      setNightlyRate(0);
    } else {
      setNightlyRate(savedNonCompRate);
    }
  };

  // Filter available rooms in Step 2
  const availableRooms = useMemo(() => {
    return allRooms.filter(room => {
      // Hanya kamar yang kosong dan tidak diblokir sepanjang tanggal menginap
      if (conflictOf(room, checkInDate, checkOutDate, initialReservation?.id)) return false;
      // Room Type filter
      if (stayRoomTypeFilter !== 'all' && room.room_type_name !== stayRoomTypeFilter && room.room_type_id !== stayRoomTypeFilter) {
        return false;
      }
      // Query filter
      if (roomSearchQuery.trim()) {
        const q = roomSearchQuery.toLowerCase();
        const matchesNumber = room.room_number?.toLowerCase().includes(q);
        const matchesType = room.room_type_name?.toLowerCase().includes(q);
        if (!matchesNumber && !matchesType) return false;
      }
      // Amenity filter
      if (roomAmenityFilter !== 'all' && room.amenities) {
        if (!room.amenities.includes(roomAmenityFilter)) return false;
      }
      return true;
    });
  }, [allRooms, stayRoomTypeFilter, roomSearchQuery, roomAmenityFilter, checkInDate, checkOutDate, conflictOf, initialReservation?.id]);

  // Next Reservation check on selected room
  const nextReservationNotice = useMemo(() => {
    if (!selectedRoom || !timelineReservations || timelineReservations.length === 0) return null;
    const roomReservations = timelineReservations.filter(r =>
      (r.room_number === selectedRoom.room_number || r.room_id === selectedRoom.id) &&
      r.check_in_date >= checkOutDate
    );
    if (roomReservations.length > 0) {
      roomReservations.sort((a, b) => a.check_in_date.localeCompare(b.check_in_date));
      return roomReservations[0];
    }
    return null;
  }, [selectedRoom, timelineReservations, checkOutDate]);

  // Financial Calculations
  const calculations = useMemo(() => {
    const price = priceStay({
      rate: isCompRate ? 0 : nightlyRate,
      nights,
      rates: taxRates,
      inclusive: rateMode === 'inclusive',
      exempt: { service: taxExemptService, vat: taxExemptVat, luxury: taxExemptLuxury }
    });
    const subtotal = price.roomCharge;
    const serviceAmount = price.service;
    const vatAmount = price.vat;
    const luxuryAmount = price.luxury;
    const totalTaxes = serviceAmount + vatAmount + luxuryAmount;
    const roomGrandTotal = price.grandTotal;

    const extraTotal = extraChargeItems.filter(i => !i.isVoided).reduce((acc, cur) => acc + (Number(cur.netAmount) || 0), 0);
    const depositTotal = paymentItems.filter(p => !p.isVoided).reduce((acc, cur) => acc + (cur.isRefund ? -cur.amountIDR : cur.amountIDR), 0);
    const grandTotal = roomGrandTotal + extraTotal;
    const balanceDue = grandTotal - depositTotal;

    return {
      subtotal,
      serviceAmount,
      vatAmount,
      luxuryAmount,
      totalTaxes,
      roomGrandTotal,
      extraTotal,
      depositTotal,
      grandTotal,
      balanceDue
    };
  }, [nightlyRate, nights, isCompRate, taxRates, rateMode, taxExemptService, taxExemptVat, taxExemptLuxury, extraChargeItems, paymentItems]);

  // Susun payload Registration Card dari state wizard (untuk pratinjau cetak)
  const buildPrintData = useCallback((): ReservationPrintData => ({
    reservationNo: docReservationNo || 'RSV-DRAFT',
    voucherNo: voucherNo || undefined,
    guestName: `${guestFirstName.trim()} ${guestLastName.trim()}`.trim() || 'Tamu',
    guestPhone: guestPhone || undefined,
    roomNumber: selectedRoom?.room_number || initialRoomNumber || '-',
    roomTypeName: selectedRoom?.room_type_name || undefined,
    checkInDate,
    checkOutDate,
    nights,
    adults,
    children,
    bookingSource:
      businessSources.find((b) => b.id === selectedBusinessSourceId)?.name || undefined,
    status: initialReservation ? initialReservation.status : 'confirmed',
    nightlyRate,
    grandTotal: calculations.grandTotal,
    depositAmount: calculations.depositTotal,
    specialRequests: remarks.res || remarks.guest || undefined,
    arrivalTime: '14:00',
    departureTime: '12:00',
  }), [
    docReservationNo, voucherNo, guestFirstName, guestLastName, guestPhone,
    selectedRoom, initialRoomNumber, checkInDate, checkOutDate, nights,
    adults, children, businessSources, selectedBusinessSourceId, initialReservation,
    nightlyRate, calculations.grandTotal, calculations.depositTotal, remarks,
  ]);

  // Rate Information Breakdown Callback
  const handleBreakdownChange = useCallback((breakdown: DailyRateItem[]) => {
    setOtherInfo(prev => ({
      ...prev,
      rate_breakdown: breakdown
    } as any));
  }, []);

  // Save Reservation Submission
  const handleSaveReservation = async () => {
    if (!guardPerm(canCreate, 'menyimpan reservasi')) return;
    if (!guestFirstName.trim() && !guestLastName.trim()) {
      notify('Nama tamu (Depan / Belakang) wajib diisi sebelum menyimpan reservasi.', false, 'Data Belum Lengkap');
      return;
    }
    if (!selectedRoom && !selectedRoomId) {
      notify('Silakan pilih kamar untuk reservasi terlebih dahulu.', false, 'Kamar Belum Dipilih');
      return;
    }

    if (nightlyRate <= 0 && !isCompRate) {
      notify('Tarif masih Rp 0. Isi tarif, atau centang Comp. Rate bila kamarnya gratis.', false, 'Tarif Belum Diisi');
      return;
    }
    if (paymentItems.some(p => !p.isVoided && (p.isRefund || p.paymentTypeId === 'XFER'))) {
      notify('Refund dan transfer antar folio belum bisa disimpan bersama reservasi baru.', false, 'Belum Didukung');
      return;
    }
    if (extraChargeItems.some(i => !i.isVoided && i.isAllowance)) {
      notify('Allowance baru bisa dicatat setelah tamu Check-In.', false, 'Belum Didukung');
      return;
    }

    const fullName = `${guestFirstName.trim()} ${guestLastName.trim()}`.trim();
    const deposits = paymentItems.filter(p => !p.isVoided);
    const depositMethod = (p: PaymentItem) => (p.isCityLedger ? 'city_ledger' : paymentMethodOf(p.paymentTypeName));
    // Deposit pertama ikut reservasi; cara bayar lainnya dicatat sebagai transaksi tersendiri
    const [firstDeposit, ...otherDeposits] = deposits;
    setSubmitting(true);

    try {
      const payload: any = {
        guest_name: fullName,
        guest_phone: guestPhone || '-',
        guest_email: guestEmail || undefined,
        guest_id_number: guestIdNumber || undefined,
        check_in_date: checkInDate,
        check_out_date: checkOutDate,
        room_type_id: selectedRoom?.room_type_id || roomTypes.find(t => t.name === selectedRoom?.room_type_name)?.id,
        room_id: selectedRoom?.id || selectedRoomId || null,
        num_adults: adults,
        num_children: children,
        meal_plan: rateTypeId.includes('bb') ? 'CP' : rateTypeId.includes('ap') ? 'AP' : 'EP',
        booking_source: businessSources.find(s => s.id === selectedBusinessSourceId)?.name || selectedMarketPlace,
        nightly_rate: isCompRate ? 0 : nightlyRate,
        rate_mode: rateMode,
        tax_exempt: { service: taxExemptService, vat: taxExemptVat, luxury: taxExemptLuxury },
        deposit_amount: firstDeposit?.amountIDR || 0,
        deposit_method: firstDeposit ? depositMethod(firstDeposit) : 'cash',
        extra_charge_items: extraChargeItems.filter(i => !i.isVoided).map(i => ({
          description: `${i.chargeName} x${i.quantity}`,
          category: 'other',
          amount: i.netAmount
        })),
        special_requests: remarks.res || remarks.guest || undefined,
        shared_guests: sharedGuests,
        other_information: {
          ...otherInfo,
          release_before_days: isReleaseBeforeActive ? releaseBeforeDays : 0,
          release_amount_percent: releaseAmountPercent,
          voucher_no: docVoucherNo || voucherNo,
          settlement_type_id: selectedSettlementTypeId,
          city_ledger_account: cityLedgerAccount,
          tax_exempt: {
            luxury: taxExemptLuxury,
            vat: taxExemptVat,
            service: taxExemptService
          },
          rate_offer: {
            rate: isCompRate ? 0 : nightlyRate,
            mode: rateMode,
            tax_exempt: { service: taxExemptService, vat: taxExemptVat, luxury: taxExemptLuxury },
            room_discount: 0,
            flat_discount: 0
          },
          ...(isGroupBooking && {
            is_group_booking: true,
            group_booking_no: groupData.groupCode || undefined,
            group_name: groupData.groupName || undefined,
            group_total_rooms: groupData.totalRooms,
            group_master_folio: groupData.masterFolio || undefined,
            group_contact: groupData.contactPerson || undefined
          }),
          is_comp_rate: isCompRate,
          market_place: selectedMarketPlace,
          remarks: remarks
        }
      };

      const res: any = await api.post('/hotel/reservations', payload);
      const generatedNo: string = res.reservation_no;
      setDocReservationNo(generatedNo);

      // Reservasinya sudah tersimpan; yang gagal di bawah ini disebutkan satu per satu
      const failed: string[] = [];
      if (otherDeposits.length > 0) {
        try {
          const folios: any[] = await api.get(`/hotel/folios?reservation_id=${res.id}`);
          for (const p of otherDeposits) {
            await api.post(`/hotel/folios/${folios[0].id}/transactions`, {
              transaction_type: 'payment',
              category: `payment_${depositMethod(p)}`,
              description: `Deposit ${p.paymentTypeName}`,
              amount: p.amountIDR,
              reference_no: p.referenceNo || undefined
            });
          }
        } catch (e) {
          failed.push(`deposit tambahan (${apiErrorMessage(e, 'ditolak server')})`);
        }
      }
      const notes = [
        ...followUpList.map(f => ({ type: f.type, text: `${f.note} - ${f.date || todayStr} ${f.time}`, date: f.date, event: f.event })),
        ...guestMessages.map(m => ({ type: 'Guest Message', text: m.text, date: undefined as string | undefined, event: 'Check In' }))
      ];
      for (const n of notes) {
        try {
          await api.post('/hotel/follow-ups', {
            reservation_id: res.id,
            guest_name: fullName,
            room_number: selectedRoom?.room_number || '-',
            type_name: n.type,
            instruction: n.text,
            priority: 'NORMAL',
            trigger_events: [n.event === 'Check Out' ? 'CHECK_OUT' : 'CHECK_IN'],
            due_date: n.date || checkInDate,
            target_shift: 'MORNING',
            is_blocking: false
          });
        } catch (e) {
          failed.push(`${n.type} (${apiErrorMessage(e, 'ditolak server')})`);
        }
      }

      setSuccessResult({
        warning: failed.length > 0 ? `Belum tercatat: ${failed.join(', ')}. Lengkapi dari Stay View.` : '',
        reservation_no: generatedNo,
        guest_name: fullName,
        room_number: selectedRoom?.room_number || initialRoomNumber || '101',
        room_type_name: selectedRoom?.room_type_name || 'Standard Room',
        check_in_date: checkInDate,
        check_out_date: checkOutDate,
        nights: nights,
        grand_total: calculations.grandTotal,
        deposit_amount: calculations.depositTotal,
        balance_due: calculations.balanceDue,
        release_before_days: isReleaseBeforeActive ? releaseBeforeDays : 0,
        release_amount_percent: releaseAmountPercent
      });

      if (onSuccess) onSuccess(res);
    } catch (err) {
      notify(apiErrorMessage(err, 'Gagal menyimpan reservasi ke server.'), false, 'Kesalahan Penyimpanan');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* ────────────────────────────────────────────────────────
          TOAST NOTIFICATION (Fixed Top-Right)
          ──────────────────────────────────────────────────────── */}
      {/* Standar Anvieo: LoadingOverlay saat fetch master data */}
      <LoadingOverlay loading={loadingMasters} text="Memuat master data hotel & tarif..." />

      {/* Print Preview — Registration Card */}
      <ReservationPrintPreview
        open={printPreviewOpen}
        data={printPreviewData}
        onClose={() => setPrintPreviewOpen(false)}
        onPrinted={() => notify('Registration Card berhasil dicetak.', true, 'Berhasil Dicetak')}
      />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 120000,
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 18px',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 600,
            background: toast.ok ? '#064e3b' : '#7f1d1d',
            color: '#ffffff',
            border: `1px solid ${toast.ok ? '#10b981' : '#ef4444'}`
          }}
        >
          {toast.ok ? <CheckCircle2 size={18} color="#34d399" /> : <AlertCircle size={18} color="#f87171" />}
          <div>
            {toast.title && <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5, opacity: 0.85 }}>{toast.title}</div>}
            <div>{toast.msg}</div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          1. WIZARD STEP MODAL (3 STEPS: Select Info -> Select Room -> Business Source)
          ──────────────────────────────────────────────────────── */}
      {!effectiveDrawerOpen && (
        <div className="erp-overlay" style={{ zIndex: 110000 }} onClick={onClose}>
          <div
            className="erp-modal"
            style={{
              maxWidth: 880,
              width: '95vw',
              borderRadius: 8,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '92vh',
              background: 'var(--surface)'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Wizard Modal Header (Title + Subtitle from eZee) */}
            <div
              style={{
                padding: '12px 18px',
                background: 'linear-gradient(180deg, var(--surface-hover) 0%, var(--surface) 100%)',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <BookmarkPlus size={18} color="var(--brand)" />
                  <span>Reservation Wizard</span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2, lineHeight: 1.35 }}>
                  This wizard will step you through reserve a room for a Guest. Key in all information on this dialogue and press Next button. When this guest will Check In all information will populate.
                </div>
              </div>
              <button
                type="button"
                className="erp-btn-icon"
                onClick={onClose}
                title="Tutup Wizard"
                style={{ borderRadius: 6 }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Wizard Body: Left Steps Navigation + Right Content */}
            <div style={{ display: 'flex', flex: 1, minHeight: 460, overflow: 'hidden' }}>
              {/* Left Steps Sidebar */}
              <div
                style={{
                  width: 210,
                  borderRight: '1px solid var(--border)',
                  background: 'var(--surface-hover)',
                  padding: '14px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-sub)', padding: '0 8px 6px', letterSpacing: 0.5 }}>
                  Reservation Steps
                </div>

                {/* Step 1 Item */}
                <button
                  type="button"
                  onClick={() => setWizardStep(1)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: 'none',
                    textAlign: 'left',
                    fontSize: 12,
                    fontWeight: wizardStep === 1 ? 700 : 500,
                    background: wizardStep === 1 ? 'var(--surface)' : 'transparent',
                    color: wizardStep === 1 ? 'var(--brand)' : 'var(--text-main)',
                    boxShadow: wizardStep === 1 ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    cursor: 'pointer'
                  }}
                >
                  <span style={{ width: 18, height: 18, borderRadius: '50%', background: wizardStep === 1 ? 'var(--brand)' : 'var(--border)', color: wizardStep === 1 ? '#fff' : 'var(--text-sub)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>
                    1
                  </span>
                  <span>Select Walk In Info.</span>
                </button>

                {/* Step 2 Item */}
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: 'none',
                    textAlign: 'left',
                    fontSize: 12,
                    fontWeight: wizardStep === 2 ? 700 : 500,
                    background: wizardStep === 2 ? 'var(--surface)' : 'transparent',
                    color: wizardStep === 2 ? 'var(--brand)' : 'var(--text-main)',
                    boxShadow: wizardStep === 2 ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    cursor: 'pointer'
                  }}
                >
                  <span style={{ width: 18, height: 18, borderRadius: '50%', background: wizardStep === 2 ? 'var(--brand)' : 'var(--border)', color: wizardStep === 2 ? '#fff' : 'var(--text-sub)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>
                    2
                  </span>
                  <span>Select Room</span>
                </button>

                {/* Step 3 Item */}
                <button
                  type="button"
                  onClick={() => setWizardStep(3)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: 'none',
                    textAlign: 'left',
                    fontSize: 12,
                    fontWeight: wizardStep === 3 ? 700 : 500,
                    background: wizardStep === 3 ? 'var(--surface)' : 'transparent',
                    color: wizardStep === 3 ? 'var(--brand)' : 'var(--text-main)',
                    boxShadow: wizardStep === 3 ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    cursor: 'pointer'
                  }}
                >
                  <span style={{ width: 18, height: 18, borderRadius: '50%', background: wizardStep === 3 ? 'var(--brand)' : 'var(--border)', color: wizardStep === 3 ? '#fff' : 'var(--text-sub)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>
                    3
                  </span>
                  <span>Select Business Source</span>
                </button>

                {/* Info Card at Bottom of Left Sidebar */}
                <div style={{ marginTop: 'auto', padding: 10, background: 'var(--surface)', borderRadius: 6, border: '1px solid var(--border)', fontSize: 11, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                  <div style={{ fontWeight: 700, color: 'var(--brand)', marginBottom: 4 }}>💡 Reservasi Kamar</div>
                  Kamar dipilih pada Step 2 dan dapat di-check in-kan saat tamu tiba. Folio &amp; Pax Check-In aktif setelah status Check-In.
                </div>
              </div>

              {/* Right Steps Content */}
              <div style={{ flex: 1, padding: '16px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* ════════════════════════════════════════════════════════════════
                    STEP 1: SELECT RESERVATION INFO (SESUAI GAMBAR USER)
                    ════════════════════════════════════════════════════════════════ */}
                {wizardStep === 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1.5px solid var(--border)', paddingBottom: 6 }}>
                      Welcome to Reservation Wizard...
                    </div>

                    {/* Main Split: Left Illustration + Right Form Fields (Exact eZee Layout) */}
                    <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: 16, alignItems: 'stretch' }}>
                      {/* Left Door Illustration Box */}
                      <div
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: 6,
                          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(37, 99, 235, 0.02) 100%)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: 16,
                          textAlign: 'center',
                          gap: 12
                        }}
                      >
                        <div
                          style={{
                            width: 90,
                            height: 140,
                            borderRadius: '12px 12px 2px 2px',
                            border: '3px solid #3b82f6',
                            background: 'linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%)',
                            position: 'relative',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 8px 16px rgba(59, 130, 246, 0.15)'
                          }}
                        >
                          {/* Door Handle */}
                          <div style={{ position: 'absolute', right: 8, top: '50%', width: 10, height: 10, borderRadius: '50%', background: '#2563eb' }} />
                          {/* Silhouette Guest Icons */}
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                            <User size={38} color="#1d4ed8" />
                            <div style={{ fontSize: 10, fontWeight: 700, color: '#1e40af' }}>GUEST</div>
                          </div>
                        </div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--brand)' }}>
                          New Booking Intake
                        </div>
                      </div>

                      {/* Right Form Fields */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {/* Row 1: Arrival Date & Rate Type */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                          {/* Arrival Date (Editable per image) */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <label style={{ width: 75, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                              Arrival
                            </label>
                            <input
                              type="date"
                              className="erp-input"
                              style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 8px' }}
                              value={checkInDate}
                              onChange={e => handleArrivalDateChange(e.target.value)}
                              required
                            />
                          </div>

                          {/* Rate Type + Duration */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <label style={{ width: 68, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                              Rate Type
                            </label>
                            <select
                              className="erp-select"
                              style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 6px' }}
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
                              title="Durasi Hari Paket"
                              style={{
                                width: 34,
                                height: 28,
                                textAlign: 'center',
                                fontSize: 12,
                                padding: '0 2px',
                                background: 'var(--surface-hover)',
                                cursor: 'not-allowed',
                                flexShrink: 0
                              }}
                            />
                          </div>
                        </div>

                        {/* Row 2: Departure Date & Nights */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <label style={{ width: 75, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                              Departure
                            </label>
                            <input
                              type="date"
                              className="erp-input"
                              style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 8px' }}
                              value={checkOutDate}
                              min={checkInDate}
                              onChange={e => handleDepartureDateChange(e.target.value)}
                              required
                            />
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <label style={{ width: 68, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                              Nights
                            </label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 3, flex: 1 }}>
                              <button
                                type="button"
                                onClick={() => handleNightsChange(nights - 1)}
                                disabled={nights <= 1}
                                style={{
                                  width: 24,
                                  height: 28,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  border: '1px solid var(--border)',
                                  borderRadius: 4,
                                  background: nights <= 1 ? 'var(--surface-hover)' : 'var(--surface)',
                                  color: nights <= 1 ? 'var(--text-muted)' : 'var(--text-main)',
                                  cursor: nights <= 1 ? 'not-allowed' : 'pointer'
                                }}
                              >
                                <Minus size={12} />
                              </button>
                              <input
                                type="number"
                                className="erp-input"
                                style={{ flex: 1, height: 28, textAlign: 'center', fontSize: 12, padding: '2px 2px' }}
                                value={nights}
                                min={1}
                                max={365}
                                onChange={e => handleNightsChange(e.target.value)}
                              />
                              <button
                                type="button"
                                onClick={() => handleNightsChange(nights + 1)}
                                style={{
                                  width: 24,
                                  height: 28,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  border: '1px solid var(--border)',
                                  borderRadius: 4,
                                  background: 'var(--surface)',
                                  color: 'var(--text-main)',
                                  cursor: 'pointer'
                                }}
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Row 3: No of Adult & No of Child */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <label style={{ width: 75, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                              No of Adult
                            </label>
                            <input
                              type="number"
                              className="erp-input"
                              style={{ flex: 1, height: 28, textAlign: 'center', fontSize: 12, padding: '2px 4px' }}
                              value={adults}
                              min={1}
                              onChange={e => setAdults(Math.max(1, parseInt(e.target.value) || 1))}
                            />
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <label style={{ width: 68, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                              No of Child
                            </label>
                            <input
                              type="number"
                              className="erp-input"
                              style={{ flex: 1, height: 28, textAlign: 'center', fontSize: 12, padding: '2px 4px' }}
                              value={children}
                              min={0}
                              onChange={e => setChildren(Math.max(0, parseInt(e.target.value) || 0))}
                            />
                          </div>
                        </div>

                        {/* Row 4: Release Before (days) & Release Amount (%) - Exact from Screenshot */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                              <input
                                type="checkbox"
                                checked={isReleaseBeforeActive}
                                onChange={e => setIsReleaseBeforeActive(e.target.checked)}
                                style={{ margin: 0, cursor: 'pointer' }}
                              />
                              <span>Release Before</span>
                            </label>
                            <input
                              type="number"
                              className="erp-input"
                              disabled={!isReleaseBeforeActive}
                              style={{
                                width: 44,
                                height: 26,
                                textAlign: 'center',
                                fontSize: 12,
                                padding: '2px',
                                background: !isReleaseBeforeActive ? 'var(--surface-hover)' : undefined
                              }}
                              value={releaseBeforeDays}
                              min={0}
                              onChange={e => setReleaseBeforeDays(Math.max(0, parseInt(e.target.value) || 0))}
                            />
                            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>days of Arrival</span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <label style={{ width: 95, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                              Release Amount
                            </label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
                              <input
                                type="number"
                                className="erp-input"
                                style={{ flex: 1, height: 26, textAlign: 'center', fontSize: 12, padding: '2px' }}
                                value={releaseAmountPercent}
                                min={0}
                                max={100}
                                onChange={e => setReleaseAmountPercent(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                              />
                              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-sub)' }}>%</span>
                            </div>
                          </div>
                        </div>

                        {/* Row 5: Tax Exempt Group Box */}
                        <div
                          style={{
                            border: '1px solid var(--border)',
                            borderRadius: 6,
                            overflow: 'hidden',
                            background: 'var(--surface)',
                            marginTop: 2
                          }}
                        >
                          <div
                            style={{
                              padding: '4px 10px',
                              background: 'var(--surface-hover)',
                              borderBottom: '1px solid var(--border)',
                              fontSize: 11.5,
                              fontWeight: 700,
                              color: 'var(--text-main)'
                            }}
                          >
                            Tax Exempt
                          </div>
                          <div style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 20 }}>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                              <input
                                type="checkbox"
                                checked={taxExemptLuxury}
                                onChange={e => setTaxExemptLuxury(e.target.checked)}
                                style={{ margin: 0 }}
                              />
                              <span>Luxury Tax</span>
                            </label>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                              <input
                                type="checkbox"
                                checked={taxExemptVat}
                                onChange={e => setTaxExemptVat(e.target.checked)}
                                style={{ margin: 0 }}
                              />
                              <span>VAT</span>
                            </label>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                              <input
                                type="checkbox"
                                checked={taxExemptService}
                                onChange={e => setTaxExemptService(e.target.checked)}
                                style={{ margin: 0 }}
                              />
                              <span>Service Charge</span>
                            </label>
                          </div>
                        </div>

                        {/* Row 6: Inclusive/Exclusive Tax Group Box */}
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
                              padding: '4px 10px',
                              background: 'var(--surface-hover)',
                              borderBottom: '1px solid var(--border)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between'
                            }}
                          >
                            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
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
                                style={{ margin: 0, accentColor: '#10b981' }}
                              />
                              <span>Comp. Rate</span>
                            </label>
                          </div>

                          <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: isCompRate ? 'not-allowed' : 'pointer', color: 'var(--text-main)' }}>
                                <input
                                  type="radio"
                                  name="resRateMode"
                                  disabled={isCompRate}
                                  checked={rateMode === 'inclusive'}
                                  onChange={() => setRateMode('inclusive')}
                                  style={{ margin: 0 }}
                                />
                                <span>Rate Inclusive Tax</span>
                              </label>
                              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: isCompRate ? 'not-allowed' : 'pointer', color: 'var(--text-main)' }}>
                                <input
                                  type="radio"
                                  name="resRateMode"
                                  disabled={isCompRate}
                                  checked={rateMode === 'exclusive'}
                                  onChange={() => setRateMode('exclusive')}
                                  style={{ margin: 0 }}
                                />
                                <span>Rate Exclusive Tax</span>
                              </label>
                            </div>

                            {/* Rate Input Field */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <label style={{ width: 45, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                                Rate
                              </label>
                              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: 180 }}>
                                <span style={{ position: 'absolute', left: 8, fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', pointerEvents: 'none' }}>
                                  Rp
                                </span>
                                <input
                                  type="text"
                                  className="erp-input"
                                  placeholder="0"
                                  value={isCompRate ? '0' : (nightlyRate > 0 ? fmtMoney(nightlyRate) : '')}
                                  disabled={isCompRate}
                                  onChange={e => {
                                    const raw = e.target.value.replace(/[^0-9]/g, '');
                                    const parsed = raw ? parseInt(raw, 10) : 0;
                                    setNightlyRate(parsed);
                                    if (parsed <= 0) handleToggleCompRate(true);
                                  }}
                                  style={{
                                    height: 28,
                                    paddingLeft: 30,
                                    paddingRight: 8,
                                    fontSize: 12,
                                    fontWeight: 600,
                                    textAlign: 'right',
                                    width: '100%'
                                  }}
                                />
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-sub)' }}>
                                <DollarSign size={16} color="#10b981" />
                                <Calculator size={16} color="#3b82f6" />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ════════════════════════════════════════════════════════════════
                    STEP 2: SELECT ROOM
                    ════════════════════════════════════════════════════════════════ */}
                {wizardStep === 2 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1.5px solid var(--border)', paddingBottom: 6 }}>
                      Select Room for Reservation
                    </div>

                    {/* Search Criteria Bar */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '8px 12px', background: 'var(--surface-hover)', borderRadius: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 160 }}>
                        <Search size={14} color="var(--text-sub)" />
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Cari no. kamar / tipe..."
                          value={roomSearchQuery}
                          onChange={e => setRoomSearchQuery(e.target.value)}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>
                      <select
                        className="erp-select"
                        value={stayRoomTypeFilter}
                        onChange={e => setStayRoomTypeFilter(e.target.value)}
                        style={{ height: 28, fontSize: 12, width: 170 }}
                      >
                        <option value="all">Semua Tipe Kamar</option>
                        {roomTypes.map(rt => (
                          <option key={rt.id} value={rt.name}>{rt.name}</option>
                        ))}
                      </select>
                      <select
                        className="erp-select"
                        value={roomAmenityFilter}
                        onChange={e => setRoomAmenityFilter(e.target.value)}
                        style={{ height: 28, fontSize: 12, width: 150 }}
                      >
                        <option value="all">Semua Fasilitas</option>
                        {amenityList.map((am, i) => (
                          <option key={i} value={am}>{am}</option>
                        ))}
                      </select>
                    </div>

                    {/* Rooms List / Grid */}
                    <div style={{ maxHeight: 280, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <table className="erp-table" style={{ fontSize: 12 }}>
                        <thead>
                          <tr>
                            <th style={{ width: 45 }}>Pilih</th>
                            <th>No. Kamar</th>
                            <th>Tipe Kamar</th>
                            <th>Lantai</th>
                            <th>Status Kamar</th>
                            <th>Tarif Dasar</th>
                          </tr>
                        </thead>
                        <tbody>
                          {availableRooms.length === 0 ? (
                            <tr>
                              <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                                Tidak ada kamar yang sesuai dengan filter pencarian.
                              </td>
                            </tr>
                          ) : (
                            availableRooms.map(rm => {
                              const isSelected = selectedRoom?.id === rm.id || selectedRoomId === rm.id;
                              return (
                                <tr
                                  key={rm.id}
                                  onClick={() => {
                                    setSelectedRoom(rm);
                                    setSelectedRoomId(rm.id);
                                    if (rm.base_rate && !isCompRate) {
                                      setNightlyRate(Number(rm.base_rate));
                                      setSavedNonCompRate(Number(rm.base_rate));
                                    }
                                  }}
                                  style={{
                                    cursor: 'pointer',
                                    background: isSelected ? 'rgba(59, 130, 246, 0.1)' : undefined
                                  }}
                                >
                                  <td style={{ textAlign: 'center' }}>
                                    <input
                                      type="radio"
                                      name="selectedRoomRadio"
                                      checked={isSelected}
                                      onChange={() => {}}
                                      style={{ cursor: 'pointer' }}
                                    />
                                  </td>
                                  <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{rm.room_number}</td>
                                  <td>{rm.room_type_name}</td>
                                  <td>Lantai {rm.floor_number || 1}</td>
                                  <td>
                                    <span
                                      className={`chip ${rm.housekeeping_status === 'dirty' ? 'chip-warning' : 'chip-success'}`}
                                      style={{ fontSize: 10 }}
                                    >
                                      {rm.housekeeping_status === 'cr4g' ? 'siap huni' : rm.housekeeping_status || '-'}
                                    </span>
                                  </td>
                                  <td style={{ fontWeight: 600 }}>Rp {fmtMoney(rm.base_rate)}</td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>

                    {selectedRoom && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'rgba(16, 185, 129, 0.08)', borderRadius: 6, border: '1px solid #10b981', fontSize: 12, color: '#065f46' }}>
                        <CheckCircle2 size={16} color="#10b981" />
                        <span>Kamar Terpilih: <strong>{selectedRoom.room_number}</strong> ({selectedRoom.room_type_name})</span>
                      </div>
                    )}
                  </div>
                )}

                {/* ════════════════════════════════════════════════════════════════
                    STEP 3: SELECT BUSINESS SOURCE
                    ════════════════════════════════════════════════════════════════ */}
                {wizardStep === 3 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1.5px solid var(--border)', paddingBottom: 6 }}>
                      Select Business Source
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div className="erp-field">
                        <label className="erp-label">Market Place</label>
                        <select
                          className="erp-select"
                          value={selectedMarketPlace}
                          onChange={e => setSelectedMarketPlace(e.target.value)}
                        >
                          {marketPlaces.map((mp, i) => (
                            <option key={i} value={mp}>{mp}</option>
                          ))}
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Business Source</label>
                        <select
                          className="erp-select"
                          value={selectedBusinessSourceId}
                          onChange={e => {
                            const source = businessSources.find(s => s.id === e.target.value);
                            setSelectedBusinessSourceId(e.target.value);
                            if (source?.market_place) setSelectedMarketPlace(source.market_place.trim());
                          }}
                        >
                          {businessSources.map(bs => (
                            <option key={bs.id} value={bs.id}>{bs.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div className="erp-field">
                        <label className="erp-label">Commission Plan</label>
                        <select
                          className="erp-select"
                          value={commissionPlan}
                          onChange={e => setCommissionPlan(e.target.value)}
                        >
                          {COMMISSION_PLAN_OPTIONS.map((cp, i) => (
                            <option key={i} value={cp.value}>{cp.label}</option>
                          ))}
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Voucher No. (OTA / B2B)</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Misal: TRV-8921892"
                          value={voucherNo}
                          onChange={e => setVoucherNo(e.target.value)}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                        <input
                          type="checkbox"
                          checked={applySourceRate}
                          onChange={e => setApplySourceRate(e.target.checked)}
                        />
                        <span>Apply Source Rate (Gunakan tarif khusus rekanan bila ada)</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Wizard Modal Footer */}
            <div
              style={{
                padding: '10px 18px',
                background: 'var(--surface-hover)',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <button
                type="button"
                className="erp-btn"
                onClick={onClose}
              >
                Batal
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {wizardStep > 1 && (
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={() => setWizardStep((prev: any) => (prev - 1) as any)}
                  >
                    <ArrowLeft size={13} />
                    <span>Kembali</span>
                  </button>
                )}

                {wizardStep < 3 ? (
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={() => setWizardStep((prev: any) => (prev + 1) as any)}
                  >
                    <span>Lanjut</span>
                    <ArrowRight size={13} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={() => setIsDrawerOpen(true)}
                  >
                    <Sparkles size={13} />
                    <span>Selesai &amp; Buka Detail Reservasi</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          2. MAIN RESERVATION DRAWER (95% SLIDE-OVER DRAWER)
          ──────────────────────────────────────────────────────── */}
      {effectiveDrawerOpen && (
        <div className="erp-drawer-overlay" style={{ zIndex: 112000 }} onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-drawer erp-drawer-95"
            style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div
              className="erp-drawer-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 18px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="chip chip-warning" style={{ fontWeight: 800, fontSize: 11 }}>
                  RESERVATION WIZARD
                </span>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Kamar: <strong style={{ color: 'var(--brand)' }}>{selectedRoom?.room_number || initialRoomNumber || 'Belum Dipilih'}</strong> &bull; {selectedRoom?.room_type_name || 'Standard'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                  Tamu: <strong>{guestLastName ? `${guestLastName}, ${guestFirstName}` : 'Tamu Baru'}</strong>
                </div>
                {docReservationNo && (
                  <span className="chip chip-info" style={{ fontFamily: 'monospace', fontSize: 11 }}>
                    {docReservationNo}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsVoucherModalOpen(true)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12 }}
                >
                  <Printer size={13} />
                  <span>Preview Voucher</span>
                </button>
                <button
                  type="button"
                  className="erp-drawer-close"
                  onClick={() => setIsDrawerOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Drawer Tabs Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: '6px 14px',
                background: 'var(--surface-hover)',
                borderBottom: '1px solid var(--border)',
                overflowX: 'auto'
              }}
            >
              <button
                type="button"
                className={`erp-btn ${activeTab === 'general' ? 'erp-btn-primary' : ''}`}
                onClick={() => setActiveTab('general')}
                style={{ fontSize: 11.5, height: 28, padding: '0 12px' }}
              >
                1. General Information
              </button>

              <button
                type="button"
                className={`erp-btn ${activeTab === 'sharing' ? 'erp-btn-primary' : ''}`}
                onClick={() => setActiveTab('sharing')}
                style={{ fontSize: 11.5, height: 28, padding: '0 12px', opacity: 0.9 }}
                title="Room Sharing — Pax Check-In / Check-Out non-aktif hingga Check-In resmi"
              >
                <span>2. Room Sharing</span>
                <span style={{ fontSize: 9.5, opacity: 0.8, marginLeft: 4, background: 'rgba(0,0,0,0.15)', padding: '1px 4px', borderRadius: 3 }}>
                  Pax Non-Aktif
                </span>
              </button>

              <button
                type="button"
                className={`erp-btn ${activeTab === 'other' ? 'erp-btn-primary' : ''}`}
                onClick={() => setActiveTab('other')}
                style={{ fontSize: 11.5, height: 28, padding: '0 12px' }}
              >
                3. Other Information
              </button>

              <button
                type="button"
                className={`erp-btn ${activeTab === 'rates' ? 'erp-btn-primary' : ''}`}
                onClick={() => setActiveTab('rates')}
                style={{ fontSize: 11.5, height: 28, padding: '0 12px' }}
              >
                4. Rate Information
              </button>

              <button
                type="button"
                className={`erp-btn ${activeTab === 'extra' ? 'erp-btn-primary' : ''}`}
                onClick={() => setActiveTab('extra')}
                style={{ fontSize: 11.5, height: 28, padding: '0 12px' }}
              >
                5. Extra Charge
              </button>

              <button
                type="button"
                className={`erp-btn ${activeTab === 'payment' ? 'erp-btn-primary' : ''}`}
                onClick={() => setActiveTab('payment')}
                style={{ fontSize: 11.5, height: 28, padding: '0 12px' }}
              >
                6. Payment Details (Deposit)
              </button>

              <button
                type="button"
                className={`erp-btn ${activeTab === 'folio' ? 'erp-btn-primary' : ''}`}
                onClick={() => setActiveTab('folio')}
                style={{ fontSize: 11.5, height: 28, padding: '0 12px', opacity: 0.7 }}
                title="Folio Summary tidak aktif selama fase Reservasi (folio diterbitkan saat Check-In)"
              >
                <span>7. Folio Summary</span>
                <span style={{ fontSize: 9.5, opacity: 0.8, marginLeft: 4, background: 'rgba(0,0,0,0.15)', padding: '1px 4px', borderRadius: 3 }}>
                  Belum Terbit
                </span>
              </button>
            </div>

            {/* Next Reservation Warning Banner if exists */}
            {nextReservationNotice && (
              <div
                style={{
                  padding: '6px 14px',
                  background: 'rgba(245, 158, 11, 0.12)',
                  borderBottom: '1px solid #f59e0b',
                  fontSize: 11.5,
                  color: '#b45309',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <AlertTriangle size={14} color="#b45309" />
                <span>
                  <strong>Peringatan Next Reservation:</strong> Kamar ini memiliki reservasi lanjutan mulai tanggal{' '}
                  <strong>{nextReservationNotice.check_in_date}</strong> atas nama <strong>{nextReservationNotice.guest_name}</strong>.
                </span>
              </div>
            )}

            {/* Drawer Body Rendering Active Tab */}
            <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '12px 18px', background: 'var(--surface)' }}>
              {/* TAB 1: GENERAL INFORMATION */}
              {activeTab === 'general' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Operational Status Indicators (4 Action Icons Grid - Compact) */}
                  <div className="erp-card" style={{ padding: '6px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 2 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 700 }}>
                        <Sparkles size={12} color="var(--brand)" />
                        <span>Operational Actions &amp; Alerts</span>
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
                            onClick={() => setShowGuestMessageModal(true)}
                            style={{
                              position: 'relative',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 3,
                              padding: '5px 2px',
                              borderRadius: 6,
                              border: hasMsg ? '1px solid rgba(37, 99, 235, 0.35)' : '1px dashed var(--border)',
                              background: hasMsg
                                ? (hasUnread ? 'rgba(37, 99, 235, 0.09)' : 'rgba(37, 99, 235, 0.04)')
                                : 'rgba(148, 163, 184, 0.06)',
                              opacity: isMsgDisabled ? 0.35 : 1,
                              filter: hasMsg ? 'none' : 'grayscale(1)',
                              cursor: isMsgDisabled ? 'not-allowed' : 'pointer',
                              transition: 'all 0.15s ease',
                              animation: (hasUnread || hasMsg) ? 'operationalSonarPulse 1.8s infinite ease-out' : 'none'
                            }}
                            title={`${guestMessages.length} Pesan Tamu (${guestMessages.filter(m => m.unread).length} belum dibaca)`}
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

                      {/* Icon 2: Follow-up & Wake-Up Call */}
                      {(() => {
                        const hasFu = followUpList.some(f => f.status !== 'VOID');
                        const pendingCount = followUpList.filter(f => f.status === 'PENDING').length;
                        const isFuDisabled = readOnly;

                        return (
                          <button
                            type="button"
                            disabled={isFuDisabled}
                            onClick={() => setShowFollowUpModal(true)}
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
                                ? '1px solid rgba(245, 158, 11, 0.4)'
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
                                ? `⚠️ PERINGATAN HARI H: ${todayWakeUpAlert?.type} (${todayWakeUpAlert?.time || '04:00 WIB'}) — ${todayWakeUpAlert?.note || 'Minta dibangunkan'}`
                                : `${followUpList.length} Jadwal Follow Up (${pendingCount} pending)`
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
                        const hasGrp = Boolean(isGroupBooking);
                        const isGrpDisabled = readOnly;

                        return (
                          <button
                            type="button"
                            disabled={isGrpDisabled}
                            onClick={() => setShowGroupModal(true)}
                            style={{
                              position: 'relative',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 3,
                              padding: '5px 2px',
                              borderRadius: 6,
                              border: hasGrp ? '1px solid rgba(16, 185, 129, 0.4)' : '1px dashed var(--border)',
                              background: hasGrp ? 'rgba(16, 185, 129, 0.08)' : 'rgba(148, 163, 184, 0.06)',
                              opacity: isGrpDisabled ? 0.35 : 1,
                              filter: hasGrp ? 'none' : 'grayscale(1)',
                              cursor: isGrpDisabled ? 'not-allowed' : 'pointer',
                              transition: 'all 0.15s ease',
                              animation: hasGrp ? 'operationalSonarPulse 1.8s infinite ease-out' : 'none'
                            }}
                            title={hasGrp ? `Group: ${groupData.groupName} (${groupData.groupCode})` : 'Klik untuk kelola / jadikan rombongan'}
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

                      {/* Icon 4: Housekeeping Note */}
                      {(() => {
                        const hasHk = Boolean((remarks.hk && remarks.hk.trim()) || (otherInfo.pref_special_notes && otherInfo.pref_special_notes.trim()));
                        const isHkDisabled = readOnly;

                        return (
                          <button
                            type="button"
                            disabled={isHkDisabled}
                            onClick={() => {
                              setActiveRemarkTab('hk');
                              notify('Tab Housekeeping Remark diaktifkan!');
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
                              border: hasHk ? '1px solid rgba(139, 92, 246, 0.4)' : '1px dashed var(--border)',
                              background: hasHk ? 'rgba(139, 92, 246, 0.08)' : 'rgba(148, 163, 184, 0.06)',
                              opacity: isHkDisabled ? 0.35 : 1,
                              filter: hasHk ? 'none' : 'grayscale(1)',
                              cursor: isHkDisabled ? 'not-allowed' : 'pointer',
                              transition: 'all 0.15s ease',
                              animation: hasHk ? 'operationalSonarPulse 1.8s infinite ease-out' : 'none'
                            }}
                            title={hasHk ? `Catatan HK: ${remarks.hk || otherInfo.pref_special_notes}` : 'Klik untuk buka catatan housekeeping'}
                          >
                            {hasHk && (
                              <span
                                style={{
                                  position: 'absolute',
                                  top: -3,
                                  right: -3,
                                  minWidth: 14,
                                  height: 14,
                                  padding: '0 3px',
                                  borderRadius: 9999,
                                  background: '#8b5cf6',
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
                                HK
                              </span>
                            )}
                            <Sparkles size={15} color={hasHk ? '#7c3aed' : 'var(--text-sub)'} />
                            <span style={{ fontSize: 9.5, fontWeight: hasHk ? 700 : 500, color: hasHk ? 'var(--text-main)' : 'var(--text-sub)', textAlign: 'center', lineHeight: 1.1 }}>
                              HK Note
                            </span>
                          </button>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Guest Identity Card */}
                  <div className="erp-card" style={{ padding: '12px 16px' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <User size={14} />
                      <span>1. Guest Profile &amp; Contact</span>
                    </div>

                    <div className="erp-form-row">
                      <div className="erp-field" style={{ width: 90 }}>
                        <label className="erp-label">Sapaan</label>
                        <select className="erp-select" value={guestSalutation} onChange={e => setGuestSalutation(e.target.value)}>
                          <option value="Bpk.">Bpk.</option>
                          <option value="Ibu">Ibu</option>
                          <option value="Sdr.">Sdr.</option>
                          <option value="Mr.">Mr.</option>
                          <option value="Mrs.">Mrs.</option>
                          <option value="Ms.">Ms.</option>
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Nama Depan *</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Nama depan tamu..."
                          value={guestFirstName}
                          onChange={e => setGuestFirstName(e.target.value)}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Nama Belakang *</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Nama keluarga..."
                          value={guestLastName}
                          onChange={e => setGuestLastName(e.target.value)}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">No. Handphone / WA *</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="081234567890"
                          value={guestPhone}
                          onChange={e => setGuestPhone(e.target.value)}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Email</label>
                        <input
                          type="email"
                          className="erp-input"
                          placeholder="tamu@example.com"
                          value={guestEmail}
                          onChange={e => setGuestEmail(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="erp-form-row" style={{ marginTop: 8 }}>
                      <div className="erp-field" style={{ width: 110 }}>
                        <label className="erp-label">Jenis ID</label>
                        <select className="erp-select" value={guestIdType} onChange={e => setGuestIdType(e.target.value)}>
                          <option value="KTP">KTP (NIK)</option>
                          <option value="SIM">SIM</option>
                          <option value="PASSPORT">Passport</option>
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Nomor Identitas</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Nomor KTP/Passport..."
                          value={guestIdNumber}
                          onChange={e => setGuestIdNumber(e.target.value)}
                        />
                      </div>

                      <div className="erp-field" style={{ flex: 2 }}>
                        <label className="erp-label">Alamat Lengkap</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Alamat asal tamu..."
                          value={guestAddress}
                          onChange={e => setGuestAddress(e.target.value)}
                        />
                      </div>

                      <div className="erp-field" style={{ width: 130 }}>
                        <label className="erp-label">Kota / Negara</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={guestCity || guestCountry}
                          onChange={e => setGuestCity(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Stay & Policy Card */}
                  <div className="erp-card" style={{ padding: '12px 16px' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Calendar size={14} />
                      <span>2. Stay Schedule &amp; Release Policy</span>
                    </div>

                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Arrival Date</label>
                        <input type="date" className="erp-input" value={checkInDate} onChange={e => handleArrivalDateChange(e.target.value)} />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Departure Date</label>
                        <input type="date" className="erp-input" value={checkOutDate} min={checkInDate} onChange={e => handleDepartureDateChange(e.target.value)} />
                      </div>

                      <div className="erp-field" style={{ width: 90 }}>
                        <label className="erp-label">Nights</label>
                        <input type="number" className="erp-input" value={nights} min={1} onChange={e => handleNightsChange(e.target.value)} />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Tipe &amp; No Kamar</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <input type="text" className="erp-input" readOnly value={`${selectedRoom?.room_number || '-'} (${selectedRoom?.room_type_name || 'Standard'})`} />
                          <button type="button" className="erp-btn" onClick={() => setWizardStep(2)} title="Ubah Kamar">
                            Ubah
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Release Date & Release Amount Row */}
                    <div className="erp-form-row" style={{ marginTop: 8 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <input type="checkbox" checked={isReleaseBeforeActive} onChange={e => setIsReleaseBeforeActive(e.target.checked)} />
                          <span>Release Before (Hari sebelum Arrival)</span>
                        </label>
                        <input
                          type="number"
                          className="erp-input"
                          disabled={!isReleaseBeforeActive}
                          value={releaseBeforeDays}
                          onChange={e => setReleaseBeforeDays(Number(e.target.value) || 0)}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Release Amount Required (%)</label>
                        <input
                          type="number"
                          className="erp-input"
                          value={releaseAmountPercent}
                          min={0}
                          max={100}
                          onChange={e => setReleaseAmountPercent(Number(e.target.value) || 0)}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Settlement / Payment Type</label>
                        <select className="erp-select" value={selectedSettlementTypeId} onChange={e => setSelectedSettlementTypeId(e.target.value)}>
                          {settlementTypes.map(st => (
                            <option key={st.id} value={st.id}>{st.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Bill To (City Ledger / Corporate)</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="PT Bank Mandiri..."
                          value={cityLedgerAccount}
                          onChange={e => setCityLedgerAccount(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Documentation & Remark Card */}
                  <div className="erp-card" style={{ padding: '12px 16px' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <FileText size={14} />
                      <span>3. Documentation &amp; Remarks</span>
                    </div>

                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Folio # (Non-Aktif di Reservasi)</label>
                        <input type="text" className="erp-input" readOnly disabled value="[Belum Diterbitkan - Terbit saat Check-In]" style={{ background: 'var(--surface-hover)', cursor: 'not-allowed' }} />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Voucher # (Manual / OTA)</label>
                        <input type="text" className="erp-input" value={docVoucherNo || voucherNo} onChange={e => setDocVoucherNo(e.target.value)} />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Cancellation #</label>
                        <input type="text" className="erp-input" readOnly disabled value={docCancellationNo || '-'} style={{ background: 'var(--surface-hover)' }} />
                      </div>
                    </div>

                    {/* Remarks Sub-tabs */}
                    <div style={{ marginTop: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
                        {(['res', 'in', 'out', 'cancel', 'hk', 'guest'] as const).map(tabKey => (
                          <button
                            key={tabKey}
                            type="button"
                            className={`erp-btn ${activeRemarkTab === tabKey ? 'erp-btn-primary' : ''}`}
                            onClick={() => setActiveRemarkTab(tabKey)}
                            style={{ fontSize: 11, height: 24, padding: '0 8px' }}
                          >
                            {tabKey.toUpperCase()} Remark
                          </button>
                        ))}
                      </div>

                      <div style={{ marginTop: 8 }}>
                        <textarea
                          className="erp-input"
                          rows={2}
                          placeholder={`Tulis catatan untuk ${activeRemarkTab.toUpperCase()}...`}
                          value={remarks[activeRemarkTab] || ''}
                          onChange={e => setRemarks(prev => ({ ...prev, [activeRemarkTab]: e.target.value }))}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: ROOM SHARING (PAX CHECK-IN & CHECK-OUT DEACTIVATED) */}
              {activeTab === 'sharing' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div
                    style={{
                      padding: '8px 14px',
                      background: 'rgba(59, 130, 246, 0.08)',
                      border: '1px solid #3b82f6',
                      borderRadius: 6,
                      fontSize: 12,
                      color: '#1e40af',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}
                  >
                    <Info size={16} color="#3b82f6" />
                    <span>
                      <strong>Mode Reservasi:</strong> Tombol <strong>Pax Check In</strong> dan <strong>Pax Check Out</strong> dinonaktifkan (deactivated) karena tamu belum tiba di hotel. Tombol akan aktif secara otomatis setelah reservasi ini di-Check-In-kan di Front Desk.
                    </span>
                  </div>

                  <RoomSharingTab
                    roomNumber={selectedRoom?.room_number || initialRoomNumber || '101'}
                    roomTypeName={selectedRoom?.room_type_name || 'Standard'}
                    mainGuest={{
                      salutation: guestSalutation,
                      first_name: guestFirstName,
                      last_name: guestLastName,
                      full_name: `${guestFirstName} ${guestLastName}`.trim(),
                      phone: guestPhone,
                      email: guestEmail,
                      identity_type: guestIdType,
                      identity_number: guestIdNumber,
                      address: guestAddress,
                      city: guestCity,
                      country: guestCountry,
                      postal_code: ''
                    }}
                    stayDates={{
                      check_in_date: checkInDate,
                      check_in_time: '14:00',
                      check_out_date: checkOutDate,
                      check_out_time: '12:00',
                      nights: nights
                    }}
                    guestDatabaseList={guestDatabaseList}
                    sharedGuests={sharedGuests}
                    onUpdateSharedGuests={setSharedGuests}
                    notify={notify}
                    readOnly={readOnly}
                    isReservationMode={true}
                  />
                </div>
              )}

              {/* TAB 3: OTHER INFORMATION */}
              {activeTab === 'other' && (
                <OtherInformationTab
                  roomNumber={selectedRoom?.room_number || initialRoomNumber || '101'}
                  roomTypeName={selectedRoom?.room_type_name || 'Standard'}
                  floorNumber={selectedRoom?.floor_number || 1}
                  checkInDate={checkInDate}
                  checkInTime="14:00"
                  checkOutDate={checkOutDate}
                  checkOutTime="12:00"
                  nights={nights}
                  guestName={`${guestFirstName} ${guestLastName}`.trim() || 'Tamu Reservasi'}
                  guestIdType={guestIdType}
                  guestIdNumber={guestIdNumber}
                  guestPhone={guestPhone}
                  guestEmail={guestEmail}
                  guestAddress={guestAddress}
                  guestNationality={guestCountry}
                  readOnly={readOnly}
                  data={otherInfo}
                  onChange={setOtherInfo}
                  notify={notify}
                />
              )}

              {/* TAB 4: RATE INFORMATION */}
              {activeTab === 'rates' && (
                <RateInformationTab
                  roomNumber={selectedRoom?.room_number || initialRoomNumber || '101'}
                  roomTypeName={selectedRoom?.room_type_name || 'Standard'}
                  checkInDate={checkInDate}
                  checkInTime="14:00"
                  checkOutDate={checkOutDate}
                  checkOutTime="12:00"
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
                  luxuryRatePercent={taxRates.luxury}
                  vatRatePercent={taxRates.vat}
                  serviceRatePercent={taxRates.service}
                  rateMode={rateMode}
                  readOnly={readOnly}
                  sharedGuests={sharedGuests}
                  onRateChange={newRate => setNightlyRate(newRate)}
                  onRateTypeChange={newRtId => setRateTypeId(newRtId)}
                  onTaxExemptChange={exempts => {
                    setTaxExemptLuxury(exempts.luxury);
                    setTaxExemptVat(exempts.vat);
                    setTaxExemptService(exempts.service);
                  }}
                  onPaxChange={(newAdults, newChildren, newInfants) => {
                    setAdults(newAdults);
                    setChildren(newChildren);
                    setInfants(newInfants);
                  }}
                  onBreakdownChange={handleBreakdownChange}
                  notify={(msg, ok) => notify(msg, ok !== false)}
                />
              )}

              {/* TAB 5: EXTRA CHARGES */}
              {activeTab === 'extra' && (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
                  <ExtraChargesTab
                    guestName={`${guestFirstName} ${guestLastName}`.trim() || 'Guest'}
                    checkInDate={checkInDate}
                    checkOutDate={checkOutDate}
                    nights={nights}
                    folioList={[{ id: 'FN1', label: 'Master Folio' }]}
                    extraChargeTypes={extraChargeTypes}
                    packages={extraPackages}
                    items={extraChargeItems}
                    onChange={setExtraChargeItems}
                    businessDate={todayStr}
                    notify={(msg, ok) => notify(msg, ok !== false)}
                  />
                </div>
              )}

              {/* TAB 6: PAYMENT DETAILS (DEPOSIT) */}
              {activeTab === 'payment' && (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0, gap: 10 }}>
                  <div style={{ padding: '8px 14px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid #10b981', borderRadius: 6, fontSize: 12, color: '#065f46' }}>
                    💡 <strong>Penerimaan Deposit / Uang Muka Reservasi:</strong> Gunakan form ini untuk mencatat uang muka (Down Payment / Deposit jaminan reservasi) yang dibayarkan tamu sebelum Check-In.
                  </div>
                  <PaymentDetailsTab
                    guestName={`${guestFirstName} ${guestLastName}`.trim() || 'Guest'}
                    balanceDue={calculations.grandTotal}
                    folioList={[{ id: 'FN1', label: 'Master Folio' }]}
                    paymentTypes={settlementTypes.map(s => ({ id: String(s.id), name: s.name }))}
                    depositTypes={settlementTypes.map(s => ({ id: String(s.id), name: `${s.name} (Deposit)` }))}
                    cityLedgerAccounts={cityLedgerAccounts}
                    currencies={currencies}
                    payments={paymentItems}
                    onChange={setPaymentItems}
                    businessDate={todayStr}
                    notify={(msg, ok) => notify(msg, ok !== false)}
                  />
                </div>
              )}

              {/* TAB 7: FOLIO SUMMARY (INACTIVE IN RESERVATION) */}
              {activeTab === 'folio' && (
                <div style={{ padding: 24, textAlign: 'center', background: 'var(--surface-hover)', borderRadius: 8, border: '1px dashed var(--border)' }}>
                  <Lock size={36} color="var(--text-muted)" style={{ margin: '0 auto 10px' }} />
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
                    Folio Summary Tidak Aktif Selama Fase Reservasi
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)', maxWidth: 480, margin: '0 auto', lineHeight: 1.5 }}>
                    Sesuai standar operasional hotel PMS, nomor folio resmi belum diterbitkan saat reservasi dibuat. Folio master dan sub-folio akan digenerate secara otomatis saat tamu melakukan proses Check-In di Front Desk.
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer (Financial Bar + Action Buttons) */}
            <div
              style={{
                padding: '10px 18px',
                background: 'var(--surface-hover)',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10
              }}
            >
              {/* Financial Quick Summary */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 12 }}>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>Total Tagihan: </span>
                  <strong style={{ color: 'var(--text-main)' }}>Rp {fmtMoney(calculations.grandTotal)}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>Deposit Dibayar: </span>
                  <strong style={{ color: '#10b981' }}>Rp {fmtMoney(calculations.depositTotal)}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>Sisa Tagihan: </span>
                  <strong style={{ color: calculations.balanceDue > 0 ? '#ef4444' : '#10b981' }}>
                    Rp {fmtMoney(calculations.balanceDue)}
                  </strong>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {/* 1. PRINT DROPDOWN */}
                <div style={{ position: 'relative' }}>
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={() => {
                      setShowPrintMenu(!showPrintMenu);
                      setShowMoreMenu(false);
                    }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}
                  >
                    <Printer size={13} />
                    <span>Print</span>
                    <ChevronDown size={12} />
                  </button>

                  {showPrintMenu && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '100%',
                        left: 0,
                        marginBottom: 6,
                        width: 210,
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
                        Pilihan Cetak Voucher
                      </div>
                      <button
                        type="button"
                        disabled={!canPrint}
                        title={canPrint ? 'Buka preview voucher' : 'Anda tidak memiliki hak akses cetak'}
                        onClick={() => {
                          if (!guardPerm(canPrint, 'mencetak / mempratinjau voucher')) return;
                          setShowPrintMenu(false);
                          setIsVoucherModalOpen(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: canPrint ? 'pointer' : 'not-allowed', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8, opacity: canPrint ? 1 : 0.45 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <Eye size={13} color="var(--brand)" />
                        <span>Preview Voucher</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canPrint}
                        title={canPrint ? 'Cetak Registration Card / Voucher' : 'Anda tidak memiliki hak akses cetak'}
                        onClick={() => {
                          if (!guardPerm(canPrint, 'mencetak Registration Card')) return;
                          setShowPrintMenu(false);
                          setPrintPreviewData(buildPrintData());
                          setPrintPreviewOpen(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: canPrint ? 'pointer' : 'not-allowed', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8, opacity: canPrint ? 1 : 0.45 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <Printer size={13} color="var(--brand)" />
                        <span>Print Voucher</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canPrint}
                        title={canPrint ? 'Kirim voucher via email' : 'Anda tidak memiliki hak akses kirim voucher'}
                        onClick={() => {
                          if (!guardPerm(canPrint, 'mengirim voucher via email')) return;
                          setShowPrintMenu(false);
                          setEmailTarget(guestEmail);
                          setEmailSubject(`Konfirmasi Reservasi Hotel Anvieo - ${docReservationNo || 'RSV-DRAFT'}`);
                          setShowEmailVoucherModal(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: canPrint ? 'pointer' : 'not-allowed', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8, opacity: canPrint ? 1 : 0.45 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <Mail size={13} color="#2563eb" />
                        <span>Email Voucher</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canUpdate}
                        title={canUpdate ? 'Atur kurs mata uang asing' : 'Anda tidak memiliki hak akses ubah kurs'}
                        onClick={() => {
                          if (!guardPerm(canUpdate, 'mengubah kurs mata uang asing')) return;
                          setShowPrintMenu(false);
                          setShowForeignCurrencyModal(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: canUpdate ? 'pointer' : 'not-allowed', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8, opacity: canUpdate ? 1 : 0.45 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <DollarSign size={13} color="#10b981" />
                        <span>Foreign Currency (Kurs)</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. MORE DROPDOWN */}
                <div style={{ position: 'relative' }}>
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={() => {
                      setShowMoreMenu(!showMoreMenu);
                      setShowPrintMenu(false);
                    }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}
                  >
                    <Layers size={13} />
                    <span>More</span>
                    <ChevronDown size={12} />
                  </button>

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
                        maxHeight: 400,
                        overflowY: 'auto'
                      }}
                    >
                      <div style={{ padding: '6px 12px', fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        Stay &amp; Room Operations
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!guardPerm(canUpdate, 'mengubah durasi stay')) return;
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
                          if (!guardPerm(canUpdate, 'melakukan pindah kamar')) return;
                          setShowMoreMenu(false);
                          setTargetChangeRoomId('');
                          setShowChangeRoomModal(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <ArrowLeftRight size={13} color="#2563eb" />
                        <span>Room Move (Pindah Kamar)</span>
                      </button>

                      <div style={{ padding: '6px 12px', fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5, borderTop: '1px solid var(--border)', marginTop: 4, paddingTop: 6 }}>
                        Financial &amp; Extra Charges
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!guardPerm(canCreate, 'menambah settlement')) return;
                          setShowMoreMenu(false);
                          setShowAddSettlementModal(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <CreditCard size={13} color="#10b981" />
                        <span>Add Settlement (Deposit Cepat)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!guardPerm(canCreate, 'menambah extra charge')) return;
                          setShowMoreMenu(false);
                          setShowAddExtraChargeModal(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <PlusCircle size={13} color="#10b981" />
                        <span>Add Extra Charge (Layanan)</span>
                      </button>

                      <div style={{ padding: '6px 12px', fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5, borderTop: '1px solid var(--border)', marginTop: 4, paddingTop: 6 }}>
                        Follow-Up &amp; Reminders
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!guardPerm(canCreate, 'menambah follow-up')) return;
                          setShowMoreMenu(false);
                          setShowAddFollowUpModal(true);
                        }}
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
                          if (!guardPerm(canCreate, 'menjadwalkan wake-up call')) return;
                          setShowMoreMenu(false);
                          setShowWakeUpCallModal(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <Bell size={13} color="#f59e0b" />
                        <span>Add Wakeup Call</span>
                      </button>

                      <div style={{ padding: '6px 12px', fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5, borderTop: '1px solid var(--border)', marginTop: 4, paddingTop: 6 }}>
                        Logs &amp; Void
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          setShowAuditTrailModal(true);
                        }}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <History size={13} color="#6366f1" />
                        <span>Audit Trail History</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canVoid}
                        style={{ padding: '7px 14px', fontSize: 12, textAlign: 'left', background: 'transparent', border: 'none', cursor: canVoid ? 'pointer' : 'not-allowed', color: '#ef4444', display: 'flex', alignItems: 'center', gap: 8, opacity: canVoid ? 1 : 0.45 }}
                        title={canVoid ? 'Batalkan (void) reservasi ini' : 'Anda tidak memiliki hak akses void'}
                        onClick={() => {
                          if (!guardPerm(canVoid, 'membatalkan (void) reservasi')) return;
                          setShowMoreMenu(false);
                          setShowVoidModal(true);
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <ShieldAlert size={13} color="#ef4444" />
                        <span>Void Reservation</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsDrawerOpen(false)}
                >
                  Tutup
                </button>

                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  disabled={submitting}
                  onClick={handleSaveReservation}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0 16px' }}
                >
                  {submitting ? (
                    <>
                      <RefreshCw size={13} className="erp-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Save size={13} />
                      <span>Simpan Reservasi</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          3. RESERVATION VOUCHER PREVIEW & PRINT MODAL
          ──────────────────────────────────────────────────────── */}
      {isVoucherModalOpen && (
        <div className="erp-overlay" style={{ zIndex: 120000 }} onClick={() => setIsVoucherModalOpen(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 640, width: '90vw', borderRadius: 8, overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Printer size={16} color="var(--brand)" />
                <span>Reservation Voucher Preview</span>
              </div>
              <button type="button" className="erp-btn-icon" onClick={() => setIsVoucherModalOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ padding: 20, background: '#ffffff', color: '#1e293b', fontFamily: 'monospace', fontSize: 12, lineHeight: 1.5 }}>
              <div style={{ textAlign: 'center', borderBottom: '2px solid #000', paddingBottom: 10, marginBottom: 14 }}>
                <div style={{ fontSize: 16, fontWeight: 800 }}>ANVIEO HOTEL &amp; RESORTS ENTERPRISE</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>OFFICIAL RESERVATION CONFIRMATION VOUCHER</div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                <div><strong>No. Reservasi:</strong> {docReservationNo || 'RSV-DRAFT'}</div>
                <div><strong>Status:</strong> CONFIRMED RESERVATION</div>
                <div><strong>Nama Tamu:</strong> {guestFirstName} {guestLastName}</div>
                <div><strong>Telepon/WA:</strong> {guestPhone || '-'}</div>
                <div><strong>Kamar:</strong> {selectedRoom?.room_number || '-'} ({selectedRoom?.room_type_name || 'Standard'})</div>
                <div><strong>Sumber Booking:</strong> {selectedMarketPlace}</div>
                <div><strong>Check-In:</strong> {checkInDate} (14:00)</div>
                <div><strong>Check-Out:</strong> {checkOutDate} (12:00)</div>
                <div><strong>Durasi:</strong> {nights} Malam</div>
                <div><strong>Tamu (Pax):</strong> {adults} Dewasa, {children} Anak</div>
              </div>

              <div style={{ borderTop: '1px dashed #cbd5e1', borderBottom: '1px dashed #cbd5e1', padding: '8px 0', margin: '10px 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Tarif Kamar Total ({nights} Malam):</span>
                  <strong>Rp {fmtMoney(calculations.roomGrandTotal)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Deposit Diterima:</span>
                  <strong>Rp {fmtMoney(calculations.depositTotal)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontWeight: 800, fontSize: 13 }}>
                  <span>Sisa Tagihan Saat Check-In:</span>
                  <span>Rp {fmtMoney(calculations.balanceDue)}</span>
                </div>
              </div>

              {isReleaseBeforeActive && (
                <div style={{ padding: '6px 10px', background: '#fef3c7', color: '#92400e', borderRadius: 4, fontSize: 11, marginBottom: 10 }}>
                  ⚠️ Batas Rilis Kamar: Booking ini akan dirilis otomatis {releaseBeforeDays} hari sebelum kedatangan bila uang jaminan ({releaseAmountPercent}%) belum diterima.
                </div>
              )}

              <div style={{ fontSize: 10, color: '#64748b', marginTop: 12 }}>
                Syarat &amp; Ketentuan: Check-in mulai pukul 14:00 WIB. Harap tunjukkan identitas asli saat tiba di hotel.
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '10px 18px', borderTop: '1px solid var(--border)' }}>
              <button type="button" className="erp-btn" onClick={() => setIsVoucherModalOpen(false)}>
                Tutup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  window.print();
                }}
              >
                <Printer size={13} />
                <span>Cetak Voucher</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          4. SUCCESS CONFIRMATION MODAL
          ──────────────────────────────────────────────────────── */}
      {successResult && (
        <div className="erp-overlay" style={{ zIndex: 125000 }}>
          <div
            className="erp-modal"
            style={{ maxWidth: 480, textAlign: 'center', padding: 24 }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <CheckCircle2 size={32} />
            </div>
            <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)', marginBottom: 6 }}>
              Reservasi Berhasil Disimpan!
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-sub)', marginBottom: 16 }}>
              Nomor Reservasi: <strong style={{ color: 'var(--brand)', fontFamily: 'monospace' }}>{successResult.reservation_no}</strong>
            </div>
            <div style={{ background: 'var(--surface-hover)', padding: 12, borderRadius: 6, fontSize: 12, textAlign: 'left', marginBottom: 18 }}>
              <div>Tamu: <strong>{successResult.guest_name}</strong></div>
              <div>Kamar: <strong>{successResult.room_number}</strong> ({successResult.room_type_name})</div>
              <div>Periode: {successResult.check_in_date} s/d {successResult.check_out_date} ({successResult.nights} Malam)</div>
              <div>Total: <strong>Rp {fmtMoney(successResult.grand_total)}</strong></div>
              {successResult.warning && (
                <div style={{ color: 'var(--danger)', fontWeight: 600, marginTop: 8 }}>{successResult.warning}</div>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => {
                  setSuccessResult(null);
                  setIsVoucherModalOpen(true);
                }}
              >
                <Printer size={13} /> Cetak Voucher
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  setSuccessResult(null);
                  setIsDrawerOpen(false);
                  onClose();
                }}
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. GUEST MESSAGES MODAL */}
      {showGuestMessageModal && (
        <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={() => setShowGuestMessageModal(false)}>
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
              {guestMessages.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 10px', color: 'var(--text-sub)', fontSize: 12 }}>
                  Belum ada pesan tamu atau catatan staf untuk reservasi ini. Tulis pesan baru di bawah.
                </div>
              ) : (
                guestMessages.map(msg => (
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
                ))
              )}

              <div style={{ marginTop: 8 }}>
                <label className="erp-label">Kirim / Tambah Pesan Baru</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Tulis pesan untuk staf / tamu..."
                    value={newMessageText}
                    onChange={e => setNewMessageText(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        if (!newMessageText.trim()) return;
                        setGuestMessages([
                          ...guestMessages,
                          {
                            id: `msg-${Date.now()}`,
                            sender: 'Front Desk Duty',
                            text: newMessageText.trim(),
                            time: 'Baru saja',
                            unread: true
                          }
                        ]);
                        addAuditLog('ADD_MESSAGE', `Pesan baru ditambahkan: "${newMessageText.trim()}"`);
                        setNewMessageText('');
                        notify('Pesan tamu ditambahkan!', true);
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={() => {
                      if (!newMessageText.trim()) return;
                      setGuestMessages([
                        ...guestMessages,
                        {
                          id: `msg-${Date.now()}`,
                          sender: 'Front Desk Duty',
                          text: newMessageText.trim(),
                          time: 'Baru saja',
                          unread: true
                        }
                      ]);
                      addAuditLog('ADD_MESSAGE', `Pesan baru ditambahkan: "${newMessageText.trim()}"`);
                      setNewMessageText('');
                      notify('Pesan tamu ditambahkan!', true);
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
                disabled={guestMessages.length === 0}
                onClick={() => {
                  setGuestMessages(guestMessages.map(m => ({ ...m, unread: false })));
                  notify('Semua pesan telah ditandai sudah dibaca.');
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

      {/* 6. FOLLOW-UP INFORMATION MODAL */}
      {showFollowUpModal && (
        <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={() => setShowFollowUpModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 580, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <CalendarClock size={17} color="#d97706" />
                  <span style={{ fontSize: 14.5, fontWeight: 700 }}>Follow Up Information</span>
                </div>

                {/* Switcher Tab: Jadwal Follow Up vs Log Penghapusan Audit */}
                <div style={{ display: 'flex', gap: 3, background: 'var(--surface-hover)', padding: '2px', borderRadius: 6, border: '1px solid var(--border)' }}>
                  <button
                    type="button"
                    onClick={() => setFollowUpModalTab('list')}
                    style={{
                      border: 'none',
                      background: followUpModalTab === 'list' ? 'var(--surface)' : 'transparent',
                      color: followUpModalTab === 'list' ? 'var(--brand)' : 'var(--text-sub)',
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 4,
                      cursor: 'pointer',
                      boxShadow: followUpModalTab === 'list' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    <span>📋 Jadwal Follow Up</span>
                    <span className="chip" style={{ fontSize: 9.5, padding: '0 4px', height: 16 }}>{followUpList.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFollowUpModalTab('logs')}
                    style={{
                      border: 'none',
                      background: followUpModalTab === 'logs' ? 'var(--surface)' : 'transparent',
                      color: followUpModalTab === 'logs' ? '#dc2626' : 'var(--text-sub)',
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 4,
                      cursor: 'pointer',
                      boxShadow: followUpModalTab === 'logs' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    <span>📜 Log Penghapusan</span>
                    {followUpDeletionLogs.length > 0 && (
                      <span className="chip chip-danger" style={{ fontSize: 9.5, padding: '0 4px', height: 16, background: '#ef4444', color: '#fff' }}>
                        {followUpDeletionLogs.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <button type="button" className="erp-modal-close" onClick={() => setShowFollowUpModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {followUpModalTab === 'list' && (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
                    {followUpList.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '24px 10px', color: 'var(--text-sub)', fontSize: 12 }}>
                        Belum ada jadwal follow up atau wake-up call aktif.
                      </div>
                    ) : (
                      followUpList.map(fu => {
                        const isDone = fu.status === 'DONE';
                        return (
                          <div
                            key={fu.id}
                            style={{
                              padding: '10px 14px',
                              borderRadius: 8,
                              border: fu.status === 'PENDING' ? '1px solid rgba(245, 158, 11, 0.35)' : '1px solid var(--border)',
                              background: fu.status === 'PENDING' ? 'rgba(245, 158, 11, 0.04)' : 'var(--surface-hover)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              opacity: isDone ? 0.65 : 1
                            }}
                          >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span className="chip chip-warning" style={{ fontSize: 10, fontWeight: 700 }}>
                                  {fu.type}
                                </span>
                                <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                                  Event: <strong>{fu.event}</strong> &bull; {fu.date || todayStr} {fu.time}
                                </span>
                              </div>
                              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)', marginTop: 2 }}>
                                {fu.note}
                              </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              {fu.status === 'PENDING' && (
                                <button
                                  type="button"
                                  className="erp-btn"
                                  style={{ height: 26, fontSize: 11, padding: '0 8px', color: '#10b981' }}
                                  onClick={() => {
                                    setFollowUpList(followUpList.map(f => f.id === fu.id ? { ...f, status: 'DONE' } : f));
                                    addAuditLog('DONE_FOLLOW_UP', `Follow-up ${fu.type} ditandai selesai.`);
                                    notify(`Follow-up ${fu.type} ditandai selesai!`, true);
                                  }}
                                >
                                  <Check size={12} /> Selesai
                                </button>
                              )}
                              <button
                                type="button"
                                className="erp-btn-icon"
                                style={{ width: 26, height: 26, color: '#ef4444' }}
                                onClick={() => {
                                  setDeletionFollowUpTarget(fu);
                                  setDeletionReason('');
                                }}
                                title="Hapus jadwal follow-up"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div style={{ borderTop: '1px dashed var(--border)', paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="erp-btn erp-btn-primary"
                      style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      onClick={() => setShowAddFollowUpModal(true)}
                    >
                      <Plus size={13} />
                      <span>Tambah Follow-up Baru</span>
                    </button>
                    <button
                      type="button"
                      className="erp-btn"
                      onClick={() => setShowFollowUpModal(false)}
                    >
                      Tutup
                    </button>
                  </div>
                </>
              )}

              {followUpModalTab === 'logs' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
                  {followUpDeletionLogs.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '24px 10px', color: 'var(--text-sub)', fontSize: 12 }}>
                      Belum ada catatan penghapusan follow up.
                    </div>
                  ) : (
                    followUpDeletionLogs.map(log => (
                      <div
                        key={log.id}
                        style={{
                          padding: '10px 14px',
                          borderRadius: 8,
                          border: '1px solid rgba(239, 68, 68, 0.25)',
                          background: 'rgba(239, 68, 68, 0.04)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                          <span style={{ fontWeight: 700, color: '#ef4444' }}>{log.targetName}</span>
                          <span style={{ color: 'var(--text-sub)' }}>{log.deletedAt}</span>
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-main)' }}>
                          Dihapus oleh: <strong>{log.deletedBy}</strong> &bull; Alasan: <em>"{log.reason}"</em>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6b. ADD FOLLOW UP FORM MODAL */}
      {showAddFollowUpModal && (
        <div className="erp-overlay" style={{ zIndex: 122000 }} onClick={() => setShowAddFollowUpModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 460, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={18} color="#f59e0b" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Tambah Jadwal Follow Up</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowAddFollowUpModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Jenis Follow Up</label>
                <select
                  className="erp-select"
                  value={newFollowUp.type}
                  onChange={e => setNewFollowUp({ ...newFollowUp, type: e.target.value })}
                >
                  {DEFAULT_FOLLOW_UP_TYPES.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Trigger Event PMS</label>
                  <select
                    className="erp-select"
                    value={newFollowUp.event}
                    onChange={e => setNewFollowUp({ ...newFollowUp, event: e.target.value })}
                  >
                    {DEFAULT_FOLLOW_UP_EVENTS.map(ev => (
                      <option key={ev} value={ev}>{ev}</option>
                    ))}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tanggal Pelaksanaan</label>
                  <input
                    type="date"
                    className="erp-input"
                    value={newFollowUp.date}
                    onChange={e => setNewFollowUp({ ...newFollowUp, date: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-field">
                <label className="erp-label">Jam Target</label>
                <input
                  type="time"
                  className="erp-input"
                  value={newFollowUp.time}
                  onChange={e => setNewFollowUp({ ...newFollowUp, time: e.target.value })}
                />
              </div>

              <div className="erp-field">
                <label className="erp-label">Catatan / Instruksi Tindak Lanjut *</label>
                <textarea
                  className="erp-input"
                  rows={3}
                  placeholder="Misal: Tagih uang muka tunai / Hubungi sopir bandara..."
                  value={newFollowUp.note}
                  onChange={e => setNewFollowUp({ ...newFollowUp, note: e.target.value })}
                />
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowAddFollowUpModal(false)}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleAddFollowUp}>
                Simpan Follow Up
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6c. FOLLOW UP DELETE CONFIRMATION MODAL */}
      {deletionFollowUpTarget && (
        <div className="erp-overlay" style={{ zIndex: 123000 }} onClick={() => setDeletionFollowUpTarget(null)}>
          <div className="erp-modal" style={{ maxWidth: 440, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Trash2 size={18} color="#ef4444" />
                <span style={{ fontSize: 15, fontWeight: 700, color: '#ef4444' }}>Konfirmasi Hapus Follow Up</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setDeletionFollowUpTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                Target: <strong>{deletionFollowUpTarget.type}</strong> &bull; "{deletionFollowUpTarget.note}"
              </div>
              <div className="erp-field">
                <label className="erp-label">Nama Petugas *</label>
                <input
                  type="text"
                  className="erp-input"
                  value={deletionUserName}
                  onChange={e => setDeletionUserName(e.target.value)}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label">Alasan Penghapusan (Wajib Audit Log) *</label>
                <textarea
                  className="erp-input"
                  rows={2}
                  placeholder="Misal: Tamu batalkan permintaan wakeup call..."
                  value={deletionReason}
                  onChange={e => setDeletionReason(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setDeletionFollowUpTarget(null)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn"
                style={{ background: '#ef4444', color: '#fff' }}
                onClick={confirmDeleteFollowUp}
              >
                Hapus &amp; Catat Audit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. WAKE UP CALL SCHEDULE MODAL */}
      {showWakeUpCallModal && (
        <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={() => setShowWakeUpCallModal(false)}>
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
                <label className="erp-label">Tanggal &amp; Jam (Date &amp; Time)</label>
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

      {/* 8. GROUP BOOKING MODAL */}
      {showGroupModal && (
        <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={() => setShowGroupModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 520, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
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
                  onChange={e => {
                    setIsGroupBooking(e.target.checked);
                    addAuditLog('GROUP_TOGGLE', `Status group diubah ke: ${e.target.checked ? 'AKTIF' : 'NON-AKTIF'}`);
                  }}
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
                      <label className="erp-label">Contact Person (PIC)</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={groupData.contactPerson}
                        onChange={e => setGroupData({ ...groupData, contactPerson: e.target.value })}
                        placeholder="Nama &amp; Nomor HP PIC"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={() => setShowGroupModal(false)}>
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. CHANGE STAY MODAL */}
      {showChangeStayModal && (
        <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={() => setShowChangeStayModal(false)}>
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

      {/* 10. CHANGE ROOM MODAL (ROOM MOVE) */}
      {showChangeRoomModal && (
        <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={() => setShowChangeRoomModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 540, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ArrowLeftRight size={18} color="#2563eb" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Change Room (Pindah Kamar)</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowChangeRoomModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                Kamar saat ini: <strong>{selectedRoom?.room_number || initialRoomNumber || '101'} ({selectedRoom?.room_type_name || 'Standard'})</strong>
              </div>

              <div className="erp-field">
                <label className="erp-label">Pilih Kamar Pengganti (Vacant)</label>
                <select
                  className="erp-select"
                  value={targetChangeRoomId}
                  onChange={e => setTargetChangeRoomId(e.target.value)}
                >
                  <option value="">-- Pilih Kamar Tersedia --</option>
                  {allRooms
                    .filter(r => r.front_desk_status === 'vacant' && r.id !== selectedRoom?.id)
                    .map((r, idx) => (
                      <option key={`res-change-rm-${r.id || r.room_number}-${idx}`} value={r.id}>
                        Kamar {r.room_number} - {r.room_type_name} (Rp {(r.base_rate || nightlyRate).toLocaleString('id-ID')})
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

      {/* 11. ADD SETTLEMENT MODAL (ADVANCE DEPOSIT) */}
      {showAddSettlementModal && (
        <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={() => setShowAddSettlementModal(false)}>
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
                  <option value="City Ledger">City Ledger / Corporate</option>
                </select>
              </div>

              <div className="erp-field">
                <label className="erp-label">Nomor Referensi / Approval Code</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Contoh: APPR-998124 / Bilyet Giro"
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

      {/* 12. ADD EXTRA CHARGE MODAL */}
      {showAddExtraChargeModal && (
        <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={() => setShowAddExtraChargeModal(false)}>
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
                    if (e.target.value === 'Buffet Breakfast') setExtraChargePrice(150000);
                  }}
                >
                  <option value="Extra Bed">Extra Bed (Rp 250.000)</option>
                  <option value="Airport Shuttle">Airport Shuttle (Rp 350.000)</option>
                  <option value="Laundry Express">Laundry Express (Rp 120.000)</option>
                  <option value="Minibar Snack">Minibar Snack (Rp 50.000)</option>
                  <option value="Buffet Breakfast">Buffet Breakfast (Rp 150.000)</option>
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

      {/* 13. AUDIT TRAIL HISTORY MODAL */}
      {showAuditTrailModal && (
        <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={() => setShowAuditTrailModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 640, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <History size={18} color="#6366f1" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Audit Trail Activity History</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowAuditTrailModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '14px 20px', maxHeight: '60vh', overflowY: 'auto' }}>
              <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: 'var(--surface-hover)' }}>
                    <th style={{ padding: '6px 10px', textAlign: 'left', width: 140 }}>Timestamp</th>
                    <th style={{ padding: '6px 10px', textAlign: 'left', width: 120 }}>Petugas / User</th>
                    <th style={{ padding: '6px 10px', textAlign: 'left', width: 130 }}>Aksi</th>
                    <th style={{ padding: '6px 10px', textAlign: 'left' }}>Keterangan / Log</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map(log => (
                    <tr key={log.id}>
                      <td style={{ padding: '6px 10px', fontFamily: 'monospace', fontSize: 11, color: 'var(--text-sub)' }}>
                        {log.timestamp}
                      </td>
                      <td style={{ padding: '6px 10px', fontWeight: 600 }}>
                        {log.user}
                      </td>
                      <td style={{ padding: '6px 10px' }}>
                        <span className="chip chip-info" style={{ fontSize: 10 }}>{log.action}</span>
                      </td>
                      <td style={{ padding: '6px 10px', color: 'var(--text-main)' }}>
                        {log.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', background: 'var(--surface)' }}>
              <button type="button" className="erp-btn erp-btn-primary" onClick={() => setShowAuditTrailModal(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 14. EMAIL VOUCHER MODAL */}
      {showEmailVoucherModal && (
        <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={() => setShowEmailVoucherModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 480, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Mail size={18} color="#2563eb" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Email Reservation Voucher</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowEmailVoucherModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Email Penerima *</label>
                <input
                  type="email"
                  className="erp-input"
                  placeholder="tamu@example.com"
                  value={emailTarget}
                  onChange={e => setEmailTarget(e.target.value)}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label">Subjek Email</label>
                <input
                  type="text"
                  className="erp-input"
                  value={emailSubject}
                  onChange={e => setEmailSubject(e.target.value)}
                />
              </div>
              <div style={{ padding: '10px 12px', background: 'var(--surface-hover)', borderRadius: 6, fontSize: 11.5, color: 'var(--text-sub)' }}>
                Rincian reservasi akan dibuka di aplikasi email komputer ini. Anda yang menekan tombol kirim.
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowEmailVoucherModal(false)}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleSendEmailVoucher}>
                <Send size={13} /> Buka di Email
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 15. FOREIGN CURRENCY MODAL */}
      {showForeignCurrencyModal && (
        <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={() => setShowForeignCurrencyModal(false)}>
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
                Total tagihan kamar (Total: <strong>Rp {calculations.grandTotal.toLocaleString('id-ID')}</strong> | Sisa: <strong>Rp {calculations.balanceDue.toLocaleString('id-ID')}</strong>) dikonversi ke mata uang asing berdasarkan Master Kurs hotel hari ini:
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
                    {currencies.filter(c => c.code !== 'IDR').map(c => (
                      <tr key={c.code} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '8px 12px', fontWeight: 600 }}>{c.code} - {c.name}</td>
                        <td style={{ padding: '8px 12px', color: 'var(--text-sub)' }}>Rp {c.rate.toLocaleString('id-ID')}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>
                          {c.code} {(calculations.grandTotal / c.rate).toFixed(2)}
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

      {/* 16. VOID RESERVATION CONFIRMATION MODAL */}
      {showVoidModal && (
        <div className="erp-overlay" style={{ zIndex: 121000 }} onClick={() => setShowVoidModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 440, padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldAlert size={18} color="#ef4444" />
                <span style={{ fontSize: 15, fontWeight: 700, color: '#ef4444' }}>Batalkan Draf Reservasi</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setShowVoidModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                Reservasi ini belum disimpan. Menutup draf akan menghapus semua isian di formulir.
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 8, background: 'var(--surface)' }}>
              <button type="button" className="erp-btn" onClick={() => setShowVoidModal(false)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn"
                style={{ background: '#ef4444', color: '#fff' }}
                onClick={handleVoidReservation}
              >
                Tutup Draf
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

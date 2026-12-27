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
  Building, MapPin, Tag, ListFilter, SlidersHorizontal, CheckCircle
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { useGuestBlock } from '@/components/hotel/useGuestBlock';
import { defaultBusinessSource } from '@/lib/hotelStaff';
import { useStayOccupancy } from '@/lib/useStayOccupancy';
import { useHotelToday } from '@/lib/hotelBusinessDate';
import { splitNights, useStayOptions, useTariffQuotes } from '@/lib/useStayTariff';
import { hotelContactLine, hotelTitle, useHotelIdentity } from '@/lib/hotelIdentity';
import { paymentMethodOf } from '@/lib/hotelPayment';
import { DEFAULT_TAX_RATES, nightlyRatesPayload, priceNights, ratesPerNight, taxRatesFromConfig, type NightRates } from '@/lib/stayRules';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

// Date Helpers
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

export interface BookingWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (result?: any) => void;
  timelineReservations?: any[];
  timelineRooms?: any[];
  initialGroupBooking?: any;
}

export type ToastType = 'success' | 'warning' | 'info' | 'error';

/** Jumlah tamu dewasa per kamar grup, dikirim ke server dan dipakai menghitung tarifnya */
const GROUP_ROOM_ADULTS = 2;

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
  overbooking_percent?: number;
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
}

interface BusinessSourceItem {
  id: string;
  code: string;
  name: string;
  market_place?: string;
  commission_plan?: string;
  commission_value?: number;
  has_special_rate?: boolean;
  special_rate?: number;
}

export interface GroupRoomItem {
  id: string;
  reservation_id?: string;
  room_type_id: string;
  room_type_name: string;
  room_id?: string | null;
  room_number?: string | null;
  guest_name: string;
  status: 'active' | 'confirmed' | 'in_house' | 'cancelled' | 'no_show' | 'void';
  rate: number;
  check_in_date: string;
  check_out_date: string;
  nights: number;
}

const DEFAULT_MARKET_PLACES = [
  'Travel Agent',
  'OTA (Online Travel Agent)',
  'Web Reservation',
  'Corporate / B2B',
  'Government / BUMN',
  'Taxi / Airport Transporter',
  'Direct Front Desk',
  'Event / Wedding Organizer'
];

const COMMISSION_PLANS = [
  { id: 'percent_all_night', label: '% of all Night', unit: '%' },
  { id: 'percent_first_night', label: '% of first Night', unit: '%' },
  { id: 'fixed_per_night', label: 'Fixed amount per night', unit: 'Rp' },
  { id: 'fixed_per_stay', label: 'Fixed amount per stay', unit: 'Rp' }
];

const DISCOUNT_PLANS = [
  { id: 'none', name: 'No Discount', type: 'percent', val: 0 },
  { id: 'corp_10', name: 'Corporate Special (10%)', type: 'percent', val: 10 },
  { id: 'group_15', name: 'Group Booking Tier 1 (15%)', type: 'percent', val: 15 },
  { id: 'group_20', name: 'Mega Group Volume (20%)', type: 'percent', val: 20 },
  { id: 'gov_10', name: 'Government Rate (10%)', type: 'percent', val: 10 },
  { id: 'custom_pct', name: 'Custom Discount (%)', type: 'percent', val: 5 },
  { id: 'custom_amt', name: 'Custom Amount (Rp)', type: 'amount', val: 100000 }
];

// Tetap satu objek agar hook tidak menganggap datanya berubah di setiap render
const NO_RESERVATIONS: any[] = [];

export default function BookingWizard({
  isOpen,
  onClose,
  onSuccess,
  timelineReservations: onScreenReservations = NO_RESERVATIONS,
  timelineRooms = [],
  initialGroupBooking
}: BookingWizardProps) {
  // Permission gate — standar Anvieo ERP
  const { canCreate, canUpdate, canDelete, canPrint, canVoid } = usePerm('/hotel/stay-view');
  const guestBlock = useGuestBlock();
  // Navigation State
  // 1: Select Booking Info, 2: Select Business Source, 3: Enter General Info, 4: Select Room(s), 5: Group Management Drawer
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [isManagementDrawerOpen, setIsManagementDrawerOpen] = useState(false);

  // Master Data States
  const [loadingMasters, setLoadingMasters] = useState(false);
  const [rateTypes, setRateTypes] = useState<RateTypeItem[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomTypeItem[]>([]);
  const [fetchedRooms, setAllRooms] = useState<RoomItem[]>([]);
  const allRooms: RoomItem[] = timelineRooms.length > 0 ? timelineRooms : fetchedRooms;
  const [taxRates, setTaxRates] = useState(DEFAULT_TAX_RATES);
  const [businessSources, setBusinessSources] = useState<BusinessSourceItem[]>([]);
  const [marketPlaces, setMarketPlaces] = useState<string[]>(DEFAULT_MARKET_PLACES);
  const [guestDatabase, setGuestDatabase] = useState<any[]>([]);

  // Toast Notification
  const [toast, setToast] = useState<{ msg: string; ok: boolean; title?: string } | null>(null);
  const notify = (msg: string, ok: boolean = true, title?: string) => {
    setToast({ msg, ok, title });
    setTimeout(() => setToast(null), 4000);
  };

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

  // ═══════════════════════════════════════════════════════════════
  // SCREEN 1: SELECT BOOKING INFO
  // ═══════════════════════════════════════════════════════════════
  const todayStr = useHotelToday();
  const hotel = useHotelIdentity();
  const tomorrowStr = addDaysToYmd(todayStr, 1);

  const [checkInDate, setCheckInDate] = useState<string>(todayStr);
  const [checkOutDate, setCheckOutDate] = useState<string>(tomorrowStr);
  const { reservations: timelineReservations, conflictOf } = useStayOccupancy(isOpen, checkInDate, checkOutDate, onScreenReservations);

  const [nights, setNights] = useState<number>(1);
  const [rateTypeId, setRateTypeId] = useState<string>('');
  const [rateTypeDuration, setRateTypeDuration] = useState<number>(1);

  // Discount Plan
  const [selectedDiscountPlanId, setSelectedDiscountPlanId] = useState<string>('none');
  const [discountType, setDiscountType] = useState<'percent' | 'amount'>('percent');
  const [discountValue, setDiscountValue] = useState<number>(0);

  // Confirm Status (default active per txt line 38)
  const [isConfirmed, setIsConfirmed] = useState<boolean>(true);

  // Release Before & Release Amount
  const [isReleaseBeforeActive, setIsReleaseBeforeActive] = useState<boolean>(false);
  const [releaseBeforeDays, setReleaseBeforeDays] = useState<number>(3);
  const [releaseAmountPercent, setReleaseAmountPercent] = useState<number>(30);

  // Tax Exempt
  const [taxExemptLuxury, setTaxExemptLuxury] = useState<boolean>(false);
  const [taxExemptVat, setTaxExemptVat] = useState<boolean>(false);
  const [taxExemptService, setTaxExemptService] = useState<boolean>(false);

  // Inclusive / Exclusive Tax
  const [isCompRate, setIsCompRate] = useState<boolean>(false);
  const [rateMode, setRateMode] = useState<'inclusive' | 'exclusive'>('inclusive');
  const [baseOfferedRate, setBaseOfferedRate] = useState<number>(0);
  const [savedNonCompRate, setSavedNonCompRate] = useState<number>(0);

  // ═══════════════════════════════════════════════════════════════
  // SCREEN 2: SELECT BUSINESS SOURCE
  // ═══════════════════════════════════════════════════════════════
  const [selectedBusinessSourceId, setSelectedBusinessSourceId] = useState<string>('');
  const [marketPlace, setMarketPlace] = useState<string>('Direct Front Desk');
  const [commissionPlan, setCommissionPlan] = useState<string>('percent_all_night');
  const [commissionValue, setCommissionValue] = useState<number>(0);
  const [voucherNo, setVoucherNo] = useState<string>('');
  const [applySourceRate, setApplySourceRate] = useState<boolean>(false);

  // ═══════════════════════════════════════════════════════════════
  // SCREEN 3: ENTER GENERAL INFORMATION
  // ═══════════════════════════════════════════════════════════════
  const [bookedBy, setBookedBy] = useState<string>('');
  const [salutation, setSalutation] = useState<string>('Mr.');
  const [primaryContactName, setPrimaryContactName] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [contactEmail, setContactEmail] = useState<string>('');
  const [companyName, setCompanyName] = useState<string>('');
  const [idType, setIdType] = useState<string>('KTP');
  const [idNumber, setIdNumber] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [remarks, setRemarks] = useState<{
    res: string;
    guest: string;
    billing: string;
  }>({
    res: '',
    guest: '',
    billing: ''
  });

  // Guest Search Modal
  const [isGuestSearchOpen, setIsGuestSearchOpen] = useState(false);
  const [guestSearchQuery, setGuestSearchQuery] = useState('');

  // ═══════════════════════════════════════════════════════════════
  // SCREEN 4: SELECT ROOM(S) MATRIX & OVERBOOKING
  // ═══════════════════════════════════════════════════════════════
  // Mapping room_type_id -> number of rooms requested
  const [roomQuantities, setRoomQuantities] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Group Booking Confirmation Result
  const [groupConfirmationNo, setGroupConfirmationNo] = useState<string>('');
  const [groupCreatedRooms, setGroupCreatedRooms] = useState<GroupRoomItem[]>([]);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState<boolean>(false);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState<boolean>(false);

  // ═══════════════════════════════════════════════════════════════
  // SCREEN 5: GROUP MANAGEMENT SCREEN
  // ═══════════════════════════════════════════════════════════════
  const [managementTab, setManagementTab] = useState<'rooms' | 'general' | 'remarks' | 'financial'>('rooms');
  const [roomFilterStatus, setRoomFilterStatus] = useState<'all' | 'active' | 'cancelled' | 'no_show' | 'void'>('active');
  const [selectedGroupRoomIds, setSelectedGroupRoomIds] = useState<Set<string>>(new Set());

  // Room Assignment Modal
  const [assignRoomModalItem, setAssignRoomModalItem] = useState<GroupRoomItem | null>(null);
  const [assignSelectedRoomNumber, setAssignSelectedRoomNumber] = useState<string>('');

  // Group Deposit State
  const [groupDepositAmount, setGroupDepositAmount] = useState<number>(0); // yang sudah tercatat di folio
  const [depositInput, setDepositInput] = useState<number>(0);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [depositPaymentMethod, setDepositPaymentMethod] = useState<string>('Bank Transfer (BCA)');

  // ─────────────────────────────────────────────────────────────
  // MASTER DATA FETCHING
  // ─────────────────────────────────────────────────────────────
  const fetchAllMasterData = useCallback(async () => {
    setLoadingMasters(true);
    try {
      const [rtRes, rtypesRes, roomsRes, bsRes, guestsRes, taxRes] = await Promise.all([
        api.get('/hotel/rate-types').catch(() => []),
        api.get('/hotel/room-types').catch(() => []),
        api.get('/hotel/rooms').catch(() => []),
        api.get('/hotel/configuration/business-sources').catch(() => []),
        api.get('/hotel/guests').catch(() => []),
        api.get('/hotel/configuration/rental-tax').catch(() => null)
      ]);
      setTaxRates(taxRatesFromConfig(taxRes?.active_config?.taxes_json));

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
      setAllRooms(Array.isArray(roomsRes) ? roomsRes : []);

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
      setMarketPlace(firstSource?.market_place?.trim() || mpList[0]);

      // Guest Database
      setGuestDatabase(Array.isArray(guestsRes) ? guestsRes : []);
    } catch (err) {
      console.error('Error fetching master data for BookingWizard:', err);
    } finally {
      setLoadingMasters(false);
    }
  }, []);

  // Hanya saat dibuka: penyegaran Stay View di belakang tidak boleh mengosongkan isian
  const wasOpenRef = useRef(false);
  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (justOpened) {
      fetchAllMasterData();
      if (!initialGroupBooking) {
        setWizardStep(1);
        setIsManagementDrawerOpen(false);
        setGroupConfirmationNo('');
        setRoomQuantities({});
      } else {
        // Load initial group booking for management
        setGroupConfirmationNo(initialGroupBooking.group_no || '');
        setBookedBy(initialGroupBooking.booked_by || '');
        setCheckInDate(initialGroupBooking.check_in_date || todayStr);
        setCheckOutDate(initialGroupBooking.check_out_date || tomorrowStr);
        setIsManagementDrawerOpen(true);
      }
    }
  }, [isOpen, initialGroupBooking, fetchAllMasterData, todayStr, tomorrowStr]);

  // ─────────────────────────────────────────────────────────────
  // DATE & DURATION CHANGE HANDLERS
  // ─────────────────────────────────────────────────────────────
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

  const handleDiscountPlanChange = (planId: string) => {
    if (!guardPerm(canUpdate, 'mengubah diskon')) return;
    setSelectedDiscountPlanId(planId);
    const plan = DISCOUNT_PLANS.find(p => p.id === planId);
    if (plan) {
      setDiscountType(plan.type as any);
      setDiscountValue(plan.val);
    }
  };

  const handleToggleCompRate = (active: boolean) => {
    if (!guardPerm(canUpdate, 'mengubah tipe tarif (comp rate)')) return;
    setIsCompRate(active);
    if (active) {
      if (baseOfferedRate > 0) setSavedNonCompRate(baseOfferedRate);
      setBaseOfferedRate(0);
    } else {
      setBaseOfferedRate(savedNonCompRate);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // BUSINESS SOURCE SELECTOR
  // ─────────────────────────────────────────────────────────────
  const handleSelectBusinessSource = (bsId: string) => {
    setSelectedBusinessSourceId(bsId);
    const found = businessSources.find(b => b.id === bsId);
    if (found) {
      if (found.market_place) setMarketPlace(found.market_place);
      if (found.commission_plan) setCommissionPlan(found.commission_plan);
      if (found.commission_value !== undefined) setCommissionValue(found.commission_value);
      if (found.has_special_rate && found.special_rate) {
        setApplySourceRate(true);
        setBaseOfferedRate(found.special_rate);
      }
    }
  };

  // ─────────────────────────────────────────────────────────────
  // GUEST SEARCH AUTO-FILL
  // ─────────────────────────────────────────────────────────────
  const filteredGuestList = useMemo(() => {
    if (!guestSearchQuery.trim()) return guestDatabase.slice(0, 15);
    const q = guestSearchQuery.toLowerCase();
    return guestDatabase.filter(g =>
      (g.full_name || `${g.first_name || ''} ${g.last_name || ''}`).toLowerCase().includes(q) ||
      (g.phone || '').includes(q) ||
      (g.company_name || '').toLowerCase().includes(q) ||
      (g.id_number || '').includes(q)
    );
  }, [guestDatabase, guestSearchQuery]);

  const handleSelectGuestFromDb = (guest: any) => {
    const name = guest.full_name || `${guest.first_name || ''} ${guest.last_name || ''}`.trim();
    setBookedBy(name);
    setPrimaryContactName(name);
    if (guest.salutation) setSalutation(guest.salutation);
    if (guest.phone) setContactPhone(guest.phone);
    if (guest.email) setContactEmail(guest.email);
    if (guest.company_name) setCompanyName(guest.company_name);
    if (guest.id_type) setIdType(guest.id_type);
    if (guest.id_number) setIdNumber(guest.id_number);
    if (guest.address) setAddress(guest.address);
    if (guest.city) setCity(guest.city);
    setIsGuestSearchOpen(false);
    notify(`Data tamu ${name} berhasil dimuat ke formulir!`, true, 'Auto-Fill Berhasil');
  };

  // ─────────────────────────────────────────────────────────────
  // ROOM MATRIX & OVERBOOKING CALCULATIONS (SCREEN 4)
  // ─────────────────────────────────────────────────────────────
  const stayOptions = useStayOptions(isOpen);
  useEffect(() => {
    if (!stayOptions) return;
    setApplySourceRate(stayOptions.apply_source_rate);
    setRateMode(stayOptions.default_inclusive ? 'inclusive' : 'exclusive');
  }, [stayOptions]);
  // Tarif tiap tipe kamar dari matriks, akhir pekan, dan musim. Tarif yang diketik menggantikannya.
  const { quotes, failed: quotesFailed } = useTariffQuotes(!isOpen || isCompRate ? null : {
    checkIn: checkInDate, checkOut: checkOutDate, rateTypeId, sourceId: selectedBusinessSourceId, applySourceRate,
    adults: GROUP_ROOM_ADULTS, mode: rateMode
  });
  const roomInventoryMatrix = useMemo(() => {
    return roomTypes.map(rt => {
      // Configured rooms of this type
      const matchingRooms = allRooms.filter(r =>
        r.room_type_id === rt.id || r.room_type_name === rt.name
      );
      const totalRoomsCount = matchingRooms.length;
      const freeRooms = matchingRooms.filter(r => !conflictOf(r, checkInDate, checkOutDate));
      // Reservasi tanpa nomor kamar tetap memakai jatah tipe kamarnya
      const unassignedCount = timelineReservations.filter(res =>
        !res.room_id && !res.room_number &&
        !['cancelled', 'void', 'no_show', 'checked_out'].includes(res.status) &&
        (res.room_type_id === rt.id || res.room_type_name === rt.name) &&
        res.check_in_date < checkOutDate && res.check_out_date > checkInDate
      ).length;
      const availableCount = Math.max(0, freeRooms.length - unassignedCount);

      // Overbooking policy
      const obPercent = Number(rt.overbooking_percent ?? 0);
      const overbookingRoomsCount = Math.floor(totalRoomsCount * (obPercent / 100));
      const effectiveCapacity = availableCount + overbookingRoomsCount;

      const quoted = quotes?.[rt.id]?.nights;
      const offer = isCompRate || baseOfferedRate > 0 || !quoted?.some(n => n.rate > 0)
        ? { rate: isCompRate ? 0 : baseOfferedRate || Number(rt.base_rate || 0), nightRates: {} }
        : splitNights(quoted);
      const nightly = ratesPerNight(checkInDate, nights, offer.rate, offer.nightRates).map(n => n.rate);
      const stayTotal = nightly.reduce((sum, rate) => sum + rate, 0);
      const ratePerNight = stayTotal / nightly.length;
      const requestedQty = roomQuantities[rt.id] || 0;

      return {
        room_type_id: rt.id,
        room_type_name: rt.name,
        total_rooms: totalRoomsCount,
        free_rooms: freeRooms,
        available_rooms: availableCount,
        overbooking_percent: obPercent,
        overbooking_rooms: overbookingRoomsCount,
        effective_capacity: effectiveCapacity,
        rate: ratePerNight,
        offer,
        qty: requestedQty,
        is_overbooked: requestedQty > availableCount,
        subtotal_nightly: requestedQty * ratePerNight,
        subtotal_stay: requestedQty * stayTotal
      };
    });
  }, [roomTypes, allRooms, timelineReservations, conflictOf, checkInDate, checkOutDate, nights, isCompRate, quotes, baseOfferedRate, roomQuantities]);

  const totalRoomsBooked = useMemo(() => {
    return Object.values(roomQuantities).reduce((acc, q) => acc + (q || 0), 0);
  }, [roomQuantities]);

  const totalStayAmount = useMemo(() => {
    return roomInventoryMatrix.reduce((acc, row) => acc + row.subtotal_stay, 0);
  }, [roomInventoryMatrix]);

  // Discount calculation
  const discountAmount = useMemo(() => {
    if (selectedDiscountPlanId === 'none' || discountValue <= 0) return 0;
    if (discountType === 'percent') {
      return (totalStayAmount * discountValue) / 100;
    }
    return Math.min(totalStayAmount, discountValue * totalRoomsBooked);
  }, [totalStayAmount, selectedDiscountPlanId, discountValue, discountType, totalRoomsBooked]);

  // Tarif per malam satu kamar setelah diskon grup; dikirim apa adanya ke server
  const offeredRate = (rate: number) => {
    if (selectedDiscountPlanId === 'none' || discountValue <= 0) return rate;
    const cut = discountType === 'percent' ? (rate * discountValue) / 100 : discountValue / nights;
    return Math.max(0, Math.round((rate - cut) * 100) / 100);
  };
  const discounted = (offer: { rate: number; nightRates: NightRates }) => ({
    rate: offeredRate(offer.rate),
    nightRates: Object.fromEntries(Object.entries(offer.nightRates).map(([date, rate]) => [date, offeredRate(rate)]))
  });

  const groupPrice = roomInventoryMatrix.reduce(
    (sum, row) => {
      if (row.qty <= 0) return sum;
      const { rate, nightRates } = discounted(row.offer);
      const price = priceNights({
        nightly: ratesPerNight(checkInDate, nights, rate, nightRates),
        rates: taxRates,
        inclusive: rateMode === 'inclusive',
        exempt: { service: taxExemptService, vat: taxExemptVat, luxury: taxExemptLuxury }
      });
      return {
        service: sum.service + price.service * row.qty,
        vat: sum.vat + price.vat * row.qty,
        luxury: sum.luxury + price.luxury * row.qty,
        total: sum.total + price.grandTotal * row.qty
      };
    },
    { service: 0, vat: 0, luxury: 0, total: 0 }
  );
  const totalServiceCharge = groupPrice.service;
  const totalVat = groupPrice.vat;
  const totalLuxury = groupPrice.luxury;
  const grandTotal = groupPrice.total;

  const requiredDeposit = (isReleaseBeforeActive && releaseAmountPercent > 0)
    ? (grandTotal * releaseAmountPercent) / 100
    : 0;

  // ─────────────────────────────────────────────────────────────
  // BOOKING EXECUTION (BOOK & CLOSE or BOOK & CONTINUE)
  // ─────────────────────────────────────────────────────────────
  const executeBooking = async (continueToManagement: boolean) => {
    if (!guardPerm(canCreate, 'membuat booking OTA')) return;
    if (totalRoomsBooked <= 0) {
      notify('Tentukan jumlah kamar yang ingin dipesan pada minimal satu Tipe Kamar (Step 4)!', false, 'Peringatan Kamar');
      return;
    }
    if (!bookedBy.trim()) {
      notify('Isi nama pemesan / penanggung jawab (Booked By) pada Step 3!', false, 'Peringatan Pemesan');
      setWizardStep(3);
      return;
    }

    setSubmitting(true);
    try {
      const rooms = roomInventoryMatrix.flatMap(row => {
        const { rate, nightRates } = discounted(row.offer);
        return Array.from({ length: row.qty }, (_, i) => ({
          room_type_id: row.room_type_id,
          // Kelebihan dari kamar kosong disimpan tanpa nomor kamar (overbooking)
          room_id: i < row.available_rooms ? row.free_rooms[i]?.id || null : null,
          nightly_rate: rate,
          nightly_rates: nightlyRatesPayload(checkInDate, nights, rate, nightRates),
          num_adults: GROUP_ROOM_ADULTS,
          num_children: 0
        }));
      });
      const res = await guestBlock.post<{ group_no: string; grand_total: number; reservations: any[] }>('/hotel/reservations/group', {
        guest_name: bookedBy.trim(),
        guest_phone: contactPhone || '-',
        guest_email: contactEmail || undefined,
        guest_id_number: idNumber || undefined,
        check_in_date: checkInDate,
        check_out_date: checkOutDate,
        meal_plan: 'EP',
        booking_source: businessSources.find(s => s.id === selectedBusinessSourceId)?.name || marketPlace,
        rate_mode: rateMode,
        tax_exempt: { service: taxExemptService, vat: taxExemptVat, luxury: taxExemptLuxury },
        special_requests: remarks.res || remarks.guest || undefined,
        other_information: {
          booked_by: bookedBy,
          company_name: companyName,
          market_place: marketPlace,
          primary_contact_name: primaryContactName,
          rate_type_id: rateTypeId,
          discount_plan: selectedDiscountPlanId,
          discount_amount: discountAmount,
          commission_plan: commissionPlan,
          commission_value: commissionValue,
          voucher_no: voucherNo,
          release_before_days: isReleaseBeforeActive ? releaseBeforeDays : 0,
          release_amount_percent: releaseAmountPercent,
          required_deposit: requiredDeposit,
          is_comp_rate: isCompRate,
          remarks
        },
        rooms
      });

      setGroupConfirmationNo(res.group_no);
      setGroupCreatedRooms(res.reservations.map(r => ({
        id: r.id,
        reservation_id: r.id,
        room_type_id: r.room_type_id,
        room_type_name: roomTypes.find(t => t.id === r.room_type_id)?.name || '-',
        room_id: r.room_id,
        room_number: r.room_number,
        guest_name: r.guest_name,
        status: r.status,
        rate: Number(r.grand_total) / nights,
        check_in_date: checkInDate,
        check_out_date: checkOutDate,
        nights
      })));

      notify(
        `Group Booking berhasil didaftarkan! No Konfirmasi: ${res.group_no} (${res.reservations.length} Kamar)`,
        true,
        'Group Booking Berhasil'
      );
      if (onSuccess) onSuccess({ group_no: res.group_no, total_rooms: res.reservations.length });

      if (continueToManagement) {
        setIsManagementDrawerOpen(true);
      } else {
        setIsSuccessModalOpen(true);
      }
    } catch (err) {
      notify(apiErrorMessage(err, 'Gagal menyimpan booking.'), false, 'Booking Belum Tersimpan');
    } finally {
      setSubmitting(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // GROUP MANAGEMENT OPERATIONS (SCREEN 5)
  // ─────────────────────────────────────────────────────────────
  const filteredGroupRooms = useMemo(() => {
    if (roomFilterStatus === 'all') return groupCreatedRooms;
    if (roomFilterStatus === 'active') return groupCreatedRooms.filter(r => r.status === 'confirmed' || r.status === 'in_house');
    return groupCreatedRooms.filter(r => r.status === roomFilterStatus);
  }, [groupCreatedRooms, roomFilterStatus]);

  const handleSelectAllGroupRooms = (checked: boolean) => {
    if (checked) {
      setSelectedGroupRoomIds(new Set(filteredGroupRooms.map(r => r.id)));
    } else {
      setSelectedGroupRoomIds(new Set());
    }
  };

  const handleToggleRoomSelection = (id: string) => {
    setSelectedGroupRoomIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Setiap tindakan grup dikirim per kamar; yang ditolak server disebutkan apa adanya
  const runForRooms = async (
    items: GroupRoomItem[],
    action: (item: GroupRoomItem) => Promise<Partial<GroupRoomItem>>,
    doneTitle: string
  ) => {
    if (items.length === 0) {
      notify('Tidak ada kamar yang bisa diproses.', false, doneTitle);
      return;
    }
    setSubmitting(true);
    const failed: string[] = [];
    for (const item of items) {
      try {
        const change = await action(item);
        setGroupCreatedRooms(prev => prev.map(r => (r.id === item.id ? { ...r, ...change } : r)));
      } catch (e) {
        failed.push(`${item.room_number ? `Kamar ${item.room_number}` : item.guest_name}: ${apiErrorMessage(e, 'ditolak server')}`);
      }
    }
    setSubmitting(false);
    setSelectedGroupRoomIds(new Set());
    const done = items.length - failed.length;
    notify(
      failed.length > 0 ? `${done} kamar berhasil, ${failed.length} gagal. ${failed.join(' ')}` : `${done} kamar berhasil diproses.`,
      failed.length === 0,
      doneTitle
    );
    if (done > 0 && onSuccess) onSuccess({ group_no: groupConfirmationNo });
  };

  const targetGroupRooms = () =>
    groupCreatedRooms.filter(r => r.status === 'confirmed' && (selectedGroupRoomIds.size === 0 || selectedGroupRoomIds.has(r.id)));

  // Kamar setipe yang masih kosong untuk satu anggota grup
  const candidateRooms = (item: GroupRoomItem) =>
    allRooms.filter(r =>
      (r.room_type_id === item.room_type_id || r.room_type_name === item.room_type_name) &&
      !groupCreatedRooms.some(g => g.id !== item.id && g.room_id === r.id && g.status !== 'cancelled') &&
      !conflictOf(r, item.check_in_date, item.check_out_date, item.id)
    );

  const assignRoom = async (item: GroupRoomItem, room: RoomItem) => {
    await api.patch(`/hotel/reservations/${item.id}`, { room_id: room.id });
    return { room_id: room.id, room_number: room.room_number };
  };

  // Group Action: Auto-Assign Physical Rooms to unassigned
  const handleAutoAssignAllRooms = () => {
    if (!guardPerm(canUpdate, 'melakukan auto-assign kamar')) return;
    const used = new Set<string>();
    const picks = new Map<string, RoomItem>();
    const waiting = groupCreatedRooms.filter(r => !r.room_number && r.status === 'confirmed');
    waiting.forEach(item => {
      const room = candidateRooms(item).find(r => !used.has(r.id));
      if (room) {
        used.add(room.id);
        picks.set(item.id, room);
      }
    });
    if (waiting.length === 0) {
      notify('Semua kamar dalam grup ini sudah memiliki nomor kamar.', true, 'Alokasi Kamar');
      return;
    }
    void runForRooms(waiting, async item => {
      const room = picks.get(item.id);
      if (!room) throw new Error(`Tidak ada kamar ${item.room_type_name} yang kosong pada tanggal ini.`);
      return assignRoom(item, room);
    }, 'Alokasi Kamar');
  };

  // Group Action: Mass Check-In
  const handleMassCheckIn = () => {
    if (!guardPerm(canUpdate, 'melakukan mass check-in')) return;
    void runForRooms(targetGroupRooms(), async item => {
      if (!item.room_id) throw new Error('Belum memiliki nomor kamar. Jalankan Auto-Assign dulu.');
      await guestBlock.post('/hotel/front-desk/check-in', { reservation_id: item.id, room_id: item.room_id });
      return { status: 'in_house' as const };
    }, 'Mass Check-In');
  };

  // Group Action: Mass Cancel
  const handleMassCancel = () => {
    if (!guardPerm(canVoid, 'membatalkan booking massal')) return;
    const items = targetGroupRooms();
    if (items.length > 0 && !confirm(`Batalkan ${items.length} kamar dalam grup ini?`)) return;
    let held = 0;
    void runForRooms(items, async item => {
      // Uang muka grup menumpuk di satu folio, jadi nasibnya diputuskan per kamar lewat Daftar Reservasi
      const result = await api.post<{ deposit: number }>(`/hotel/reservations/${item.id}/release`, {
        kind: 'cancelled', reason: 'Pembatalan grup', fee: 0, remainder: 'keep'
      });
      held += Number(result.deposit) || 0;
      return { status: 'cancelled' as const };
    }, 'Pembatalan Kamar').then(() => {
      if (held > 0) {
        notify(`Uang muka Rp ${fmtMoney(held)} masih tersimpan di folio. Buka Daftar Reservasi, filter Cancelled, lalu pilih Cancel untuk mengembalikan atau menghanguskannya.`, false, 'Uang Muka');
      }
    });
  };

  // Manual Assign Single Room
  const handleSaveManualRoomAssign = () => {
    if (!guardPerm(canUpdate, 'mengalokasikan kamar')) return;
    const item = assignRoomModalItem;
    const target = allRooms.find(r => r.room_number === assignSelectedRoomNumber);
    if (!item || !target) return;
    setAssignRoomModalItem(null);
    void runForRooms([item], () => assignRoom(item, target), 'Alokasi Kamar');
  };

  // Uang muka grup masuk ke folio kamar pertama yang masih aktif
  const handleSaveGroupDeposit = async () => {
    const master = groupCreatedRooms.find(r => r.status === 'confirmed' || r.status === 'in_house');
    if (depositInput <= 0) {
      notify('Jumlah deposit harus lebih dari 0.', false, 'Deposit');
      return;
    }
    if (!master) {
      notify('Tidak ada kamar aktif dalam grup ini.', false, 'Deposit');
      return;
    }
    setSubmitting(true);
    try {
      const folios = await api.get<any[]>(`/hotel/folios?reservation_id=${master.id}`);
      if (!folios?.[0]?.id) throw new Error('Folio kamar pertama tidak ditemukan.');
      await api.post(`/hotel/folios/${folios[0].id}/transactions`, {
        transaction_type: 'payment',
        category: `payment_${paymentMethodOf(depositPaymentMethod)}`,
        description: `Deposit Grup ${groupConfirmationNo} (${depositPaymentMethod})`,
        amount: depositInput
      });
      setGroupDepositAmount(prev => prev + depositInput);
      setDepositInput(0);
      setIsDepositModalOpen(false);
      notify(`Deposit Rp ${fmtMoney(depositInput)} tercatat di folio Kamar ${master.room_number || master.guest_name}.`, true, 'Deposit Berhasil');
    } catch (e) {
      notify(apiErrorMessage(e, 'Deposit gagal disimpan.'), false, 'Deposit');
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
      <LoadingOverlay loading={loadingMasters} text="Memuat master data booking OTA..." />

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
          1. WIZARD STEP MODAL (STEPS 1 - 4)
          ──────────────────────────────────────────────────────── */}
      {!isManagementDrawerOpen && (
        <div className="erp-overlay" style={{ zIndex: 110000 }} onClick={onClose}>
          <div
            className="erp-modal"
            style={{
              maxWidth: 960,
              width: '95vw',
              borderRadius: 8,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '94vh',
              background: 'var(--surface)'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header: eZee Style */}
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
                  <span>Group Booking Wizard</span>
                  <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: 'rgba(59, 130, 246, 0.1)', color: 'var(--brand)', fontWeight: 600 }}>
                    Multi-Room &amp; Overbooking Intake
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2, lineHeight: 1.35 }}>
                  This wizard guides you through making group bookings based on Room Types. Allocate multi-rooms, manage overbooking yield, and assign physical rooms later.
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

            {/* Wizard Body: Left Steps Sidebar + Right Content */}
            <div style={{ display: 'flex', flex: 1, minHeight: 490, overflow: 'hidden' }}>
              {/* Left Steps Navigation */}
              <div
                style={{
                  width: 220,
                  borderRight: '1px solid var(--border)',
                  background: 'var(--surface-hover)',
                  padding: '14px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-sub)', padding: '0 8px 6px', letterSpacing: 0.5 }}>
                  Booking Steps
                </div>

                {/* Step 1 */}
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
                  <span>Select Booking Info</span>
                </button>

                {/* Step 2 */}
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
                  <span>Select Business Source</span>
                </button>

                {/* Step 3 */}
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
                  <span>General Information</span>
                </button>

                {/* Step 4 */}
                <button
                  type="button"
                  onClick={() => setWizardStep(4)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: 'none',
                    textAlign: 'left',
                    fontSize: 12,
                    fontWeight: wizardStep === 4 ? 700 : 500,
                    background: wizardStep === 4 ? 'var(--surface)' : 'transparent',
                    color: wizardStep === 4 ? 'var(--brand)' : 'var(--text-main)',
                    boxShadow: wizardStep === 4 ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    cursor: 'pointer'
                  }}
                >
                  <span style={{ width: 18, height: 18, borderRadius: '50%', background: wizardStep === 4 ? 'var(--brand)' : 'var(--border)', color: wizardStep === 4 ? '#fff' : 'var(--text-sub)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>
                    4
                  </span>
                  <span>Select Room(s) Matrix</span>
                </button>

                {/* Concept Box (from BOOKING.TXT line 8-12) */}
                <div style={{ marginTop: 'auto', padding: 10, background: 'var(--surface)', borderRadius: 6, border: '1px solid var(--border)', fontSize: 11, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                  <div style={{ fontWeight: 700, color: 'var(--brand)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Info size={12} />
                    <span>Booking vs Reservation</span>
                  </div>
                  Booking dialokasikan berdasarkan <strong>Room Type</strong> &amp; multi-kamar. Mengizinkan overbooking yield management.
                </div>
              </div>

              {/* Right Steps Content */}
              <div style={{ flex: 1, padding: '16px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* ════════════════════════════════════════════════════════════════
                    STEP 1: SELECT BOOKING INFO
                    ════════════════════════════════════════════════════════════════ */}
                {wizardStep === 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1.5px solid var(--border)', paddingBottom: 6 }}>
                      Screen 1: Select Booking Info
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: 16, alignItems: 'stretch' }}>
                      {/* Left Door & Multi-guest Illustration */}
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
                          <div style={{ position: 'absolute', right: 8, top: '50%', width: 10, height: 10, borderRadius: '50%', background: '#2563eb' }} />
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                            <Users size={38} color="#1d4ed8" />
                            <div style={{ fontSize: 9.5, fontWeight: 800, color: '#1e40af' }}>GROUP</div>
                          </div>
                        </div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--brand)' }}>
                          Group Booking Intake
                        </div>
                      </div>

                      {/* Right Form Fields */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {/* Row 1: Arrival Date & Rate Type */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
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

                        {/* Row 3: Discount Plan & Confirm Checkbox (BOOKING.TXT line 34-39) */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <label style={{ width: 75, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                              Discount
                            </label>
                            <select
                              className="erp-select"
                              style={{ flex: 1, height: 28, fontSize: 12, padding: '2px 6px' }}
                              value={selectedDiscountPlanId}
                              onChange={e => handleDiscountPlanChange(e.target.value)}
                            >
                              {DISCOUNT_PLANS.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                              ))}
                            </select>
                            {selectedDiscountPlanId !== 'none' && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                <input
                                  type="number"
                                  className="erp-input"
                                  style={{ width: 50, height: 28, textAlign: 'center', fontSize: 12, padding: '2px' }}
                                  value={discountValue}
                                  onChange={e => setDiscountValue(Number(e.target.value) || 0)}
                                />
                                <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                                  {discountType === 'percent' ? '%' : 'Rp'}
                                </span>
                              </div>
                            )}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                              <input
                                type="checkbox"
                                checked={isConfirmed}
                                onChange={e => setIsConfirmed(e.target.checked)}
                                style={{ margin: 0, cursor: 'pointer' }}
                              />
                              <span style={{ fontWeight: 600 }}>Confirm (Active)</span>
                            </label>
                            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                              (Uncheck jika unconfirmed/tentative)
                            </span>
                          </div>
                        </div>

                        {/* Row 4: Release Before & Release Amount */}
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

                        {/* Row 5: Tax Exempt Group */}
                        <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden', background: 'var(--surface)' }}>
                          <div style={{ padding: '4px 10px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                            Tax Exempt
                          </div>
                          <div style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 20 }}>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                              <input type="checkbox" checked={taxExemptLuxury} onChange={e => setTaxExemptLuxury(e.target.checked)} style={{ margin: 0 }} />
                              <span>Luxury Tax</span>
                            </label>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                              <input type="checkbox" checked={taxExemptVat} onChange={e => setTaxExemptVat(e.target.checked)} style={{ margin: 0 }} />
                              <span>VAT</span>
                            </label>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer', userSelect: 'none', color: 'var(--text-main)' }}>
                              <input type="checkbox" checked={taxExemptService} onChange={e => setTaxExemptService(e.target.checked)} style={{ margin: 0 }} />
                              <span>Service Charge</span>
                            </label>
                          </div>
                        </div>

                        {/* Row 6: Inclusive/Exclusive Tax Group */}
                        <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden', background: 'var(--surface)' }}>
                          <div style={{ padding: '4px 10px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                              Inclusive/Exclusive Tax
                            </span>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, cursor: 'pointer', userSelect: 'none', fontWeight: 600, color: isCompRate ? '#10b981' : 'var(--text-main)' }}>
                              <input type="checkbox" checked={isCompRate} onChange={e => handleToggleCompRate(e.target.checked)} style={{ margin: 0, accentColor: '#10b981' }} />
                              <span>Comp. Rate</span>
                            </label>
                          </div>

                          <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: isCompRate ? 'not-allowed' : 'pointer', color: 'var(--text-main)' }}>
                                <input type="radio" name="bookingRateMode" disabled={isCompRate} checked={rateMode === 'inclusive'} onChange={() => setRateMode('inclusive')} style={{ margin: 0 }} />
                                <span>Rate Inclusive Tax</span>
                              </label>
                              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: isCompRate ? 'not-allowed' : 'pointer', color: 'var(--text-main)' }}>
                                <input type="radio" name="bookingRateMode" disabled={isCompRate} checked={rateMode === 'exclusive'} onChange={() => setRateMode('exclusive')} style={{ margin: 0 }} />
                                <span>Rate Exclusive Tax</span>
                              </label>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <label style={{ width: 75, fontSize: 12, fontWeight: 500, color: 'var(--text-main)', flexShrink: 0 }}>
                                Rate (Rp)
                              </label>
                              <div style={{ position: 'relative', flex: 1 }}>
                                <span style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'var(--text-muted)' }}>
                                  Rp
                                </span>
                                <input
                                  type="number"
                                  className="erp-input"
                                  disabled={isCompRate}
                                  style={{
                                    width: '100%',
                                    height: 28,
                                    fontSize: 12,
                                    paddingLeft: 30,
                                    background: isCompRate ? 'var(--surface-hover)' : undefined
                                  }}
                                  value={baseOfferedRate || ''}
                                  placeholder="Tarif hotel per tipe kamar"
                                  title="Kosongkan untuk memakai tarif hotel; isi untuk satu tarif bagi semua kamar"
                                  onChange={e => setBaseOfferedRate(Math.max(0, parseInt(e.target.value) || 0))}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ════════════════════════════════════════════════════════════════
                    STEP 2: SELECT BUSINESS SOURCE
                    ════════════════════════════════════════════════════════════════ */}
                {wizardStep === 2 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1.5px solid var(--border)', paddingBottom: 6 }}>
                      Screen 2: Select Business Source &amp; Commission Plan
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 16 }}>
                      {/* Left: Business Source List */}
                      <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ padding: '8px 10px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                          Pilih Business Source
                        </div>
                        <div style={{ maxHeight: 280, overflowY: 'auto', padding: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {businessSources.map(bs => {
                            const isSelected = bs.id === selectedBusinessSourceId;
                            return (
                              <div
                                key={bs.id}
                                onClick={() => handleSelectBusinessSource(bs.id)}
                                style={{
                                  padding: '8px 10px',
                                  borderRadius: 4,
                                  cursor: 'pointer',
                                  background: isSelected ? 'var(--brand)' : 'var(--surface)',
                                  color: isSelected ? '#ffffff' : 'var(--text-main)',
                                  border: `1px solid ${isSelected ? 'var(--brand)' : 'var(--border)'}`,
                                  fontSize: 12,
                                  transition: 'all 0.15s'
                                }}
                              >
                                <div style={{ fontWeight: 700 }}>{bs.name}</div>
                                <div style={{ fontSize: 10.5, opacity: 0.85, marginTop: 2 }}>
                                  {bs.market_place || 'Umum'} · Code: {bs.code}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right: Business Source Details */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Market Place</label>
                          <select
                            className="erp-select"
                            value={marketPlace}
                            onChange={e => setMarketPlace(e.target.value)}
                            style={{ height: 28, fontSize: 12 }}
                          >
                            {marketPlaces.map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Commission Plan</label>
                          <select
                            className="erp-select"
                            value={commissionPlan}
                            onChange={e => setCommissionPlan(e.target.value)}
                            style={{ height: 28, fontSize: 12 }}
                          >
                            {COMMISSION_PLANS.map(cp => (
                              <option key={cp.id} value={cp.id}>{cp.label}</option>
                            ))}
                          </select>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Commission Value</label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <input
                              type="number"
                              className="erp-input"
                              value={commissionValue}
                              onChange={e => setCommissionValue(Number(e.target.value) || 0)}
                              style={{ width: 120, height: 28, fontSize: 12 }}
                            />
                            <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                              {commissionPlan.startsWith('percent') ? '%' : 'Rp'}
                            </span>
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Voucher / Book ID</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="Contoh: TRV-GRP-98213 / PO-102"
                            value={voucherNo}
                            onChange={e => setVoucherNo(e.target.value)}
                            style={{ height: 28, fontSize: 12 }}
                          />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Apply Source Rate</label>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={applySourceRate}
                              onChange={e => setApplySourceRate(e.target.checked)}
                              style={{ margin: 0 }}
                            />
                            <span>Terapkan tarif khusus B2B / Negosiasi untuk Business Source ini</span>
                          </label>
                        </div>

                        {/* Inventory Reference Box (BOOKING.TXT line 91) */}
                        <div style={{ marginTop: 8, padding: 10, background: 'var(--surface-hover)', borderRadius: 6, border: '1px solid var(--border)' }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--brand)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                            <Layers size={13} />
                            <span>Inventory Reference (Termasuk Kapasitas Overbooking)</span>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 6 }}>
                            {roomInventoryMatrix.map(row => (
                              <div key={row.room_type_id} style={{ background: 'var(--surface)', padding: '6px 8px', borderRadius: 4, border: '1px solid var(--border)', fontSize: 11 }}>
                                <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{row.room_type_name}</div>
                                <div style={{ color: 'var(--text-sub)', marginTop: 2 }}>
                                  Sisa: <strong style={{ color: '#10b981' }}>{row.available_rooms}</strong> / Cap: {row.effective_capacity}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ════════════════════════════════════════════════════════════════
                    STEP 3: ENTER GENERAL INFORMATION (BOOKING.TXT line 94-101)
                    ════════════════════════════════════════════════════════════════ */}
                {wizardStep === 3 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1.5px solid var(--border)', paddingBottom: 6 }}>
                      Screen 3: Enter General Information (Pemesan / Contact Person)
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {/* Booked By with Guest Database Search Icon */}
                      <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 8, alignItems: 'center' }}>
                        <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                          Booked By *
                        </label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <select
                            className="erp-select"
                            value={salutation}
                            onChange={e => setSalutation(e.target.value)}
                            style={{ width: 75, height: 28, fontSize: 12 }}
                          >
                            <option value="Mr.">Mr.</option>
                            <option value="Mrs.">Mrs.</option>
                            <option value="Ms.">Ms.</option>
                            <option value="Dr.">Dr.</option>
                            <option value="Prof.">Prof.</option>
                            <option value="Group">Group</option>
                          </select>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="Nama Penanggung Jawab Rombongan / Acara..."
                            value={bookedBy}
                            onChange={e => {
                              setBookedBy(e.target.value);
                              if (!primaryContactName) setPrimaryContactName(e.target.value);
                            }}
                            style={{ flex: 1, height: 28, fontSize: 12 }}
                            required
                          />
                          <button
                            type="button"
                            className="erp-btn"
                            onClick={() => setIsGuestSearchOpen(true)}
                            title="Cari Data Tamu / Profil Pelanggan yang Sudah Terdaftar"
                            style={{ height: 28, padding: '0 10px', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5 }}
                          >
                            <Search size={13} />
                            <span>Cari Guest DB</span>
                          </button>
                        </div>
                      </div>

                      {/* Primary Contact Person & Company */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Contact Person</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={primaryContactName}
                            onChange={e => setPrimaryContactName(e.target.value)}
                            placeholder="Nama PIC Lapangan"
                            style={{ height: 28, fontSize: 12 }}
                          />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Company / Org</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={companyName}
                            onChange={e => setCompanyName(e.target.value)}
                            placeholder="Nama Perusahaan / Organisasi"
                            style={{ height: 28, fontSize: 12 }}
                          />
                        </div>
                      </div>

                      {/* Phone & Email */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>No. Handphone *</label>
                          <input
                            type="tel"
                            className="erp-input"
                            value={contactPhone}
                            onChange={e => setContactPhone(e.target.value)}
                            placeholder="0812xxxxxxx"
                            style={{ height: 28, fontSize: 12 }}
                            required
                          />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Email</label>
                          <input
                            type="email"
                            className="erp-input"
                            value={contactEmail}
                            onChange={e => setContactEmail(e.target.value)}
                            placeholder="pic@corporate.com"
                            style={{ height: 28, fontSize: 12 }}
                          />
                        </div>
                      </div>

                      {/* ID Type & ID Number */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Identitas</label>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <select
                              className="erp-select"
                              value={idType}
                              onChange={e => setIdType(e.target.value)}
                              style={{ width: 85, height: 28, fontSize: 12 }}
                            >
                              <option value="KTP">KTP</option>
                              <option value="PASSPORT">Passport</option>
                              <option value="SIM">SIM</option>
                              <option value="KITAS">KITAS</option>
                            </select>
                            <input
                              type="text"
                              className="erp-input"
                              value={idNumber}
                              onChange={e => setIdNumber(e.target.value)}
                              placeholder="Nomor KTP / Passport"
                              style={{ flex: 1, height: 28, fontSize: 12 }}
                            />
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: 8, alignItems: 'center' }}>
                          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Kota</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={city}
                            onChange={e => setCity(e.target.value)}
                            placeholder="Kota Domisili"
                            style={{ height: 28, fontSize: 12 }}
                          />
                        </div>
                      </div>

                      {/* Address */}
                      <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 8, alignItems: 'center' }}>
                        <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Alamat</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={address}
                          onChange={e => setAddress(e.target.value)}
                          placeholder="Alamat kantor / rumah penanggung jawab"
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      {/* Remarks (BOOKING.TXT line 134-135) */}
                      <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden', marginTop: 4 }}>
                        <div style={{ padding: '6px 10px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                          Group Remarks &amp; Instruksi Khusus
                        </div>
                        <div style={{ padding: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                          <div>
                            <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', display: 'block', marginBottom: 4 }}>
                              Catatan Rombongan / Tamu (Guest Remark):
                            </label>
                            <textarea
                              className="erp-input"
                              rows={2}
                              value={remarks.guest}
                              onChange={e => setRemarks(prev => ({ ...prev, guest: e.target.value }))}
                              placeholder="Misal: complementary drink to be served after check in"
                              style={{ width: '100%', fontSize: 11.5, resize: 'none' }}
                            />
                          </div>

                          <div>
                            <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', display: 'block', marginBottom: 4 }}>
                              Instruksi Penagihan (Billing Remark):
                            </label>
                            <textarea
                              className="erp-input"
                              rows={2}
                              value={remarks.billing}
                              onChange={e => setRemarks(prev => ({ ...prev, billing: e.target.value }))}
                              placeholder="Misal: Tagihan kamar ke master company, extra charges bayar pribadi"
                              style={{ width: '100%', fontSize: 11.5, resize: 'none' }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ════════════════════════════════════════════════════════════════
                    STEP 4: SELECT ROOM(S) MATRIX & OVERBOOKING (BOOKING.TXT line 102-126)
                    ════════════════════════════════════════════════════════════════ */}
                {wizardStep === 4 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1.5px solid var(--border)', paddingBottom: 6 }}>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                          Screen 4: Select Room(s) by Room Type
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          Key in the number of rooms you wish to book against each room type. Overbooking percentage yields optimal occupancy.
                        </div>
                        {(quotesFailed || Object.values(quotes || {}).some(q => q.seasons.length > 0)) && (
                          <div style={{ fontSize: 11, color: quotesFailed ? '#b45309' : 'var(--text-sub)' }}>
                            {quotesFailed
                              ? 'Tarif hotel gagal dimuat; dipakai harga dasar tipe kamar. Periksa tarifnya sebelum menyimpan.'
                              : `Tarif sudah memperhitungkan musim ${[...new Set(Object.values(quotes || {}).flatMap(q => q.seasons))].join(', ')}. Angkanya rata-rata per malam.`}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                          Total Kamar Dipilih: <strong style={{ color: 'var(--brand)', fontSize: 15 }}>{totalRoomsBooked}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Matrix Table (Exact rows from BOOKING.TXT line 106-121) */}
                    <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, textAlign: 'left' }}>
                        <thead>
                          <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', color: 'var(--text-sub)', fontWeight: 700 }}>
                            <th style={{ padding: '8px 10px' }}>Room Type</th>
                            <th style={{ padding: '8px 10px', textAlign: 'center' }}>Total Rooms</th>
                            <th style={{ padding: '8px 10px', textAlign: 'center' }}>Available</th>
                            <th style={{ padding: '8px 10px', textAlign: 'center' }}>Overbooking Cap</th>
                            <th style={{ padding: '8px 10px', textAlign: 'right' }}>Rate / Night</th>
                            <th style={{ padding: '8px 10px', textAlign: 'center', width: 140 }}>No. of Rooms</th>
                            <th style={{ padding: '8px 10px', textAlign: 'right' }}>Subtotal / Night</th>
                          </tr>
                        </thead>
                        <tbody>
                          {roomInventoryMatrix.map(row => {
                            const qty = roomQuantities[row.room_type_id] || 0;
                            const isOverbooked = qty > row.available_rooms;

                            return (
                              <tr
                                key={row.room_type_id}
                                style={{
                                  borderBottom: '1px solid var(--border)',
                                  background: qty > 0 ? 'rgba(59, 130, 246, 0.04)' : undefined
                                }}
                              >
                                <td style={{ padding: '8px 10px' }}>
                                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{row.room_type_name}</div>
                                  {isOverbooked && (
                                    <div style={{ fontSize: 10, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: 3, marginTop: 2 }}>
                                      <AlertTriangle size={11} />
                                      <span>Overbooking (+{qty - row.available_rooms} kamar)</span>
                                    </div>
                                  )}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center', color: 'var(--text-sub)' }}>
                                  {row.total_rooms}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                  <span style={{ fontWeight: 700, color: row.available_rooms > 0 ? '#10b981' : '#ef4444' }}>
                                    {row.available_rooms}
                                  </span>
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center', color: 'var(--text-sub)' }}>
                                  +{row.overbooking_rooms} ({row.overbooking_percent}%)
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 600, color: 'var(--text-main)' }}>
                                  Rp {fmtMoney(row.rate)}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <button
                                      type="button"
                                      disabled={qty <= 0}
                                      onClick={() => setRoomQuantities(prev => ({ ...prev, [row.room_type_id]: Math.max(0, (prev[row.room_type_id] || 0) - 1) }))}
                                      style={{
                                        width: 24,
                                        height: 26,
                                        border: '1px solid var(--border)',
                                        borderRadius: 4,
                                        background: 'var(--surface)',
                                        cursor: qty <= 0 ? 'not-allowed' : 'pointer'
                                      }}
                                    >
                                      <Minus size={12} />
                                    </button>
                                    <input
                                      type="number"
                                      className="erp-input"
                                      min={0}
                                      max={row.effective_capacity}
                                      value={qty}
                                      onChange={e => {
                                        const v = Math.max(0, parseInt(e.target.value) || 0);
                                        setRoomQuantities(prev => ({ ...prev, [row.room_type_id]: v }));
                                      }}
                                      style={{ width: 48, height: 26, textAlign: 'center', fontSize: 12, padding: '2px' }}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setRoomQuantities(prev => ({ ...prev, [row.room_type_id]: (prev[row.room_type_id] || 0) + 1 }))}
                                      style={{
                                        width: 24,
                                        height: 26,
                                        border: '1px solid var(--border)',
                                        borderRadius: 4,
                                        background: 'var(--surface)',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      <Plus size={12} />
                                    </button>
                                  </div>
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>
                                  Rp {fmtMoney(row.subtotal_nightly)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Summary Cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginTop: 4 }}>
                      <div style={{ padding: '8px 12px', background: 'var(--surface-hover)', borderRadius: 6, border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Total Kamar Rombongan</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)', marginTop: 2 }}>
                          {totalRoomsBooked} Kamar
                        </div>
                      </div>

                      <div style={{ padding: '8px 12px', background: 'var(--surface-hover)', borderRadius: 6, border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Durasi Menginap</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)', marginTop: 2 }}>
                          {nights} Malam ({totalRoomsBooked * nights} R/N)
                        </div>
                      </div>

                      <div style={{ padding: '8px 12px', background: 'var(--surface-hover)', borderRadius: 6, border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Diskon Rombongan</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: discountAmount > 0 ? '#10b981' : 'var(--text-main)', marginTop: 2 }}>
                          - Rp {fmtMoney(discountAmount)}
                        </div>
                      </div>

                      <div style={{ padding: '8px 12px', background: 'rgba(59, 130, 246, 0.08)', borderRadius: 6, border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                        <div style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 600 }}>Estimasi Grand Total</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--brand)', marginTop: 2 }}>
                          Rp {fmtMoney(grandTotal)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Wizard Modal Footer (Navigation & Execution Buttons) */}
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
              <div>
                {wizardStep > 1 && (
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={() => setWizardStep(prev => prev - 1)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <ChevronLeft size={14} /> Back
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={onClose}
                >
                  Cancel
                </button>

                {wizardStep < 4 ? (
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={() => setWizardStep(prev => prev + 1)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    Next <ChevronRight size={14} />
                  </button>
                ) : (
                  <>
                    {/* BOOKING.TXT line 125: Book & Close */}
                    <button
                      type="button"
                      className="erp-btn"
                      disabled={submitting || totalRoomsBooked <= 0}
                      onClick={() => executeBooking(false)}
                      title="Simpan reservasi grup dan selesai langsung"
                      style={{
                        background: 'var(--surface)',
                        borderColor: 'var(--border)',
                        color: 'var(--text-main)',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <Check size={14} /> Book &amp; Close
                    </button>

                    {/* BOOKING.TXT line 123: Book & Continue */}
                    <button
                      type="button"
                      className="erp-btn erp-btn-primary"
                      disabled={submitting || totalRoomsBooked <= 0}
                      onClick={() => executeBooking(true)}
                      title="Simpan reservasi grup dan buka layar kelola grup & alokasi kamar fisik"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontWeight: 700
                      }}
                    >
                      {submitting ? <RefreshCw size={14} className="erp-spin" /> : <ArrowRight size={14} />}
                      Book &amp; Continue
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          2. GROUP BOOKING CONFIRMATION MODAL (Book & Close Result)
          ──────────────────────────────────────────────────────── */}
      {isSuccessModalOpen && (
        <div className="erp-overlay" style={{ zIndex: 115000 }} onClick={() => setIsSuccessModalOpen(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 540, width: '92vw', borderRadius: 8, padding: 24, textAlign: 'center' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <CheckCircle size={32} />
            </div>

            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main)' }}>
              Group Booking Berhasil Didaftarkan!
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 6 }}>
              Booking Confirmation Number telah diterbitkan untuk rombongan ini:
            </div>

            <div style={{ margin: '16px auto', padding: '10px 18px', background: 'var(--surface-hover)', border: '1px dashed var(--brand)', borderRadius: 6, display: 'inline-block' }}>
              <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-sub)', fontWeight: 600 }}>Confirmation No</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--brand)', letterSpacing: 0.5, marginTop: 2 }}>
                {groupConfirmationNo}
              </div>
            </div>

            <div style={{ textAlign: 'left', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 6, padding: '12px 16px', margin: '14px 0', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Penanggung Jawab:</span>
                <strong>{bookedBy} ({companyName || '-'})</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Total Kamar:</span>
                <strong>{totalRoomsBooked} Kamar</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Periode Menginap:</span>
                <strong>{checkInDate} s/d {checkOutDate} ({nights} malam)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Estimasi Grand Total:</span>
                <strong style={{ color: 'var(--brand)' }}>Rp {fmtMoney(grandTotal)}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 20 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsVoucherModalOpen(true)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Printer size={14} /> Cetak Voucher Grup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  setIsSuccessModalOpen(false);
                  onClose();
                }}
              >
                Selesai &amp; Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          3. GROUP BOOKING MANAGEMENT SCREEN (BOOKING.TXT line 130-150)
          95% Slide-Over Main Drawer
          ──────────────────────────────────────────────────────── */}
      {isManagementDrawerOpen && (
        <div className="erp-overlay" style={{ zIndex: 110000 }} onClick={() => setIsManagementDrawerOpen(false)}>
          <div
            className="erp-drawer"
            style={{
              width: '95vw',
              maxWidth: 1350,
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface)',
              borderRadius: '8px 0 0 8px'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Top Header (eZee Group Management Header) */}
            <div
              style={{
                padding: '12px 20px',
                background: 'linear-gradient(180deg, var(--surface-hover) 0%, var(--surface) 100%)',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <BookmarkPlus size={20} color="var(--brand)" />
                  <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                    Group Booking Management — {groupConfirmationNo}
                  </span>
                  <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: '#10b981', color: '#ffffff', fontWeight: 700 }}>
                    {isConfirmed ? 'CONFIRMED' : 'ACTIVE'}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2 }}>
                  Booked By: <strong>{bookedBy}</strong> {companyName ? `(${companyName})` : ''} · Stay: <strong>{checkInDate}</strong> s/d <strong>{checkOutDate}</strong> ({nights} malam) · Total: <strong>{totalRoomsBooked} Kamar</strong>
                </div>
              </div>

              {/* Financial Snapshot in Header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>Grand Total</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>Rp {fmtMoney(grandTotal)}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>Deposit Terbayar</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#10b981' }}>Rp {fmtMoney(groupDepositAmount)}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>Sisa Tagihan</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#ef4444' }}>Rp {fmtMoney(Math.max(0, grandTotal - groupDepositAmount))}</div>
                </div>
                <button
                  type="button"
                  className="erp-btn-icon"
                  onClick={() => setIsManagementDrawerOpen(false)}
                  title="Tutup Manajemen Grup"
                  style={{ borderRadius: 6 }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border)', padding: '0 20px', background: 'var(--surface-hover)', gap: 4 }}>
              <button
                type="button"
                onClick={() => setManagementTab('rooms')}
                style={{
                  padding: '10px 16px',
                  fontSize: 12.5,
                  fontWeight: managementTab === 'rooms' ? 700 : 500,
                  border: 'none',
                  borderBottom: `2.5px solid ${managementTab === 'rooms' ? 'var(--brand)' : 'transparent'}`,
                  background: 'transparent',
                  color: managementTab === 'rooms' ? 'var(--brand)' : 'var(--text-main)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <BedDouble size={14} /> Daftar Kamar &amp; Rombongan ({groupCreatedRooms.length})
              </button>

              <button
                type="button"
                onClick={() => setManagementTab('general')}
                style={{
                  padding: '10px 16px',
                  fontSize: 12.5,
                  fontWeight: managementTab === 'general' ? 700 : 500,
                  border: 'none',
                  borderBottom: `2.5px solid ${managementTab === 'general' ? 'var(--brand)' : 'transparent'}`,
                  background: 'transparent',
                  color: managementTab === 'general' ? 'var(--brand)' : 'var(--text-main)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <User size={14} /> Profil Pemesan &amp; Sumber
              </button>

              <button
                type="button"
                onClick={() => setManagementTab('remarks')}
                style={{
                  padding: '10px 16px',
                  fontSize: 12.5,
                  fontWeight: managementTab === 'remarks' ? 700 : 500,
                  border: 'none',
                  borderBottom: `2.5px solid ${managementTab === 'remarks' ? 'var(--brand)' : 'transparent'}`,
                  background: 'transparent',
                  color: managementTab === 'remarks' ? 'var(--brand)' : 'var(--text-main)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <MessageSquare size={14} /> Remarks &amp; Instruksi
              </button>

              <button
                type="button"
                onClick={() => setManagementTab('financial')}
                style={{
                  padding: '10px 16px',
                  fontSize: 12.5,
                  fontWeight: managementTab === 'financial' ? 700 : 500,
                  border: 'none',
                  borderBottom: `2.5px solid ${managementTab === 'financial' ? 'var(--brand)' : 'transparent'}`,
                  background: 'transparent',
                  color: managementTab === 'financial' ? 'var(--brand)' : 'var(--text-main)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <DollarSign size={14} /> Uang Muka &amp; Tagihan Grup
              </button>
            </div>

            {/* Tab 1: Rooms List & Group Operations (BOOKING.TXT line 136-150) */}
            {managementTab === 'rooms' && (
              <div style={{ flex: 1, padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Search Criteria & Status Filter (BOOKING.TXT line 136-145) */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, background: 'var(--surface-hover)', padding: '8px 14px', borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <ListFilter size={14} /> Search Criteria:
                    </span>
                    {(['active', 'cancelled', 'no_show', 'void', 'all'] as const).map(statusKey => (
                      <label key={statusKey} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, cursor: 'pointer', textTransform: 'capitalize', color: 'var(--text-main)' }}>
                        <input
                          type="radio"
                          name="roomFilterRadio"
                          checked={roomFilterStatus === statusKey}
                          onChange={() => setRoomFilterStatus(statusKey)}
                          style={{ margin: 0 }}
                        />
                        <span>{statusKey === 'all' ? 'All Bookings' : statusKey.replace('_', ' ')}</span>
                      </label>
                    ))}
                  </div>

                  {/* Group Options (BOOKING.TXT line 146-150) */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="erp-btn"
                      onClick={handleAutoAssignAllRooms}
                      title="Otomatis alokasikan nomor kamar fisik yang masih kosong untuk semua tipe kamar"
                      style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    >
                      <Sparkles size={13} color="var(--brand)" /> Auto-Assign All Rooms
                    </button>

                    <button
                      type="button"
                      className="erp-btn"
                      onClick={handleMassCheckIn}
                      title="Proses Check-In massal untuk kamar yang dipilih atau seluruh grup"
                      style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, background: '#10b981', color: '#ffffff', border: 'none' }}
                    >
                      <DoorOpen size={13} /> Mass Check-In
                    </button>

                    <button
                      type="button"
                      className="erp-btn"
                      onClick={handleMassCancel}
                      title="Batalkan kamar terpilih"
                      style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, color: '#ef4444' }}
                    >
                      <X size={13} /> Cancel Selected
                    </button>
                  </div>
                </div>

                {/* Rooms Table */}
                <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', color: 'var(--text-sub)', fontWeight: 700 }}>
                        <th style={{ padding: '8px 10px', width: 36, textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={selectedGroupRoomIds.size > 0 && selectedGroupRoomIds.size === filteredGroupRooms.length}
                            onChange={e => handleSelectAllGroupRooms(e.target.checked)}
                          />
                        </th>
                        <th style={{ padding: '8px 10px', width: 110 }}>No. Kamar Fisik</th>
                        <th style={{ padding: '8px 10px' }}>Tipe Kamar</th>
                        <th style={{ padding: '8px 10px' }}>Nama Tamu / Penghuni</th>
                        <th style={{ padding: '8px 10px', textAlign: 'center' }}>Status</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Tarif / Malam</th>
                        <th style={{ padding: '8px 10px', textAlign: 'center', width: 120 }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredGroupRooms.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ padding: 24, textAlign: 'center', color: 'var(--text-sub)' }}>
                            Tidak ada kamar yang sesuai dengan kriteria filter {roomFilterStatus}.
                          </td>
                        </tr>
                      ) : (
                        filteredGroupRooms.map(item => {
                          const isSelected = selectedGroupRoomIds.has(item.id);
                          return (
                            <tr
                              key={item.id}
                              style={{
                                borderBottom: '1px solid var(--border)',
                                background: isSelected ? 'rgba(59, 130, 246, 0.05)' : undefined
                              }}
                            >
                              <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleToggleRoomSelection(item.id)}
                                />
                              </td>
                              <td style={{ padding: '8px 10px' }}>
                                {item.room_number ? (
                                  <span style={{ padding: '3px 8px', borderRadius: 4, background: 'var(--surface-hover)', border: '1px solid var(--border)', fontWeight: 700, color: 'var(--text-main)' }}>
                                    Kamar {item.room_number}
                                  </span>
                                ) : (
                                  <span style={{ fontSize: 11, color: '#f59e0b', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: 3 }}>
                                    <AlertTriangle size={11} /> Unassigned
                                  </span>
                                )}
                              </td>
                              <td style={{ padding: '8px 10px', fontWeight: 600, color: 'var(--text-main)' }}>
                                {item.room_type_name}
                              </td>
                              <td style={{ padding: '8px 10px' }}>
                                <input
                                  type="text"
                                  className="erp-input"
                                  value={item.guest_name}
                                  onChange={e => {
                                    const val = e.target.value;
                                    setGroupCreatedRooms(prev => prev.map(r => r.id === item.id ? { ...r, guest_name: val } : r));
                                  }}
                                  style={{ height: 26, fontSize: 12, width: '100%', maxWidth: 260 }}
                                />
                              </td>
                              <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                <span
                                  style={{
                                    fontSize: 10.5,
                                    padding: '2px 8px',
                                    borderRadius: 4,
                                    fontWeight: 700,
                                    textTransform: 'uppercase',
                                    background: item.status === 'in_house' ? 'rgba(16, 185, 129, 0.1)' : item.status === 'cancelled' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                                    color: item.status === 'in_house' ? '#10b981' : item.status === 'cancelled' ? '#ef4444' : 'var(--brand)'
                                  }}
                                >
                                  {item.status}
                                </span>
                              </td>
                              <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 600 }}>
                                Rp {fmtMoney(item.rate)}
                              </td>
                              <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                <button
                                  type="button"
                                  className="erp-btn"
                                  onClick={() => {
                                    setAssignRoomModalItem(item);
                                    setAssignSelectedRoomNumber(item.room_number || '');
                                  }}
                                  style={{ fontSize: 11, padding: '2px 8px', height: 24 }}
                                >
                                  Assign Kamar
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 2: General Information */}
            {managementTab === 'general' && (
              <div style={{ flex: 1, padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1.5px solid var(--border)', paddingBottom: 6 }}>
                  Profil Rombongan &amp; Sumber Bisnis
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub)' }}>Penanggung Jawab / Booked By</label>
                      <input className="erp-input" value={bookedBy} onChange={e => setBookedBy(e.target.value)} style={{ width: '100%', height: 28, fontSize: 12, marginTop: 4 }} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub)' }}>Perusahaan / Instansi</label>
                      <input className="erp-input" value={companyName} onChange={e => setCompanyName(e.target.value)} style={{ width: '100%', height: 28, fontSize: 12, marginTop: 4 }} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub)' }}>No. Handphone PIC</label>
                      <input className="erp-input" value={contactPhone} onChange={e => setContactPhone(e.target.value)} style={{ width: '100%', height: 28, fontSize: 12, marginTop: 4 }} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub)' }}>Business Source / Market Place</label>
                      <input className="erp-input" readOnly value={`${marketPlace} (Voucher: ${voucherNo || '-'})`} style={{ width: '100%', height: 28, fontSize: 12, marginTop: 4, background: 'var(--surface-hover)' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub)' }}>Email Konfirmasi</label>
                      <input className="erp-input" value={contactEmail} onChange={e => setContactEmail(e.target.value)} style={{ width: '100%', height: 28, fontSize: 12, marginTop: 4 }} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub)' }}>Alamat Domisili</label>
                      <input className="erp-input" value={address} onChange={e => setAddress(e.target.value)} style={{ width: '100%', height: 28, fontSize: 12, marginTop: 4 }} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Remarks */}
            {managementTab === 'remarks' && (
              <div style={{ flex: 1, padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1.5px solid var(--border)', paddingBottom: 6 }}>
                  Remarks &amp; Special Instructions
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Guest Remark</label>
                    <textarea
                      className="erp-input"
                      rows={3}
                      value={remarks.guest}
                      onChange={e => setRemarks(prev => ({ ...prev, guest: e.target.value }))}
                      style={{ width: '100%', fontSize: 12, marginTop: 4 }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Billing Remark</label>
                    <textarea
                      className="erp-input"
                      rows={3}
                      value={remarks.billing}
                      onChange={e => setRemarks(prev => ({ ...prev, billing: e.target.value }))}
                      style={{ width: '100%', fontSize: 12, marginTop: 4 }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: Financial & Deposit */}
            {managementTab === 'financial' && (
              <div style={{ flex: 1, padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1.5px solid var(--border)', paddingBottom: 6 }}>
                  Uang Muka &amp; Ringkasan Finansial Rombongan
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                  <div style={{ padding: 14, background: 'var(--surface-hover)', borderRadius: 6, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Grand Total Tagihan</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
                      Rp {fmtMoney(grandTotal)}
                    </div>
                  </div>
                  <div style={{ padding: 14, background: 'rgba(16, 185, 129, 0.08)', borderRadius: 6, border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                    <div style={{ fontSize: 12, color: '#10b981', fontWeight: 600 }}>Deposit Terbayar</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
                      Rp {fmtMoney(groupDepositAmount)}
                    </div>
                  </div>
                  <div style={{ padding: 14, background: 'rgba(239, 68, 68, 0.08)', borderRadius: 6, border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                    <div style={{ fontSize: 12, color: '#ef4444', fontWeight: 600 }}>Sisa Tagihan (Balance Due)</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#ef4444', marginTop: 4 }}>
                      Rp {fmtMoney(Math.max(0, grandTotal - groupDepositAmount))}
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={() => setIsDepositModalOpen(true)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <Plus size={14} /> Catat Pembayaran Uang Muka (Deposit)
                  </button>
                </div>
              </div>
            )}

            {/* Drawer Bottom Bar */}
            <div
              style={{
                padding: '12px 20px',
                background: 'var(--surface-hover)',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                Perubahan pada data rombongan tersimpan otomatis ke database.
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsVoucherModalOpen(true)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Printer size={14} /> Cetak Voucher Grup
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={() => {
                    setIsManagementDrawerOpen(false);
                    onClose();
                  }}
                >
                  Simpan &amp; Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          MODAL: MANUAL ROOM ASSIGNMENT
          ──────────────────────────────────────────────────────── */}
      {assignRoomModalItem && (
        <div className="erp-overlay" style={{ zIndex: 120000 }} onClick={() => setAssignRoomModalItem(null)}>
          <div className="erp-modal" style={{ maxWidth: 440, width: '90vw', borderRadius: 8, padding: 18 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
              Alokasikan Kamar Fisik
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 14 }}>
              Tipe Kamar: <strong>{assignRoomModalItem.room_type_name}</strong> · Tamu: <strong>{assignRoomModalItem.guest_name}</strong>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-main)', display: 'block', marginBottom: 6 }}>
                Pilih Kamar yang Tersedia:
              </label>
              <select
                className="erp-select"
                value={assignSelectedRoomNumber}
                onChange={e => setAssignSelectedRoomNumber(e.target.value)}
                style={{ width: '100%', height: 32, fontSize: 13 }}
              >
                <option value="">-- Pilih Nomor Kamar --</option>
                {candidateRooms(assignRoomModalItem).map((r, idx) => (
                    <option key={`assign-rm-${r.id || r.room_number}-${idx}`} value={r.room_number}>
                      Kamar {r.room_number} (Lantai {r.floor_number || 1}) - {r.front_desk_status}
                    </option>
                  ))}
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn" onClick={() => setAssignRoomModalItem(null)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                disabled={!assignSelectedRoomNumber}
                onClick={handleSaveManualRoomAssign}
              >
                Simpan Alokasi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          MODAL: RECORD GROUP DEPOSIT
          ──────────────────────────────────────────────────────── */}
      {isDepositModalOpen && (
        <div className="erp-overlay" style={{ zIndex: 120000 }} onClick={() => setIsDepositModalOpen(false)}>
          <div className="erp-modal" style={{ maxWidth: 440, width: '90vw', borderRadius: 8, padding: 18 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
              Catat Uang Muka (Deposit) Grup
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 14 }}>
              Group No: <strong>{groupConfirmationNo}</strong> · Total: Rp {fmtMoney(grandTotal)}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-main)' }}>Jumlah Deposit (Rp)</label>
                <input
                  type="number"
                  className="erp-input"
                  style={{ width: '100%', height: 30, fontSize: 13, marginTop: 4 }}
                  value={depositInput}
                  onChange={e => setDepositInput(Number(e.target.value) || 0)}
                />
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-main)' }}>Metode Pembayaran</label>
                <select
                  className="erp-select"
                  style={{ width: '100%', height: 30, fontSize: 12, marginTop: 4 }}
                  value={depositPaymentMethod}
                  onChange={e => setDepositPaymentMethod(e.target.value)}
                >
                  <option value="Bank Transfer (BCA)">Bank Transfer (BCA)</option>
                  <option value="Bank Transfer (Mandiri)">Bank Transfer (Mandiri)</option>
                  <option value="Credit Card">Credit Card EDC</option>
                  <option value="Cash Front Desk">Cash Front Desk</option>
                  <option value="City Ledger / Corporate Billing">City Ledger / Corporate Billing</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn" onClick={() => setIsDepositModalOpen(false)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                disabled={submitting}
                onClick={handleSaveGroupDeposit}
              >
                Simpan Deposit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          MODAL: SEARCH GUEST DATABASE (STEP 3)
          ──────────────────────────────────────────────────────── */}
      {isGuestSearchOpen && (
        <div className="erp-overlay" style={{ zIndex: 120000 }} onClick={() => setIsGuestSearchOpen(false)}>
          <div className="erp-modal" style={{ maxWidth: 650, width: '92vw', borderRadius: 8, padding: 18 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Search size={16} color="var(--brand)" />
              <span>Cari Profil Tamu di Database</span>
            </div>

            <div style={{ position: 'relative', marginBottom: 12 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="erp-input"
                placeholder="Ketik nama, no HP, perusahaan, atau no identitas..."
                value={guestSearchQuery}
                onChange={e => setGuestSearchQuery(e.target.value)}
                style={{ width: '100%', height: 32, paddingLeft: 30, fontSize: 12.5 }}
                autoFocus
              />
            </div>

            <div style={{ maxHeight: 280, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', color: 'var(--text-sub)' }}>
                    <th style={{ padding: '6px 10px' }}>Nama Lengkap</th>
                    <th style={{ padding: '6px 10px' }}>No. Handphone</th>
                    <th style={{ padding: '6px 10px' }}>Perusahaan</th>
                    <th style={{ padding: '6px 10px', textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGuestList.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ padding: 16, textAlign: 'center', color: 'var(--text-sub)' }}>
                        Tidak ada profil tamu yang cocok.
                      </td>
                    </tr>
                  ) : (
                    filteredGuestList.map((g, idx) => (
                      <tr key={g.id || idx} style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer' }} onDoubleClick={() => handleSelectGuestFromDb(g)}>
                        <td style={{ padding: '6px 10px', fontWeight: 600 }}>{g.full_name || `${g.first_name || ''} ${g.last_name || ''}`}</td>
                        <td style={{ padding: '6px 10px' }}>{g.phone || '-'}</td>
                        <td style={{ padding: '6px 10px' }}>{g.company_name || '-'}</td>
                        <td style={{ padding: '6px 10px', textAlign: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn"
                            onClick={() => handleSelectGuestFromDb(g)}
                            style={{ fontSize: 11, padding: '2px 8px' }}
                          >
                            Pilih
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
              <button type="button" className="erp-btn" onClick={() => setIsGuestSearchOpen(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          MODAL: GROUP BOOKING VOUCHER (PRINT PREVIEW)
          ──────────────────────────────────────────────────────── */}
      {isVoucherModalOpen && (
        <div className="erp-overlay" style={{ zIndex: 125000 }} onClick={() => setIsVoucherModalOpen(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 780, width: '92vw', borderRadius: 8, padding: 24, background: '#ffffff', color: '#111827', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={e => e.stopPropagation()}
          >
            <div data-paper data-keep-color style={{ display: 'flex', flexDirection: 'column', margin: '-24px -24px 0', padding: 24, background: '#ffffff', color: '#111827', flexShrink: 0 }}>
            {/* Printable Letterhead */}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #111827', paddingBottom: 12, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: -0.5, color: '#1d4ed8' }}>{hotelTitle(hotel)}</div>
                <div style={{ fontSize: 11, color: '#4b5563', marginTop: 2 }}>{[hotel.address, hotelContactLine(hotel)].filter(Boolean).join(' · ')}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 16, fontWeight: 800 }}>GROUP BOOKING VOUCHER</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#1d4ed8', marginTop: 2 }}>{groupConfirmationNo}</div>
              </div>
            </div>

            {/* Voucher Details Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, fontSize: 12, marginBottom: 16 }}>
              <div>
                <div><strong>Penanggung Jawab:</strong> {bookedBy}</div>
                <div><strong>Perusahaan / B2B:</strong> {companyName || '-'}</div>
                <div><strong>No. Handphone:</strong> {contactPhone || '-'}</div>
                <div><strong>Email:</strong> {contactEmail || '-'}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div><strong>Tanggal Check-In:</strong> {checkInDate} ({hotel.checkin_time})</div>
                <div><strong>Tanggal Check-Out:</strong> {checkOutDate} ({hotel.checkout_time})</div>
                <div><strong>Durasi Menginap:</strong> {nights} Malam</div>
                <div><strong>Sumber / Market Place:</strong> {marketPlace}</div>
              </div>
            </div>

            {/* Rooms Matrix Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5, marginBottom: 16 }}>
              <thead>
                <tr style={{ background: '#f3f4f6', borderBottom: '1.5px solid #d1d5db', textAlign: 'left' }}>
                  <th style={{ padding: '6px 8px' }}>Tipe Kamar</th>
                  <th style={{ padding: '6px 8px', textAlign: 'center' }}>Jumlah Kamar</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>Tarif / Malam</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {roomInventoryMatrix.filter(r => r.qty > 0).map(r => (
                  <tr key={r.room_type_id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '6px 8px', fontWeight: 600 }}>{r.room_type_name}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'center' }}>{r.qty} Kamar</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right' }}>Rp {fmtMoney(r.rate)}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>Rp {fmtMoney(r.subtotal_stay)}</td>
                  </tr>
                ))}
                {discountAmount > 0 && (
                  <tr style={{ borderBottom: '1px solid #e5e7eb', color: '#16a34a' }}>
                    <td colSpan={3} style={{ padding: '6px 8px', textAlign: 'right' }}>Diskon Rombongan:</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}>- Rp {fmtMoney(discountAmount)}</td>
                  </tr>
                )}
                <tr style={{ borderTop: '2px solid #111827', fontWeight: 800, fontSize: 13 }}>
                  <td colSpan={3} style={{ padding: '8px 8px', textAlign: 'right' }}>GRAND TOTAL:</td>
                  <td style={{ padding: '8px 8px', textAlign: 'right', color: '#1d4ed8' }}>Rp {fmtMoney(grandTotal)}</td>
                </tr>
              </tbody>
            </table>

            {/* Terms and Remarks */}
            <div style={{ background: '#f9fafb', padding: 12, borderRadius: 6, fontSize: 11, border: '1px solid #e5e7eb', marginBottom: 16 }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>Instruksi &amp; Catatan Khusus:</div>
              <div>{remarks.guest || 'Tidak ada catatan tambahan.'}</div>
              <div style={{ marginTop: 4 }}>Billing: {remarks.billing || 'Standard room folio routing.'}</div>
            </div>

            {/* Signature Area */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, marginTop: 30, textAlign: 'center', fontSize: 12 }}>
              <div>
                <div style={{ marginBottom: 50 }}>Dibuat Oleh:</div>
                <div style={{ borderTop: '1px solid #9ca3af', paddingTop: 4, fontWeight: 700 }}>Front Desk Officer</div>
              </div>
              <div>
                <div style={{ marginBottom: 50 }}>Disetujui Oleh:</div>
                <div style={{ borderTop: '1px solid #9ca3af', paddingTop: 4, fontWeight: 700 }}>{bookedBy}</div>
              </div>
            </div>
            </div>

            {/* Action Bar */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid #e5e7eb', paddingTop: 14 }}>
              <button type="button" className="erp-btn" onClick={() => setIsVoucherModalOpen(false)}>
                Tutup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => window.print()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Printer size={14} /> Print Voucher
              </button>
            </div>
          </div>
        </div>
      )}
      {guestBlock.dialog}
    </>
  );
}

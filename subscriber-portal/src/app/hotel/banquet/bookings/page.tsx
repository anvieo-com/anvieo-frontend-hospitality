'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Calendar, Clock, Users, Building, FileText, Plus,
  Search, RefreshCw, CheckCircle, AlertCircle, Eye,
  Edit, Trash2, DollarSign, X, Check, AlertTriangle,
  Monitor, Printer, MapPin, ChevronRight, Ban, Bed,
  Utensils, Coffee, ShieldCheck, Tag, Kanban, List,
  Archive, CheckSquare, FolderCheck, CheckCheck, ArrowRight,
  CreditCard, ShieldAlert, FileCheck
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── TYPES & INTERFACES ──────────────────────────────────────────────────────

interface BanquetVenue {
  id: string;
  venue_name: string;
  floor_level: string;
  capacity_theatre: number;
  capacity_classroom: number;
  capacity_ushape: number;
  capacity_round_table: number;
  half_day_rate?: number;
  full_day_rate?: number;
}

interface BanquetTheme {
  id: string;
  theme_name: string;
  theme_type: string;
  base_price?: number;
}

interface BanquetSeatingPlan {
  id: string;
  plan_name: string;
  plan_type: string;
}

interface BanquetPackage {
  id: string;
  package_name: string;
  package_type: string;
  rate_per_person: number;
}

interface HotelRoomType {
  id: string;
  name: string;
  code: string;
  base_rate: number;
}

interface BusinessSource {
  id: string;
  code: string;
  name: string;
  commission_plan?: string;
  commission_value?: number;
}

interface SettlementType {
  id: string;
  code: string;
  name: string;
  category: string;
}

interface GuestProfile {
  id: string;
  salutation?: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  phone: string;
  email: string;
  identity_type?: string;
  identity_number?: string;
  vip_tier?: string;
  is_vip?: boolean;
  notes?: string;
}

interface RoomBlockItem {
  room_type_id: string;
  room_type_name: string;
  room_count: number;
  checkin_date: string;
  checkout_date: string;
  nights: number;
  rate_per_night: number;
  subtotal: number;
  notes?: string;
}

interface MenuDefinitionItem {
  id?: string;
  main_menu: string;      // Food, Beverage, Hall Rental, Equipment, Service
  sub_menu: string;       // Appetizer, Soup, Main Course, Dessert, Stall, Bar, Rental
  item_name: string;
  unit: string;           // Pax, Portion, Tray, Set, Unit, Day
  rate: number;
  quantity: number;
  tax: number;
  discount_percent: number;
  discount_amount: number;
  amount: number;
  exempt_vat?: boolean;
  exempt_service?: boolean;
  exempt_tax3?: boolean;
  remark?: string;
}

interface BanquetPaymentRecord {
  id: string;
  receipt_no: string;
  payment_date: string;
  payment_mode: string;
  amount: number;
  reference_no?: string;
  card_last4?: string;
  currency?: string;
  account_name?: string;
  city_ledger_id?: string;
  is_preauth?: boolean;
  is_encashed?: boolean;
  is_refunded?: boolean;
  refund_amount?: number;
  notes?: string;
  created_at?: string;
}

interface BanquetBooking {
  id: string;
  guest_id?: string;
  booking_number: string;
  event_name: string;
  event_type: string;
  board_to_read: string;
  venue_id: string;
  venue_name?: string;
  theme_id?: string;
  seating_plan_id?: string;
  package_id?: string;
  
  // General Information Block
  first_name?: string;
  last_name?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zip_code?: string;
  gender?: string;
  contact_name: string;
  contact_person: string;
  contact_phone: string;
  contact_email?: string;
  company_name?: string;

  // Source Information Block
  business_source_id?: string;
  business_source_name?: string;
  commission_percent?: number;
  commission_value?: number;

  // Documentation Information Block
  invoice_number?: string;

  // Stay Information Block
  event_date: string;
  departure_date?: string;
  start_time: string;
  end_time: string;
  setup_time: string;
  expected_pax: number;
  guaranteed_pax: number;
  num_expected_guests?: number;
  adult_pax?: number;
  child_pax?: number;
  num_actual_guests?: number;

  // Settlement Option Block
  settlement_mode: string;
  card_number?: string;
  card_expiry?: string;
  city_ledger_id?: string;
  city_ledger_name?: string;

  // Function & Rate Information Block
  venue_charge: number;
  package_charge: number;
  room_charge: number;
  equipment_charge: number;
  subtotal: number;
  service_charge: number;
  tax_amount: number;
  discount_amount?: number;
  round_off?: number;
  grand_total: number;
  minimum_deposit: number;
  paid_deposit: number;
  remaining_balance: number;

  // Other Info Tab
  remarks?: string;
  housekeeping_notes?: string;
  special_instructions?: string;
  chargeable_notes?: string;

  accommodation_requested?: RoomBlockItem[];
  menu_items?: MenuDefinitionItem[];
  status: 'CONFIRMED' | 'PROVISIONAL' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  is_backdated: boolean;
  backdated_reason?: string;
  created_at: string;
}

const FALLBACK_ROOM_TYPES: HotelRoomType[] = [
  { id: 'deluxe', name: 'Deluxe Room', code: 'DLX', base_rate: 650000 },
  { id: 'superior', name: 'Superior Room', code: 'SUP', base_rate: 550000 },
  { id: 'executive', name: 'Executive Suite', code: 'EXEC', base_rate: 1250000 },
  { id: 'standard', name: 'Standard Room', code: 'STD', base_rate: 450000 },
];

export default function BanquetBookingsPage() {
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<BanquetBooking[]>([]);
  const [venues, setVenues] = useState<BanquetVenue[]>([]);
  const [themes, setThemes] = useState<BanquetTheme[]>([]);
  const [seatingPlans, setSeatingPlans] = useState<BanquetSeatingPlan[]>([]);
  const [packages, setPackages] = useState<BanquetPackage[]>([]);
  const [roomTypes, setRoomTypes] = useState<HotelRoomType[]>(FALLBACK_ROOM_TYPES);
  const [businessSources, setBusinessSources] = useState<BusinessSource[]>([]);
  const [settlementTypes, setSettlementTypes] = useState<SettlementType[]>([]);
  const [guests, setGuests] = useState<GuestProfile[]>([]);

  // Filter & Search states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'active' | 'history'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'kanban'>('grid');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Right Slider Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedBooking, setSelectedBooking] = useState<BanquetBooking | null>(null);

  // Active Tab in Drawer: 3 TABS EXACTLY AS REQUESTED
  const [activeTab, setActiveTab] = useState<'booking_info' | 'other_info' | 'menu_definition'>('booking_info');

  // Insert Transaction (Backdated Booking) State
  const [isBackdatedMode, setIsBackdatedMode] = useState(false);
  const [backdatedReason, setBackdatedReason] = useState('');

  // Guest Database Lookup Modal
  const [isGuestModalOpen, setIsGuestModalOpen] = useState(false);
  const [guestSearch, setGuestSearch] = useState('');

  // Payment Manager State (Inside Other Information Tab)
  const [bookingPayments, setBookingPayments] = useState<BanquetPaymentRecord[]>([]);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentEditingId, setPaymentEditingId] = useState<string | null>(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: 0,
    payment_mode: 'CASH',
    payment_date: new Date().toISOString().split('T')[0],
    currency: 'IDR',
    reference_no: '',
    card_last4: '',
    city_ledger_id: '',
    notes: '',
    is_preauth: false,
    folio_id: '',
  });
  const [openFolios, setOpenFolios] = useState<{ folio_id: string; folio_no: string; room_number: string | null; guest_name: string }[]>([]);
  const [closing, setClosing] = useState<'cancel' | 'no-show' | null>(null);
  const [closeForm, setCloseForm] = useState({ reason: '', forfeit: false });
  const [refunding, setRefunding] = useState<BanquetPaymentRecord | null>(null);
  const [refundForm, setRefundForm] = useState({ amount: '', reason: '' });
  const [saving, setSaving] = useState(false);

  // ── FORM DATA (FOR ALL 3 TABS) ────────────────────────────────────────────

  // 1. General Information Block
  const [guestId, setGuestId] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [country, setCountry] = useState('Indonesia');
  const [zipCode, setZipCode] = useState('');
  const [gender, setGender] = useState('Male');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');

  // 2. Source Information Block
  const [businessSourceId, setBusinessSourceId] = useState('');
  const [commissionPercent, setCommissionPercent] = useState<number>(0);
  const [commissionValue, setCommissionValue] = useState<number>(0);

  // 3. Documentation Information Block
  const [bookingNumber, setBookingNumber] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [generateBill, setGenerateBill] = useState(true);

  // 4. Stay Information Block
  const [arrivalDate, setArrivalDate] = useState(new Date().toISOString().split('T')[0]);
  const [departureDate, setDepartureDate] = useState(new Date().toISOString().split('T')[0]);
  const [arrivalTime, setArrivalTime] = useState('09:00');
  const [departureTime, setDepartureTime] = useState('17:00');
  const [setupTime, setSetupTime] = useState('07:00');
  const [adultPax, setAdultPax] = useState(50);
  const [childPax, setChildPax] = useState(0);
  const [roomBlocks, setRoomBlocks] = useState<RoomBlockItem[]>([]);

  // 5. Settlement Option Block
  const [settlementMode, setSettlementMode] = useState('CASH');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cityLedgerId, setCityLedgerId] = useState('');

  // 6. Function Information Block
  const [eventName, setEventName] = useState('');
  const [eventType, setEventType] = useState('corporate');
  const [venueId, setVenueId] = useState('');
  const [seatingPlanId, setSeatingPlanId] = useState('');
  const [themeId, setThemeId] = useState('');
  const [packageId, setPackageId] = useState('');
  const [boardToRead, setBoardToRead] = useState('');

  // 7. Rate Information Block
  const [venueCharge, setVenueCharge] = useState<number>(5000000);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [roundOff, setRoundOff] = useState<number>(0);
  const [minimumDeposit, setMinimumDeposit] = useState<number>(2000000);

  // 8. Other Info Tab Blocks
  const [remarks, setRemarks] = useState('');
  const [housekeepingNotes, setHousekeepingNotes] = useState('');
  const [specialRequirements, setSpecialRequirements] = useState('');
  const [chargeableNotes, setChargeableNotes] = useState('');

  // 9. Menu Definition Tab State (Matching Screenshot)
  const [menuItems, setMenuItems] = useState<MenuDefinitionItem[]>([
    {
      main_menu: 'Hall Rental',
      sub_menu: 'Rental',
      item_name: 'Hall Rent',
      unit: 'Day',
      rate: 5000.00,
      quantity: 1.00,
      tax: 0.00,
      discount_percent: 0.00,
      discount_amount: 0.00,
      amount: 5000.00,
      remark: 'Sewa ballroom utama'
    }
  ]);
  const [editingMenuIndex, setEditingMenuIndex] = useState<number | null>(null);

  // Menu Add Item Card Input State
  const [itemMainMenu, setItemMainMenu] = useState('Food & Catering');
  const [itemSubMenu, setItemSubMenu] = useState('Main Course');
  const [itemSelectedItem, setItemSelectedItem] = useState('');
  const [itemCustomName, setItemCustomName] = useState('');
  const [itemUnit, setItemUnit] = useState('Pax');
  const [itemRate, setItemRate] = useState<number>(85000);
  const [itemQty, setItemQty] = useState<number>(1.00);
  const [itemTax, setItemTax] = useState<number>(0);
  const [itemDiscountPercent, setItemDiscountPercent] = useState<number>(0);
  const [itemDiscountAmount, setItemDiscountAmount] = useState<number>(0);
  const [itemAmount, setItemAmount] = useState<number>(85000);
  const [itemExemptVat, setItemExemptVat] = useState(false);
  const [itemExemptService, setItemExemptService] = useState(false);
  const [itemExemptTax3, setItemExemptTax3] = useState(false);
  const [itemRemark, setItemRemark] = useState('');

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [bRes, vRes, tRes, sRes, pRes, rtRes, bsRes, stRes, gRes] = await Promise.all([
        api.get('/hotel/banquet/bookings'),
        api.get('/hotel/banquet/venues'),
        api.get('/hotel/banquet/themes'),
        api.get('/hotel/banquet/seating-plans'),
        api.get('/hotel/banquet/packages'),
        api.get('/hotel/room-types').catch(() => null),
        api.get('/hotel/configuration/business-sources').catch(() => []),
        api.get('/hotel/configuration/settlement-types').catch(() => []),
        api.get('/hotel/guests').catch(() => []),
      ]);
      setBookings(bRes || []);
      setVenues(vRes || []);
      setThemes(tRes || []);
      setSeatingPlans(sRes || []);
      setPackages(pRes || []);
      setGuests(gRes || []);
      if (rtRes && Array.isArray(rtRes) && rtRes.length > 0) {
        setRoomTypes(rtRes);
      }
      if (bsRes && Array.isArray(bsRes)) {
        setBusinessSources(bsRes);
      }
      if (stRes && Array.isArray(stRes)) {
        setSettlementTypes(stRes);
      }
      if (vRes && vRes.length > 0 && !venueId) {
        setVenueId(vRes[0].id);
      }
    } catch (err: any) {
      notify(err.message || 'Gagal memuat data banquet bookings', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Update item amount on rate/qty/discount change
  useEffect(() => {
    const net = (itemRate * itemQty) - itemDiscountAmount;
    const calcTax = itemExemptVat ? 0 : Math.round(net * 0.10);
    setItemTax(calcTax);
    setItemAmount(net + calcTax);
  }, [itemRate, itemQty, itemDiscountAmount, itemExemptVat]);

  // Recalculate financial breakdown
  const roomBlocksTotal = useMemo(() => {
    // Booking lama menyimpan biaya kamar tanpa rincian kamarnya.
    if (!roomBlocks.length && drawerMode !== 'create' && !selectedBooking?.accommodation_requested?.length) return Number(selectedBooking?.room_charge || 0);
    return roomBlocks.reduce((acc, r) => acc + (Number(r.subtotal) || 0), 0);
  }, [roomBlocks, drawerMode, selectedBooking]);

  const menuItemsTotal = useMemo(() => {
    return menuItems.reduce((acc, m) => acc + (Number(m.amount) || 0), 0);
  }, [menuItems]);

  // Harga paket yang sudah disepakati tetap berlaku sampai paket atau jumlah tamunya diubah.
  const totalPaxCount = adultPax + childPax;
  const keepsPackage = drawerMode !== 'create' && selectedBooking && (selectedBooking.package_id || '') === packageId
    && (selectedBooking.adult_pax || selectedBooking.guaranteed_pax || 50) + (selectedBooking.child_pax || 0) === totalPaxCount;
  const packageCharge = keepsPackage
    ? Number(selectedBooking.package_charge || 0)
    : Number(packages.find(p => p.id === packageId)?.rate_per_person || 0) * totalPaxCount;
  const equipmentCharge = drawerMode === 'create' ? 0 : Number(selectedBooking?.equipment_charge || 0);

  const liveSubtotal = Number(venueCharge || 0) + packageCharge + equipmentCharge + roomBlocksTotal + menuItemsTotal;
  const liveService = Math.round(liveSubtotal * 0.10);
  const liveTax = Math.round((liveSubtotal + liveService) * 0.10);
  const liveGrandTotal = Math.max(0, liveSubtotal + liveService + liveTax - Number(discountAmount || 0) + Number(roundOff || 0));

  // ── DRAWER OPEN HANDLERS ──────────────────────────────────────────────────
  const openCreateDrawer = (isBackdated = false) => {
    setDrawerMode('create');
    setSelectedBooking(null);
    setActiveTab('booking_info');
    setIsBackdatedMode(isBackdated);
    setBackdatedReason('');

    const today = new Date().toISOString().split('T')[0];
    const bNum = `BQT-${today.replace(/-/g, '').slice(0, 6)}-${Math.floor(1000 + Math.random() * 9000)}`;
    const invNum = `INV-${bNum}`;

    setGuestId('');
    setFirstName('');
    setLastName('');
    setAddress('');
    setCity('');
    setStateName('');
    setCountry('Indonesia');
    setZipCode('');
    setGender('Male');
    setPhone('');
    setEmail('');
    setCompanyName('');

    setBusinessSourceId(businessSources[0]?.id || '');
    setCommissionPercent(0);
    setCommissionValue(0);

    setBookingNumber(bNum);
    setInvoiceNumber(invNum);
    setGenerateBill(true);

    setArrivalDate(today);
    setDepartureDate(today);
    setArrivalTime('09:00');
    setDepartureTime('17:00');
    setSetupTime('07:00');
    setAdultPax(50);
    setChildPax(0);
    setRoomBlocks([]);

    setSettlementMode('CASH');
    setCardNumber('');
    setCardExpiry('');
    setCityLedgerId('');

    setEventName('');
    setEventType('corporate');
    setVenueId(venues[0]?.id || '');
    setSeatingPlanId(seatingPlans[0]?.id || '');
    setThemeId(themes[0]?.id || '');
    setPackageId('');
    setBoardToRead('');

    setVenueCharge(5000000);
    setDiscountAmount(0);
    setRoundOff(0);
    setMinimumDeposit(1500000);

    setRemarks('');
    setHousekeepingNotes('');
    setSpecialRequirements('');
    setChargeableNotes('');

    setMenuItems([]);

    setBookingPayments([]);
    setIsDrawerOpen(true);
  };

  const openViewOrEditDrawer = async (b: BanquetBooking, mode: 'view' | 'edit') => {
    setSelectedBooking(b);
    setDrawerMode(mode);
    setActiveTab('booking_info');
    setIsBackdatedMode(!!b.is_backdated);
    setBackdatedReason(b.backdated_reason || '');

    setGuestId(b.guest_id || '');
    setFirstName(b.first_name || (b.contact_name?.split(' ')[0] || ''));
    setLastName(b.last_name || (b.contact_name?.split(' ').slice(1).join(' ') || ''));
    setAddress(b.address || '');
    setCity(b.city || '');
    setStateName(b.state || '');
    setCountry(b.country || 'Indonesia');
    setZipCode(b.zip_code || '');
    setGender(b.gender || 'Male');
    setPhone(b.contact_phone || '');
    setEmail(b.contact_email || '');
    setCompanyName(b.company_name || '');

    setBusinessSourceId(b.business_source_id || '');
    setCommissionPercent(b.commission_percent || 0);
    setCommissionValue(b.commission_value || 0);

    setBookingNumber(b.booking_number);
    setInvoiceNumber(b.invoice_number || `INV-${b.booking_number}`);
    setGenerateBill(true);

    setArrivalDate(b.event_date);
    setDepartureDate(b.departure_date || b.event_date);
    setArrivalTime(b.start_time?.slice(0, 5) || '09:00');
    setDepartureTime(b.end_time?.slice(0, 5) || '17:00');
    setSetupTime(b.setup_time?.slice(0, 5) || '07:00');
    setAdultPax(b.adult_pax || b.guaranteed_pax || 50);
    setChildPax(b.child_pax || 0);
    setRoomBlocks(b.accommodation_requested || []);

    setSettlementMode(b.settlement_mode || 'CASH');
    setCardNumber(b.card_number || '');
    setCardExpiry(b.card_expiry || '');
    setCityLedgerId(b.city_ledger_id || '');

    setEventName(b.event_name);
    setEventType(b.event_type || 'corporate');
    setVenueId(b.venue_id);
    setSeatingPlanId(b.seating_plan_id || '');
    setThemeId(b.theme_id || '');
    setPackageId(b.package_id || '');
    setBoardToRead(b.board_to_read || b.event_name);

    setVenueCharge(Number(b.venue_charge ?? 0));
    setDiscountAmount(Number(b.discount_amount || 0));
    setRoundOff(Number(b.round_off || 0));
    setMinimumDeposit(Number(b.minimum_deposit ?? 0));

    setRemarks(b.remarks || '');
    setHousekeepingNotes(b.housekeeping_notes || '');
    setSpecialRequirements(b.special_instructions || '');
    setChargeableNotes(b.chargeable_notes || '');

    setMenuItems(b.menu_items ?? []);

    // Load payments for this booking
    try {
      const pRes = await api.get(`/hotel/banquet/bookings/${b.id}/payments`);
      setBookingPayments(pRes || []);
    } catch (e) {
      setBookingPayments([]);
    }

    setIsDrawerOpen(true);
  };

  // ── SAVE BOOKING HANDLER ──────────────────────────────────────────────────
  const handleSaveBooking = async () => {
    const contactFull = `${firstName} ${lastName}`.trim() || companyName || 'PIC Banquet';
    if (!eventName || !venueId) {
      notify('Nama Acara dan Venue Banquet wajib dipilih', false);
      return;
    }

    const payload = {
      guest_id: guestId || undefined,
      booking_number: bookingNumber,
      event_name: eventName,
      event_type: eventType,
      venue_id: venueId,
      theme_id: themeId || undefined,
      package_id: packageId || undefined,
      seating_plan_id: seatingPlanId || undefined,
      first_name: firstName,
      last_name: lastName,
      address,
      city,
      state: stateName,
      country,
      zip_code: zipCode,
      gender,
      company_name: companyName,
      contact_person: contactFull,
      contact_name: contactFull,
      contact_phone: phone,
      contact_email: email,
      business_source_id: businessSourceId || undefined,
      commission_percent: commissionPercent,
      commission_value: commissionValue,
      invoice_number: invoiceNumber,
      event_date: arrivalDate,
      departure_date: departureDate,
      start_time: arrivalTime,
      end_time: departureTime,
      setup_time: setupTime,
      num_expected_guests: totalPaxCount,
      guaranteed_pax: adultPax,
      adult_pax: adultPax,
      child_pax: childPax,
      board_to_read: boardToRead || eventName,
      card_number: cardNumber,
      card_expiry: cardExpiry,
      city_ledger_id: cityLedgerId || undefined,
      settlement_mode: settlementMode,
      venue_charge: venueCharge,
      package_charge: packageCharge,
      room_charge: roomBlocksTotal,
      equipment_charge: equipmentCharge,
      accommodation_requested: roomBlocks,
      menu_items: menuItems,
      subtotal: liveSubtotal,
      service_charge: liveService,
      tax_pb1: liveTax,
      discount_amount: discountAmount,
      round_off: roundOff,
      grand_total: liveGrandTotal,
      minimum_deposit: minimumDeposit,
      remarks,
      special_instructions: specialRequirements,
      housekeeping_notes: housekeepingNotes,
      chargeable_notes: chargeableNotes,
      is_backdated: isBackdatedMode,
      backdated_reason: backdatedReason,
    };

    try {
      if (drawerMode === 'create') {
        await api.post('/hotel/banquet/bookings', payload);
        notify('Reservasi Acara Banquet berhasil dibuat!');
      } else if (selectedBooking) {
        await api.put(`/hotel/banquet/bookings/${selectedBooking.id}`, payload);
        notify('Perubahan reservasi banquet berhasil disimpan!');
      }
      setIsDrawerOpen(false);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan reservasi banquet', false);
    }
  };

  /** Pesan berhasil beserta peringatan bila jurnalnya belum bisa terbit. */
  const notifySaved = (message: string, result: { journal_status?: string | null; journal_error?: string | null }) => {
    if (result?.journal_status === 'pending') notify(`${message} Jurnalnya tertunda: ${result.journal_error ?? 'lihat Jurnal Operasional di menu Akuntansi.'}`, false);
    else notify(message);
  };

  const handleCloseBooking = async () => {
    if (!selectedBooking || !closing || saving) return;
    setSaving(true);
    try {
      const result = await api.post(`/hotel/banquet/bookings/${selectedBooking.id}/${closing}`, {
        cancellation_reason: closeForm.reason, forfeit_deposit: closeForm.forfeit,
      });
      notifySaved(closing === 'cancel' ? 'Acara dibatalkan.' : 'Acara ditandai tidak datang.', result);
      setClosing(null);
      setIsDrawerOpen(false);
      loadAll();
    } catch (err) {
      notify(apiErrorMessage(err, 'Status acara gagal diubah.'), false);
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteBooking = async () => {
    if (!selectedBooking || saving) return;
    if (!confirm('Tandai acara selesai? Pendapatannya dibukukan dan tagihannya tidak bisa diubah lagi.')) return;
    setSaving(true);
    try {
      const result = await api.post(`/hotel/banquet/bookings/${selectedBooking.id}/complete`, {});
      notifySaved('Acara selesai.', result);
      setIsDrawerOpen(false);
      loadAll();
    } catch (err) {
      notify(apiErrorMessage(err, 'Acara gagal diselesaikan.'), false);
    } finally {
      setSaving(false);
    }
  };

  // ── MENU DEFINITION ITEM ACTIONS ──────────────────────────────────────────
  const handleAddItemToMenu = () => {
    const finalName = itemCustomName || itemSelectedItem || 'Menu Item Banquet';
    const newItem: MenuDefinitionItem = {
      main_menu: itemMainMenu,
      sub_menu: itemSubMenu,
      item_name: finalName,
      unit: itemUnit,
      rate: itemRate,
      quantity: itemQty,
      tax: itemTax,
      discount_percent: itemDiscountPercent,
      discount_amount: itemDiscountAmount,
      amount: itemAmount,
      exempt_vat: itemExemptVat,
      exempt_service: itemExemptService,
      exempt_tax3: itemExemptTax3,
      remark: itemRemark,
    };

    if (editingMenuIndex !== null) {
      const updated = [...menuItems];
      updated[editingMenuIndex] = newItem;
      setMenuItems(updated);
      setEditingMenuIndex(null);
    } else {
      setMenuItems([...menuItems, newItem]);
    }

    setItemCustomName('');
    setItemRemark('');
  };

  const handleEditMenuItem = (index: number) => {
    const it = menuItems[index];
    setEditingMenuIndex(index);
    setItemMainMenu(it.main_menu);
    setItemSubMenu(it.sub_menu);
    setItemCustomName(it.item_name);
    setItemUnit(it.unit);
    setItemRate(it.rate);
    setItemQty(it.quantity);
    setItemTax(it.tax);
    setItemDiscountAmount(it.discount_amount);
    setItemDiscountPercent(it.discount_percent);
    setItemExemptVat(!!it.exempt_vat);
    setItemRemark(it.remark || '');
  };

  const handleVoidMenuItem = (index: number) => {
    if (!confirm(`Hapus item menu "${menuItems[index].item_name}"?`)) return;
    setMenuItems(menuItems.filter((_, i) => i !== index));
  };

  // ── PAYMENT ACTIONS (OTHER INFORMATION TAB) ───────────────────────────────
  const handleOpenNewPayment = () => {
    setPaymentEditingId(null);
    setPaymentForm({
      amount: Math.round(Number(selectedBooking?.remaining_balance || liveGrandTotal * 0.3)),
      payment_mode: 'CASH',
      payment_date: new Date().toISOString().split('T')[0],
      currency: 'IDR',
      reference_no: '',
      card_last4: '',
      city_ledger_id: cityLedgerId,
      notes: '',
      is_preauth: false,
      folio_id: '',
    });
    setIsPaymentModalOpen(true);
  };

  const handleSavePayment = async () => {
    if (!selectedBooking || saving) return;
    if (paymentForm.payment_mode === 'ROOM_CHARGE' && !paymentForm.folio_id) {
      notify('Pilih kamar tamu yang ditagih.', false);
      return;
    }
    setSaving(true);
    try {
      const result = await api.post(`/hotel/banquet/bookings/${selectedBooking.id}/payments`, { ...paymentForm, folio_id: paymentForm.folio_id || null });
      notifySaved('Pembayaran banquet tercatat.', result);
      setIsPaymentModalOpen(false);
      const pRes = await api.get(`/hotel/banquet/bookings/${selectedBooking.id}/payments`);
      setBookingPayments(pRes || []);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal mencatat pembayaran', false);
    } finally {
      setSaving(false);
    }
  };

  const handleEncashPayment = async (payId: string) => {
    if (!selectedBooking) return;
    try {
      const result = await api.post(`/hotel/banquet/bookings/${selectedBooking.id}/payments/${payId}/encash`, {});
      notifySaved('Otorisasi kartu dicairkan.', result);
      const pRes = await api.get(`/hotel/banquet/bookings/${selectedBooking.id}/payments`);
      setBookingPayments(pRes || []);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal encash payment', false);
    }
  };

  const handleRefundPayment = async () => {
    if (!selectedBooking || !refunding || saving) return;
    setSaving(true);
    try {
      const result = await api.post(`/hotel/banquet/bookings/${selectedBooking.id}/payments/${refunding.id}/refund`, {
        refund_amount: refundForm.amount, reason: refundForm.reason,
      });
      notifySaved('Dana dikembalikan.', result);
      setRefunding(null);
      const pRes = await api.get(`/hotel/banquet/bookings/${selectedBooking.id}/payments`);
      setBookingPayments(pRes || []);
      loadAll();
    } catch (err) {
      notify(apiErrorMessage(err, 'Dana gagal dikembalikan.'), false);
    } finally {
      setSaving(false);
    }
  };

  const handleVoidPayment = async (payId: string) => {
    if (!selectedBooking) return;
    if (!confirm('Yakin ingin membatalkan/void payment ini?')) return;
    try {
      await api.delete(`/hotel/banquet/bookings/${selectedBooking.id}/payments/${payId}`);
      notify('Payment berhasil di-void');
      const pRes = await api.get(`/hotel/banquet/bookings/${selectedBooking.id}/payments`);
      setBookingPayments(pRes || []);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal void payment', false);
    }
  };

  // ── GUEST DATABASE LOOKUP SELECTOR ────────────────────────────────────────
  const handleSelectGuestFromModal = (g: GuestProfile) => {
    const fn = g.first_name || g.full_name?.split(' ')[0] || '';
    const ln = g.last_name || g.full_name?.split(' ').slice(1).join(' ') || '';
    setGuestId(g.id);
    setFirstName(fn);
    setLastName(ln);
    setPhone(g.phone || '');
    setEmail(g.email || '');
    setAddress(g.notes || '');
    if (g.notes && g.notes.includes('PT')) {
      setCompanyName(g.notes);
    }
    setIsGuestModalOpen(false);
    notify(`Tamu "${g.full_name || fn}" berhasil dipilih dari Guest Database!`);
  };

  // ── FILTERED BOOKINGS ─────────────────────────────────────────────────────
  const filteredBookings = bookings.filter(b => {
    const q = search.trim().toLowerCase();
    const eventNameMatch = (b.event_name || '').toLowerCase().includes(q);
    const bNumMatch = (b.booking_number || '').toLowerCase().includes(q);
    const contactMatch = (b.contact_name || '').toLowerCase().includes(q);
    const companyMatch = (b.company_name || '').toLowerCase().includes(q);
    const matchSearch = !q || eventNameMatch || bNumMatch || contactMatch || companyMatch;

    const matchStatus = !statusFilter || b.status === statusFilter;
    const matchScope =
      scopeFilter === 'all'
        ? true
        : scopeFilter === 'active'
        ? ['CONFIRMED', 'PROVISIONAL'].includes(b.status)
        : ['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(b.status);

    return matchSearch && matchStatus && matchScope;
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* TOPBAR */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={18} color="var(--brand)" />
            <span>Banquet Bookings &amp; Event Register</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Banquet &amp; Events &middot; Modul Booking Info, Other Information, Menu Definition, Digital Signage &amp; Deposit Ledger
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadAll} title="Refresh Data">
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button
            className="erp-btn erp-btn-secondary"
            onClick={() => openCreateDrawer(true)}
            title="Pilih tanggal lampau untuk input transaksi banquet lampau"
          >
            <Clock size={14} />
            <span>Insert Banquet Transaction</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={() => openCreateDrawer(false)}>
            <Plus size={14} />
            <span>Banquet Booking Baru</span>
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {toast && (
          <div
            className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
            style={{
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 16px',
              borderRadius: 8,
              background: toast.ok ? '#10b981' : '#ef4444',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* FILTER BAR */}
        <div className="erp-card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 10, flex: 1, minWidth: 260 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: '#94a3b8' }} />
                <input
                  type="text"
                  className="erp-input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Cari acara, no booking, klien, PIC, perusahaan..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <select
                className="erp-select"
                style={{ width: 150 }}
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="">Semua Status</option>
                <option value="CONFIRMED">CONFIRMED</option>
                <option value="PROVISIONAL">PROVISIONAL</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
              <select
                className="erp-select"
                style={{ width: 140 }}
                value={scopeFilter}
                onChange={e => setScopeFilter(e.target.value as any)}
              >
                <option value="all">Semua Acara</option>
                <option value="active">Acara Aktif</option>
                <option value="history">Arsip Riwayat</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`erp-btn ${viewMode === 'grid' ? 'erp-btn-primary' : ''}`}
                onClick={() => setViewMode('grid')}
                title="Tampilan Tabel Detail"
              >
                <List size={14} />
                <span>Tabel</span>
              </button>
              <button
                className={`erp-btn ${viewMode === 'kanban' ? 'erp-btn-primary' : ''}`}
                onClick={() => setViewMode('kanban')}
                title="Tampilan Kanban Papan Status"
              >
                <Kanban size={14} />
                <span>Kanban</span>
              </button>
            </div>
          </div>
        </div>

        {/* BOOKINGS TABLE / GRID VIEW */}
        <div className="erp-card">
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No. Booking</th>
                  <th>Nama Acara &amp; PIC Klien</th>
                  <th>Venue &amp; Tanggal Acara</th>
                  <th style={{ textAlign: 'center' }}>Pax &amp; Kamar</th>
                  <th style={{ textAlign: 'right' }}>Total Nilai</th>
                  <th style={{ textAlign: 'right' }}>Deposit Terbayar</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ textAlign: 'center', width: 90 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary, #64748b)' }}>
                      Belum ada reservasi banquet booking.
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map(b => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 700, color: 'var(--brand, #2563eb)' }}>
                        {b.booking_number}
                        {b.is_backdated && (
                          <span className="chip chip-warning" style={{ fontSize: 9, marginLeft: 4 }}>
                            Backdated
                          </span>
                        )}
                        <div style={{ fontSize: 10, color: 'var(--text-secondary, #94a3b8)', fontWeight: 400 }}>
                          {b.created_at ? b.created_at.slice(0, 10) : b.event_date}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{b.event_name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)' }}>
                          {b.contact_name} {b.company_name ? `• ${b.company_name}` : ''}
                          {b.guest_id && (
                            <Link
                              href={`/hotel/guests?id=${b.guest_id}`}
                              className="chip chip-primary"
                              style={{ fontSize: 9.5, textDecoration: 'none', marginLeft: 6 }}
                              title="Terhubung ke Database Tamu"
                              onClick={e => e.stopPropagation()}
                            >
                              <Users size={9} style={{ marginRight: 3 }} />
                              Database Tamu
                            </Link>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{b.venue_name || 'Ballroom'}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)' }}>
                          {b.event_date} ({b.start_time?.slice(0, 5)} - {b.end_time?.slice(0, 5)})
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="chip chip-neutral" style={{ fontSize: 11 }}>
                          {b.guaranteed_pax || b.num_expected_guests} Pax
                        </span>
                        {b.accommodation_requested && b.accommodation_requested.length > 0 && (
                          <div style={{ marginTop: 4 }}>
                            <span className="chip chip-primary" style={{ fontSize: 10 }}>
                              <Bed size={10} style={{ marginRight: 3 }} />
                              {b.accommodation_requested.reduce((acc, r) => acc + (r.room_count || 0), 0)} Kamar
                            </span>
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>
                        Rp {Number(b.grand_total).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600, color: b.remaining_balance === 0 ? '#10b981' : '#b45309' }}>
                        Rp {Number(b.paid_deposit || 0).toLocaleString('id-ID')}
                        <div style={{ fontSize: 10, color: '#94a3b8' }}>
                          Sisa: Rp {Number(b.remaining_balance || 0).toLocaleString('id-ID')}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          className={`chip ${
                            b.status === 'CONFIRMED'
                              ? 'chip-success'
                              : b.status === 'PROVISIONAL'
                              ? 'chip-primary'
                              : b.status === 'COMPLETED'
                              ? 'chip-neutral'
                              : 'chip-danger'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'center' }}>
                          <button
                            className="erp-btn-icon"
                            onClick={() => openViewOrEditDrawer(b, 'view')}
                            title="Buka Detail Reservasi"
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            className="erp-btn-icon"
                            onClick={() => openViewOrEditDrawer(b, 'edit')}
                            title="Edit Reservasi"
                          >
                            <Edit size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── 95% RIGHT SLIDER DRAWER WITH 3 TABS ───────────────────────────── */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-drawer"
            style={{ width: '95vw', maxWidth: '1300px', display: 'flex', flexDirection: 'column' }}
            onClick={e => e.stopPropagation()}
          >
            {/* DRAWER TOP HEADER */}
            <div className="erp-drawer-header" style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ padding: 8, borderRadius: 8, background: 'rgba(37,99,235,0.15)', color: 'var(--brand)' }}>
                  <Calendar size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
                    {drawerMode === 'create'
                      ? (isBackdatedMode ? 'Insert Banquet Transaction (Tanggal Lampau)' : 'Banquet Booking Baru')
                      : `Banquet Booking #${bookingNumber} - ${eventName}`}
                  </h2>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                    eZee FrontDesk Banquet Module &middot; Booking Info &middot; Other Information &middot; Menu Definition
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  className="erp-btn"
                  style={{ fontSize: 12, padding: '5px 12px' }}
                  onClick={() => window.print()}
                  title="Cetak Banquet Event Order (BEO)"
                >
                  <Printer size={14} />
                  <span>Print BEO</span>
                </button>
                {drawerMode !== 'create' && selectedBooking && !['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(selectedBooking.status) && (
                  <>
                    <button className="erp-btn" style={{ fontSize: 12, padding: '5px 12px' }} disabled={saving} onClick={handleCompleteBooking}>
                      <Check size={14} />
                      <span>Acara Selesai</span>
                    </button>
                    <button className="erp-btn" style={{ fontSize: 12, padding: '5px 12px' }} onClick={() => { setCloseForm({ reason: '', forfeit: true }); setClosing('no-show'); }}>
                      Tidak Datang
                    </button>
                    <button
                      className="erp-btn erp-btn-danger"
                      style={{ fontSize: 12, padding: '5px 12px' }}
                      onClick={() => { setCloseForm({ reason: '', forfeit: false }); setClosing('cancel'); }}
                    >
                      <Ban size={14} />
                      <span>Void Acara</span>
                    </button>
                  </>
                )}
                <button className="erp-drawer-close" onClick={() => setIsDrawerOpen(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* 3 TABS HEADER NAVIGATION (MATCHING SCREENSHOT) */}
            <div
              style={{
                display: 'flex',
                background: 'var(--surface-hover)',
                borderBottom: '2px solid var(--border)',
                padding: '0 16px',
                gap: 4,
              }}
            >
              {[
                { id: 'booking_info', label: 'Booking Info' },
                { id: 'other_info', label: 'Other Information' },
                { id: 'menu_definition', label: 'Menu Definition' },
              ].map(t => {
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as any)}
                    style={{
                      padding: '10px 22px',
                      fontSize: 13,
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? 'var(--brand)' : 'var(--text-muted)',
                      background: isActive ? 'var(--surface)' : 'transparent',
                      border: '1px solid',
                      borderColor: isActive ? 'var(--border) var(--border) transparent var(--border)' : 'transparent',
                      borderTopLeftRadius: 6,
                      borderTopRightRadius: 6,
                      marginBottom: -2,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      outline: 'none',
                    }}
                  >
                    <span>{t.label}</span>
                    {t.id === 'menu_definition' && menuItems.length > 0 && (
                      <span className="chip chip-neutral" style={{ fontSize: 10, padding: '1px 6px' }}>
                        {menuItems.length}
                      </span>
                    )}
                    {t.id === 'other_info' && bookingPayments.length > 0 && (
                      <span className="chip chip-success" style={{ fontSize: 10, padding: '1px 6px' }}>
                        {bookingPayments.length} Pay
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* TAB CONTENT BODY */}
            <div className="erp-drawer-body" style={{ flex: 1, overflowY: 'auto', padding: 20 }}>

              {/* ══════════════════════════════════════════════════════════════
                  TAB 1: BOOKING INFO (7 BLOCKS SESUAI SPESIFIKASI)
              ══════════════════════════════════════════════════════════════ */}
              {activeTab === 'booking_info' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                  {isBackdatedMode && (
                    <div style={{ padding: 12, background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: 8, display: 'flex', gap: 12, alignItems: 'center' }}>
                      <AlertTriangle size={20} color="#f59e0b" />
                      <div style={{ flex: 1 }}>
                        <strong style={{ color: 'var(--text-main)', fontSize: 13 }}>Mode Insert Banquet Transaction (Tanggal Lampau)</strong>
                        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                          Anda sedang menginput transaksi acara banquet yang telah terselenggara di tanggal lampau. Harap masukkan alasan backdated.
                        </p>
                      </div>
                      <input
                        type="text"
                        className="erp-input"
                        style={{ width: 300 }}
                        placeholder="Alasan backdated entry..."
                        value={backdatedReason}
                        onChange={e => setBackdatedReason(e.target.value)}
                      />
                    </div>
                  )}

                  {/* ROW 1: GENERAL INFO + SOURCE INFO + DOCUMENTATION INFO */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.8fr 0.8fr', gap: 16 }}>

                    {/* 1. GENERAL INFORMATION BLOCK */}
                    <div className="erp-card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <h4 style={{ fontSize: 13, fontWeight: 800, margin: 0, color: 'var(--brand)' }}>
                          General Information Block
                        </h4>
                        <button
                          type="button"
                          className="erp-btn erp-btn-secondary"
                          style={{ padding: '3px 8px', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}
                          onClick={() => {
                            setGuestSearch('');
                            setIsGuestModalOpen(true);
                          }}
                        >
                          <Users size={12} />
                          <span>Pilih Database Tamu</span>
                        </button>
                      </div>

                      {guestId && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 6, fontSize: 11, color: 'var(--success)', marginBottom: 8 }}>
                          <span>Tamu Terhubung: <strong>{firstName} {lastName}</strong></span>
                          <button
                            type="button"
                            onClick={() => setGuestId('')}
                            style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 10, fontWeight: 600 }}
                          >
                            Lepas
                          </button>
                        </div>
                      )}

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <div className="erp-field">
                          <label className="erp-label">First Name *</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={firstName}
                            onChange={e => setFirstName(e.target.value)}
                            required
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Last Name</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={lastName}
                            onChange={e => setLastName(e.target.value)}
                          />
                        </div>

                        <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                          <label className="erp-label">Address</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="Alamat penagihan / kediaman..."
                            value={address}
                            onChange={e => setAddress(e.target.value)}
                          />
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">City</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={city}
                            onChange={e => setCity(e.target.value)}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">State / Provinsi</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={stateName}
                            onChange={e => setStateName(e.target.value)}
                          />
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Country</label>
                          <select
                            className="erp-select"
                            value={country}
                            onChange={e => setCountry(e.target.value)}
                          >
                            <option value="Indonesia">Indonesia</option>
                            <option value="India">India</option>
                            <option value="Singapore">Singapore</option>
                            <option value="Malaysia">Malaysia</option>
                            <option value="Australia">Australia</option>
                          </select>
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Zip Code</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={zipCode}
                            onChange={e => setZipCode(e.target.value)}
                          />
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Gender</label>
                          <select
                            className="erp-select"
                            value={gender}
                            onChange={e => setGender(e.target.value)}
                          >
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other / Corporate</option>
                          </select>
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Phone / WhatsApp *</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={phone}
                            onChange={e => setPhone(e.target.value)}
                            required
                          />
                        </div>

                        <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                          <label className="erp-label">Email</label>
                          <input
                            type="email"
                            className="erp-input"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* 2. SOURCE INFORMATION BLOCK */}
                    <div className="erp-card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                      <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 10, color: 'var(--brand)' }}>
                        Source Information Block
                      </h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="erp-field">
                          <label className="erp-label">Business Source</label>
                          <select
                            className="erp-select"
                            value={businessSourceId}
                            onChange={e => {
                              const sId = e.target.value;
                              setBusinessSourceId(sId);
                              const src = businessSources.find(s => s.id === sId);
                              if (src) {
                                setCommissionPercent(Number(src.commission_value) || 0);
                                setCommissionValue(Math.round((liveGrandTotal * (Number(src.commission_value) || 0)) / 100));
                              }
                            }}
                          >
                            <option value="">Direct Front Desk / Walk-In</option>
                            {businessSources.map(bs => (
                              <option key={bs.id} value={bs.id}>
                                {bs.name} ({bs.code})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Commission (%)</label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            className="erp-input"
                            value={commissionPercent}
                            onChange={e => {
                              const p = Number(e.target.value) || 0;
                              setCommissionPercent(p);
                              setCommissionValue(Math.round((liveGrandTotal * p) / 100));
                            }}
                          />
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Commission Value (Rp)</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={commissionValue}
                            onChange={e => setCommissionValue(Number(e.target.value) || 0)}
                          />
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Nama Perusahaan / Organisasi</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="PT. Bank Mandiri / Instansi..."
                            value={companyName}
                            onChange={e => setCompanyName(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* 3. DOCUMENTATION INFORMATION BLOCK */}
                    <div className="erp-card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                      <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 10, color: 'var(--brand)' }}>
                        Documentation Information Block
                      </h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="erp-field">
                          <label className="erp-label">Booking Number</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={bookingNumber}
                            onChange={e => setBookingNumber(e.target.value)}
                            readOnly={drawerMode === 'view'}
                          />
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Invoice Number</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={invoiceNumber}
                            onChange={e => setInvoiceNumber(e.target.value)}
                          />
                        </div>

                        <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 10, background: 'var(--surface-hover)', marginTop: 6 }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                            <input
                              type="checkbox"
                              checked={generateBill}
                              onChange={e => setGenerateBill(e.target.checked)}
                            />
                            <span>Generate Bill / Folio Otomatis</span>
                          </label>
                          <p style={{ margin: '4px 0 0 24px', fontSize: 11, color: 'var(--text-muted)' }}>
                            Opsi Generate Bill memungkinkan pembuatan invoice tagihan resmi ke kasir folio hotel.
                          </p>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* ROW 2: STAY INFORMATION + SETTLEMENT OPTION + FUNCTION INFORMATION */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr 1fr', gap: 16 }}>

                    {/* 4. STAY INFORMATION BLOCK */}
                    <div className="erp-card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <h4 style={{ fontSize: 13, fontWeight: 800, margin: 0, color: 'var(--brand)' }}>
                          Stay Information Block
                        </h4>
                        <span className="chip chip-primary" style={{ fontSize: 10 }}>
                          Total PAX: {totalPaxCount}
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 8 }}>
                          <div className="erp-field">
                            <label className="erp-label">Arrival Date &amp; Time</label>
                            <input
                              type="date"
                              className="erp-input"
                              value={arrivalDate}
                              onChange={e => setArrivalDate(e.target.value)}
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label">Waktu Mulai</label>
                            <input
                              type="time"
                              className="erp-input"
                              value={arrivalTime}
                              onChange={e => setArrivalTime(e.target.value)}
                            />
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 8 }}>
                          <div className="erp-field">
                            <label className="erp-label">Departure Date &amp; Time</label>
                            <input
                              type="date"
                              className="erp-input"
                              value={departureDate}
                              onChange={e => setDepartureDate(e.target.value)}
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label">Waktu Selesai</label>
                            <input
                              type="time"
                              className="erp-input"
                              value={departureTime}
                              onChange={e => setDepartureTime(e.target.value)}
                            />
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <div className="erp-field">
                            <label className="erp-label">Adult Count</label>
                            <input
                              type="number"
                              min={1}
                              className="erp-input"
                              value={adultPax}
                              onChange={e => setAdultPax(Number(e.target.value) || 0)}
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label">Child Count</label>
                            <input
                              type="number"
                              min={0}
                              className="erp-input"
                              value={childPax}
                              onChange={e => setChildPax(Number(e.target.value) || 0)}
                            />
                          </div>
                        </div>

                        {/* Room Block Alokasi Kamar Hotel */}
                        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 4 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>Alokasi Kamar Menginap (Room Management)</span>
                            <button
                              type="button"
                              className="erp-btn erp-btn-secondary"
                              style={{ padding: '2px 6px', fontSize: 10 }}
                              onClick={() => {
                                const rt = roomTypes[0] || FALLBACK_ROOM_TYPES[0];
                                setRoomBlocks([...roomBlocks, {
                                  room_type_id: rt.id,
                                  room_type_name: rt.name,
                                  room_count: 5,
                                  checkin_date: arrivalDate,
                                  checkout_date: departureDate,
                                  nights: 1,
                                  rate_per_night: Number(rt.base_rate) || 650000,
                                  subtotal: 5 * 1 * (Number(rt.base_rate) || 650000),
                                }]);
                              }}
                            >
                              + Kamar
                            </button>
                          </div>
                          {roomBlocks.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              {roomBlocks.map((rb, idx) => (
                                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.6fr 0.9fr 20px', gap: 6, alignItems: 'center', fontSize: 11, background: 'var(--surface-hover)', padding: '4px 6px', borderRadius: 4 }}>
                                  <span>{rb.room_type_name}</span>
                                  <input
                                    type="number"
                                    min={1}
                                    className="erp-input"
                                    style={{ padding: '2px 4px', fontSize: 11, textAlign: 'center', height: 26 }}
                                    value={rb.room_count}
                                    onChange={e => {
                                      const updated = [...roomBlocks];
                                      updated[idx].room_count = Number(e.target.value) || 1;
                                      updated[idx].subtotal = updated[idx].room_count * updated[idx].nights * updated[idx].rate_per_night;
                                      setRoomBlocks(updated);
                                    }}
                                  />
                                  <span style={{ fontWeight: 600, textAlign: 'right' }}>Rp {rb.subtotal.toLocaleString('id-ID')}</span>
                                  <button type="button" onClick={() => setRoomBlocks(roomBlocks.filter((_, i) => i !== idx))} style={{ border: 'none', background: 'none', color: 'var(--danger)', cursor: 'pointer', fontWeight: 'bold' }}>×</button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div style={{ fontSize: 10, color: 'var(--text-muted)', fontStyle: 'italic' }}>Tidak ada alokasi kamar</div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 5. SETTLEMENT OPTION BLOCK */}
                    <div className="erp-card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                      <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 10, color: 'var(--brand)' }}>
                        Settlement Option Block
                      </h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="erp-field">
                          <label className="erp-label">Payment Mode</label>
                          <select
                            className="erp-select"
                            value={settlementMode}
                            onChange={e => setSettlementMode(e.target.value)}
                          >
                            <option value="CASH">Cash / Tunai</option>
                            <option value="CREDIT_CARD">Credit Card / EDC</option>
                            <option value="BANK_TRANSFER">Bank Transfer (BCA / Mandiri)</option>
                            <option value="CITY_LEDGER">City Ledger (Piutang Korporasi)</option>
                          </select>
                        </div>

                        {settlementMode === 'CREDIT_CARD' && (
                          <>
                            <div className="erp-field">
                              <label className="erp-label">Card Number</label>
                              <input
                                type="text"
                                className="erp-input"
                                placeholder="xxxx-xxxx-xxxx-1234"
                                value={cardNumber}
                                onChange={e => setCardNumber(e.target.value)}
                              />
                            </div>
                            <div className="erp-field">
                              <label className="erp-label">Card Expiry Date</label>
                              <input
                                type="text"
                                className="erp-input"
                                placeholder="MM/YY"
                                value={cardExpiry}
                                onChange={e => setCardExpiry(e.target.value)}
                              />
                            </div>
                          </>
                        )}

                        {settlementMode === 'CITY_LEDGER' && (
                          <div className="erp-field">
                            <label className="erp-label">Select City Ledger Account *</label>
                            <select
                              className="erp-select"
                              value={cityLedgerId}
                              onChange={e => setCityLedgerId(e.target.value)}
                            >
                              <option value="">Pilih Akun City Ledger</option>
                              {settlementTypes.filter(s => s.category === 'CITY_LEDGER').map(cl => (
                                <option key={cl.id} value={cl.id}>
                                  {cl.name} ({cl.code})
                                </option>
                              ))}
                              <option value="CL-MANDIRI">PT. Bank Mandiri (Persero) Tbk</option>
                              <option value="CL-TELKOM">PT. Telkom Indonesia Tbk</option>
                              <option value="CL-KEMENKEU">Kementerian Keuangan RI</option>
                            </select>
                            <p style={{ margin: '4px 0 0 0', fontSize: 10, color: 'var(--text-muted)' }}>
                              Tagihan akan dibebankan ke buku besar City Ledger perusahaan.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 6. FUNCTION INFORMATION BLOCK */}
                    <div className="erp-card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                      <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 10, color: 'var(--brand)' }}>
                        Function Information Block
                      </h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="erp-field">
                          <label className="erp-label">Event Name *</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="Contoh: Rapat Kerja Tahunan Wilayah..."
                            value={eventName}
                            onChange={e => {
                              setEventName(e.target.value);
                              if (!boardToRead) setBoardToRead(e.target.value);
                            }}
                            required
                          />
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Banquet Type (Venue Hall) *</label>
                          <select
                            className="erp-select"
                            value={venueId}
                            onChange={e => setVenueId(e.target.value)}
                          >
                            {venues.map(v => (
                              <option key={v.id} value={v.id}>
                                {v.venue_name} ({v.floor_level})
                              </option>
                            ))}
                          </select>
                        </div>

                        <label className="erp-field">
                          <span className="erp-label">Paket</span>
                          <select className="erp-select" value={packageId} onChange={e => setPackageId(e.target.value)}>
                            <option value="">Tanpa paket</option>
                            {packages.map(p => (
                              <option key={p.id} value={p.id}>{p.package_name} · Rp {Number(p.rate_per_person).toLocaleString('id-ID')}/orang</option>
                            ))}
                          </select>
                        </label>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <div className="erp-field">
                            <label className="erp-label">Seating Plan</label>
                            <select
                              className="erp-select"
                              value={seatingPlanId}
                              onChange={e => setSeatingPlanId(e.target.value)}
                            >
                              <option value="">Standard Setup</option>
                              {seatingPlans.map(sp => (
                                <option key={sp.id} value={sp.id}>
                                  {sp.plan_name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="erp-field">
                            <label className="erp-label">Theme</label>
                            <select
                              className="erp-select"
                              value={themeId}
                              onChange={e => setThemeId(e.target.value)}
                            >
                              <option value="">Default Clean Theme</option>
                              {themes.map(th => (
                                <option key={th.id} value={th.id}>
                                  {th.theme_name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Board to Read (Lobby Signage) *</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="Pesan yang tampil di layar pintu & lobby hotel..."
                            value={boardToRead}
                            onChange={e => setBoardToRead(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* ROW 3: 7. RATE INFORMATION BLOCK (FINANCIAL CALCULATION) */}
                  <div className="erp-card" style={{ padding: 16, border: '1px solid var(--border)', background: 'var(--surface)' }}>
                    <h4 style={{ fontSize: 14, fontWeight: 800, marginBottom: 12, color: 'var(--brand)' }}>
                      Rate Information Block
                    </h4>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, fontSize: 12.5 }}>
                      <div className="erp-field">
                        <label className="erp-label">Venue Charges (Rp)</label>
                        <input
                          type="number"
                          className="erp-input"
                          value={venueCharge}
                          onChange={e => setVenueCharge(Number(e.target.value) || 0)}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Discount (Rp)</label>
                        <input
                          type="number"
                          className="erp-input"
                          value={discountAmount}
                          onChange={e => setDiscountAmount(Number(e.target.value) || 0)}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Total Tax PB1 (10%)</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={`Rp ${liveTax.toLocaleString('id-ID')}`}
                          readOnly
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Round Off (Rp)</label>
                        <input
                          type="number"
                          className="erp-input"
                          value={roundOff}
                          onChange={e => setRoundOff(Number(e.target.value) || 0)}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontWeight: 800, color: 'var(--brand)' }}>TOTAL AMOUNT</label>
                        <input
                          type="text"
                          className="erp-input"
                          style={{ fontWeight: 800, color: 'var(--brand)', background: 'var(--brand-light)' }}
                          value={`Rp ${liveGrandTotal.toLocaleString('id-ID')}`}
                          readOnly
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Amount Paid / Deposit</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={`Rp ${(selectedBooking?.paid_deposit || 0).toLocaleString('id-ID')}`}
                          readOnly
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ color: 'var(--danger)' }}>Remaining Balance</label>
                        <input
                          type="text"
                          className="erp-input"
                          style={{ fontWeight: 700, color: 'var(--danger)' }}
                          value={`Rp ${Math.max(0, liveGrandTotal - Number(selectedBooking?.paid_deposit || 0)).toLocaleString('id-ID')}`}
                          readOnly
                        />
                      </div>

                      <div className="erp-field" style={{ gridColumn: 'span 3' }}>
                        <label className="erp-label">Minimum Deposit Required (Rp)</label>
                        <input
                          type="number"
                          className="erp-input"
                          value={minimumDeposit}
                          onChange={e => setMinimumDeposit(Number(e.target.value) || 0)}
                        />
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* ══════════════════════════════════════════════════════════════
                  TAB 2: OTHER INFORMATION TAB (REMARKS, REQUIREMENTS, PAYMENTS)
              ══════════════════════════════════════════════════════════════ */}
              {activeTab === 'other_info' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                  {/* 1. REMARKS BLOCK */}
                  <div className="erp-card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                    <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, color: 'var(--brand)' }}>
                      Remarks Block
                    </h4>
                    <textarea
                      className="erp-input"
                      rows={3}
                      placeholder="Catatan umum reservasi banquet..."
                      value={remarks}
                      onChange={e => setRemarks(e.target.value)}
                    />
                  </div>

                  {/* 2. OTHER REQUIREMENTS BLOCK */}
                  <div className="erp-card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                    <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 12, color: 'var(--brand)' }}>
                      Other Requirements Block
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div className="erp-field">
                        <label className="erp-label">Housekeeping Requirements</label>
                        <textarea
                          className="erp-input"
                          rows={2}
                          placeholder="Kerapihan ruangan, extra linen, trash bin, pengharum ruangan..."
                          value={housekeepingNotes}
                          onChange={e => setHousekeepingNotes(e.target.value)}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Special Requirements</label>
                        <textarea
                          className="erp-input"
                          rows={2}
                          placeholder="Kebutuhan khusus VVIP, akses kursi roda, panggung kehormatan..."
                          value={specialRequirements}
                          onChange={e => setSpecialRequirements(e.target.value)}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Other Requirements</label>
                        <textarea
                          className="erp-input"
                          rows={2}
                          placeholder="Akses loading dock, izin keramaian / sound check malam..."
                          value={remarks}
                          onChange={e => setRemarks(e.target.value)}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Chargeable Note</label>
                        <textarea
                          className="erp-input"
                          rows={2}
                          placeholder="Penambahan daya listrik kVA genset, corkage fee minuman luar..."
                          value={chargeableNotes}
                          onChange={e => setChargeableNotes(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 3. PAYMENT INFORMATION BLOCK & BUTTONS (PRINT, ENCASH, REFUND, NEW, EDIT, VOID) */}
                  <div className="erp-card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <div>
                        <h4 style={{ fontSize: 13, fontWeight: 800, margin: 0, color: 'var(--brand)' }}>
                          Payment Information Block (Deposit Ledger)
                        </h4>
                        <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>
                          Riwayat penerimaan uang muka, pra-otorisasi kartu kredit, dan pencatatan kasir
                        </p>
                      </div>
                      <button
                        type="button"
                        className="erp-btn erp-btn-primary"
                        style={{ fontSize: 12, padding: '4px 10px' }}
                        onClick={handleOpenNewPayment}
                      >
                        <Plus size={13} />
                        <span>New Payment</span>
                      </button>
                    </div>

                    <div className="erp-table-responsive" style={{ maxHeight: 220, overflowY: 'auto' }}>
                      <table className="erp-table">
                        <thead>
                          <tr>
                            <th>Receipt No</th>
                            <th>Date</th>
                            <th>Mode / Account</th>
                            <th>Reference</th>
                            <th style={{ textAlign: 'right' }}>Amount</th>
                            <th style={{ textAlign: 'center' }}>Status</th>
                            <th style={{ textAlign: 'center', width: 140 }}>Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bookingPayments.length === 0 ? (
                            <tr>
                              <td colSpan={7} style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)' }}>
                                Belum ada catatan pembayaran. Klik "New Payment" untuk mencatat uang muka.
                              </td>
                            </tr>
                          ) : (
                            bookingPayments.map(pay => (
                              <tr key={pay.id}>
                                <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{pay.receipt_no}</td>
                                <td>{pay.payment_date}</td>
                                <td>{pay.payment_mode} {pay.account_name ? `(${pay.account_name})` : ''}</td>
                                <td>{pay.reference_no || pay.card_last4 ? `**** ${pay.card_last4}` : '-'}</td>
                                <td style={{ textAlign: 'right', fontWeight: 700 }}>
                                  Rp {Number(pay.amount).toLocaleString('id-ID')}
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  {pay.is_refunded ? (
                                    <span className="chip chip-danger" style={{ fontSize: 10 }}>Dikembalikan Rp {Number(pay.refund_amount || pay.amount).toLocaleString('id-ID')}</span>
                                  ) : pay.is_preauth ? (
                                    <span className="chip chip-warning" style={{ fontSize: 10 }}>Pre-Auth</span>
                                  ) : (
                                    <span className="chip chip-success" style={{ fontSize: 10 }}>Paid</span>
                                  )}
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <div style={{ display: 'inline-flex', gap: 4 }}>
                                    <button
                                      type="button"
                                      className="erp-btn-icon"
                                      onClick={() => alert(`Kuitansi Cetak: ${pay.receipt_no}\nNominal: Rp ${pay.amount}`)}
                                      title="Print Receipt"
                                    >
                                      <Printer size={12} />
                                    </button>
                                    {pay.is_preauth && !pay.is_encashed && (
                                      <button
                                        type="button"
                                        className="erp-btn-icon erp-btn-icon-success"
                                        onClick={() => handleEncashPayment(pay.id)}
                                        title="Encash Pre-Auth"
                                      >
                                        <Check size={12} />
                                      </button>
                                    )}
                                    {!pay.is_refunded && pay.is_encashed !== false && pay.payment_mode !== 'ROOM_CHARGE' && (
                                      <button
                                        type="button"
                                        className="erp-btn-icon erp-btn-icon-warning"
                                        onClick={() => { setRefundForm({ amount: String(Number(pay.amount)), reason: '' }); setRefunding(pay); }}
                                        title="Refund"
                                      >
                                        <DollarSign size={12} />
                                      </button>
                                    )}
                                    {!pay.is_refunded && pay.payment_mode !== 'ROOM_CHARGE' && selectedBooking?.status !== 'COMPLETED' && (
                                      <button
                                        type="button"
                                        className="erp-btn-icon erp-btn-icon-danger"
                                        onClick={() => handleVoidPayment(pay.id)}
                                        title="Void Payment"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
                      <button type="button" className="erp-btn" onClick={() => window.print()}>
                        <Printer size={13} />
                        <span>Print</span>
                      </button>
                      <button type="button" className="erp-btn erp-btn-primary" onClick={handleOpenNewPayment}>
                        <Plus size={13} />
                        <span>New</span>
                      </button>
                    </div>
                  </div>

                </div>
              )}

              {/* ══════════════════════════════════════════════════════════════
                  TAB 3: MENU DEFINITION TAB (IDENTICAL TO SCREENSHOT)
              ══════════════════════════════════════════════════════════════ */}
              {activeTab === 'menu_definition' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 20 }}>

                  {/* LEFT SIDE: ADD ITEM CARD (MATCHING USER SCREENSHOT) */}
                  <div className="erp-card" style={{ padding: 16, border: '1px solid var(--border)' }}>
                    <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 12, color: 'var(--brand)' }}>
                      Add Item
                    </h3>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div className="erp-field">
                        <label className="erp-label">Main Menu</label>
                        <select
                          className="erp-select"
                          value={itemMainMenu}
                          onChange={e => setItemMainMenu(e.target.value)}
                        >
                          <option value="Food & Catering">Food &amp; Catering</option>
                          <option value="Beverage & Bar">Beverage &amp; Bar</option>
                          <option value="Hall Rental">Hall Rental</option>
                          <option value="Equipment & AV">Equipment &amp; AV</option>
                          <option value="Additional Service">Additional Service</option>
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Sub Menu</label>
                        <select
                          className="erp-select"
                          value={itemSubMenu}
                          onChange={e => setItemSubMenu(e.target.value)}
                        >
                          <option value="Main Course">Main Course</option>
                          <option value="Appetizer">Appetizer</option>
                          <option value="Soup">Soup</option>
                          <option value="Dessert">Dessert</option>
                          <option value="Stall & Live Cooking">Stall &amp; Live Cooking</option>
                          <option value="Coffee Break">Coffee Break</option>
                          <option value="Rental">Rental</option>
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Item</label>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <select
                            className="erp-select"
                            value={itemSelectedItem}
                            onChange={e => {
                              const val = e.target.value;
                              setItemSelectedItem(val);
                              setItemCustomName(val);
                              if (val.includes('Nasi')) setItemRate(85000);
                              else if (val.includes('Sop')) setItemRate(45000);
                              else if (val.includes('Es')) setItemRate(25000);
                              else setItemRate(50000);
                            }}
                          >
                            <option value="">Select</option>
                            <option value="Nasi Liwet Solo Komplit">Nasi Liwet Solo Komplit</option>
                            <option value="Sop Buntut Garang Asam">Sop Buntut Garang Asam</option>
                            <option value="Es Dawet Ayu Banjarnegara">Es Dawet Ayu Banjarnegara</option>
                            <option value="Sate Ayam Madura (5 Tusuk)">Sate Ayam Madura (5 Tusuk)</option>
                            <option value="Coffee Break Package A">Coffee Break Package A</option>
                            <option value="Hall Rent">Hall Rent</option>
                            <option value="Wireless Mic & Sound Booster">Wireless Mic &amp; Sound Booster</option>
                          </select>
                          <button
                            type="button"
                            className="erp-btn erp-btn-secondary"
                            onClick={() => {
                              const custom = prompt('Nama item menu baru:');
                              if (custom) {
                                setItemCustomName(custom);
                                setItemSelectedItem(custom);
                              }
                            }}
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="erp-field">
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Nama item menu spesifik..."
                          value={itemCustomName}
                          onChange={e => setItemCustomName(e.target.value)}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Unit</label>
                        <select
                          className="erp-select"
                          value={itemUnit}
                          onChange={e => setItemUnit(e.target.value)}
                        >
                          <option value="Pax">Pax</option>
                          <option value="Portion">Portion</option>
                          <option value="Tray">Tray</option>
                          <option value="Set">Set</option>
                          <option value="Unit">Unit</option>
                          <option value="Day">Day</option>
                        </select>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <div className="erp-field">
                          <label className="erp-label">Rate</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={itemRate}
                            onChange={e => setItemRate(Number(e.target.value) || 0)}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Quantity</label>
                          <input
                            type="number"
                            step="0.01"
                            className="erp-input"
                            value={itemQty}
                            onChange={e => setItemQty(Number(e.target.value) || 1)}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                        <div className="erp-field">
                          <label className="erp-label">Tax</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={itemTax}
                            onChange={e => setItemTax(Number(e.target.value) || 0)}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Discount(%)</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={itemDiscountPercent}
                            onChange={e => {
                              const p = Number(e.target.value) || 0;
                              setItemDiscountPercent(p);
                              setItemDiscountAmount(Math.round(((itemRate * itemQty) * p) / 100));
                            }}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Discount</label>
                          <input
                            type="number"
                            className="erp-input"
                            value={itemDiscountAmount}
                            onChange={e => setItemDiscountAmount(Number(e.target.value) || 0)}
                          />
                        </div>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Amount</label>
                        <input
                          type="text"
                          className="erp-input"
                          style={{ fontWeight: 700, color: 'var(--brand)', background: 'var(--brand-light)' }}
                          value={`Rp ${itemAmount.toLocaleString('id-ID')}`}
                          readOnly
                        />
                      </div>

                      <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: '6px 10px', background: 'var(--surface-hover)' }}>
                        <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 4, color: 'var(--text-main)' }}>Tax Exempt</div>
                        <div style={{ display: 'flex', gap: 14 }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={itemExemptVat}
                              onChange={e => setItemExemptVat(e.target.checked)}
                            />
                            <span>VAT</span>
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={itemExemptService}
                              onChange={e => setItemExemptService(e.target.checked)}
                            />
                            <span>Service</span>
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={itemExemptTax3}
                              onChange={e => setItemExemptTax3(e.target.checked)}
                            />
                            <span>Tax3</span>
                          </label>
                        </div>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Remark</label>
                        <textarea
                          className="erp-input"
                          rows={2}
                          placeholder="Catatan porsi / request bumbu..."
                          value={itemRemark}
                          onChange={e => setItemRemark(e.target.value)}
                        />
                      </div>

                      <button
                        type="button"
                        className="erp-btn erp-btn-primary"
                        style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}
                        onClick={handleAddItemToMenu}
                      >
                        <Plus size={14} />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>

                  {/* RIGHT SIDE: ITEM DETAIL TABLE (MATCHING USER SCREENSHOT) */}
                  <div className="erp-card" style={{ padding: 16, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 800, margin: 0, color: 'var(--brand)' }}>
                        Item Detail
                      </h3>
                      <span className="chip chip-neutral" style={{ fontSize: 11 }}>
                        Total: Rp {menuItemsTotal.toLocaleString('id-ID')}
                      </span>
                    </div>

                    <div className="erp-table-responsive" style={{ flex: 1, minHeight: 320, overflowY: 'auto' }}>
                      <table className="erp-table">
                        <thead>
                          <tr>
                            <th>Item Name</th>
                            <th style={{ textAlign: 'center' }}>Qty</th>
                            <th style={{ textAlign: 'right' }}>Rate</th>
                            <th style={{ textAlign: 'right' }}>Tax</th>
                            <th style={{ textAlign: 'right' }}>Discount</th>
                            <th style={{ textAlign: 'right' }}>Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {menuItems.map((m, idx) => (
                            <tr
                              key={idx}
                              style={{ background: editingMenuIndex === idx ? 'var(--brand-light)' : 'transparent', cursor: 'pointer' }}
                              onClick={() => handleEditMenuItem(idx)}
                            >
                              <td>
                                <div style={{ fontWeight: 700 }}>{m.item_name}</div>
                                {m.remark && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.remark}</div>}
                              </td>
                              <td style={{ textAlign: 'center' }}>{Number(m.quantity).toFixed(2)}</td>
                              <td style={{ textAlign: 'right' }}>{Number(m.rate).toLocaleString('id-ID')}</td>
                              <td style={{ textAlign: 'right' }}>{Number(m.tax).toLocaleString('id-ID')}</td>
                              <td style={{ textAlign: 'right' }}>{Number(m.discount_amount).toLocaleString('id-ID')}</td>
                              <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>
                                {Number(m.amount).toLocaleString('id-ID')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* BUTTONS BELOW TABLE: UPDATE & VOID (MATCHING SCREENSHOT) */}
                    <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 14 }}>
                      <button
                        type="button"
                        className="erp-btn erp-btn-secondary"
                        onClick={handleAddItemToMenu}
                        disabled={editingMenuIndex === null}
                      >
                        Update
                      </button>
                      <button
                        type="button"
                        className="erp-btn erp-btn-danger"
                        onClick={() => {
                          if (editingMenuIndex !== null) handleVoidMenuItem(editingMenuIndex);
                          else if (menuItems.length > 0) handleVoidMenuItem(menuItems.length - 1);
                        }}
                      >
                        Void
                      </button>
                    </div>
                  </div>

                </div>
              )}

            </div>

            {/* DRAWER BOTTOM SUMMARY & ACTION FOOTER */}
            <div
              className="erp-drawer-footer"
              style={{
                borderTop: '2px solid var(--border)',
                background: 'var(--surface-hover)',
                padding: '12px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              {/* Financial summary breakdown */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 12, flexWrap: 'wrap' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Venue: </span>
                  <strong style={{ color: 'var(--text-main)' }}>Rp {venueCharge.toLocaleString('id-ID')}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Paket: </span>
                  <strong style={{ color: 'var(--text-main)' }}>Rp {packageCharge.toLocaleString('id-ID')}</strong>
                </div>
                {equipmentCharge > 0 && (
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Peralatan: </span>
                    <strong style={{ color: 'var(--text-main)' }}>Rp {equipmentCharge.toLocaleString('id-ID')}</strong>
                  </div>
                )}
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Kamar: </span>
                  <strong style={{ color: 'var(--text-main)' }}>Rp {roomBlocksTotal.toLocaleString('id-ID')}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Menu / BEO: </span>
                  <strong style={{ color: 'var(--text-main)' }}>Rp {menuItemsTotal.toLocaleString('id-ID')}</strong>
                </div>
                <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: 12 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Service (10%): </span>
                  <strong style={{ color: 'var(--text-main)' }}>Rp {liveService.toLocaleString('id-ID')}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Tax PB1: </span>
                  <strong style={{ color: 'var(--text-main)' }}>Rp {liveTax.toLocaleString('id-ID')}</strong>
                </div>
                <div style={{ fontSize: 14, fontWeight: 900, color: 'var(--brand)' }}>
                  <span>TOTAL NILAI ACARA: </span>
                  <span>Rp {liveGrandTotal.toLocaleString('id-ID')}</span>
                </div>
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsDrawerOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleSaveBooking}
                >
                  <Check size={14} />
                  <span>{drawerMode === 'create' ? 'Simpan Reservasi Banquet' : 'Simpan Perubahan'}</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ── MODAL LOOKUP GUEST DATABASE ──────────────────────────────────── */}
      {isGuestModalOpen && (
        <div className="erp-modal-overlay" onClick={() => setIsGuestModalOpen(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 880, width: '92vw' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ padding: 8, borderRadius: 8, background: 'rgba(37,99,235,0.15)', color: 'var(--brand)' }}>
                  <Users size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
                    Pilih Pemegang Reservasi dari Database Tamu Hotel
                  </h3>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                    Terhubung langsung dengan master profil tamu hotel &amp; riwayat kunjungan (CRM)
                  </p>
                </div>
              </div>
              <button className="erp-btn-icon" onClick={() => setIsGuestModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ padding: 16 }}>
              <div style={{ position: 'relative', marginBottom: 16 }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="erp-input"
                  style={{ paddingLeft: 36 }}
                  placeholder="Cari berdasarkan nama tamu, telepon, email, identitas..."
                  value={guestSearch}
                  onChange={e => setGuestSearch(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="erp-table-responsive" style={{ maxHeight: 380, overflowY: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Nama Tamu Lengkap</th>
                      <th>Kontak (Telepon / Email)</th>
                      <th>No. Identitas</th>
                      <th style={{ textAlign: 'center' }}>Status VIP</th>
                      <th style={{ textAlign: 'center', width: 90 }}>Pilih</th>
                    </tr>
                  </thead>
                  <tbody>
                    {guests
                      .filter(g => {
                        const q = guestSearch.trim().toLowerCase();
                        if (!q) return true;
                        const fn = (g.full_name || `${g.first_name} ${g.last_name}`).toLowerCase();
                        const ph = (g.phone || '').toLowerCase();
                        const em = (g.email || '').toLowerCase();
                        const idNum = (g.identity_number || '').toLowerCase();
                        return fn.includes(q) || ph.includes(q) || em.includes(q) || idNum.includes(q);
                      })
                      .slice(0, 50)
                      .map(g => {
                        const fullName = g.full_name || `${g.first_name || ''} ${g.last_name || ''}`.trim() || 'Guest';
                        return (
                          <tr key={g.id}>
                            <td style={{ fontWeight: 700 }}>
                              <div>{g.salutation ? `${g.salutation} ` : ''}{fullName}</div>
                            </td>
                            <td>
                              <div style={{ fontSize: 12 }}>{g.phone || '-'}</div>
                              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{g.email || '-'}</div>
                            </td>
                            <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              {g.identity_type ? `${g.identity_type}: ` : ''}{g.identity_number || '-'}
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              {g.is_vip ? (
                                <span className="chip chip-warning" style={{ fontSize: 10, fontWeight: 700 }}>
                                  ⭐ {g.vip_tier || 'VIP'}
                                </span>
                              ) : (
                                <span className="chip chip-neutral" style={{ fontSize: 10 }}>Regular</span>
                              )}
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <button
                                type="button"
                                className="erp-btn erp-btn-primary"
                                style={{ padding: '4px 10px', fontSize: 11 }}
                                onClick={() => handleSelectGuestFromModal(g)}
                              >
                                Pilih
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Link
                href="/hotel/guests"
                target="_blank"
                className="erp-btn"
                style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Plus size={13} />
                <span>Buka Master Database Tamu Baru</span>
              </Link>
              <button type="button" className="erp-btn" onClick={() => setIsGuestModalOpen(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL NEW PAYMENT (DEPOSIT LEDGER) ───────────────────────────── */}
      {isPaymentModalOpen && (
        <div className="erp-modal-overlay" onClick={() => setIsPaymentModalOpen(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 500, width: '92vw' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <DollarSign size={18} color="var(--brand)" />
                <h3 style={{ fontSize: 15, fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>Catat Pembayaran / Deposit Acara</h3>
              </div>
              <button className="erp-btn-icon" onClick={() => setIsPaymentModalOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ padding: 16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="erp-field">
                  <label className="erp-label">Tanggal Pembayaran</label>
                  <input
                    type="date"
                    className="erp-input"
                    value={paymentForm.payment_date}
                    onChange={e => setPaymentForm({ ...paymentForm, payment_date: e.target.value })}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Payment Mode</label>
                  <select
                    className="erp-select"
                    value={paymentForm.payment_mode}
                    onChange={e => {
                      setPaymentForm({ ...paymentForm, payment_mode: e.target.value });
                      if (e.target.value === 'ROOM_CHARGE' && !openFolios.length) {
                        api.get('/hotel/banquet/room-guests').then(rows => setOpenFolios(rows || []))
                          .catch(err => notify(apiErrorMessage(err, 'Daftar kamar tamu gagal dimuat.'), false));
                      }
                    }}
                  >
                    <option value="CASH">Cash / Tunai</option>
                    <option value="BANK_TRANSFER">Bank Transfer (BCA / Mandiri)</option>
                    <option value="CREDIT_CARD">Credit Card EDC</option>
                    <option value="CREDIT_CARD_PREAUTH">Credit Card Pre-Authorization</option>
                    <option value="CITY_LEDGER">City Ledger</option>
                    <option value="ROOM_CHARGE">Tagihkan ke Kamar</option>
                  </select>
                </div>

                {paymentForm.payment_mode === 'ROOM_CHARGE' && (
                  <label className="erp-field">
                    <span className="erp-label">Kamar tamu *</span>
                    <select className="erp-select" value={paymentForm.folio_id} onChange={e => setPaymentForm({ ...paymentForm, folio_id: e.target.value })}>
                      <option value="">{openFolios.length ? 'Pilih kamar' : 'Belum ada tamu menginap'}</option>
                      {openFolios.map(folio => <option key={folio.folio_id} value={folio.folio_id}>{folio.room_number ?? '-'} · {folio.guest_name} · {folio.folio_no}</option>)}
                    </select>
                  </label>
                )}

                <div className="erp-field">
                  <label className="erp-label">Nominal Pembayaran (Rp) *</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={paymentForm.amount}
                    onChange={e => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) || 0 })}
                    required
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">No. Referensi / Bukti Transfer</label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="TRF-BCA-987165"
                    value={paymentForm.reference_no}
                    onChange={e => setPaymentForm({ ...paymentForm, reference_no: e.target.value })}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Catatan Pembayaran</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Catatan kasir..."
                    value={paymentForm.notes}
                    onChange={e => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setIsPaymentModalOpen(false)}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" disabled={saving} onClick={handleSavePayment}>
                <Check size={14} />
                <span>Simpan Pembayaran</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {closing && selectedBooking && (
        <div className="erp-modal-overlay">
          <section className="erp-modal" style={{ maxWidth: 480 }} role="dialog" aria-modal="true" aria-labelledby="close-booking">
            <div className="erp-modal-header"><h3 id="close-booking" className="erp-modal-title">{closing === 'cancel' ? 'Batalkan acara' : 'Tamu tidak datang'}</h3></div>
            <form onSubmit={event => { event.preventDefault(); void handleCloseBooking(); }}>
              <div className="erp-modal-body flex flex-col gap-3">
                {closing === 'cancel' && <label className="erp-field"><span className="erp-label">Alasan pembatalan</span>
                  <textarea required className="erp-input" rows={2} value={closeForm.reason} onChange={e => setCloseForm({ ...closeForm, reason: e.target.value })} /></label>}
                {Number(selectedBooking.paid_deposit) > 0 ? <fieldset className="flex flex-col gap-2">
                  <legend className="erp-label">Uang muka Rp {Number(selectedBooking.paid_deposit).toLocaleString('id-ID')}</legend>
                  <label className="flex items-center gap-2"><input type="radio" name="deposit" checked={!closeForm.forfeit} onChange={() => setCloseForm({ ...closeForm, forfeit: false })} /> Dikembalikan ke klien lewat tombol Refund</label>
                  <label className="flex items-center gap-2"><input type="radio" name="deposit" checked={closeForm.forfeit} onChange={() => setCloseForm({ ...closeForm, forfeit: true })} /> Hangus dan menjadi pendapatan hotel</label>
                </fieldset> : <p className="erp-hint">Belum ada uang muka yang diterima.</p>}
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" disabled={saving} onClick={() => setClosing(null)}>Kembali</button>
                <button type="submit" className="erp-btn erp-btn-danger" disabled={saving}>{closing === 'cancel' ? 'Batalkan acara' : 'Tandai tidak datang'}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {refunding && (
        <div className="erp-modal-overlay">
          <section className="erp-modal" style={{ maxWidth: 480 }} role="dialog" aria-modal="true" aria-labelledby="refund-payment">
            <div className="erp-modal-header"><h3 id="refund-payment" className="erp-modal-title">Kembalikan dana {refunding.receipt_no}</h3></div>
            <form onSubmit={event => { event.preventDefault(); void handleRefundPayment(); }}>
              <div className="erp-modal-body flex flex-col gap-3">
                <label className="erp-field"><span className="erp-label">Jumlah (Rp), maksimal {Number(refunding.amount).toLocaleString('id-ID')}</span>
                  <input type="number" required min="1" max={Number(refunding.amount)} step="any" className="erp-input" value={refundForm.amount} onChange={e => setRefundForm({ ...refundForm, amount: e.target.value })} /></label>
                <label className="erp-field"><span className="erp-label">Alasan</span>
                  <textarea required className="erp-input" rows={2} value={refundForm.reason} onChange={e => setRefundForm({ ...refundForm, reason: e.target.value })} /></label>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" disabled={saving} onClick={() => setRefunding(null)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>Kembalikan dana</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

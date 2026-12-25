'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  FileText, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Eye, Trash2, X, Check, ArrowRight, Ban, Building, Printer,
  Users, Bed, Clock, Calendar, CheckSquare, Edit, ShieldAlert
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── TYPES ───────────────────────────────────────────────────────────────────

interface BanquetVenue {
  id: string;
  venue_name: string;
  floor_level: string;
}

interface BanquetPackage {
  id: string;
  package_name: string;
  rate_per_person: number;
  description?: string;
}

interface BanquetEquipment {
  id: string;
  name: string;
  code?: string;
  daily_rate?: number;
  unit_rental_price?: number;
}

interface HotelRoomType {
  id: string;
  name: string;
  code: string;
  base_rate: number;
  bed_type?: string;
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
}

interface RequirementItem {
  id?: string;
  date: string;
  requirement_name: string;
  equipment_id?: string;
  days: number;
  adult_pax: number;
  child_pax: number;
  rate: number;
  tax: number;
  net_rate: number;
  total: number;
  description?: string;
  exempt_luxury_tax?: boolean;
  exempt_service?: boolean;
  exempt_travel_sc?: boolean;
}

interface PackageInclusionItem {
  id?: string;
  package_id?: string;
  package_name: string;
  rate: number;
  tax: number;
  total: number;
  description?: string;
  exempt_luxury_tax?: boolean;
  exempt_service?: boolean;
  exempt_travel_sc?: boolean;
}

interface BanquetProForma {
  id: string;
  guest_id?: string;
  pro_forma_code?: string;
  proforma_number?: string;
  pro_forma_date?: string;
  proposal_date?: string;
  guest_type?: 'guest' | 'company';
  first_name?: string;
  last_name?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  fax?: string;
  company_name?: string;
  contact_person?: string;
  contact_name?: string;
  contact_phone?: string;
  contact_email?: string;
  billing_address?: string;
  venue_id?: string;
  venue_name?: string;
  event_name?: string;
  event_date: string;
  days?: number;
  arrival_date?: string;
  arrival_time?: string;
  departure_date?: string;
  departure_time?: string;
  start_time?: string;
  end_time?: string;
  expected_pax: number;
  accommodation_requested?: RoomBlockItem[];
  requirements?: RequirementItem[];
  package_id?: string;
  package_rate?: number;
  package_inclusions?: PackageInclusionItem[];
  terms_and_conditions?: string;
  notes?: string;
  subtotal: number;
  service_charge: number;
  tax_pb1?: number;
  tax_amount?: number;
  grand_total: number;
  is_tax_exempt?: boolean;
  valid_until?: string;
  status: string;
  is_void: boolean;
  void_reason?: string;
  created_at?: string;
}

const FALLBACK_ROOM_TYPES: HotelRoomType[] = [
  { id: 'deluxe', name: 'Deluxe Room', code: 'DLX', base_rate: 650000, bed_type: 'King / Twin' },
  { id: 'superior', name: 'Superior Room', code: 'SUP', base_rate: 550000, bed_type: 'Twin Bed' },
  { id: 'executive', name: 'Executive Suite', code: 'EXEC', base_rate: 1250000, bed_type: 'King Bed' },
  { id: 'standard', name: 'Standard Room', code: 'STD', base_rate: 450000, bed_type: 'Queen Bed' },
];

const DEFAULT_TERMS = `1. Surat Penawaran (Pro Forma) ini berlaku selama 14 (empat belas) hari kalender sejak tanggal penerbitan.
2. Konfirmasi pemesanan definitif (Banquet Event Order) mewajibkan pembayaran uang muka / deposit minimal 30% dari total nilai penawaran.
3. Pelunasan sisa tagihan selambat-lambatnya dilakukan H-3 sebelum tanggal pelaksanaan acara atau saat registrasi acara.
4. Pembatalan H-7 dikenakan cancellation fee sebesar 50% dari deposit yang telah disetorkan. Pembatalan H-1 dikenakan biaya penuh (non-refundable).
5. Makanan dan minuman luar tidak diperkenankan kecuali telah disetujui secara tertulis oleh manajemen banquet dengan corkage fee.
6. Kerusakan inventaris atau fasilitas venue yang diakibatkan oleh pihak penyewa/peserta menjadi tanggung jawab pihak pemesan.`;

export default function BanquetProFormaPage() {
  const [loading, setLoading] = useState(true);
  const [proformas, setProformas] = useState<BanquetProForma[]>([]);
  const [venues, setVenues] = useState<BanquetVenue[]>([]);
  const [packages, setPackages] = useState<BanquetPackage[]>([]);
  const [equipments, setEquipments] = useState<BanquetEquipment[]>([]);
  const [roomTypes, setRoomTypes] = useState<HotelRoomType[]>(FALLBACK_ROOM_TYPES);
  const [guests, setGuests] = useState<GuestProfile[]>([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Slider Drawer & Modal states
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'view'>('create');
  const [selectedProforma, setSelectedProforma] = useState<BanquetProForma | null>(null);

  // Active Tab: 4 TABS IDENTICAL TO SCREENSHOTS
  const [activeTab, setActiveTab] = useState<'general' | 'requirements' | 'packages' | 'terms'>('general');

  // Guest Database Lookup Modal
  const [isGuestModalOpen, setIsGuestModalOpen] = useState(false);
  const [guestSearch, setGuestSearch] = useState('');
  const [guestModalTarget, setGuestModalTarget] = useState<'guest' | 'company'>('guest');

  // ── FORM STATE ────────────────────────────────────────────────────────────
  const [guestType, setGuestType] = useState<'guest' | 'company'>('guest');
  const [guestId, setGuestId] = useState<string>('');

  // Guest Info
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [country, setCountry] = useState('Indonesia');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Company Info
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [companyCity, setCompanyCity] = useState('');
  const [companyState, setCompanyState] = useState('');
  const [companyCountry, setCompanyCountry] = useState('Indonesia');
  const [companyPhone, setCompanyPhone] = useState('');
  const [companyFax, setCompanyFax] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');

  // Pro Forma Info
  const [proFormaDate, setProFormaDate] = useState(new Date().toISOString().split('T')[0]);
  const [proFormaCode, setProFormaCode] = useState('');

  // Event Date
  const [venueId, setVenueId] = useState('');
  const [eventDays, setEventDays] = useState(1);
  const [arrivalDate, setArrivalDate] = useState(new Date().toISOString().split('T')[0]);
  const [arrivalTime, setArrivalTime] = useState('09:00');
  const [departureDate, setDepartureDate] = useState(new Date().toISOString().split('T')[0]);
  const [departureTime, setDepartureTime] = useState('17:00');

  // Accommodation Service Requested (Room Management)
  const [roomArrival, setRoomArrival] = useState(new Date().toISOString().split('T')[0]);
  const [roomDeparture, setRoomDeparture] = useState(new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [roomNights, setRoomNights] = useState(1);
  const [roomBlocks, setRoomBlocks] = useState<RoomBlockItem[]>([]);

  // Requirements Tab State
  const [requirementItems, setRequirementItems] = useState<RequirementItem[]>([]);
  const [editingReqIndex, setEditingReqIndex] = useState<number | null>(null);
  const [reqEquipmentId, setReqEquipmentId] = useState('');
  const [reqSelectedDates, setReqSelectedDates] = useState<{ [dateStr: string]: boolean }>({});
  const [reqAdultPax, setReqAdultPax] = useState(1);
  const [reqChildPax, setReqChildPax] = useState(0);
  const [reqRate, setReqRate] = useState<number>(0);
  const [reqTax, setReqTax] = useState<number>(0);
  const [reqDescription, setReqDescription] = useState('');
  const [reqExemptLuxury, setReqExemptLuxury] = useState(false);
  const [reqExemptService, setReqExemptService] = useState(false);
  const [reqExemptTravelSC, setReqExemptTravelSC] = useState(false);

  // Package Inclusions Tab State
  const [packageInclusionItems, setPackageInclusionItems] = useState<PackageInclusionItem[]>([]);
  const [editingPkgIndex, setEditingPkgIndex] = useState<number | null>(null);
  const [pkgSelectedId, setPkgSelectedId] = useState('');
  const [pkgRate, setPkgRate] = useState<number>(0);
  const [pkgTax, setPkgTax] = useState<number>(0);
  const [pkgDescription, setPkgDescription] = useState('');
  const [pkgExemptLuxury, setPkgExemptLuxury] = useState(false);
  const [pkgExemptService, setPkgExemptService] = useState(false);
  const [pkgExemptTravelSC, setPkgExemptTravelSC] = useState(false);

  // Terms & Conditions Tab State
  const [termsAndConditions, setTermsAndConditions] = useState(DEFAULT_TERMS);
  const [internalNotes, setInternalNotes] = useState('');

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [pRes, vRes, pkgRes, eqRes, rtRes, gRes] = await Promise.all([
        api.get('/hotel/banquet/proformas'),
        api.get('/hotel/banquet/venues'),
        api.get('/hotel/banquet/packages'),
        api.get('/hotel/banquet/equipments'),
        api.get('/hotel/room-types').catch(() => null),
        api.get('/hotel/guests').catch(() => []),
      ]);
      setProformas(pRes || []);
      setVenues(vRes || []);
      setPackages(pkgRes || []);
      setEquipments(eqRes || []);
      setGuests(gRes || []);
      if (rtRes && Array.isArray(rtRes) && rtRes.length > 0) {
        setRoomTypes(rtRes);
      }
      if (vRes && vRes.length > 0 && !venueId) {
        setVenueId(vRes[0].id);
      }
    } catch (err: any) {
      notify(err.message || 'Gagal memuat pro forma banquet', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Multi-dates generator for Requirements Tab
  const eventDateList = useMemo(() => {
    const list: string[] = [];
    try {
      const start = new Date(arrivalDate);
      const end = new Date(departureDate);
      const cur = new Date(start);
      while (cur <= end && list.length < 30) {
        list.push(cur.toISOString().split('T')[0]);
        cur.setDate(cur.getDate() + 1);
      }
    } catch (e) {
      // fallback
    }
    return list.length > 0 ? list : [arrivalDate];
  }, [arrivalDate, departureDate]);

  // Recalculate room nights on dates change
  useEffect(() => {
    try {
      const cin = new Date(roomArrival).getTime();
      const cout = new Date(roomDeparture).getTime();
      const diff = Math.max(1, Math.round((cout - cin) / (1000 * 3600 * 24)));
      setRoomNights(isNaN(diff) ? 1 : diff);
    } catch (e) {
      setRoomNights(1);
    }
  }, [roomArrival, roomDeparture]);

  // ── FINANCIAL CALCULATIONS ────────────────────────────────────────────────
  const roomBlocksTotal = useMemo(() => {
    return roomBlocks.reduce((acc, r) => acc + (Number(r.subtotal) || 0), 0);
  }, [roomBlocks]);

  const requirementsTotal = useMemo(() => {
    return requirementItems.reduce((acc, r) => acc + (Number(r.total) || 0), 0);
  }, [requirementItems]);

  const packageInclusionsTotal = useMemo(() => {
    return packageInclusionItems.reduce((acc, p) => acc + (Number(p.total) || 0), 0);
  }, [packageInclusionItems]);

  const liveSubtotal = roomBlocksTotal + requirementsTotal + packageInclusionsTotal;
  const liveService = Math.round(liveSubtotal * 0.10);
  const liveTax = Math.round((liveSubtotal + liveService) * 0.10);
  const liveGrandTotal = liveSubtotal + liveService + liveTax;

  // ── OPEN DRAWER HANDLERS ──────────────────────────────────────────────────
  const openCreateDrawer = () => {
    setDrawerMode('create');
    setSelectedProforma(null);
    setActiveTab('general');

    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const code = `PRO-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;

    setGuestType('guest');
    setGuestId('');
    setFirstName('');
    setLastName('');
    setAddress('');
    setCity('');
    setStateName('');
    setCountry('Indonesia');
    setPhone('');
    setEmail('');

    setCompanyName('');
    setCompanyAddress('');
    setCompanyCity('');
    setCompanyState('');
    setCompanyCountry('Indonesia');
    setCompanyPhone('');
    setCompanyFax('');
    setContactPerson('');
    setCompanyEmail('');

    setProFormaDate(today);
    setProFormaCode(code);
    setVenueId(venues[0]?.id || '');
    setEventDays(1);
    setArrivalDate(today);
    setArrivalTime('09:00');
    setDepartureDate(today);
    setDepartureTime('17:00');

    setRoomArrival(today);
    setRoomDeparture(tomorrow);
    setRoomNights(1);
    setRoomBlocks([]);

    setRequirementItems([]);
    setEditingReqIndex(null);
    setReqEquipmentId('');
    setReqSelectedDates({ [today]: true });
    setReqAdultPax(1);
    setReqChildPax(0);
    setReqRate(0);
    setReqTax(0);
    setReqDescription('');
    setReqExemptLuxury(false);
    setReqExemptService(false);
    setReqExemptTravelSC(false);

    setPackageInclusionItems([]);
    setEditingPkgIndex(null);
    setPkgSelectedId('');
    setPkgRate(0);
    setPkgTax(0);
    setPkgDescription('');
    setPkgExemptLuxury(false);
    setPkgExemptService(false);
    setPkgExemptTravelSC(false);

    setTermsAndConditions(DEFAULT_TERMS);
    setInternalNotes('');

    setIsDrawerOpen(true);
  };

  const openViewDrawer = (pf: BanquetProForma) => {
    setSelectedProforma(pf);
    setDrawerMode('view');
    setActiveTab('general');

    setGuestType(pf.guest_type || (pf.company_name ? 'company' : 'guest'));
    setGuestId(pf.guest_id || '');
    setFirstName(pf.first_name || '');
    setLastName(pf.last_name || '');
    setAddress(pf.address || pf.billing_address || '');
    setCity(pf.city || '');
    setStateName(pf.state || '');
    setCountry(pf.country || 'Indonesia');
    setPhone(pf.contact_phone || '');
    setEmail(pf.contact_email || '');

    setCompanyName(pf.company_name || '');
    setCompanyAddress(pf.billing_address || pf.address || '');
    setCompanyCity(pf.city || '');
    setCompanyState(pf.state || '');
    setCompanyCountry(pf.country || 'Indonesia');
    setCompanyPhone(pf.contact_phone || '');
    setCompanyFax(pf.fax || '');
    setContactPerson(pf.contact_person || pf.contact_name || '');
    setCompanyEmail(pf.contact_email || '');

    setProFormaDate(pf.pro_forma_date || pf.proposal_date || new Date().toISOString().split('T')[0]);
    setProFormaCode(pf.pro_forma_code || pf.proforma_number || '');
    setVenueId(pf.venue_id || '');
    setEventDays(pf.days || 1);
    setArrivalDate(pf.arrival_date || pf.event_date);
    setArrivalTime(pf.arrival_time || pf.start_time || '09:00');
    setDepartureDate(pf.departure_date || pf.event_date);
    setDepartureTime(pf.departure_time || pf.end_time || '17:00');

    setRoomBlocks(pf.accommodation_requested || []);
    setRequirementItems(pf.requirements || []);
    setPackageInclusionItems(pf.package_inclusions || []);
    setTermsAndConditions(pf.terms_and_conditions || DEFAULT_TERMS);
    setNotesOrInternal(pf.notes || '');

    setIsDrawerOpen(true);
  };

  const setNotesOrInternal = (val: string) => {
    setInternalNotes(val);
  };

  // ── SAVE PRO FORMA HANDLER ────────────────────────────────────────────────
  const handleSaveProforma = async () => {
    const isGuest = guestType === 'guest';
    const contactName = isGuest
      ? (`${firstName} ${lastName}`.trim() || 'Guest')
      : (contactPerson || companyName || 'Company PIC');
    const primaryPhone = isGuest ? phone : companyPhone;
    const primaryEmail = isGuest ? email : companyEmail;
    const primaryAddr = isGuest ? address : companyAddress;

    if (!contactName || contactName === 'Guest') {
      notify('Nama Tamu / PIC Perusahaan wajib diisi', false);
      return;
    }

    const payload = {
      guest_id: guestId || undefined,
      guest_type: guestType,
      first_name: firstName,
      last_name: lastName,
      address: isGuest ? address : companyAddress,
      city: isGuest ? city : companyCity,
      state: isGuest ? stateName : companyState,
      country: isGuest ? country : companyCountry,
      fax: companyFax,
      company_name: isGuest ? undefined : companyName,
      contact_person: contactName,
      contact_name: contactName,
      contact_phone: primaryPhone,
      contact_email: primaryEmail,
      billing_address: primaryAddr,
      pro_forma_code: proFormaCode,
      pro_forma_date: proFormaDate,
      venue_id: venueId || undefined,
      event_date: arrivalDate,
      days: eventDays,
      arrival_date: arrivalDate,
      arrival_time: arrivalTime,
      departure_date: departureDate,
      departure_time: departureTime,
      start_time: arrivalTime,
      end_time: departureTime,
      expected_pax: reqAdultPax + reqChildPax || 50,
      accommodation_requested: roomBlocks,
      requirements: requirementItems,
      package_inclusions: packageInclusionItems,
      terms_and_conditions: termsAndConditions,
      notes: internalNotes,
      subtotal: liveSubtotal,
      service_charge: liveService,
      tax_pb1: liveTax,
      tax_amount: liveTax,
      grand_total: liveGrandTotal,
    };

    try {
      await api.post('/hotel/banquet/proformas', payload);
      notify('Pro Forma Proposal Banquet berhasil diterbitkan & tersimpan!');
      setIsDrawerOpen(false);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan pro forma', false);
    }
  };

  const handleVoidProforma = async (pf: BanquetProForma) => {
    const reason = prompt('Masukkan alasan pembatalan / void proposal:');
    if (reason === null) return;
    try {
      await api.post(`/hotel/banquet/proformas/${pf.id}/void`, { reason });
      notify('Pro Forma proposal berhasil di-void');
      setIsDrawerOpen(false);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal melakukan void', false);
    }
  };

  const handleConvertToBooking = async (pf: BanquetProForma) => {
    if (!confirm(`Konversi proposal ${pf.proforma_number || pf.pro_forma_code} menjadi Booking Definitif Banquet?`)) return;
    try {
      await api.post(`/hotel/banquet/proformas/${pf.id}/convert-to-booking`, {});
      notify('Proposal berhasil dikonversi menjadi Reservasi Banquet Confirmed!');
      setIsDrawerOpen(false);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal mengonversi proposal', false);
    }
  };

  const handleDeleteProforma = async (id: string, code?: string) => {
    if (!window.confirm(`Yakin ingin menghapus proposal "${code || id}"?`)) return;
    try {
      await api.delete(`/hotel/banquet/proformas/${id}`);
      notify(`Proposal "${code || id}" berhasil dihapus`);
      loadAll();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus proposal', false);
    }
  };

  // ── ROOM BLOCK ACTIONS ────────────────────────────────────────────────────
  const handleAddRoomBlock = () => {
    const rt = roomTypes[0] || FALLBACK_ROOM_TYPES[0];
    const item: RoomBlockItem = {
      room_type_id: rt.id,
      room_type_name: rt.name,
      room_count: 5,
      checkin_date: roomArrival,
      checkout_date: roomDeparture,
      nights: roomNights,
      rate_per_night: Number(rt.base_rate) || 650000,
      subtotal: 5 * roomNights * (Number(rt.base_rate) || 650000),
    };
    setRoomBlocks([...roomBlocks, item]);
  };

  const handleRemoveRoomBlock = (index: number) => {
    setRoomBlocks(roomBlocks.filter((_, i) => i !== index));
  };

  const handleRoomBlockChange = (index: number, field: keyof RoomBlockItem, val: any) => {
    const updated = [...roomBlocks];
    const row = { ...updated[index], [field]: val };
    if (field === 'room_type_id') {
      const selectedRt = roomTypes.find(r => r.id === val);
      if (selectedRt) {
        row.room_type_name = selectedRt.name;
        row.rate_per_night = Number(selectedRt.base_rate) || row.rate_per_night;
      }
    }
    row.subtotal = (Number(row.room_count) || 1) * (Number(row.nights) || 1) * (Number(row.rate_per_night) || 0);
    updated[index] = row;
    setRoomBlocks(updated);
  };

  // ── REQUIREMENTS ACTIONS ──────────────────────────────────────────────────
  const handleEquipmentSelect = (eqId: string) => {
    setReqEquipmentId(eqId);
    const eq = equipments.find(e => e.id === eqId);
    if (eq) {
      const dailyRate = Number(eq.daily_rate || eq.unit_rental_price || 350000);
      setReqRate(dailyRate);
      const taxVal = reqExemptService ? 0 : Math.round(dailyRate * 0.10);
      setReqTax(taxVal);
      setReqDescription(`Penyewaan ${eq.name} (${eq.code || 'BQT-EQ'}) untuk ruang acara.`);
    }
  };

  const handleAddRequirement = () => {
    const eq = equipments.find(e => e.id === reqEquipmentId);
    const name = eq ? eq.name : (reqEquipmentId || 'AV Equipment');
    const checkedDates = Object.keys(reqSelectedDates).filter(d => reqSelectedDates[d]);
    const numDays = Math.max(1, checkedDates.length);
    const pax = (Number(reqAdultPax) || 1) + (Number(reqChildPax) || 0);
    const net = (Number(reqRate) || 0) * numDays;
    const taxAmt = reqExemptService ? 0 : Math.round(net * 0.10);
    const tot = net + taxAmt;

    const newItem: RequirementItem = {
      date: checkedDates.join(', ') || arrivalDate,
      requirement_name: name,
      equipment_id: reqEquipmentId,
      days: numDays,
      adult_pax: reqAdultPax,
      child_pax: reqChildPax,
      rate: reqRate,
      tax: taxAmt,
      net_rate: net,
      total: tot,
      description: reqDescription,
      exempt_luxury_tax: reqExemptLuxury,
      exempt_service: reqExemptService,
      exempt_travel_sc: reqExemptTravelSC,
    };

    if (editingReqIndex !== null) {
      const updated = [...requirementItems];
      updated[editingReqIndex] = newItem;
      setRequirementItems(updated);
      setEditingReqIndex(null);
    } else {
      setRequirementItems([...requirementItems, newItem]);
    }

    // Reset inputs
    setReqEquipmentId('');
    setReqRate(0);
    setReqTax(0);
    setReqDescription('');
  };

  const handleEditRequirement = (index: number) => {
    const r = requirementItems[index];
    setEditingReqIndex(index);
    setReqEquipmentId(r.equipment_id || '');
    setReqAdultPax(r.adult_pax);
    setReqChildPax(r.child_pax);
    setReqRate(r.rate);
    setReqTax(r.tax);
    setReqDescription(r.description || '');
    setReqExemptLuxury(!!r.exempt_luxury_tax);
    setReqExemptService(!!r.exempt_service);
    setReqExemptTravelSC(!!r.exempt_travel_sc);
  };

  const handleVoidRequirement = () => {
    setEditingReqIndex(null);
    setReqEquipmentId('');
    setReqRate(0);
    setReqTax(0);
    setReqDescription('');
  };

  const handleDeleteRequirement = (index: number) => {
    setRequirementItems(requirementItems.filter((_, i) => i !== index));
  };

  // ── PACKAGE INCLUSIONS ACTIONS ────────────────────────────────────────────
  const handlePackageSelect = (pkgId: string) => {
    setPkgSelectedId(pkgId);
    const p = packages.find(x => x.id === pkgId);
    if (p) {
      const r = Number(p.rate_per_person) || 150000;
      setPkgRate(r);
      const taxVal = pkgExemptService ? 0 : Math.round(r * 0.10);
      setPkgTax(taxVal);
      setPkgDescription(p.description || `Paket Banquet ${p.package_name} per peserta.`);
    }
  };

  const handleAddPackageInclusion = () => {
    const p = packages.find(x => x.id === pkgSelectedId);
    const name = p ? p.package_name : (pkgSelectedId || 'Standard Package');
    const tot = (Number(pkgRate) || 0) + (Number(pkgTax) || 0);

    const newItem: PackageInclusionItem = {
      package_id: pkgSelectedId,
      package_name: name,
      rate: pkgRate,
      tax: pkgTax,
      total: tot,
      description: pkgDescription,
      exempt_luxury_tax: pkgExemptLuxury,
      exempt_service: pkgExemptService,
      exempt_travel_sc: pkgExemptTravelSC,
    };

    if (editingPkgIndex !== null) {
      const updated = [...packageInclusionItems];
      updated[editingPkgIndex] = newItem;
      setPackageInclusionItems(updated);
      setEditingPkgIndex(null);
    } else {
      setPackageInclusionItems([...packageInclusionItems, newItem]);
    }

    setPkgSelectedId('');
    setPkgRate(0);
    setPkgTax(0);
    setPkgDescription('');
  };

  const handleEditPackageInclusion = (index: number) => {
    const item = packageInclusionItems[index];
    setEditingPkgIndex(index);
    setPkgSelectedId(item.package_id || '');
    setPkgRate(item.rate);
    setPkgTax(item.tax);
    setPkgDescription(item.description || '');
    setPkgExemptLuxury(!!item.exempt_luxury_tax);
    setPkgExemptService(!!item.exempt_service);
    setPkgExemptTravelSC(!!item.exempt_travel_sc);
  };

  const handleVoidPackageInclusion = () => {
    setEditingPkgIndex(null);
    setPkgSelectedId('');
    setPkgRate(0);
    setPkgTax(0);
    setPkgDescription('');
  };

  const handleDeletePackageInclusion = (index: number) => {
    setPackageInclusionItems(packageInclusionItems.filter((_, i) => i !== index));
  };

  // ── GUEST LOOKUP MODAL SELECTION ──────────────────────────────────────────
  const handleSelectGuestFromModal = (g: GuestProfile) => {
    const fullName = g.full_name || `${g.first_name || ''} ${g.last_name || ''}`.trim() || 'Guest';
    setGuestId(g.id);

    if (guestModalTarget === 'guest') {
      setFirstName(g.first_name || fullName);
      setLastName(g.last_name || '');
      setPhone(g.phone || '');
      setEmail(g.email || '');
      setAddress(g.notes || '');
    } else {
      setCompanyName(g.notes && g.notes.includes('PT') ? g.notes : fullName);
      setContactPerson(fullName);
      setCompanyPhone(g.phone || '');
      setCompanyEmail(g.email || '');
    }

    setIsGuestModalOpen(false);
    notify(`Tamu "${fullName}" berhasil dipilih & data terintegrasi!`);
  };

  // ── FILTERED PROFORMA LIST ────────────────────────────────────────────────
  const filtered = proformas.filter(p => {
    const q = search.trim().toLowerCase();
    const eventName = (p.event_name || p.company_name || '').toLowerCase();
    const pfNum = (p.proforma_number || p.pro_forma_code || '').toLowerCase();
    const contact = (p.contact_name || p.contact_person || '').toLowerCase();
    const company = (p.company_name || '').toLowerCase();

    const matchSearch =
      !q ||
      eventName.includes(q) ||
      pfNum.includes(q) ||
      contact.includes(q) ||
      company.includes(q);

    const matchStatus = !statusFilter || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* TOPBAR */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} color="var(--brand)" />
            <span>Banquet Pro Forma Proposals</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Banquet &amp; Events &middot; Terintegrasi penuh dengan Guest Database, Room Management, Venue &amp; Peralatan
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadAll} title="Refresh Data">
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
            <Plus size={14} />
            <span>Buat Pro Forma Baru</span>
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
                  placeholder="Cari proposal, nomor proforma, nama acara, klien, tamu..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <select
                className="erp-select"
                style={{ width: 160 }}
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="">Semua Status</option>
                <option value="DRAFT">DRAFT</option>
                <option value="SENT">SENT</option>
                <option value="ACCEPTED">ACCEPTED</option>
                <option value="VOID">VOID</option>
              </select>
            </div>
            <button className="erp-btn" onClick={loadAll} title="Refresh">
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* PROFORMA TABLE */}
        <div className="erp-card">
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No. Pro Forma</th>
                  <th>Klien / Tamu Terdaftar</th>
                  <th>Tanggal Acara</th>
                  <th style={{ textAlign: 'center' }}>Pax &amp; Venue</th>
                  <th style={{ textAlign: 'right' }}>Nilai Proposal</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ textAlign: 'center', width: 100 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-sub)' }}>
                      Belum ada proposal banquet pro forma. Klik "Buat Pro Forma Baru" untuk memulai.
                    </td>
                  </tr>
                ) : (
                  filtered.map(p => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 700, color: 'var(--brand, #2563eb)' }}>
                        {p.pro_forma_code || p.proforma_number || '-'}
                        <div style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 400 }}>
                          Tgl: {p.pro_forma_date || p.proposal_date || '-'}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>{p.company_name || p.contact_person || p.contact_name || 'Klien Banquet'}</span>
                          {p.guest_id && (
                            <Link
                              href={`/hotel/guests?id=${p.guest_id}`}
                              className="chip chip-primary"
                              style={{ fontSize: 9.5, textDecoration: 'none' }}
                              title="Terintegrasi dengan Guest Database"
                              onClick={e => e.stopPropagation()}
                            >
                              <Users size={9} style={{ marginRight: 3 }} />
                              Database Tamu
                            </Link>
                          )}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          PIC: {p.contact_person || p.contact_name || '-'} {p.contact_phone ? `• ${p.contact_phone}` : ''}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{p.arrival_date || p.event_date}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          {p.days || 1} Hari ({p.arrival_time || p.start_time || '09:00'} - {p.departure_time || p.end_time || '17:00'})
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="chip chip-neutral" style={{ fontSize: 11 }}>
                          {p.expected_pax} Pax
                        </span>
                        {p.accommodation_requested && p.accommodation_requested.length > 0 && (
                          <div style={{ marginTop: 4 }}>
                            <span className="chip chip-primary" style={{ fontSize: 10 }}>
                              <Bed size={10} style={{ marginRight: 3 }} />
                              {p.accommodation_requested.reduce((acc, r) => acc + (r.room_count || 0), 0)} Kamar
                            </span>
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 800 }}>
                        Rp {Number(p.grand_total).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {p.is_void ? (
                          <span className="chip chip-danger">VOID</span>
                        ) : (
                          <span
                            className={`chip ${
                              p.status === 'ACCEPTED'
                                ? 'chip-success'
                                : p.status === 'SENT'
                                ? 'chip-primary'
                                : 'chip-neutral'
                            }`}
                          >
                            {p.status}
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'center' }}>
                          <button
                            className="erp-btn-icon"
                            onClick={() => openViewDrawer(p)}
                            title="Buka Pro Forma Proposal"
                          >
                            <Eye size={13} />
                          </button>
                          {!p.is_void && p.status !== 'ACCEPTED' && (
                            <>
                              <button
                                className="erp-btn-icon erp-btn-icon-success"
                                onClick={() => handleConvertToBooking(p)}
                                title="Konversi ke Booking Definitif"
                              >
                                <ArrowRight size={13} />
                              </button>
                              <button
                                className="erp-btn-icon erp-btn-icon-warning"
                                onClick={() => handleVoidProforma(p)}
                                title="Void Proposal"
                              >
                                <Ban size={13} />
                              </button>
                            </>
                          )}
                          <button
                            className="erp-btn-icon erp-btn-icon-danger"
                            onClick={() => handleDeleteProforma(p.id, p.pro_forma_code || p.proforma_number)}
                            title="Hapus Proposal"
                          >
                            <Trash2 size={13} />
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

      {/* ── 95% RIGHT SLIDER DRAWER WITH 4 TABS IDENTICAL TO SCREENSHOTS ── */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-drawer"
            style={{ width: '95vw', maxWidth: '1280px', display: 'flex', flexDirection: 'column' }}
            onClick={e => e.stopPropagation()}
          >
            {/* DRAWER TOP HEADER */}
            <div className="erp-drawer-header" style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ padding: 8, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb' }}>
                  <FileText size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
                    {drawerMode === 'create'
                      ? 'Pro Forma Banquet & Event Management'
                      : `Pro Forma Banquet Proposal #${selectedProforma?.pro_forma_code || selectedProforma?.proforma_number || ''}`}
                  </h2>
                  <p style={{ fontSize: 11, color: 'var(--text-sub)', margin: 0 }}>
                    Format Resmi Dokumen Penawaran Acara Banquet &amp; Alokasi Kamar
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {drawerMode === 'view' && selectedProforma && !selectedProforma.is_void && selectedProforma.status !== 'ACCEPTED' && (
                  <button
                    className="erp-btn erp-btn-primary"
                    style={{ fontSize: 12, padding: '5px 12px' }}
                    onClick={() => handleConvertToBooking(selectedProforma)}
                  >
                    <Check size={14} />
                    <span>Konversi ke Booking</span>
                  </button>
                )}
                <button
                  className="erp-btn"
                  style={{ fontSize: 12, padding: '5px 12px' }}
                  onClick={() => window.print()}
                  title="Cetak Surat Penawaran"
                >
                  <Printer size={14} />
                  <span>Cetak</span>
                </button>
                <button className="erp-drawer-close" onClick={() => setIsDrawerOpen(false)} title="Tutup">
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* 4 TABS NAVIGATION HEADER */}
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
                { id: 'general', label: 'General Info' },
                { id: 'requirements', label: 'Requirements' },
                { id: 'packages', label: 'Package Inclusions' },
                { id: 'terms', label: 'Terms And Conditions' },
              ].map(t => {
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as any)}
                    style={{
                      padding: '10px 20px',
                      fontSize: 13,
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? 'var(--brand)' : 'var(--text-sub)',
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
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span>{t.label}</span>
                    {t.id === 'requirements' && requirementItems.length > 0 && (
                      <span className="chip chip-neutral" style={{ fontSize: 10, padding: '1px 6px' }}>
                        {requirementItems.length}
                      </span>
                    )}
                    {t.id === 'packages' && packageInclusionItems.length > 0 && (
                      <span className="chip chip-neutral" style={{ fontSize: 10, padding: '1px 6px' }}>
                        {packageInclusionItems.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* TAB CONTENT BODY */}
            <div className="erp-drawer-body" style={{ flex: 1, overflowY: 'auto', padding: 20 }}>

              {/* ══════════════════════════════════════════════════════════════
                  TAB 1: GENERAL INFO (IDENTICAL TO SCREENSHOT 1)
              ══════════════════════════════════════════════════════════════ */}
              {activeTab === 'general' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

                  {/* TOP BOX: GUEST / COMPANY INFORMATION */}
                  <div className="erp-card" style={{ padding: 16, border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
                        Guest / Company Information
                      </h3>
                      {guestId && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--success, #10b981)' }}>
                          <CheckCircle size={15} color="#10b981" />
                          <span>Terhubung ke Guest Database</span>
                          <button
                            type="button"
                            onClick={() => setGuestId('')}
                            style={{ background: 'none', border: 'none', color: 'var(--danger, #ef4444)', cursor: 'pointer', fontSize: 11, fontWeight: 600 }}
                          >
                            Lepas
                          </button>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                      {/* LEFT COLUMN: GUEST INFORMATION */}
                      <div
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: 8,
                          padding: 14,
                          background: guestType === 'guest' ? 'var(--surface)' : 'var(--surface-hover)',
                          opacity: guestType === 'guest' ? 1 : 0.65,
                          transition: 'opacity 0.2s',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13, cursor: 'pointer', color: 'var(--text-main)' }}>
                            <input
                              type="radio"
                              name="guest_type"
                              checked={guestType === 'guest'}
                              onChange={() => setGuestType('guest')}
                            />
                            <span>Guest Information</span>
                          </label>
                          <button
                            type="button"
                            className="erp-btn erp-btn-secondary"
                            style={{ padding: '3px 8px', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}
                            onClick={() => {
                              setGuestModalTarget('guest');
                              setGuestSearch('');
                              setIsGuestModalOpen(true);
                            }}
                            title="Buka Database Tamu untuk mengisi data otomatis"
                          >
                            <Users size={12} />
                            <span>Lookup Guest Database</span>
                          </button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                          <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                            <label className="erp-label">First Name *</label>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <input
                                type="text"
                                className="erp-input"
                                placeholder="Nama depan tamu..."
                                value={firstName}
                                onChange={e => setFirstName(e.target.value)}
                                disabled={guestType !== 'guest'}
                              />
                              <button
                                type="button"
                                className="erp-btn erp-btn-secondary"
                                onClick={() => {
                                  setGuestModalTarget('guest');
                                  setGuestSearch(firstName);
                                  setIsGuestModalOpen(true);
                                }}
                                title="Cari di Database Tamu"
                              >
                                <Search size={14} />
                              </button>
                            </div>
                          </div>

                          <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                            <label className="erp-label">Last Name</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="Nama belakang tamu..."
                              value={lastName}
                              onChange={e => setLastName(e.target.value)}
                              disabled={guestType !== 'guest'}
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
                              disabled={guestType !== 'guest'}
                            />
                          </div>

                          <div className="erp-field">
                            <label className="erp-label">City</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="Kota..."
                              value={city}
                              onChange={e => setCity(e.target.value)}
                              disabled={guestType !== 'guest'}
                            />
                          </div>

                          <div className="erp-field">
                            <label className="erp-label">State / Provinsi</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="Provinsi / State..."
                              value={stateName}
                              onChange={e => setStateName(e.target.value)}
                              disabled={guestType !== 'guest'}
                            />
                          </div>

                          <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                            <label className="erp-label">Country</label>
                            <select
                              className="erp-select"
                              value={country}
                              onChange={e => setCountry(e.target.value)}
                              disabled={guestType !== 'guest'}
                            >
                              <option value="Indonesia">Indonesia</option>
                              <option value="India">India</option>
                              <option value="Singapore">Singapore</option>
                              <option value="Malaysia">Malaysia</option>
                              <option value="Australia">Australia</option>
                              <option value="United States">United States</option>
                              <option value="Lainnya">Lainnya</option>
                            </select>
                          </div>

                          <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                            <label className="erp-label">Phone / WhatsApp</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="0812xxxx"
                              value={phone}
                              onChange={e => setPhone(e.target.value)}
                              disabled={guestType !== 'guest'}
                            />
                          </div>

                          <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                            <label className="erp-label">Email</label>
                            <input
                              type="email"
                              className="erp-input"
                              placeholder="guest@domain.com"
                              value={email}
                              onChange={e => setEmail(e.target.value)}
                              disabled={guestType !== 'guest'}
                            />
                          </div>
                        </div>
                      </div>

                      {/* RIGHT COLUMN: COMPANY INFORMATION */}
                      <div
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: 8,
                          padding: 14,
                          background: guestType === 'company' ? 'var(--surface)' : 'var(--surface-hover)',
                          opacity: guestType === 'company' ? 1 : 0.65,
                          transition: 'opacity 0.2s',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13, cursor: 'pointer', color: 'var(--text-main)' }}>
                            <input
                              type="radio"
                              name="guest_type"
                              checked={guestType === 'company'}
                              onChange={() => setGuestType('company')}
                            />
                            <span>Company Information</span>
                          </label>
                          <button
                            type="button"
                            className="erp-btn erp-btn-secondary"
                            style={{ padding: '3px 8px', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}
                            onClick={() => {
                              setGuestModalTarget('company');
                              setGuestSearch('');
                              setIsGuestModalOpen(true);
                            }}
                            title="Buka Database Tamu / Klien Perusahaan"
                          >
                            <Building size={12} />
                            <span>Lookup Company</span>
                          </button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                          <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                            <label className="erp-label">Company Name *</label>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <input
                                type="text"
                                className="erp-input"
                                placeholder="PT. Bank Mandiri / Instansi..."
                                value={companyName}
                                onChange={e => setCompanyName(e.target.value)}
                                disabled={guestType !== 'company'}
                              />
                              <button
                                type="button"
                                className="erp-btn erp-btn-secondary"
                                onClick={() => {
                                  setGuestModalTarget('company');
                                  setGuestSearch(companyName);
                                  setIsGuestModalOpen(true);
                                }}
                                title="Cari Perusahaan"
                              >
                                <Search size={14} />
                              </button>
                            </div>
                          </div>

                          <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                            <label className="erp-label">Address</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="Alamat kantor perusahaan..."
                              value={companyAddress}
                              onChange={e => setCompanyAddress(e.target.value)}
                              disabled={guestType !== 'company'}
                            />
                          </div>

                          <div className="erp-field">
                            <label className="erp-label">City</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="Kota kantor..."
                              value={companyCity}
                              onChange={e => setCompanyCity(e.target.value)}
                              disabled={guestType !== 'company'}
                            />
                          </div>

                          <div className="erp-field">
                            <label className="erp-label">State / Provinsi</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="Provinsi..."
                              value={companyState}
                              onChange={e => setCompanyState(e.target.value)}
                              disabled={guestType !== 'company'}
                            />
                          </div>

                          <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                            <label className="erp-label">Country</label>
                            <select
                              className="erp-select"
                              value={companyCountry}
                              onChange={e => setCompanyCountry(e.target.value)}
                              disabled={guestType !== 'company'}
                            >
                              <option value="Indonesia">Indonesia</option>
                              <option value="India">India</option>
                              <option value="Singapore">Singapore</option>
                              <option value="Malaysia">Malaysia</option>
                              <option value="Australia">Australia</option>
                              <option value="United States">United States</option>
                              <option value="Lainnya">Lainnya</option>
                            </select>
                          </div>

                          <div className="erp-field">
                            <label className="erp-label">Phone</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="Telp kantor..."
                              value={companyPhone}
                              onChange={e => setCompanyPhone(e.target.value)}
                              disabled={guestType !== 'company'}
                            />
                          </div>

                          <div className="erp-field">
                            <label className="erp-label">Fax</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="No. Fax..."
                              value={companyFax}
                              onChange={e => setCompanyFax(e.target.value)}
                              disabled={guestType !== 'company'}
                            />
                          </div>

                          <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                            <label className="erp-label">Contact Person (PIC)</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="Nama PIC penanggung jawab..."
                              value={contactPerson}
                              onChange={e => setContactPerson(e.target.value)}
                              disabled={guestType !== 'company'}
                            />
                          </div>

                          <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                            <label className="erp-label">Email</label>
                            <input
                              type="email"
                              className="erp-input"
                              placeholder="pic@company.com"
                              value={companyEmail}
                              onChange={e => setCompanyEmail(e.target.value)}
                              disabled={guestType !== 'company'}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* BOTTOM ROW: 3 BOXES (PRO FORMA INFO, EVENT DATE, ACCOMMODATION SERVICE REQUESTED) */}
                  <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr 1.2fr', gap: 16 }}>

                    {/* BOX 1: PRO FORMA INFO */}
                    <div className="erp-card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                      <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 12, color: 'var(--text-main)' }}>
                        Pro Forma Info
                      </h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="erp-field">
                          <label className="erp-label">Pro Forma Date</label>
                          <input
                            type="date"
                            className="erp-input"
                            value={proFormaDate}
                            onChange={e => setProFormaDate(e.target.value)}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Pro Forma Code</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="PRO-202610-001"
                            value={proFormaCode}
                            onChange={e => setProFormaCode(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* BOX 2: EVENT DATE */}
                    <div className="erp-card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                      <h4 style={{ fontSize: 13, fontWeight: 800, marginBottom: 12, color: 'var(--text-main)' }}>
                        Event Date
                      </h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.6fr', gap: 8 }}>
                          <div className="erp-field">
                            <label className="erp-label">Banquet (Venue)</label>
                            <select
                              className="erp-select"
                              value={venueId}
                              onChange={e => setVenueId(e.target.value)}
                            >
                              <option value="">Pilih Venue Hall</option>
                              {venues.map(v => (
                                <option key={v.id} value={v.id}>
                                  {v.venue_name} ({v.floor_level})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="erp-field">
                            <label className="erp-label">Days</label>
                            <input
                              type="number"
                              min={1}
                              max={30}
                              className="erp-input"
                              value={eventDays}
                              onChange={e => setEventDays(Number(e.target.value) || 1)}
                            />
                          </div>
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Arrival (Date &amp; Time)</label>
                          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 6 }}>
                            <input
                              type="date"
                              className="erp-input"
                              value={arrivalDate}
                              onChange={e => setArrivalDate(e.target.value)}
                            />
                            <input
                              type="time"
                              className="erp-input"
                              value={arrivalTime}
                              onChange={e => setArrivalTime(e.target.value)}
                            />
                          </div>
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Departure (Date &amp; Time)</label>
                          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 6 }}>
                            <input
                              type="date"
                              className="erp-input"
                              value={departureDate}
                              onChange={e => setDepartureDate(e.target.value)}
                            />
                            <input
                              type="time"
                              className="erp-input"
                              value={departureTime}
                              onChange={e => setDepartureTime(e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* BOX 3: ACCOMMODATION SERVICE REQUESTED (ROOM MANAGEMENT INTEGRATION) */}
                    <div className="erp-card" style={{ padding: 14, border: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <h4 style={{ fontSize: 13, fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
                          Accommodation Service Requested
                        </h4>
                        <span className="chip chip-primary" style={{ fontSize: 10 }}>
                          Room Management
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <div className="erp-field">
                            <label className="erp-label">Arrival</label>
                            <input
                              type="date"
                              className="erp-input"
                              value={roomArrival}
                              onChange={e => setRoomArrival(e.target.value)}
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label">Departure</label>
                            <input
                              type="date"
                              className="erp-input"
                              value={roomDeparture}
                              onChange={e => setRoomDeparture(e.target.value)}
                            />
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div className="erp-field" style={{ width: 100 }}>
                            <label className="erp-label">Nights</label>
                            <input
                              type="number"
                              className="erp-input"
                              value={roomNights}
                              readOnly
                            />
                          </div>
                          <button
                            type="button"
                            className="erp-btn erp-btn-secondary"
                            style={{ fontSize: 11, padding: '5px 10px', marginTop: 14 }}
                            onClick={handleAddRoomBlock}
                          >
                            <Plus size={12} />
                            <span>Tambah Kamar Block</span>
                          </button>
                        </div>

                        {/* Room Block list */}
                        {roomBlocks.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                            {roomBlocks.map((rb, idx) => (
                              <div
                                key={idx}
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: '1.2fr 0.6fr 0.9fr 24px',
                                  gap: 6,
                                  alignItems: 'center',
                                  background: 'var(--surface-hover)',
                                  padding: '6px 8px',
                                  borderRadius: 6,
                                  border: '1px solid var(--border)',
                                  fontSize: 11,
                                }}
                              >
                                <select
                                  className="erp-select"
                                  style={{ padding: '2px 4px', fontSize: 11 }}
                                  value={rb.room_type_id}
                                  onChange={e => handleRoomBlockChange(idx, 'room_type_id', e.target.value)}
                                >
                                  {roomTypes.map(rt => (
                                    <option key={rt.id} value={rt.id}>
                                      {rt.name}
                                    </option>
                                  ))}
                                </select>
                                <input
                                  type="number"
                                  min={1}
                                  className="erp-input"
                                  style={{ padding: '2px 4px', fontSize: 11, textAlign: 'center' }}
                                  value={rb.room_count}
                                  onChange={e => handleRoomBlockChange(idx, 'room_count', Number(e.target.value))}
                                  title="Jumlah Kamar"
                                />
                                <div style={{ fontWeight: 700, color: 'var(--success, #10b981)', textAlign: 'right' }}>
                                  Rp {rb.subtotal.toLocaleString('id-ID')}
                                </div>
                                <button
                                  type="button"
                                  className="erp-btn-icon erp-btn-icon-danger"
                                  style={{ width: 22, height: 22 }}
                                  onClick={() => handleRemoveRoomBlock(idx)}
                                >
                                  <Trash2 size={11} />
                                </button>
                              </div>
                            ))}
                            <div style={{ textAlign: 'right', fontSize: 11, fontWeight: 700, color: 'var(--success, #10b981)', marginTop: 4 }}>
                              Subtotal Kamar: Rp {roomBlocksTotal.toLocaleString('id-ID')}
                            </div>
                          </div>
                        ) : (
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', fontStyle: 'italic', textAlign: 'center', padding: '10px 0' }}>
                            Belum ada alokasi kamar. Klik "+ Tambah Kamar Block" jika acara memerlukan akomodasi peserta.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ══════════════════════════════════════════════════════════════
                  TAB 2: REQUIREMENTS (IDENTICAL TO SCREENSHOT 2)
              ══════════════════════════════════════════════════════════════ */}
              {activeTab === 'requirements' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div className="erp-card" style={{ padding: 16, border: '1px solid var(--border)' }}>
                    <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 14, color: 'var(--text-main)' }}>
                      Requirements Form
                    </h3>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 120px', gap: 16 }}>
                      {/* COL 1: Requirement Select & Date Checklist */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="erp-field">
                          <label className="erp-label">Requirement</label>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <select
                              className="erp-select"
                              value={reqEquipmentId}
                              onChange={e => handleEquipmentSelect(e.target.value)}
                            >
                              <option value="">Select Requirements</option>
                              {equipments.map(eq => (
                                <option key={eq.id} value={eq.id}>
                                  {eq.name} ({eq.code || 'EQ'})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="erp-btn erp-btn-secondary"
                              title="Tambah Peralatan Baru"
                              onClick={() => {
                                const newName = prompt('Nama requirement / peralatan baru:');
                                if (newName) {
                                  setReqEquipmentId(newName);
                                  setReqRate(350000);
                                  setReqTax(35000);
                                  setReqDescription(newName);
                                }
                              }}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Date Checklist Table */}
                        <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
                          <div style={{ background: 'var(--surface-hover)', padding: '6px 10px', fontSize: 11, fontWeight: 700, borderBottom: '1px solid var(--border)', color: 'var(--text-main)' }}>
                            Event Dates Checklist
                          </div>
                          <div style={{ maxHeight: 120, overflowY: 'auto', padding: '6px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {eventDateList.map(dStr => (
                              <label key={dStr} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                                <input
                                  type="checkbox"
                                  checked={!!reqSelectedDates[dStr]}
                                  onChange={e => setReqSelectedDates({ ...reqSelectedDates, [dStr]: e.target.checked })}
                                />
                                <span>{dStr}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* COL 2: Tax Exempt & Pax Spinners */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 8, background: 'var(--surface-hover)' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 6, color: 'var(--text-sub)' }}>Tax Exempt</div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={reqExemptLuxury}
                                onChange={e => setReqExemptLuxury(e.target.checked)}
                              />
                              <span>LuxuryTax</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={reqExemptService}
                                onChange={e => setReqExemptService(e.target.checked)}
                              />
                              <span>Service</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={reqExemptTravelSC}
                                onChange={e => setReqExemptTravelSC(e.target.checked)}
                              />
                              <span>Travels SC</span>
                            </label>
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <div className="erp-field">
                            <label className="erp-label">Adult</label>
                            <input
                              type="number"
                              min={0}
                              className="erp-input"
                              value={reqAdultPax}
                              onChange={e => setReqAdultPax(Number(e.target.value) || 0)}
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label">Child</label>
                            <input
                              type="number"
                              min={0}
                              className="erp-input"
                              value={reqChildPax}
                              onChange={e => setReqChildPax(Number(e.target.value) || 0)}
                            />
                          </div>
                        </div>
                      </div>

                      {/* COL 3: Rate, Tax, Net Rate, Total, Description */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                          <div className="erp-field">
                            <label className="erp-label">Rate</label>
                            <input
                              type="number"
                              className="erp-input"
                              value={reqRate}
                              onChange={e => {
                                const r = Number(e.target.value) || 0;
                                setReqRate(r);
                                setReqTax(reqExemptService ? 0 : Math.round(r * 0.10));
                              }}
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label">Tax</label>
                            <input
                              type="number"
                              className="erp-input"
                              value={reqTax}
                              onChange={e => setReqTax(Number(e.target.value) || 0)}
                            />
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>
                          <span>Net Rate:</span>
                          <span>Rp {(reqRate * Math.max(1, Object.keys(reqSelectedDates).filter(d => reqSelectedDates[d]).length)).toLocaleString('id-ID')}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, color: 'var(--brand)' }}>
                          <span>Total:</span>
                          <span>Rp {((reqRate * Math.max(1, Object.keys(reqSelectedDates).filter(d => reqSelectedDates[d]).length)) + reqTax).toLocaleString('id-ID')}</span>
                        </div>

                        <div className="erp-field" style={{ marginTop: 4 }}>
                          <label className="erp-label">Description</label>
                          <textarea
                            className="erp-input"
                            rows={2}
                            placeholder="Catatan requirement..."
                            value={reqDescription}
                            onChange={e => setReqDescription(e.target.value)}
                          />
                        </div>
                      </div>

                      {/* COL 4: Action Buttons (Add, Update, Void) */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
                        <button
                          type="button"
                          className="erp-btn erp-btn-primary"
                          style={{ width: '100%', justifyContent: 'center' }}
                          onClick={handleAddRequirement}
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          className="erp-btn erp-btn-secondary"
                          style={{ width: '100%', justifyContent: 'center' }}
                          onClick={handleAddRequirement}
                          disabled={editingReqIndex === null}
                        >
                          Update
                        </button>
                        <button
                          type="button"
                          className="erp-btn"
                          style={{ width: '100%', justifyContent: 'center' }}
                          onClick={handleVoidRequirement}
                        >
                          Void
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* REQUIREMENTS TABLE */}
                  <div className="erp-card">
                    <div className="erp-table-responsive">
                      <table className="erp-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Requirements</th>
                            <th style={{ textAlign: 'center' }}>Days</th>
                            <th style={{ textAlign: 'center' }}>Pax</th>
                            <th style={{ textAlign: 'right' }}>Rate</th>
                            <th style={{ textAlign: 'right' }}>Total Tax</th>
                            <th style={{ textAlign: 'right' }}>Total</th>
                            <th style={{ textAlign: 'center', width: 80 }}>Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {requirementItems.length === 0 ? (
                            <tr>
                              <td colSpan={8} style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-sub)' }}>
                                Belum ada item requirement yang ditambahkan. Gunakan form di atas lalu klik "Add".
                              </td>
                            </tr>
                          ) : (
                            requirementItems.map((r, i) => (
                              <tr key={i}>
                                <td>{r.date}</td>
                                <td>
                                  <div style={{ fontWeight: 700 }}>{r.requirement_name}</div>
                                  {r.description && (
                                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{r.description}</div>
                                  )}
                                </td>
                                <td style={{ textAlign: 'center' }}>{r.days}</td>
                                <td style={{ textAlign: 'center' }}>{r.adult_pax + r.child_pax}</td>
                                <td style={{ textAlign: 'right' }}>Rp {r.rate.toLocaleString('id-ID')}</td>
                                <td style={{ textAlign: 'right' }}>Rp {r.tax.toLocaleString('id-ID')}</td>
                                <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>
                                  Rp {r.total.toLocaleString('id-ID')}
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <div style={{ display: 'inline-flex', gap: 4 }}>
                                    <button
                                      type="button"
                                      className="erp-btn-icon"
                                      onClick={() => handleEditRequirement(i)}
                                      title="Edit"
                                    >
                                      <Edit size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      className="erp-btn-icon erp-btn-icon-danger"
                                      onClick={() => handleDeleteRequirement(i)}
                                      title="Hapus"
                                    >
                                      <Trash2 size={12} />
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
              )}

              {/* ══════════════════════════════════════════════════════════════
                  TAB 3: PACKAGE INCLUSIONS (IDENTICAL TO SCREENSHOT 3)
              ══════════════════════════════════════════════════════════════ */}
              {activeTab === 'packages' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div className="erp-card" style={{ padding: 16, border: '1px solid var(--border)' }}>
                    <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 14, color: 'var(--text-main)' }}>
                      Package Inclusions Form
                    </h3>

                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 120px', gap: 16 }}>
                      {/* Left side: Package select, Rate, Tax, Total, Tax Exempt */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="erp-field">
                          <label className="erp-label">Package</label>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <select
                              className="erp-select"
                              value={pkgSelectedId}
                              onChange={e => handlePackageSelect(e.target.value)}
                            >
                              <option value="">Select Package</option>
                              {packages.map(p => (
                                <option key={p.id} value={p.id}>
                                  {p.package_name} (Rp {Number(p.rate_per_person).toLocaleString('id-ID')}/pax)
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="erp-btn erp-btn-secondary"
                              onClick={() => {
                                const customName = prompt('Nama custom paket baru:');
                                if (customName) {
                                  setPkgSelectedId(customName);
                                  setPkgRate(150000);
                                  setPkgTax(15000);
                                  setPkgDescription(customName);
                                }
                              }}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                          <div className="erp-field">
                            <label className="erp-label">Rate</label>
                            <input
                              type="number"
                              className="erp-input"
                              value={pkgRate}
                              onChange={e => {
                                const r = Number(e.target.value) || 0;
                                setPkgRate(r);
                                setPkgTax(pkgExemptService ? 0 : Math.round(r * 0.10));
                              }}
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label">Tax</label>
                            <input
                              type="number"
                              className="erp-input"
                              value={pkgTax}
                              onChange={e => setPkgTax(Number(e.target.value) || 0)}
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label">Total</label>
                            <input
                              type="text"
                              className="erp-input"
                              value={`Rp ${(pkgRate + pkgTax).toLocaleString('id-ID')}`}
                              readOnly
                            />
                          </div>
                        </div>

                        <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 8, background: 'var(--surface-hover)' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 4, color: 'var(--text-sub)' }}>Tax Exempt</div>
                          <div style={{ display: 'flex', gap: 16 }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={pkgExemptLuxury}
                                onChange={e => setPkgExemptLuxury(e.target.checked)}
                              />
                              <span>LuxuryTax</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={pkgExemptService}
                                onChange={e => setPkgExemptService(e.target.checked)}
                              />
                              <span>Service</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={pkgExemptTravelSC}
                                onChange={e => setPkgExemptTravelSC(e.target.checked)}
                              />
                              <span>Travels SC</span>
                            </label>
                          </div>
                        </div>
                      </div>

                      {/* Middle: Description */}
                      <div className="erp-field">
                        <label className="erp-label">Description</label>
                        <textarea
                          className="erp-input"
                          style={{ height: 'calc(100% - 24px)', minHeight: 110 }}
                          placeholder="Rincian item paket (makanan, minuman, fasilitas ballroom)..."
                          value={pkgDescription}
                          onChange={e => setPkgDescription(e.target.value)}
                        />
                      </div>

                      {/* Right: Actions */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
                        <button
                          type="button"
                          className="erp-btn erp-btn-primary"
                          style={{ width: '100%', justifyContent: 'center' }}
                          onClick={handleAddPackageInclusion}
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          className="erp-btn erp-btn-secondary"
                          style={{ width: '100%', justifyContent: 'center' }}
                          onClick={handleAddPackageInclusion}
                          disabled={editingPkgIndex === null}
                        >
                          Update
                        </button>
                        <button
                          type="button"
                          className="erp-btn"
                          style={{ width: '100%', justifyContent: 'center' }}
                          onClick={handleVoidPackageInclusion}
                        >
                          Void
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* PACKAGE TABLE */}
                  <div className="erp-card">
                    <div className="erp-table-responsive">
                      <table className="erp-table">
                        <thead>
                          <tr>
                            <th>Package</th>
                            <th style={{ textAlign: 'right' }}>Rate</th>
                            <th style={{ textAlign: 'right' }}>Total Tax</th>
                            <th style={{ textAlign: 'right' }}>Total</th>
                            <th style={{ textAlign: 'center', width: 80 }}>Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {packageInclusionItems.length === 0 ? (
                            <tr>
                              <td colSpan={5} style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-sub)' }}>
                                Belum ada paket inclusion yang dimasukkan. Pilih paket di atas lalu klik "Add".
                              </td>
                            </tr>
                          ) : (
                            packageInclusionItems.map((p, i) => (
                              <tr key={i}>
                                <td>
                                  <div style={{ fontWeight: 700 }}>{p.package_name}</div>
                                  {p.description && (
                                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{p.description}</div>
                                  )}
                                </td>
                                <td style={{ textAlign: 'right' }}>Rp {p.rate.toLocaleString('id-ID')}</td>
                                <td style={{ textAlign: 'right' }}>Rp {p.tax.toLocaleString('id-ID')}</td>
                                <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>
                                  Rp {p.total.toLocaleString('id-ID')}
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <div style={{ display: 'inline-flex', gap: 4 }}>
                                    <button
                                      type="button"
                                      className="erp-btn-icon"
                                      onClick={() => handleEditPackageInclusion(i)}
                                      title="Edit"
                                    >
                                      <Edit size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      className="erp-btn-icon erp-btn-icon-danger"
                                      onClick={() => handleDeletePackageInclusion(i)}
                                      title="Hapus"
                                    >
                                      <Trash2 size={12} />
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
              )}

              {/* ══════════════════════════════════════════════════════════════
                  TAB 4: TERMS AND CONDITIONS (IDENTICAL TO SCREENSHOT 4)
              ══════════════════════════════════════════════════════════════ */}
              {activeTab === 'terms' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {/* CARD 1: TERMS AND CONDITIONS */}
                  <div className="erp-card" style={{ padding: 16, border: '1px solid var(--border)' }}>
                    <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 10, color: 'var(--text-main)' }}>
                      Terms and Conditions
                    </h3>
                    <textarea
                      className="erp-input"
                      rows={8}
                      style={{ width: '100%', fontFamily: 'inherit', lineHeight: 1.5 }}
                      value={termsAndConditions}
                      onChange={e => setTermsAndConditions(e.target.value)}
                    />
                  </div>

                  {/* CARD 2: NOTES */}
                  <div className="erp-card" style={{ padding: 16, border: '1px solid var(--border)' }}>
                    <h3 style={{ fontSize: 14, fontWeight: 800, marginBottom: 10, color: 'var(--text-main)' }}>
                      Notes
                    </h3>
                    <textarea
                      className="erp-input"
                      rows={6}
                      placeholder="Catatan khusus dari Sales Banquet / Manajemen untuk penawaran ini..."
                      style={{ width: '100%', fontFamily: 'inherit', lineHeight: 1.5 }}
                      value={internalNotes}
                      onChange={e => setInternalNotes(e.target.value)}
                    />
                  </div>
                </div>
              )}

            </div>

            {/* DRAWER BOTTOM SUMMARY & ACTION FOOTER */}
            <div
              style={{
                borderTop: '1px solid var(--border)',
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 12 }}>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>Akomodasi Kamar: </span>
                  <strong>Rp {roomBlocksTotal.toLocaleString('id-ID')}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>Requirements: </span>
                  <strong>Rp {requirementsTotal.toLocaleString('id-ID')}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>Packages: </span>
                  <strong>Rp {packageInclusionsTotal.toLocaleString('id-ID')}</strong>
                </div>
                <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: 12 }}>
                  <span style={{ color: 'var(--text-sub)' }}>Service (10%): </span>
                  <strong>Rp {liveService.toLocaleString('id-ID')}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>PB1 Tax: </span>
                  <strong>Rp {liveTax.toLocaleString('id-ID')}</strong>
                </div>
                <div style={{ fontSize: 14, fontWeight: 900, color: 'var(--brand)' }}>
                  <span>TOTAL ESTIMASI: </span>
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
                {drawerMode === 'create' ? (
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={handleSaveProforma}
                  >
                    <Check size={14} />
                    <span>Terbitkan Pro Forma Proposal</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    onClick={handleSaveProforma}
                  >
                    <Check size={14} />
                    <span>Simpan Perubahan</span>
                  </button>
                )}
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
                <div style={{ padding: 8, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb' }}>
                  <Users size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
                    Lookup Guest Database ({guestModalTarget === 'guest' ? 'Data Tamu Individu' : 'Data Perusahaan / Korporasi'})
                  </h3>
                  <p style={{ fontSize: 11, color: 'var(--text-sub)', margin: 0 }}>
                    Pilih profil yang tersimpan di master tamu hotel untuk mengisi form secara otomatis
                  </p>
                </div>
              </div>
              <button className="erp-btn-icon" onClick={() => setIsGuestModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ padding: 16 }}>
              <div style={{ position: 'relative', marginBottom: 16 }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-sub)' }} />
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
                      <th>Nama Tamu / Klien</th>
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
                              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{g.email || '-'}</div>
                            </td>
                            <td style={{ fontSize: 11, color: 'var(--text-sub)' }}>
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
                    {guests.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-sub)' }}>
                          Memuat data tamu atau database tamu kosong.
                        </td>
                      </tr>
                    )}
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

    </div>
  );
}

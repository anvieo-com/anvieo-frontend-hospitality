'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Receipt, DollarSign, Plus, Search, Filter, Printer, Trash2, Edit2,
  AlertCircle, CheckCircle2, X, RefreshCw, FileText, ArrowRightLeft,
  CreditCard, User, Building2, ChevronRight, ChevronDown, Lock, ShieldAlert,
  Sparkles, Tag, Calendar, Phone, Activity, Clock, LogOut, Check,
  ExternalLink, BedDouble, AlertTriangle, UserCheck, RotateCcw, Handshake
} from 'lucide-react';
import { api } from '@/lib/api';
import Select2, { Select2Option } from '@/components/Select2';
import LoadingOverlay from '@/components/LoadingOverlay';
import WalkInCheckInWizard from '@/components/hotel/WalkInCheckInWizard';

// ── Types & Interfaces ──────────────────────────────────────────────
interface PayoutVoucherItem {
  id: string;
  voucher_no: string;
  voucher_type: 'property_payout' | 'guest_paid_out';
  voucher_date: string;
  paid_by: string;
  amount: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  exchange_rate: number;
  payable_type: string;
  payment_type: string;
  room_number?: string | null;
  folio_id?: string | null;
  guest_name?: string | null;
  city_ledger_account_id?: string | null;
  city_ledger_account_name?: string | null;
  remark?: string | null;
  status: 'ACTIVE' | 'VOID';
  void_reason?: string | null;
  void_by?: string | null;
  void_at?: string | null;
  created_by_name?: string | null;
  created_at?: string;
}

interface MiscSaleItem {
  id: string;
  receipt_no: string;
  sale_date: string;
  account_name: string;
  phone?: string | null;
  receivable_type: string;
  amount: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  exchange_rate: number;
  payment_type: string;
  reference_no?: string | null;
  city_ledger_account_id?: string | null;
  city_ledger_account_name?: string | null;
  remark?: string | null;
  status: 'PAID' | 'VOID';
  void_reason?: string | null;
  void_by?: string | null;
  void_at?: string | null;
  cashier_name?: string | null;
  created_at?: string;
}

interface PayoutTypeItem {
  id: string;
  code: string;
  name: string;
  category: string;
  default_amount: number;
  description?: string | null;
  is_active: boolean;
}

interface InHouseFolioItem {
  id: string;
  room_number: string;
  guest_name: string;
  folio_no: string;
  balance: number;
}

interface SettledFolioItem {
  id: string;
  room_number: string;
  guest_name: string;
  folio_no: string;
  closed_at?: string | null;
  total_charges: number;
  balance: number;
  status: string;
}

interface BusinessSourceItem {
  id: string;
  code: string;
  name: string;
  market_place?: string | null;
  commission_plan?: string | null;
  commission_value?: number | null;
  contact_person?: string | null;
  phone?: string | null;
  is_active?: boolean;
}

interface CityLedgerItem {
  id: string;
  account_code: string;
  account_name: string;
  credit_limit: number;
  current_balance: number;
  contact_person?: string | null;
  phone?: string | null;
  is_active?: boolean;
}

interface RoomOption {
  id: string;
  room_number: string;
  room_type_name?: string;
  base_rate?: number;
}

export default function HotelExpensesPage() {
  // ── States ──────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<
    'property_payout' | 'guest_paid_out' | 'misc_sales' | 'undo_transaction' | 'business_source' | 'city_ledger' | 'types'
  >('property_payout');
  const [loading, setLoading] = useState<boolean>(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Grouped dropdown states
  const [activeDropdown, setActiveDropdown] = useState<'expense' | 'manage_tx' | 'account' | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Data lists
  const [vouchers, setVouchers] = useState<PayoutVoucherItem[]>([]);
  const [miscSales, setMiscSales] = useState<MiscSaleItem[]>([]);
  const [payoutTypes, setPayoutTypes] = useState<PayoutTypeItem[]>([]);
  const [inHouseFolios, setInHouseFolios] = useState<InHouseFolioItem[]>([]);
  const [settledFolios, setSettledFolios] = useState<SettledFolioItem[]>([]);
  const [businessSources, setBusinessSources] = useState<BusinessSourceItem[]>([]);
  const [cityLedgerList, setCityLedgerList] = useState<CityLedgerItem[]>([]);
  const [rooms, setRooms] = useState<RoomOption[]>([]);

  // Filter states
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [businessDate, setBusinessDate] = useState<string>('');

  // Modals
  const [modalMode, setModalMode] = useState<
    | 'create_property'
    | 'create_guest'
    | 'create_misc'
    | 'insert_transaction'
    | 'undo_checkout'
    | 'create_business_source'
    | 'create_city_ledger'
    | 'create_type'
    | 'void_voucher'
    | 'void_misc'
    | null
  >(null);

  const [selectedVoucherForVoid, setSelectedVoucherForVoid] = useState<PayoutVoucherItem | null>(null);
  const [selectedMiscForVoid, setSelectedMiscForVoid] = useState<MiscSaleItem | null>(null);
  const [selectedFolioForUndo, setSelectedFolioForUndo] = useState<SettledFolioItem | null>(null);
  const [voidReason, setVoidReason] = useState<string>('');

  // Form states
  const [formProperty, setFormProperty] = useState({
    paid_by: 'Kasir FrontDesk',
    payable_type: 'Beban Operasional Properti (Operational Supplies)',
    amount: 50000,
    tax_amount: 0,
    payment_type: 'CASH',
    remark: '',
    city_ledger_account_id: '',
    city_ledger_account_name: '',
  });

  const [formGuest, setFormGuest] = useState({
    folio_id: '',
    room_number: '',
    guest_name: '',
    paid_by: 'Kasir FrontDesk',
    payable_type: 'Transportasi / Taksi Tamu (Guest Taxi & Transport)',
    amount: 75000,
    tax_amount: 0,
    payment_type: 'CASH',
    remark: 'Talangan ongkos taksi tamu',
  });

  const [formMisc, setFormMisc] = useState({
    account_name: '',
    phone: '',
    receivable_type: 'Swimming Pool (Tiket Kolam Renang Pengunjung)',
    amount: 35000,
    tax_amount: 0,
    payment_type: 'CASH',
    reference_no: '',
    remark: 'Tiket masuk kolam renang tamu luar',
  });

  const [formInsertTx, setFormInsertTx] = useState({
    check_in_date: '',
    check_out_date: '',
    nights: 1,
    room_number: '',
    guest_name: '',
    guest_phone: '',
    nightly_rate: 350000,
    payment_type: 'CASH',
    deposit_amount: 350000,
    market_place: 'Direct Walk-In',
  });

  const [formBusinessSource, setFormBusinessSource] = useState({
    code: '',
    name: '',
    market_place: 'Travel Agent',
    commission_plan: 'Fixed Amount Per Night',
    commission_value: 50000,
    contact_person: '',
    phone: '',
  });

  const [formCityLedger, setFormCityLedger] = useState({
    account_code: '',
    account_name: '',
    credit_limit: 50000000,
    contact_person: '',
    phone: '',
  });

  const [formType, setFormType] = useState({
    code: '',
    name: '',
    category: 'property',
    default_amount: 50000,
    description: '',
  });

  // ── Close Dropdowns on Click Outside ───────────────────────────────
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ── Toast Helper ───────────────────────────────────────────────────
  const showToast = (msg: string, ok: boolean = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Fetch Initial Data ─────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Fetch Business Date
      const bRes: any = await api.get('/hotel/business-date');
      const bDate = bRes?.current_business_date || new Date().toISOString().slice(0, 10);
      setBusinessDate(bDate);
      if (!startDate) setStartDate(bDate);
      if (!endDate) setEndDate(bDate);

      // Default backdate for Insert Transaction: yesterday
      const yest = new Date(bDate + 'T00:00:00');
      yest.setDate(yest.getDate() - 1);
      const yestStr = yest.toISOString().slice(0, 10);
      setFormInsertTx((prev) => ({
        ...prev,
        check_in_date: prev.check_in_date || yestStr,
        check_out_date: prev.check_out_date || bDate,
      }));

      // 2. Fetch Payout Vouchers
      const vRes: any = await api.get('/hotel/payout-vouchers');
      setVouchers(Array.isArray(vRes) ? vRes : []);

      // 3. Fetch Misc Sales
      const msRes: any = await api.get('/hotel/misc-sales');
      setMiscSales(Array.isArray(msRes) ? msRes : []);

      // 4. Fetch Payout Types
      const ptRes: any = await api.get('/hotel/payout-types');
      setPayoutTypes(Array.isArray(ptRes) ? ptRes : []);

      // 5. Fetch In-House Open Folios
      const fRes: any = await api.get('/hotel/folios?status=OPEN');
      if (Array.isArray(fRes)) {
        setInHouseFolios(fRes.map((f: any) => ({
          id: f.id,
          room_number: f.room_number || '-',
          guest_name: f.guest_name || 'Tamu In-House',
          folio_no: f.folio_no || f.id.slice(0, 8),
          balance: Number(f.balance || 0),
        })));
      }

      // 6. Fetch Settled Folios (for Undo Transaction)
      try {
        const sRes: any = await api.get('/hotel/folios?status=settled');
        if (Array.isArray(sRes)) {
          setSettledFolios(sRes.map((f: any) => ({
            id: f.id,
            room_number: f.room_number || '-',
            guest_name: f.guest_name || 'Tamu Selesai',
            folio_no: f.folio_no || f.id.slice(0, 8),
            closed_at: f.closed_at || f.updated_at,
            total_charges: Number(f.total_charges || 0),
            balance: Number(f.balance || 0),
            status: f.status || 'settled',
          })));
        }
      } catch (err) {}

      // 7. Fetch Business Sources
      try {
        const bsRes: any = await api.get('/hotel-config/business-sources');
        setBusinessSources(Array.isArray(bsRes) ? bsRes : []);
      } catch (err) {}

      // 8. Fetch City Ledger Accounts
      try {
        const clRes: any = await api.get('/hotel-config/city-ledger/accounts');
        setCityLedgerList(Array.isArray(clRes) ? clRes : []);
      } catch (err) {}

      // 9. Fetch Available Rooms
      try {
        const rRes: any = await api.get('/hotel/rooms');
        if (Array.isArray(rRes)) {
          setRooms(rRes.map((r: any) => ({
            id: r.id,
            room_number: r.room_number,
            room_type_name: r.room_type_name || 'Standar',
            base_rate: Number(r.base_rate || 350000),
          })));
        }
      } catch (err) {}
    } catch (e: any) {
      showToast(e?.message || 'Gagal memuat data Expense & Back Office', false);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Filtered Data Computations ─────────────────────────────────────
  const filteredVouchers = useMemo(() => {
    return vouchers.filter((v) => {
      if (activeTab === 'property_payout' && v.voucher_type !== 'property_payout') return false;
      if (activeTab === 'guest_paid_out' && v.voucher_type !== 'guest_paid_out') return false;
      if (statusFilter !== 'ALL' && v.status !== statusFilter) return false;
      if (startDate && v.voucher_date < startDate) return false;
      if (endDate && v.voucher_date > endDate) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchNo = v.voucher_no.toLowerCase().includes(q);
        const matchPaidBy = v.paid_by.toLowerCase().includes(q);
        const matchType = v.payable_type.toLowerCase().includes(q);
        const matchGuest = (v.guest_name || '').toLowerCase().includes(q);
        const matchRoom = (v.room_number || '').toLowerCase().includes(q);
        const matchRemark = (v.remark || '').toLowerCase().includes(q);
        if (!matchNo && !matchPaidBy && !matchType && !matchGuest && !matchRoom && !matchRemark) return false;
      }
      return true;
    });
  }, [vouchers, activeTab, statusFilter, startDate, endDate, search]);

  const filteredMiscSales = useMemo(() => {
    return miscSales.filter((ms) => {
      if (statusFilter !== 'ALL' && ms.status !== statusFilter) return false;
      if (startDate && ms.sale_date < startDate) return false;
      if (endDate && ms.sale_date > endDate) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchNo = ms.receipt_no.toLowerCase().includes(q);
        const matchName = ms.account_name.toLowerCase().includes(q);
        const matchType = ms.receivable_type.toLowerCase().includes(q);
        const matchRemark = (ms.remark || '').toLowerCase().includes(q);
        if (!matchNo && !matchName && !matchType && !matchRemark) return false;
      }
      return true;
    });
  }, [miscSales, statusFilter, startDate, endDate, search]);

  const filteredSettledFolios = useMemo(() => {
    return settledFolios.filter((sf) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchNo = sf.folio_no.toLowerCase().includes(q);
        const matchGuest = sf.guest_name.toLowerCase().includes(q);
        const matchRoom = sf.room_number.toLowerCase().includes(q);
        if (!matchNo && !matchGuest && !matchRoom) return false;
      }
      return true;
    });
  }, [settledFolios, search]);

  const filteredBusinessSources = useMemo(() => {
    return businessSources.filter((bs) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchCode = bs.code.toLowerCase().includes(q);
        const matchName = bs.name.toLowerCase().includes(q);
        const matchMarket = (bs.market_place || '').toLowerCase().includes(q);
        if (!matchCode && !matchName && !matchMarket) return false;
      }
      return true;
    });
  }, [businessSources, search]);

  const filteredCityLedgers = useMemo(() => {
    return cityLedgerList.filter((cl) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchCode = cl.account_code.toLowerCase().includes(q);
        const matchName = cl.account_name.toLowerCase().includes(q);
        if (!matchCode && !matchName) return false;
      }
      return true;
    });
  }, [cityLedgerList, search]);

  // ── Stat Totals ────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const propTotal = vouchers
      .filter((v) => v.voucher_type === 'property_payout' && v.status === 'ACTIVE')
      .reduce((acc, v) => acc + Number(v.total_amount || 0), 0);

    const guestTotal = vouchers
      .filter((v) => v.voucher_type === 'guest_paid_out' && v.status === 'ACTIVE')
      .reduce((acc, v) => acc + Number(v.total_amount || 0), 0);

    const miscTotal = miscSales
      .filter((ms) => ms.status === 'PAID')
      .reduce((acc, ms) => acc + Number(ms.total_amount || 0), 0);

    const activeCount = vouchers.filter((v) => v.status === 'ACTIVE').length;

    return { propTotal, guestTotal, miscTotal, activeCount };
  }, [vouchers, miscSales]);

  // ── Options for Select2 ───────────────────────────────────────────
  const folioSelect2Options: Select2Option[] = useMemo(() => {
    return inHouseFolios.map((f) => ({
      value: f.id,
      label: `Kamar ${f.room_number} — ${f.guest_name}`,
      subLabel: `Folio: ${f.folio_no} | Tagihan: Rp ${f.balance.toLocaleString('id-ID')}`,
      badge: 'IN-HOUSE',
      badgeClass: 'chip chip-primary',
    }));
  }, [inHouseFolios]);

  const payoutTypeSelect2Options: Select2Option[] = useMemo(() => {
    return payoutTypes.map((pt) => ({
      value: pt.name,
      label: `${pt.code} — ${pt.name}`,
      subLabel: pt.description || `Kategori: ${pt.category.toUpperCase()}`,
      badge: pt.category.toUpperCase(),
      badgeClass: pt.category === 'guest' ? 'chip chip-info' : 'chip chip-warning',
    }));
  }, [payoutTypes]);

  // ── Handlers: Submit Forms ────────────────────────────────────────
  const handleCreatePropertyPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formProperty.amount <= 0) {
      showToast('Nominal pengeluaran harus lebih besar dari Rp 0', false);
      return;
    }

    try {
      setLoading(true);
      await api.post('/hotel/payout-vouchers', {
        voucher_type: 'property_payout',
        voucher_date: businessDate,
        paid_by: formProperty.paid_by,
        amount: formProperty.amount,
        tax_amount: formProperty.tax_amount,
        payable_type: formProperty.payable_type,
        payment_type: formProperty.payment_type,
        city_ledger_account_id: formProperty.city_ledger_account_id || null,
        city_ledger_account_name: formProperty.city_ledger_account_name || null,
        remark: formProperty.remark,
      });

      showToast('Voucher Pay Out Properti berhasil dicatat dan memotong kas laci!');
      setModalMode(null);
      fetchData();
    } catch (err: any) {
      showToast(err?.message || 'Gagal menyimpan voucher payout', false);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGuestPaidOut = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formGuest.folio_id) {
      showToast('Silakan pilih kamar / folio tamu in-house tujuan transfer', false);
      return;
    }
    if (formGuest.amount <= 0) {
      showToast('Nominal talangan harus lebih besar dari Rp 0', false);
      return;
    }

    try {
      setLoading(true);
      await api.post('/hotel/payout-vouchers', {
        voucher_type: 'guest_paid_out',
        voucher_date: businessDate,
        folio_id: formGuest.folio_id,
        room_number: formGuest.room_number,
        paid_by: formGuest.paid_by,
        amount: formGuest.amount,
        tax_amount: formGuest.tax_amount,
        payable_type: formGuest.payable_type,
        payment_type: formGuest.payment_type,
        remark: formGuest.remark,
      });

      showToast('Paid Out Voucher berhasil diposting ke Folio Tamu dan kas laci kasir!');
      setModalMode(null);
      fetchData();
    } catch (err: any) {
      showToast(err?.message || 'Gagal memposting paid out tamu', false);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMiscSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formMisc.account_name.trim()) {
      showToast('Nama pengunjung / pembeli wajib diisi', false);
      return;
    }
    if (formMisc.amount <= 0) {
      showToast('Nominal penjualan harus lebih besar dari Rp 0', false);
      return;
    }

    try {
      setLoading(true);
      const res: any = await api.post('/hotel/misc-sales', {
        sale_date: businessDate,
        account_name: formMisc.account_name,
        phone: formMisc.phone,
        receivable_type: formMisc.receivable_type,
        amount: formMisc.amount,
        tax_amount: formMisc.tax_amount,
        payment_type: formMisc.payment_type,
        reference_no: formMisc.reference_no,
        remark: formMisc.remark,
      });

      showToast(`Penjualan Misc. Sales berhasil dicatat (${res.receipt_no})!`);
      setModalMode(null);
      fetchData();
    } catch (err: any) {
      showToast(err?.message || 'Gagal menyimpan transaksi Misc. Sale', false);
    } finally {
      setLoading(false);
    }
  };

  // eZee: Insert Transaction (Check in for a past day)
  const handleExecuteInsertTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formInsertTx.room_number || !formInsertTx.guest_name.trim()) {
      showToast('Nomor kamar dan nama tamu wajib diisi', false);
      return;
    }

    try {
      setLoading(true);
      await api.post('/hotel/front-desk/walk-in', {
        guest_name: formInsertTx.guest_name,
        guest_phone: formInsertTx.guest_phone,
        room_number: formInsertTx.room_number,
        check_in_date: formInsertTx.check_in_date,
        check_out_date: formInsertTx.check_out_date,
        nights: formInsertTx.nights,
        adults: 1,
        children: 0,
        nightly_rate: formInsertTx.nightly_rate,
        settlement_category: formInsertTx.payment_type,
        deposit_amount: formInsertTx.deposit_amount,
        market_place: formInsertTx.market_place,
        insert_transaction: true,
      });

      showToast(`Insert Transaction berhasil! Check-in backdate kamar ${formInsertTx.room_number} telah dibukukan.`);
      setModalMode(null);
      fetchData();
    } catch (err: any) {
      showToast(err?.message || 'Gagal mengeksekusi Insert Transaction', false);
    } finally {
      setLoading(false);
    }
  };

  // eZee: Undo Transaction (Undo Check-out)
  const handleExecuteUndoCheckout = async () => {
    if (!selectedFolioForUndo) return;
    if (!voidReason.trim()) {
      showToast('Alasan pembatalan check-out wajib diisi', false);
      return;
    }

    try {
      setLoading(true);
      await api.post(`/hotel/folios/${selectedFolioForUndo.id}/undo-checkout`, {
        reason: voidReason,
        reopen_folio: true,
        reoccupy_room: true,
      });

      showToast(`Undo Check-Out berhasil! Tamu ${selectedFolioForUndo.guest_name} kamar ${selectedFolioForUndo.room_number} kembali aktif in-house.`);
      setModalMode(null);
      setSelectedFolioForUndo(null);
      setVoidReason('');
      fetchData();
    } catch (err: any) {
      showToast(err?.message || 'Gagal membatalkan check-out', false);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBusinessSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formBusinessSource.code.trim() || !formBusinessSource.name.trim()) {
      showToast('Kode dan Nama Sumber Bisnis wajib diisi', false);
      return;
    }

    try {
      setLoading(true);
      await api.post('/hotel-config/business-sources', {
        code: formBusinessSource.code.toUpperCase(),
        name: formBusinessSource.name,
        company_name: formBusinessSource.name,
        market_place: formBusinessSource.market_place,
        commission_plan: formBusinessSource.commission_plan,
        commission_value: formBusinessSource.commission_value,
        contact_person: formBusinessSource.contact_person,
        phone: formBusinessSource.phone,
        is_active: true,
      });

      showToast('Business Source baru berhasil ditambahkan!');
      setModalMode(null);
      fetchData();
    } catch (err: any) {
      showToast(err?.message || 'Gagal menambah Business Source', false);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCityLedger = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCityLedger.account_code.trim() || !formCityLedger.account_name.trim()) {
      showToast('Kode dan Nama Rekening City Ledger wajib diisi', false);
      return;
    }

    try {
      setLoading(true);
      await api.post('/hotel-config/city-ledger/accounts', {
        account_code: formCityLedger.account_code.toUpperCase(),
        account_name: formCityLedger.account_name,
        credit_limit: formCityLedger.credit_limit,
        contact_person: formCityLedger.contact_person,
        phone: formCityLedger.phone,
        is_active: true,
      });

      showToast('Akun City Ledger baru berhasil ditambahkan!');
      setModalMode(null);
      fetchData();
    } catch (err: any) {
      showToast(err?.message || 'Gagal menambah Akun City Ledger', false);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePayoutType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formType.code.trim() || !formType.name.trim()) {
      showToast('Kode dan Nama jenis payout wajib diisi', false);
      return;
    }

    try {
      setLoading(true);
      await api.post('/hotel/payout-types', {
        code: formType.code,
        name: formType.name,
        category: formType.category,
        default_amount: formType.default_amount,
        description: formType.description,
        is_active: true,
      });

      showToast('Master Jenis Payout baru berhasil ditambahkan!');
      setModalMode(null);
      fetchData();
    } catch (err: any) {
      showToast(err?.message || 'Gagal menambah master jenis payout', false);
    } finally {
      setLoading(false);
    }
  };

  // ── Handlers: Voiding ─────────────────────────────────────────────
  const handleExecuteVoidVoucher = async () => {
    if (!selectedVoucherForVoid) return;
    if (!voidReason.trim()) {
      showToast('Alasan pembatalan (Void Reason) wajib diisi', false);
      return;
    }

    try {
      setLoading(true);
      await api.post(`/hotel/payout-vouchers/${selectedVoucherForVoid.id}/void`, {
        void_reason: voidReason,
      });

      showToast(`Voucher ${selectedVoucherForVoid.voucher_no} berhasil dibatalkan (VOID)!`);
      setModalMode(null);
      setSelectedVoucherForVoid(null);
      setVoidReason('');
      fetchData();
    } catch (err: any) {
      showToast(err?.message || 'Gagal membatalkan voucher', false);
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteVoidMisc = async () => {
    if (!selectedMiscForVoid) return;
    if (!voidReason.trim()) {
      showToast('Alasan pembatalan (Void Reason) wajib diisi', false);
      return;
    }

    try {
      setLoading(true);
      await api.post(`/hotel/misc-sales/${selectedMiscForVoid.id}/void`, {
        void_reason: voidReason,
      });

      showToast(`Transaksi Misc Sale ${selectedMiscForVoid.receipt_no} berhasil dibatalkan (VOID)!`);
      setModalMode(null);
      setSelectedMiscForVoid(null);
      setVoidReason('');
      fetchData();
    } catch (err: any) {
      showToast(err?.message || 'Gagal membatalkan transaksi misc sale', false);
    } finally {
      setLoading(false);
    }
  };

  // ── Handlers: Print Receipt & Voucher ─────────────────────────────
  const handlePrintVoucher = (v: PayoutVoucherItem) => {
    const printWindow = window.open('', '_blank', 'width=750,height=800');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Bukti Pengeluaran Kasir - ${v.voucher_no}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 13px; color: #1e293b; padding: 35px; line-height: 1.5; }
            h2, h3 { margin: 0 0 4px 0; }
            .header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; }
            .box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 14px; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px 10px; }
            th { background: #f8fafc; text-align: left; }
            .text-right { text-align: right; }
            .signatures { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-top: 60px; text-align: center; }
            .sign-line { border-top: 1px dashed #64748b; margin-top: 55px; padding-top: 6px; font-weight: 600; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h2>GRAND HOTEL ANVIEO</h2>
              <div style="font-size: 15px; font-weight: 700; color: #2563eb;">
                ${v.voucher_type === 'guest_paid_out' ? 'PAID OUT VOUCHER (TALANGAN TAMU)' : 'PAY OUT VOUCHER (BEBAN PROPERTI)'}
              </div>
              <div style="color: #64748b; font-size: 11px;">Dicetak: ${new Date().toLocaleString('id-ID')}</div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 16px; font-weight: 800; color: #0f172a;">${v.voucher_no}</div>
              <div>Tanggal: <strong>${v.voucher_date}</strong></div>
              <div>Status: <strong>${v.status}</strong></div>
            </div>
          </div>

          <div class="box">
            <table>
              <tr><td style="width: 200px;">Dibayarkan Oleh (Petugas)</td><td><strong>${v.paid_by}</strong></td></tr>
              <tr><td>Jenis Pengeluaran (Payable Type)</td><td>${v.payable_type}</td></tr>
              ${v.voucher_type === 'guest_paid_out' ? `
                <tr><td>Dibayarkan Atas Nama Tamu</td><td><strong>${v.guest_name || '-'}</strong></td></tr>
                <tr><td>Nomor Kamar In-House</td><td><strong>Kamar ${v.room_number || '-'}</strong> (Otomatis Masuk Room Bill)</td></tr>
              ` : ''}
              <tr><td>Metode Pembayaran Kasir</td><td><strong>${v.payment_type}</strong></td></tr>
              <tr><td>Keterangan / Keperluan</td><td>${v.remark || '-'}</td></tr>
              ${v.status === 'VOID' ? `
                <tr style="background: #fee2e2; color: #dc2626;">
                  <td>Status VOID (Batal)</td>
                  <td>Dibatalkan oleh: ${v.void_by || '-'} | Alasan: ${v.void_reason || '-'}</td>
                </tr>
              ` : ''}
              <tr style="background: #eff6ff; font-weight: 800; font-size: 15px;">
                <td>TOTAL DIBAYARKAN</td>
                <td class="text-right" style="color: #2563eb;">Rp ${Number(v.total_amount).toLocaleString('id-ID')}</td>
              </tr>
            </table>
          </div>

          <div class="signatures">
            <div>
              <div>Kasir Yang Membayar</div>
              <div class="sign-line">${v.paid_by}</div>
            </div>
            <div>
              <div>Penerima Uang</div>
              <div class="sign-line">${v.guest_name || 'Petugas / Driver / Vendor'}</div>
            </div>
            <div>
              <div>Duty Manager / Supervisor</div>
              <div class="sign-line">( Tanda Tangan & Cap )</div>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 350);
  };

  const handlePrintMiscReceipt = (ms: MiscSaleItem) => {
    const printWindow = window.open('', '_blank', 'width=450,height=600');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Struk Penjualan - ${ms.receipt_no}</title>
          <style>
            body { font-family: monospace; font-size: 12px; padding: 20px; line-height: 1.4; color: #000; }
            .center { text-align: center; }
            .line { border-bottom: 1px dashed #000; margin: 8px 0; }
            .row { display: flex; justify-content: space-between; margin: 3px 0; }
            .bold { font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="center bold" style="font-size: 14px;">GRAND HOTEL ANVIEO</div>
          <div class="center">STRUK LAYANAN MISCELLANEOUS SALES</div>
          <div class="center" style="font-size: 10px;">Pengunjung Non-Menginap</div>
          <div class="line"></div>
          <div class="row"><span>No. Struk:</span><span class="bold">${ms.receipt_no}</span></div>
          <div class="row"><span>Tanggal:</span><span>${ms.sale_date}</span></div>
          <div class="row"><span>Kasir:</span><span>${ms.cashier_name || 'FrontDesk'}</span></div>
          <div class="row"><span>Pelanggan:</span><span>${ms.account_name}</span></div>
          <div class="line"></div>
          <div class="row bold">
            <span>${ms.receivable_type}</span>
            <span>Rp ${Number(ms.total_amount).toLocaleString('id-ID')}</span>
          </div>
          ${ms.remark ? `<div style="font-size: 10px; color: #444;">${ms.remark}</div>` : ''}
          <div class="line"></div>
          <div class="row bold" style="font-size: 13px;">
            <span>TOTAL DIBAYAR:</span>
            <span>Rp ${Number(ms.total_amount).toLocaleString('id-ID')}</span>
          </div>
          <div class="row"><span>Metode:</span><span>${ms.payment_type}</span></div>
          <div class="row"><span>Status:</span><span class="bold">${ms.status}</span></div>
          <div class="line"></div>
          <div class="center" style="margin-top: 15px; font-size: 11px;">
            Terima kasih atas kunjungan Anda.<br>
            Harap simpan struk ini sebagai bukti pembayaran yang sah.
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 350);
  };

  return (
    <div className="erp-page" style={{ height: '100vh', maxHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-main)', overflow: 'hidden' }}>
      {loading && <LoadingOverlay />}

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 99999,
            padding: '12px 18px',
            borderRadius: 8,
            background: toast.ok ? '#059669' : '#dc2626',
            color: '#ffffff',
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 13,
            fontWeight: 600,
            animation: 'erp-toast-in 0.25s ease',
          }}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ── STICKY TOP HEADER CONTAINER ── */}
      <div style={{ position: 'sticky', top: 0, zIndex: 40, background: 'var(--surface)', flexShrink: 0 }}>
        {/* TOPBAR */}
        <div
          className="erp-topbar"
          style={{
            padding: '10px 24px',
            background: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
          gap: 16,
          minHeight: 52,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 6,
              background: 'rgba(217, 119, 6, 0.12)',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Receipt size={17} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'nowrap', overflow: 'hidden' }}>
            <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
              Back Office & Expense
            </span>
            {businessDate && (
              <span className="chip chip-neutral" style={{ fontSize: 11, padding: '2px 8px', whiteSpace: 'nowrap', height: 22 }}>
                Tgl Bisnis: {businessDate}
              </span>
            )}
          </div>
        </div>

        {/* TOP ACTION BUTTONS (GROUPED PER EZEE SPEC) */}
        <div ref={dropdownRef} style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, whiteSpace: 'nowrap' }}>
          {/* GROUP 1: EXPENSE MANAGEMENT */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="erp-btn"
              style={{
                height: 30,
                fontSize: 11.5,
                background: activeDropdown === 'expense' ? 'rgba(217, 119, 6, 0.15)' : 'var(--surface)',
                borderColor: activeDropdown === 'expense' ? '#d97706' : 'var(--border)',
                fontWeight: 600,
                gap: 5,
                padding: '0 10px',
                whiteSpace: 'nowrap',
              }}
              onClick={() => setActiveDropdown(activeDropdown === 'expense' ? null : 'expense')}
            >
              <Receipt size={13} color="#d97706" />
              <span>Expense Management</span>
              <ChevronDown size={11} />
            </button>

            {activeDropdown === 'expense' && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 4px)',
                  left: 0,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                  zIndex: 9999,
                  minWidth: 200,
                  padding: 4,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 32, fontSize: 11.5, justifyContent: 'flex-start', border: 'none', background: 'transparent', gap: 8, padding: '0 10px', width: '100%' }}
                  onClick={() => {
                    setActiveDropdown(null);
                    setActiveTab('property_payout');
                    setModalMode('create_property');
                  }}
                >
                  <Plus size={12} color="#d97706" /> Pay Out
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 32, fontSize: 11.5, justifyContent: 'flex-start', border: 'none', background: 'transparent', gap: 8, padding: '0 10px', width: '100%' }}
                  onClick={() => {
                    setActiveDropdown(null);
                    setActiveTab('guest_paid_out');
                    setModalMode('create_guest');
                  }}
                >
                  <ArrowRightLeft size={12} color="#2563eb" /> Paid Out Voucher
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 32, fontSize: 11.5, justifyContent: 'flex-start', border: 'none', background: 'transparent', gap: 8, padding: '0 10px', width: '100%' }}
                  onClick={() => {
                    setActiveDropdown(null);
                    setActiveTab('misc_sales');
                    setModalMode('create_misc');
                  }}
                >
                  <DollarSign size={12} color="#059669" /> Misc. Sales
                </button>
              </div>
            )}
          </div>

          {/* GROUP 2: MANAGE TRANSACTION */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="erp-btn"
              style={{
                height: 30,
                fontSize: 11.5,
                background: activeDropdown === 'manage_tx' ? 'rgba(37, 99, 235, 0.15)' : 'var(--surface)',
                borderColor: activeDropdown === 'manage_tx' ? 'var(--brand)' : 'var(--border)',
                fontWeight: 600,
                gap: 5,
                padding: '0 10px',
                whiteSpace: 'nowrap',
              }}
              onClick={() => setActiveDropdown(activeDropdown === 'manage_tx' ? null : 'manage_tx')}
            >
              <ArrowRightLeft size={13} color="var(--brand)" />
              <span>Manage Transaction</span>
              <ChevronDown size={11} />
            </button>

            {activeDropdown === 'manage_tx' && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 4px)',
                  left: 0,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                  zIndex: 9999,
                  minWidth: 220,
                  padding: 4,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 32, fontSize: 11.5, justifyContent: 'flex-start', border: 'none', background: 'transparent', gap: 8, padding: '0 10px', width: '100%' }}
                  onClick={() => {
                    setActiveDropdown(null);
                    setModalMode('insert_transaction');
                  }}
                >
                  <Plus size={12} color="var(--brand)" /> Insert Transaction
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 32, fontSize: 11.5, justifyContent: 'flex-start', border: 'none', background: 'transparent', gap: 8, padding: '0 10px', width: '100%' }}
                  onClick={() => {
                    setActiveDropdown(null);
                    setActiveTab('undo_transaction');
                  }}
                >
                  <RotateCcw size={12} color="#dc2626" /> Undo Transaction
                </button>
              </div>
            )}
          </div>

          {/* GROUP 3: ACCOUNT */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="erp-btn"
              style={{
                height: 30,
                fontSize: 11.5,
                background: activeDropdown === 'account' ? 'rgba(100, 116, 139, 0.15)' : 'var(--surface)',
                borderColor: activeDropdown === 'account' ? '#64748b' : 'var(--border)',
                fontWeight: 600,
                gap: 5,
                padding: '0 10px',
                whiteSpace: 'nowrap',
              }}
              onClick={() => setActiveDropdown(activeDropdown === 'account' ? null : 'account')}
            >
              <Building2 size={13} color="#64748b" />
              <span>Account</span>
              <ChevronDown size={11} />
            </button>

            {activeDropdown === 'account' && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 4px)',
                  left: 0,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                  zIndex: 9999,
                  minWidth: 200,
                  padding: 4,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 32, fontSize: 11.5, justifyContent: 'flex-start', border: 'none', background: 'transparent', gap: 8, padding: '0 10px', width: '100%' }}
                  onClick={() => {
                    setActiveDropdown(null);
                    setActiveTab('business_source');
                  }}
                >
                  <Handshake size={12} color="#8b5cf6" /> Business Source
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 32, fontSize: 11.5, justifyContent: 'flex-start', border: 'none', background: 'transparent', gap: 8, padding: '0 10px', width: '100%' }}
                  onClick={() => {
                    setActiveDropdown(null);
                    setActiveTab('city_ledger');
                  }}
                >
                  <CreditCard size={12} color="#0284c7" /> City Ledger Account
                </button>
              </div>
            )}
          </div>

          {/* TOMBOL SEGARKAN (ICON SAJA, POJOK PALING KANAN) */}
          <button
            type="button"
            className="erp-btn"
            style={{
              height: 30,
              width: 30,
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: 'auto',
              flexShrink: 0,
            }}
            onClick={fetchData}
            title="Segarkan Data"
          >
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      {/* STAT SUMMARY BAR (KOMPAK MINI CARDS) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 10,
          padding: '10px 24px 0 24px',
          flexShrink: 0,
        }}
      >
        <div className="erp-card" style={{ padding: '7px 12px', borderLeft: '3px solid #d97706', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 600, whiteSpace: 'nowrap' }}>Pay Out Properti</span>
          <span style={{ fontSize: 13.5, fontWeight: 800, color: '#d97706', whiteSpace: 'nowrap' }}>
            Rp {stats.propTotal.toLocaleString('id-ID')}
          </span>
        </div>

        <div className="erp-card" style={{ padding: '7px 12px', borderLeft: '3px solid #2563eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 600, whiteSpace: 'nowrap' }}>Talangan Tamu (Paid Out)</span>
          <span style={{ fontSize: 13.5, fontWeight: 800, color: '#2563eb', whiteSpace: 'nowrap' }}>
            Rp {stats.guestTotal.toLocaleString('id-ID')}
          </span>
        </div>

        <div className="erp-card" style={{ padding: '7px 12px', borderLeft: '3px solid #059669', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 600, whiteSpace: 'nowrap' }}>Misc. Sales</span>
          <span style={{ fontSize: 13.5, fontWeight: 800, color: '#059669', whiteSpace: 'nowrap' }}>
            Rp {stats.miscTotal.toLocaleString('id-ID')}
          </span>
        </div>

        <div className="erp-card" style={{ padding: '7px 12px', borderLeft: '3px solid #64748b', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 600, whiteSpace: 'nowrap' }}>Voucher Aktif Shift</span>
          <span style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
            {stats.activeCount} <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-sub)' }}>Voucher</span>
          </span>
        </div>
      </div>

      {/* TABS BAR (GROUPED SIKLUS EZEE BACK OFFICE - CLEAN TABS ONLY) */}
      <div
        style={{
          padding: '10px 24px 0 24px',
          display: 'flex',
          alignItems: 'center',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: -1, overflowX: 'auto', width: '100%' }}>
          {/* GROUP 1: EXPENSE MANAGEMENT TABS */}
          <button
            type="button"
            className={`erp-btn ${activeTab === 'property_payout' ? 'erp-btn-primary' : ''}`}
            style={{ height: 32, fontSize: 11.5, padding: '0 12px', borderRadius: '6px 6px 0 0', whiteSpace: 'nowrap' }}
            onClick={() => setActiveTab('property_payout')}
          >
            Pay Out ({vouchers.filter((v) => v.voucher_type === 'property_payout').length})
          </button>
          <button
            type="button"
            className={`erp-btn ${activeTab === 'guest_paid_out' ? 'erp-btn-primary' : ''}`}
            style={{ height: 32, fontSize: 11.5, padding: '0 12px', borderRadius: '6px 6px 0 0', whiteSpace: 'nowrap' }}
            onClick={() => setActiveTab('guest_paid_out')}
          >
            Paid Out Voucher ({vouchers.filter((v) => v.voucher_type === 'guest_paid_out').length})
          </button>
          <button
            type="button"
            className={`erp-btn ${activeTab === 'misc_sales' ? 'erp-btn-primary' : ''}`}
            style={{ height: 32, fontSize: 11.5, padding: '0 12px', borderRadius: '6px 6px 0 0', whiteSpace: 'nowrap' }}
            onClick={() => setActiveTab('misc_sales')}
          >
            Misc. Sales ({miscSales.length})
          </button>

          <span style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 3px' }} />

          {/* GROUP 2: MANAGE TRANSACTION TABS */}
          <button
            type="button"
            className={`erp-btn ${activeTab === 'undo_transaction' ? 'erp-btn-primary' : ''}`}
            style={{ height: 32, fontSize: 11.5, padding: '0 12px', borderRadius: '6px 6px 0 0', whiteSpace: 'nowrap' }}
            onClick={() => setActiveTab('undo_transaction')}
          >
            Undo Transaction ({settledFolios.length})
          </button>

          <span style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 3px' }} />

          {/* GROUP 3: ACCOUNT TABS */}
          <button
            type="button"
            className={`erp-btn ${activeTab === 'business_source' ? 'erp-btn-primary' : ''}`}
            style={{ height: 32, fontSize: 11.5, padding: '0 12px', borderRadius: '6px 6px 0 0', whiteSpace: 'nowrap' }}
            onClick={() => setActiveTab('business_source')}
          >
            Business Source ({businessSources.length})
          </button>
          <button
            type="button"
            className={`erp-btn ${activeTab === 'city_ledger' ? 'erp-btn-primary' : ''}`}
            style={{ height: 32, fontSize: 11.5, padding: '0 12px', borderRadius: '6px 6px 0 0', whiteSpace: 'nowrap' }}
            onClick={() => setActiveTab('city_ledger')}
          >
            City Ledger Account ({cityLedgerList.length})
          </button>

          <span style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 3px' }} />

          {/* CONFIG */}
          <button
            type="button"
            className={`erp-btn ${activeTab === 'types' ? 'erp-btn-primary' : ''}`}
            style={{ height: 32, fontSize: 11.5, padding: '0 12px', borderRadius: '6px 6px 0 0', whiteSpace: 'nowrap' }}
            onClick={() => setActiveTab('types')}
          >
            Master Jenis Payout ({payoutTypes.length})
          </button>
        </div>
      </div>

      {/* SEARCH & FILTERS BAR (DI BAWAH TABS, SEBARIS DENGAN SEARCH & ACTION BUTTONS) */}
      <div
        style={{
          padding: '8px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexShrink: 0,
          background: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: 280 }}>
            <Search size={13} style={{ position: 'absolute', left: 9, top: 9, color: 'var(--text-sub)' }} />
            <input
              type="text"
              className="erp-input"
              style={{ width: '100%', height: 30, paddingLeft: 28, fontSize: 11.5 }}
              placeholder={
                activeTab === 'undo_transaction'
                  ? 'Cari nama tamu, no folio, kamar selesai...'
                  : activeTab === 'business_source'
                  ? 'Cari sumber bisnis, travel agent, market place...'
                  : activeTab === 'city_ledger'
                  ? 'Cari nama perusahaan, kode direct billing...'
                  : 'Cari voucher, tamu, kamar, keperluan...'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {(activeTab === 'property_payout' || activeTab === 'guest_paid_out' || activeTab === 'misc_sales') && (
            <select
              className="erp-select"
              style={{ width: 130, height: 30, fontSize: 11.5 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Semua Status</option>
              <option value="ACTIVE">AKTIF</option>
              <option value="PAID">PAID</option>
              <option value="VOID">VOID (Batal)</option>
            </select>
          )}

          {(activeTab === 'property_payout' || activeTab === 'guest_paid_out' || activeTab === 'misc_sales') && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, flexShrink: 0, marginLeft: 4 }}>
              <span style={{ color: 'var(--text-sub)', fontSize: 11 }}>Periode:</span>
              <input
                type="date"
                className="erp-input"
                style={{ width: 125, height: 30, fontSize: 11 }}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                title="Tanggal Awal"
              />
              <span style={{ color: 'var(--text-sub)' }}>s/d</span>
              <input
                type="date"
                className="erp-input"
                style={{ width: 125, height: 30, fontSize: 11 }}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                title="Tanggal Akhir"
              />
            </div>
          )}
        </div>

        {/* ── TOMBOL-TOMBOL AKSI SEBARIS DENGAN SEARCH FORM ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {activeTab === 'property_payout' && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              style={{ height: 30, fontSize: 11.5, gap: 5, whiteSpace: 'nowrap' }}
              onClick={() => setModalMode('create_property')}
            >
              <Plus size={13} /> Tambah Pay Out
            </button>
          )}
          {activeTab === 'guest_paid_out' && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              style={{ height: 30, fontSize: 11.5, gap: 5, whiteSpace: 'nowrap' }}
              onClick={() => setModalMode('create_guest')}
            >
              <Plus size={13} /> Tambah Paid Out Voucher
            </button>
          )}
          {activeTab === 'misc_sales' && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              style={{ height: 30, fontSize: 11.5, gap: 5, whiteSpace: 'nowrap' }}
              onClick={() => setModalMode('create_misc')}
            >
              <Plus size={13} /> Transaksi Misc. Sales
            </button>
          )}
          {activeTab === 'undo_transaction' && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              style={{ height: 30, fontSize: 11.5, gap: 5, whiteSpace: 'nowrap' }}
              onClick={() => setModalMode('insert_transaction')}
            >
              <Plus size={13} /> Insert Transaction (Backdate)
            </button>
          )}
          {activeTab === 'business_source' && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              style={{ height: 30, fontSize: 11.5, gap: 5, whiteSpace: 'nowrap' }}
              onClick={() => setModalMode('create_business_source')}
            >
              <Plus size={12} /> Tambah Business Source
            </button>
          )}
          {activeTab === 'city_ledger' && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              style={{ height: 30, fontSize: 11.5, gap: 5, whiteSpace: 'nowrap' }}
              onClick={() => setModalMode('create_city_ledger')}
            >
              <Plus size={12} /> Tambah Akun City Ledger
            </button>
          )}
          {activeTab === 'types' && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              style={{ height: 30, fontSize: 11.5, gap: 5, whiteSpace: 'nowrap' }}
              onClick={() => setModalMode('create_type')}
            >
              <Plus size={12} /> Tambah Jenis Payout
            </button>
          )}
        </div>
      </div>
    </div>

      {/* TABLE / CONTENT AREA */}
      <div
        className="erp-scroll"
        style={{
          flex: '1 1 0%',
          overflowY: 'auto',
          padding: '16px 24px',
        }}
      >
        {/* TAB 1 & 2: PAYOUT VOUCHERS */}
        {(activeTab === 'property_payout' || activeTab === 'guest_paid_out') && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr style={{ background: 'var(--surface-hover)' }}>
                  <th style={{ width: 120 }}>No. Voucher</th>
                  <th style={{ width: 95 }}>Tanggal</th>
                  {activeTab === 'guest_paid_out' && (
                    <>
                      <th style={{ width: 90 }}>Kamar</th>
                      <th>Nama Tamu (In-House)</th>
                    </>
                  )}
                  <th>Kategori / Keperluan</th>
                  <th style={{ width: 140 }}>Petugas (Paid By)</th>
                  <th style={{ width: 90 }}>Metode</th>
                  <th style={{ width: 130, textAlign: 'right' }}>Nominal</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 130, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredVouchers.length === 0 ? (
                  <tr>
                    <td colSpan={activeTab === 'guest_paid_out' ? 9 : 7} style={{ textAlign: 'center', padding: '35px 0', color: 'var(--text-sub)' }}>
                      Tidak ada voucher pengeluaran yang sesuai dengan kriteria filter.
                    </td>
                  </tr>
                ) : (
                  filteredVouchers.map((v) => (
                    <tr key={v.id} style={{ opacity: v.status === 'VOID' ? 0.6 : 1 }}>
                      <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{v.voucher_no}</td>
                      <td>{v.voucher_date}</td>
                      {activeTab === 'guest_paid_out' && (
                        <>
                          <td>
                            <span className="chip chip-primary" style={{ fontSize: 11, fontWeight: 700 }}>
                              Kamar {v.room_number || '-'}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600 }}>{v.guest_name || '-'}</td>
                        </>
                      )}
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{v.payable_type}</div>
                        {v.remark && <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>{v.remark}</div>}
                      </td>
                      <td>{v.paid_by}</td>
                      <td>
                        <span className="chip chip-neutral" style={{ fontSize: 10.5 }}>{v.payment_type}</span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: v.status === 'VOID' ? 'var(--text-sub)' : '#dc2626' }}>
                        - Rp {Number(v.total_amount).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={v.status === 'ACTIVE' ? 'chip chip-success' : 'chip chip-danger'} style={{ fontSize: 10, fontWeight: 700 }}>
                          {v.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ height: 26, fontSize: 11, padding: '0 8px' }}
                            onClick={() => handlePrintVoucher(v)}
                            title="Cetak Kuitansi Voucher"
                          >
                            <Printer size={12} /> Cetak
                          </button>
                          {v.status === 'ACTIVE' && (
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ height: 26, fontSize: 11, padding: '0 8px', color: '#dc2626', borderColor: 'rgba(220, 38, 38, 0.3)' }}
                              onClick={() => {
                                setSelectedVoucherForVoid(v);
                                setVoidReason('');
                                setModalMode('void_voucher');
                              }}
                              title="Batalkan (Void) Voucher"
                            >
                              <Trash2 size={12} /> Void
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
        )}

        {/* TAB 3: MISC SALES */}
        {activeTab === 'misc_sales' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr style={{ background: 'var(--surface-hover)' }}>
                  <th style={{ width: 120 }}>No. Struk</th>
                  <th style={{ width: 95 }}>Tanggal</th>
                  <th>Nama Pengunjung / Pembeli</th>
                  <th>Layanan Tambahan (Receivable Type)</th>
                  <th style={{ width: 90 }}>Metode</th>
                  <th style={{ width: 130 }}>Petugas (Kasir)</th>
                  <th style={{ width: 130, textAlign: 'right' }}>Nominal</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 130, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredMiscSales.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: '35px 0', color: 'var(--text-sub)' }}>
                      Belum ada transaksi Misc. Sales untuk pengunjung luar pada rentang tanggal ini.
                    </td>
                  </tr>
                ) : (
                  filteredMiscSales.map((ms) => (
                    <tr key={ms.id} style={{ opacity: ms.status === 'VOID' ? 0.6 : 1 }}>
                      <td style={{ fontWeight: 700, color: '#059669' }}>{ms.receipt_no}</td>
                      <td>{ms.sale_date}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{ms.account_name}</div>
                        {ms.phone && <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>Telp: {ms.phone}</div>}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{ms.receivable_type}</div>
                        {ms.remark && <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>{ms.remark}</div>}
                      </td>
                      <td>
                        <span className="chip chip-neutral" style={{ fontSize: 10.5 }}>{ms.payment_type}</span>
                      </td>
                      <td>{ms.cashier_name || 'Kasir Bertugas'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: ms.status === 'VOID' ? 'var(--text-sub)' : '#059669' }}>
                        + Rp {Number(ms.total_amount).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={ms.status === 'PAID' ? 'chip chip-success' : 'chip chip-danger'} style={{ fontSize: 10, fontWeight: 700 }}>
                          {ms.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ height: 26, fontSize: 11, padding: '0 8px' }}
                            onClick={() => handlePrintMiscReceipt(ms)}
                            title="Cetak Struk Transaksi"
                          >
                            <Printer size={12} /> Struk
                          </button>
                          {ms.status === 'PAID' && (
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ height: 26, fontSize: 11, padding: '0 8px', color: '#dc2626', borderColor: 'rgba(220, 38, 38, 0.3)' }}
                              onClick={() => {
                                setSelectedMiscForVoid(ms);
                                setVoidReason('');
                                setModalMode('void_misc');
                              }}
                              title="Batalkan (Void) Struk"
                            >
                              <Trash2 size={12} /> Void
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
        )}

        {/* TAB 4: UNDO TRANSACTION (MANAGE TRANSACTION) */}
        {activeTab === 'undo_transaction' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '12px 16px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--text-main)' }}>Daftar Tamu Selesai (Checked-Out Guests)</span>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  Sesuai aturan eZee: Memungkinkan pembatalan check-out (Undo Check-Out) yang tidak sengaja dilakukan agar tamu dan kamar kembali aktif in-house.
                </div>
              </div>
            </div>

            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr style={{ background: 'var(--surface-hover)' }}>
                  <th style={{ width: 130 }}>No. Folio</th>
                  <th style={{ width: 90 }}>Kamar</th>
                  <th>Nama Tamu</th>
                  <th style={{ width: 150 }}>Waktu Check-Out</th>
                  <th style={{ width: 140, textAlign: 'right' }}>Total Tagihan</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 140, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredSettledFolios.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '35px 0', color: 'var(--text-sub)' }}>
                      Tidak ada catatan tamu check-out pada sesi ini.
                    </td>
                  </tr>
                ) : (
                  filteredSettledFolios.map((sf) => (
                    <tr key={sf.id}>
                      <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{sf.folio_no}</td>
                      <td>
                        <span className="chip chip-neutral" style={{ fontSize: 11, fontWeight: 700 }}>
                          Kamar {sf.room_number}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{sf.guest_name}</td>
                      <td>{sf.closed_at ? new Date(sf.closed_at).toLocaleString('id-ID') : '-'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>
                        Rp {sf.total_charges.toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="chip chip-danger" style={{ fontSize: 10, fontWeight: 700 }}>
                          CHECKED-OUT
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="erp-btn"
                          style={{ height: 26, fontSize: 11, padding: '0 8px', color: '#dc2626', borderColor: 'rgba(220, 38, 38, 0.3)', gap: 4 }}
                          onClick={() => {
                            setSelectedFolioForUndo(sf);
                            setVoidReason('');
                            setModalMode('undo_checkout');
                          }}
                        >
                          <RotateCcw size={12} /> Undo Check-Out
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 5: BUSINESS SOURCE (ACCOUNT) */}
        {activeTab === 'business_source' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr style={{ background: 'var(--surface-hover)' }}>
                  <th style={{ width: 110 }}>Kode</th>
                  <th>Nama Sumber Bisnis (Travel Agent / OTA / Corporate)</th>
                  <th style={{ width: 140 }}>Market Place</th>
                  <th style={{ width: 150 }}>Rencana Komisi</th>
                  <th style={{ width: 130, textAlign: 'right' }}>Nilai Komisi</th>
                  <th>Kontak / Telp</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredBusinessSources.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '35px 0', color: 'var(--text-sub)' }}>
                      Belum ada data Business Source yang terdaftar.
                    </td>
                  </tr>
                ) : (
                  filteredBusinessSources.map((bs) => (
                    <tr key={bs.id}>
                      <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{bs.code}</td>
                      <td style={{ fontWeight: 600 }}>{bs.name}</td>
                      <td>
                        <span className="chip chip-info" style={{ fontSize: 10.5 }}>{bs.market_place || 'Direct'}</span>
                      </td>
                      <td>{bs.commission_plan || '-'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>
                        {bs.commission_value ? `Rp ${Number(bs.commission_value).toLocaleString('id-ID')}` : '-'}
                      </td>
                      <td>{bs.phone || bs.contact_person || '-'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="chip chip-success" style={{ fontSize: 10 }}>AKTIF</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 6: CITY LEDGER ACCOUNT (ACCOUNT) */}
        {activeTab === 'city_ledger' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr style={{ background: 'var(--surface-hover)' }}>
                  <th style={{ width: 130 }}>Kode Rekening</th>
                  <th>Nama Perusahaan / Akun Direct Billing</th>
                  <th style={{ width: 150, textAlign: 'right' }}>Batas Kredit</th>
                  <th style={{ width: 150, textAlign: 'right' }}>Saldo Piutang Berjalan</th>
                  <th>Kontak / PIC</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredCityLedgers.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '35px 0', color: 'var(--text-sub)' }}>
                      Belum ada data Akun City Ledger yang terdaftar.
                    </td>
                  </tr>
                ) : (
                  filteredCityLedgers.map((cl) => (
                    <tr key={cl.id}>
                      <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{cl.account_code}</td>
                      <td style={{ fontWeight: 600 }}>{cl.account_name}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>
                        Rp {Number(cl.credit_limit || 0).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: cl.current_balance > 0 ? '#dc2626' : '#059669' }}>
                        Rp {Number(cl.current_balance || 0).toLocaleString('id-ID')}
                      </td>
                      <td>{cl.phone || cl.contact_person || '-'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="chip chip-success" style={{ fontSize: 10 }}>AKTIF</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 7: PAYOUT TYPES MASTER */}
        {activeTab === 'types' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr style={{ background: 'var(--surface-hover)' }}>
                  <th style={{ width: 110 }}>Kode</th>
                  <th>Nama Jenis Pengeluaran</th>
                  <th style={{ width: 130 }}>Kategori Peruntukan</th>
                  <th style={{ width: 140, textAlign: 'right' }}>Nominal Acuan</th>
                  <th>Deskripsi / Catatan</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {payoutTypes.map((pt) => (
                  <tr key={pt.id}>
                    <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{pt.code}</td>
                    <td style={{ fontWeight: 600 }}>{pt.name}</td>
                    <td>
                      <span className={pt.category === 'guest' ? 'chip chip-info' : pt.category === 'property' ? 'chip chip-warning' : 'chip chip-primary'} style={{ fontSize: 10.5 }}>
                        {pt.category === 'guest' ? 'TALANGAN TAMU' : pt.category === 'property' ? 'PROPERTI' : 'KEDUANYA'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>
                      Rp {Number(pt.default_amount).toLocaleString('id-ID')}
                    </td>
                    <td style={{ color: 'var(--text-sub)' }}>{pt.description || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className="chip chip-success" style={{ fontSize: 10 }}>AKTIF</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── STICKY FOOTER (MENEMPEL, NO BOTTOM GAP) ── */}
      <div
        style={{
          position: 'sticky',
          bottom: 0,
          zIndex: 40,
          background: 'var(--surface)',
          borderTop: '1px solid var(--border)',
          padding: '8px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
          minHeight: 44,
          boxShadow: '0 -2px 8px rgba(0, 0, 0, 0.05)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12 }}>
          <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
            {activeTab === 'property_payout' && `Menampilkan ${vouchers.filter((v) => v.voucher_type === 'property_payout').length} Pay Out Properti`}
            {activeTab === 'guest_paid_out' && `Menampilkan ${vouchers.filter((v) => v.voucher_type === 'guest_paid_out').length} Paid Out Voucher Tamu`}
            {activeTab === 'misc_sales' && `Menampilkan ${miscSales.length} Transaksi Misc. Sales`}
            {activeTab === 'undo_transaction' && `Menampilkan ${settledFolios.length} Folio Selesai (Undo Transaction)`}
            {activeTab === 'business_source' && `Menampilkan ${businessSources.length} Business Source`}
            {activeTab === 'city_ledger' && `Menampilkan ${cityLedgerList.length} Akun City Ledger`}
            {activeTab === 'types' && `Menampilkan ${payoutTypes.length} Master Jenis Payout`}
          </span>
          <span style={{ width: 1, height: 16, background: 'var(--border)' }} />
          <span style={{ color: 'var(--text-sub)' }}>
            {activeTab === 'property_payout' && `Total Pengeluaran: Rp ${stats.propTotal.toLocaleString('id-ID')}`}
            {activeTab === 'guest_paid_out' && `Total Talangan: Rp ${stats.guestTotal.toLocaleString('id-ID')}`}
            {activeTab === 'misc_sales' && `Total Penjualan: Rp ${stats.miscTotal.toLocaleString('id-ID')}`}
            {activeTab === 'undo_transaction' && `Status: Riwayat Check-Out Siap Di-Undo`}
            {activeTab === 'business_source' && `Sumber Booking & Travel Agent`}
            {activeTab === 'city_ledger' && `Perusahaan & Direct Billing`}
            {activeTab === 'types' && `Konfigurasi Standar Payout Properti & Tamu`}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 11.5 }}>
          {businessDate && (
            <span className="chip chip-neutral" style={{ height: 22, padding: '0 8px', fontSize: 11 }}>
              Tanggal Bisnis: {businessDate}
            </span>
          )}
          <span style={{ color: 'var(--text-sub)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10b981' }} />
            Kasir Front Desk Aktif
          </span>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MODAL: INSERT TRANSACTION (3-SCREEN WIZARD EZEE BACK-DATE)    */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {modalMode === 'insert_transaction' && (
        <WalkInCheckInWizard
          isOpen={true}
          isInsertTransaction={true}
          onClose={() => setModalMode(null)}
          onSuccess={() => {
            setModalMode(null);
            fetchData();
            showToast('Insert Transaction berhasil dibukukan!');
          }}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MODAL: UNDO CHECKOUT (UNDO TRANSACTION)                        */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {modalMode === 'undo_checkout' && selectedFolioForUndo && (
        <div className="erp-modal-overlay" onClick={() => setModalMode(null)}>
          <div className="erp-modal" style={{ width: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#dc2626' }}>
                <RotateCcw size={18} />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Undo Transaction (Undo Check-Out)</span>
              </div>
              <button type="button" className="erp-btn-icon" onClick={() => setModalMode(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ background: '#fee2e2', padding: '12px 14px', borderRadius: 6, fontSize: 12, color: '#991b1b' }}>
                Anda akan mengembalikan status tamu <strong>{selectedFolioForUndo.guest_name}</strong> (Kamar {selectedFolioForUndo.room_number}, Folio {selectedFolioForUndo.folio_no}) menjadi <strong>IN-HOUSE (Aktif)</strong> kembali.
              </div>

              <div className="erp-field">
                <label className="erp-label">Alasan Pembatalan Check-Out (Wajib) *</label>
                <textarea
                  className="erp-input"
                  rows={3}
                  placeholder="Misal: Salah kamar saat checkout, tamu memperpanjang menginap..."
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn" onClick={() => setModalMode(null)}>
                Kembali
              </button>
              <button
                type="button"
                className="erp-btn"
                style={{ background: '#dc2626', color: '#fff', borderColor: '#dc2626', fontWeight: 600 }}
                onClick={handleExecuteUndoCheckout}
              >
                Konfirmasi Undo Check-Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MODAL: CREATE BUSINESS SOURCE                                  */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {modalMode === 'create_business_source' && (
        <div className="erp-modal-overlay" onClick={() => setModalMode(null)}>
          <div className="erp-modal" style={{ width: 520 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Handshake size={18} color="#8b5cf6" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Tambah Business Source Baru</span>
              </div>
              <button type="button" className="erp-btn-icon" onClick={() => setModalMode(null)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateBusinessSource}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Kode Sumber *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="OTA-XXX"
                      value={formBusinessSource.code}
                      onChange={(e) => setFormBusinessSource({ ...formBusinessSource, code: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nama Sumber Bisnis *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Contoh: Tiket.com Partner"
                      value={formBusinessSource.name}
                      onChange={(e) => setFormBusinessSource({ ...formBusinessSource, name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Market Place Category</label>
                    <select
                      className="erp-select"
                      value={formBusinessSource.market_place}
                      onChange={(e) => setFormBusinessSource({ ...formBusinessSource, market_place: e.target.value })}
                    >
                      <option value="Travel Agent">Travel Agent</option>
                      <option value="OTA (Online Travel Agent)">OTA (Online Travel Agent)</option>
                      <option value="Corporate">Corporate / BUMN</option>
                      <option value="Walk In">Direct / Walk In</option>
                      <option value="Taxi">Taxi & Transport</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Rencana Komisi</label>
                    <select
                      className="erp-select"
                      value={formBusinessSource.commission_plan}
                      onChange={(e) => setFormBusinessSource({ ...formBusinessSource, commission_plan: e.target.value })}
                    >
                      <option value="Fixed Amount Per Night">Fixed Amount Per Night</option>
                      <option value="% of all Nights">% of all Nights</option>
                      <option value="% of First Night">% of First Night</option>
                      <option value="Fixed Amount per stay">Fixed Amount per stay</option>
                    </select>
                  </div>
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nilai Komisi (Rp atau %)</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formBusinessSource.commission_value}
                      onChange={(e) => setFormBusinessSource({ ...formBusinessSource, commission_value: Number(e.target.value) })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">No. Telepon / HP</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="0812xxxx"
                      value={formBusinessSource.phone}
                      onChange={(e) => setFormBusinessSource({ ...formBusinessSource, phone: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setModalMode(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Simpan Business Source
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MODAL: CREATE CITY LEDGER ACCOUNT                              */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {modalMode === 'create_city_ledger' && (
        <div className="erp-modal-overlay" onClick={() => setModalMode(null)}>
          <div className="erp-modal" style={{ width: 520 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CreditCard size={18} color="#0284c7" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Tambah Rekening City Ledger (Direct Billing)</span>
              </div>
              <button type="button" className="erp-btn-icon" onClick={() => setModalMode(null)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateCityLedger}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Kode Akun *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="CORP-XXX"
                      value={formCityLedger.account_code}
                      onChange={(e) => setFormCityLedger({ ...formCityLedger, account_code: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nama Perusahaan / Akun *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="PT Nama Perusahaan Tbk"
                      value={formCityLedger.account_name}
                      onChange={(e) => setFormCityLedger({ ...formCityLedger, account_name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Batas Kredit (Credit Limit Rp) *</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formCityLedger.credit_limit}
                      onChange={(e) => setFormCityLedger({ ...formCityLedger, credit_limit: Number(e.target.value) })}
                      min={0}
                      step={1000000}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Kontak Person / PIC</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Nama PIC Finance"
                      value={formCityLedger.contact_person}
                      onChange={(e) => setFormCityLedger({ ...formCityLedger, contact_person: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setModalMode(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Simpan Akun City Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MODAL 1: BUAT PAY OUT PROPERTI (BEBAN OPERASIONAL KASIR)       */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {modalMode === 'create_property' && (
        <div className="erp-modal-overlay" onClick={() => setModalMode(null)}>
          <div className="erp-modal" style={{ width: 560 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Receipt size={18} color="#d97706" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Buat Pay Out Properti (Kas Laci Kasir)</span>
              </div>
              <button type="button" className="erp-btn-icon" onClick={() => setModalMode(null)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreatePropertyPayout}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ background: 'rgba(217, 119, 6, 0.08)', padding: '10px 14px', borderRadius: 6, fontSize: 11.5, color: 'var(--text-main)', borderLeft: '3px solid #d97706' }}>
                  Pengeluaran ini akan langsung dicatat sebagai <strong>Paid Out (Kas Keluar)</strong> pada shift kasir saat ini dan mengurangi saldo uang fisik laci kasir (Expected Cash in Drawer).
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Dibayarkan Oleh (Petugas) *</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formProperty.paid_by}
                      onChange={(e) => setFormProperty({ ...formProperty, paid_by: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Metode Pembayaran *</label>
                    <select
                      className="erp-select"
                      value={formProperty.payment_type}
                      onChange={(e) => setFormProperty({ ...formProperty, payment_type: e.target.value })}
                    >
                      <option value="CASH">CASH (Dari Laci Kasir Shift)</option>
                      <option value="PETTY_CASH">KAS KECIL OPERASIONAL</option>
                      <option value="BANK_TRANSFER">TRANSFER BANK</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label" style={{ fontWeight: 600, marginBottom: 6 }}>
                    Jenis Pengeluaran (Payable Type) *
                  </label>
                  <Select2
                    value={formProperty.payable_type}
                    onChange={(val) => setFormProperty({ ...formProperty, payable_type: val })}
                    options={payoutTypeSelect2Options}
                    placeholder="-- Pilih Jenis Pengeluaran --"
                    searchPlaceholder="Cari jenis pengeluaran kasir..."
                    size="md"
                  />
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nominal Pengeluaran (Rp) *</label>
                    <input
                      type="number"
                      className="erp-input"
                      style={{ fontSize: 14, fontWeight: 700, color: '#dc2626' }}
                      value={formProperty.amount}
                      onChange={(e) => setFormProperty({ ...formProperty, amount: Number(e.target.value) })}
                      min={1000}
                      step={1000}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Pajak / Biaya Tambahan (Rp)</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formProperty.tax_amount}
                      onChange={(e) => setFormProperty({ ...formProperty, tax_amount: Number(e.target.value) })}
                      min={0}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Keterangan / Rincian Belanja *</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Contoh: Pembelian galon air mineral & kopi untuk front desk..."
                    value={formProperty.remark}
                    onChange={(e) => setFormProperty({ ...formProperty, remark: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setModalMode(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ background: '#d97706', borderColor: '#d97706' }}>
                  Simpan & Potong Kas Laci
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MODAL 2: BUAT PAID OUT TAMU (TALANGAN & FOLIO TRANSFER)        */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {modalMode === 'create_guest' && (
        <div className="erp-modal-overlay" onClick={() => setModalMode(null)}>
          <div className="erp-modal" style={{ width: 620 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <ArrowRightLeft size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Buat Paid Out Voucher (Talangan Tamu & Folio Transfer)</span>
              </div>
              <button type="button" className="erp-btn-icon" onClick={() => setModalMode(null)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateGuestPaidOut}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ background: 'rgba(37, 99, 235, 0.08)', padding: '10px 14px', borderRadius: 6, fontSize: 11.5, color: 'var(--text-main)', borderLeft: '3px solid var(--brand)' }}>
                  <strong>Alur Kerja Otomatis:</strong> Kas dikeluarkan dari laci kasir front desk (mengurangi cash in drawer), dan pada saat yang sama <strong>langsung dibukukan ke Folio Tamu</strong> sebagai tagihan ekstra (*Extra Charge*).
                </div>

                <div className="erp-field">
                  <label className="erp-label" style={{ fontWeight: 600, marginBottom: 6 }}>
                    Pilih Kamar / Tamu In-House (Folio Transfer) *
                  </label>
                  <Select2
                    value={formGuest.folio_id}
                    onChange={(val) => {
                      const sel = inHouseFolios.find((f) => f.id === val);
                      setFormGuest({
                        ...formGuest,
                        folio_id: val,
                        room_number: sel?.room_number || '',
                        guest_name: sel?.guest_name || '',
                      });
                    }}
                    options={folioSelect2Options}
                    placeholder="-- Cari Nomor Kamar atau Nama Tamu In-House --"
                    searchPlaceholder="Ketik nomor kamar atau nama tamu..."
                    icon={<BedDouble size={14} color="var(--brand)" />}
                    size="md"
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label" style={{ fontWeight: 600, marginBottom: 6 }}>
                    Jenis Talangan (Payable Type) *
                  </label>
                  <Select2
                    value={formGuest.payable_type}
                    onChange={(val) => setFormGuest({ ...formGuest, payable_type: val })}
                    options={payoutTypeSelect2Options.filter((pt) => pt.badge !== 'PROPERTY')}
                    placeholder="-- Pilih Jenis Talangan --"
                    searchPlaceholder="Taksi, obat medis, kurir..."
                    size="md"
                  />
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nominal Ditalangi (Rp) *</label>
                    <input
                      type="number"
                      className="erp-input"
                      style={{ fontSize: 14, fontWeight: 700, color: '#2563eb' }}
                      value={formGuest.amount}
                      onChange={(e) => setFormGuest({ ...formGuest, amount: Number(e.target.value) })}
                      min={1000}
                      step={1000}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Petugas Kasir Yang Menalangi *</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formGuest.paid_by}
                      onChange={(e) => setFormGuest({ ...formGuest, paid_by: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Keterangan Tambahan *</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Contoh: Talangan ongkos taksi Blue Bird bandara atas permintaan tamu..."
                    value={formGuest.remark}
                    onChange={(e) => setFormGuest({ ...formGuest, remark: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setModalMode(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Posting ke Folio & Potong Kas Laci
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MODAL 3: BUAT MISCELLANEOUS SALES (PENGUNJUNG LUAR / AR)       */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {modalMode === 'create_misc' && (
        <div className="erp-modal-overlay" onClick={() => setModalMode(null)}>
          <div className="erp-modal" style={{ width: 560 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <DollarSign size={18} color="#059669" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Catat Misc. Sales (Layanan Pengunjung Non-Menginap)</span>
              </div>
              <button type="button" className="erp-btn-icon" onClick={() => setModalMode(null)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateMiscSale}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Pengunjung / Tamu Luar *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Nama lengkap pengunjung..."
                      value={formMisc.account_name}
                      onChange={(e) => setFormMisc({ ...formMisc, account_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">No. Telepon / HP</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="0812xxxx"
                      value={formMisc.phone}
                      onChange={(e) => setFormMisc({ ...formMisc, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Layanan / Objek Berbayar (Receivable Type) *</label>
                  <select
                    className="erp-select"
                    value={formMisc.receivable_type}
                    onChange={(e) => setFormMisc({ ...formMisc, receivable_type: e.target.value })}
                  >
                    <option value="Swimming Pool (Tiket Kolam Renang Pengunjung)">Tiket Kolam Renang Pengunjung</option>
                    <option value="Gym & Fitness Pass (Harian)">Gym & Fitness Pass (Harian)</option>
                    <option value="Business Center: Fax & Fotokopi">Business Center: Fax & Fotokopi</option>
                    <option value="Sewa Ruang Meeting Singkat (Hourly)">Sewa Ruang Meeting Singkat (Hourly)</option>
                    <option value="Internet Voucher Pass">Internet Voucher Pass</option>
                    <option value="Parkir Khusus / Valet Luar">Parkir Khusus / Valet Luar</option>
                    <option value="Layanan Lainnya">Layanan Lainnya</option>
                  </select>
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nominal Penjualan (Rp) *</label>
                    <input
                      type="number"
                      className="erp-input"
                      style={{ fontSize: 14, fontWeight: 700, color: '#059669' }}
                      value={formMisc.amount}
                      onChange={(e) => setFormMisc({ ...formMisc, amount: Number(e.target.value) })}
                      min={1000}
                      step={1000}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Metode Pembayaran *</label>
                    <select
                      className="erp-select"
                      value={formMisc.payment_type}
                      onChange={(e) => setFormMisc({ ...formMisc, payment_type: e.target.value })}
                    >
                      <option value="CASH">CASH (Tunai di Resepsionis)</option>
                      <option value="QRIS">QRIS / Digital Wallet</option>
                      <option value="EDC">Kartu Debit / EDC</option>
                      <option value="CITY_LEDGER">City Ledger / Corporate AR</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Keterangan / Catatan Struk</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Catatan tambahan yang akan tercetak di struk..."
                    value={formMisc.remark}
                    onChange={(e) => setFormMisc({ ...formMisc, remark: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setModalMode(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ background: '#059669', borderColor: '#059669' }}>
                  Simpan & Cetak Struk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MODAL 4: TAMBAH MASTER JENIS PAYOUT                            */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {modalMode === 'create_type' && (
        <div className="erp-modal-overlay" onClick={() => setModalMode(null)}>
          <div className="erp-modal" style={{ width: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Tag size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Tambah Master Jenis Payout</span>
              </div>
              <button type="button" className="erp-btn-icon" onClick={() => setModalMode(null)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreatePayoutType}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Kode Payout *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="PT-XXX"
                      value={formType.code}
                      onChange={(e) => setFormType({ ...formType, code: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nama Jenis Payout *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Contoh: Pembelian Air Galon"
                      value={formType.name}
                      onChange={(e) => setFormType({ ...formType, name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Kategori Peruntukan *</label>
                    <select
                      className="erp-select"
                      value={formType.category}
                      onChange={(e) => setFormType({ ...formType, category: e.target.value })}
                    >
                      <option value="property">Beban Properti (Operasional Hotel)</option>
                      <option value="guest">Talangan Tamu (Guest Room Bill)</option>
                      <option value="both">Keduanya (Property & Guest)</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nominal Acuan (Rp)</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formType.default_amount}
                      onChange={(e) => setFormType({ ...formType, default_amount: Number(e.target.value) })}
                      min={0}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Deskripsi / Kebijakan Pengeluaran</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Keterangan batasan atau otoritas persetujuan..."
                    value={formType.description}
                    onChange={(e) => setFormType({ ...formType, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setModalMode(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Simpan Jenis Payout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MODAL 5: VOID VOUCHER (PEMBATALAN DENGAN ALASAN WAJIB)        */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {modalMode === 'void_voucher' && selectedVoucherForVoid && (
        <div className="erp-modal-overlay" onClick={() => setModalMode(null)}>
          <div className="erp-modal" style={{ width: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#dc2626' }}>
                <AlertTriangle size={18} />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Batalkan (Void) Payout Voucher</span>
              </div>
              <button type="button" className="erp-btn-icon" onClick={() => setModalMode(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ background: '#fee2e2', padding: '12px 14px', borderRadius: 6, fontSize: 12, color: '#991b1b' }}>
                Anda akan membatalkan voucher <strong>{selectedVoucherForVoid.voucher_no}</strong> sebesar <strong>Rp {Number(selectedVoucherForVoid.total_amount).toLocaleString('id-ID')}</strong>.
                {selectedVoucherForVoid.voucher_type === 'guest_paid_out' && (
                  <div style={{ marginTop: 6, fontWeight: 600 }}>
                    PENTING: Transaksi talangan ini akan otomatis DIBALIKKAN (Reversal/Adjustment) dari Folio Tamu Kamar {selectedVoucherForVoid.room_number}.
                  </div>
                )}
              </div>

              <div className="erp-field">
                <label className="erp-label">Alasan Pembatalan (Void Reason) *</label>
                <textarea
                  className="erp-input"
                  rows={3}
                  placeholder="Sebutkan alasan pembatalan voucher kasir ini..."
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn" onClick={() => setModalMode(null)}>
                Kembali
              </button>
              <button
                type="button"
                className="erp-btn"
                style={{ background: '#dc2626', color: '#fff', borderColor: '#dc2626', fontWeight: 600 }}
                onClick={handleExecuteVoidVoucher}
              >
                Konfirmasi Batalkan (VOID)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MODAL 6: VOID MISC SALE                                        */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {modalMode === 'void_misc' && selectedMiscForVoid && (
        <div className="erp-modal-overlay" onClick={() => setModalMode(null)}>
          <div className="erp-modal" style={{ width: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#dc2626' }}>
                <AlertTriangle size={18} />
                <span style={{ fontSize: 15, fontWeight: 700 }}>Batalkan (Void) Struk Misc. Sale</span>
              </div>
              <button type="button" className="erp-btn-icon" onClick={() => setModalMode(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ background: '#fee2e2', padding: '12px 14px', borderRadius: 6, fontSize: 12, color: '#991b1b' }}>
                Anda akan membatalkan struk <strong>{selectedMiscForVoid.receipt_no}</strong> atas nama <strong>{selectedMiscForVoid.account_name}</strong> sebesar <strong>Rp {Number(selectedMiscForVoid.total_amount).toLocaleString('id-ID')}</strong>.
              </div>

              <div className="erp-field">
                <label className="erp-label">Alasan Pembatalan (Void Reason) *</label>
                <textarea
                  className="erp-input"
                  rows={3}
                  placeholder="Sebutkan alasan pembatalan struk penjualan ini..."
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn" onClick={() => setModalMode(null)}>
                Kembali
              </button>
              <button
                type="button"
                className="erp-btn"
                style={{ background: '#dc2626', color: '#fff', borderColor: '#dc2626', fontWeight: 600 }}
                onClick={handleExecuteVoidMisc}
              >
                Konfirmasi Batalkan (VOID)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

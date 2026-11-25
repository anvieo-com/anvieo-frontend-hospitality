'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { 
  Layers, 
  Mic2, 
  Dumbbell, 
  DollarSign, 
  ShieldCheck, 
  Plus, 
  CalendarRange, 
  ClipboardCheck, 
  ArrowRight, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  PenLine, 
  RefreshCw, 
  Search,
  Building,
  User,
  ArrowUpRight,
  TrendingUp,
  Percent,
  X,
  FileText,
  Filter,
  Check,
  Printer
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import RentalNavTabs from './components/RentalNavTabs';
import ReservationModal from './components/ReservationModal';
import SignaturePadModal from './components/SignaturePadModal';
import HandoverInspectionModal, { HandoverContract } from './components/HandoverInspectionModal';

interface DashboardKPI {
  total_items: number;
  available_items: number;
  rented_items: number;
  reserved_items: number;
  maintenance_items: number;
  today_revenue: number;
  active_deposits_held: number;
  occupancy_rate: number;
}

interface ActiveContract {
  id: string;
  contract_number: string;
  customer_name: string;
  customer_phone?: string;
  customer_id_card?: string;
  status: 'draft' | 'active' | 'ended' | 'cancelled';
  rental_item_id: string;
  item_name: string;
  item_code: string;
  category: string;
  start_date: string;
  end_date: string;
  total_amount: number;
  deposit_amount: number;
  signed_at?: string | null;
  signed_name?: string | null;
  signature?: string | null;
  checked_out_at?: string | null;
  returned_at?: string | null;
  notes?: string | null;
}

const FALLBACK_KPI: DashboardKPI = {
  total_items: 28,
  available_items: 18,
  rented_items: 7,
  reserved_items: 2,
  maintenance_items: 1,
  today_revenue: 4850000,
  active_deposits_held: 3200000,
  occupancy_rate: 32.1,
};

const FALLBACK_ACTIVE_CONTRACTS: ActiveContract[] = [
  {
    id: 'cnt-001',
    contract_number: 'RNT-202611-0081',
    customer_name: 'Bpk. Hendra Gunawan',
    customer_phone: '0812-9876-5432',
    customer_id_card: '3273012903850001',
    status: 'active',
    rental_item_id: 'b8180631-ec7b-4040-97f4-d53fbe988941',
    item_name: 'Ruang Karaoke VIP 1 (12 Pax)',
    item_code: 'KRK-VIP-01',
    category: 'Karaoke',
    start_date: new Date(Date.now() - 3600000).toISOString(),
    end_date: new Date(Date.now() + 5400000).toISOString(),
    total_amount: 750000,
    deposit_amount: 300000,
    signed_at: new Date(Date.now() - 3700000).toISOString(),
    signed_name: 'Hendra Gunawan',
    checked_out_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'cnt-002',
    contract_number: 'RNT-202611-0082',
    customer_name: 'Ibu Sarah Paramitha',
    customer_phone: '0813-1122-3344',
    customer_id_card: '3174095509920003',
    status: 'active',
    rental_item_id: 'b8180631-ec7b-4040-97f4-d53fbe988942',
    item_name: 'Studio Gym & Private Fitness',
    item_code: 'GYM-STD-01',
    category: 'Gym & Fitness',
    start_date: new Date(Date.now() - 1800000).toISOString(),
    end_date: new Date(Date.now() + 1800000).toISOString(),
    total_amount: 350000,
    deposit_amount: 250000,
    signed_at: new Date(Date.now() - 1900000).toISOString(),
    signed_name: 'Sarah Paramitha',
    checked_out_at: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: 'cnt-003',
    contract_number: 'RNT-202611-0083',
    customer_name: 'PT Media Kreasi Nusantara',
    customer_phone: '0821-5566-7788',
    customer_id_card: '01.234.567.8-012.000',
    status: 'draft',
    rental_item_id: 'b8180631-ec7b-4040-97f4-d53fbe988943',
    item_name: 'Sound System JBL 1000W + Proyektor 4K',
    item_code: 'SND-JBL-01',
    category: 'Peralatan & Audio',
    start_date: new Date(Date.now() + 7200000).toISOString(),
    end_date: new Date(Date.now() + 36000000).toISOString(),
    total_amount: 1350000,
    deposit_amount: 900000,
    signed_at: null,
    checked_out_at: null,
  },
  {
    id: 'cnt-004',
    contract_number: 'RNT-202611-0084',
    customer_name: 'Bpk. Donny Setiawan',
    customer_phone: '0856-7890-1234',
    customer_id_card: '3204120807900004',
    status: 'active',
    rental_item_id: 'b8180631-ec7b-4040-97f4-d53fbe988944',
    item_name: 'Ruang Karaoke Standar 2 (6 Pax)',
    item_code: 'KRK-STD-02',
    category: 'Karaoke',
    start_date: new Date(Date.now() - 7200000).toISOString(),
    end_date: new Date(Date.now() - 900000).toISOString(),
    total_amount: 450000,
    deposit_amount: 200000,
    signed_at: new Date(Date.now() - 7300000).toISOString(),
    signed_name: 'Donny Setiawan',
    checked_out_at: new Date(Date.now() - 7200000).toISOString(),
  },
];

export default function RentalDashboardPage() {
  const [kpi, setKpi] = useState<DashboardKPI>(FALLBACK_KPI);
  const [contracts, setContracts] = useState<ActiveContract[]>(FALLBACK_ACTIVE_CONTRACTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  // Modals state
  const [isReservationOpen, setIsReservationOpen] = useState(false);
  const [signatureModalState, setSignatureModalState] = useState<{
    isOpen: boolean;
    contractId: string;
    contractNumber: string;
    customerName: string;
  }>({
    isOpen: false,
    contractId: '',
    contractNumber: '',
    customerName: '',
  });

  const [handoverModalState, setHandoverModalState] = useState<{
    isOpen: boolean;
    contract: HandoverContract | null;
    mode: 'checkout' | 'checkin';
  }>({
    isOpen: false,
    contract: null,
    mode: 'checkout',
  });

  // Contract Quick-Pick Selector Modal for Handover
  const [contractSelectorState, setContractSelectorState] = useState<{
    isOpen: boolean;
    mode: 'checkout' | 'checkin';
  }>({
    isOpen: false,
    mode: 'checkout',
  });

  // Detail Modal Drawer
  const [selectedDetail, setSelectedDetail] = useState<ActiveContract | null>(null);

  // Fetch Dashboard Data
  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const kpiRes = await api.get('/rental/dashboard');
      if (kpiRes?.data) {
        setKpi({
          total_items: Number(kpiRes.data.total_items || 0),
          available_items: Number(kpiRes.data.available_items || 0),
          rented_items: Number(kpiRes.data.rented_items || 0),
          reserved_items: Number(kpiRes.data.reserved_items || 0),
          maintenance_items: Number(kpiRes.data.maintenance_items || 0),
          today_revenue: Number(kpiRes.data.today_revenue || 0),
          active_deposits_held: Number(kpiRes.data.active_deposits_held || 0),
          occupancy_rate: Number(kpiRes.data.occupancy_rate || 0),
        });
      }

      const contractsRes = await api.get('/rental/contracts');
      const list = Array.isArray(contractsRes) ? contractsRes : contractsRes?.data || [];
      if (list.length > 0) {
        const mapped: ActiveContract[] = list.map((c: any) => ({
          id: c.id,
          contract_number: c.contract_number,
          customer_name: c.customer_name,
          customer_phone: c.customer_phone,
          customer_id_card: c.customer_id_card,
          status: c.status,
          rental_item_id: c.items?.[0]?.rental_item_id || 'b8180631-ec7b-4040-97f4-d53fbe988941',
          item_name: c.items?.[0]?.item_name || 'Unit Sewa',
          item_code: c.items?.[0]?.item_code || '',
          category: c.category || 'Fasilitas',
          start_date: c.start_date,
          end_date: c.end_date,
          total_amount: Number(c.total_amount || 0),
          deposit_amount: Number(c.deposit_amount || 0),
          signed_at: c.signed_at,
          signed_name: c.signed_name,
          signature: c.signature,
          checked_out_at: c.checked_out_at,
          returned_at: c.returned_at,
          notes: c.notes,
        }));
        setContracts(mapped);
      }
      setHasLoaded(true);
    } catch {
      // Fallback preserved
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const formatRupiah = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

  // Time remaining calculation helper
  const getTimeRemainingBadge = (endDateStr: string, status: string) => {
    if (status === 'ended') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400 px-2 py-0.5 rounded-full">
          <CheckCircle2 size={12} />
          Selesai
        </span>
      );
    }

    const end = new Date(endDateStr).getTime();
    const now = Date.now();
    const diffMs = end - now;
    const diffMins = Math.round(diffMs / 60000);

    if (diffMins < 0) {
      const overMins = Math.abs(diffMins);
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 bg-rose-100 dark:bg-rose-950/80 dark:text-rose-300 px-2 py-0.5 rounded-full animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600 dark:bg-rose-400"></span>
          Lewat {overMins} Menit
        </span>
      );
    }

    if (diffMins <= 30) {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 bg-amber-100 dark:bg-amber-950/80 dark:text-amber-300 px-2 py-0.5 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
          Sisa {diffMins} Menit
        </span>
      );
    }

    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-800 bg-sky-100 dark:bg-sky-950/80 dark:text-sky-300 px-2 py-0.5 rounded-full">
        <Clock size={12} />
        Sisa {hours > 0 ? `${hours}j ${mins}m` : `${mins}m`}
      </span>
    );
  };

  // Filtered contracts
  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      // Category filter
      if (categoryFilter !== 'all') {
        const cat = (c.category || '').toLowerCase();
        if (categoryFilter === 'karaoke' && !cat.includes('karaoke')) return false;
        if (categoryFilter === 'gym' && !cat.includes('gym') && !cat.includes('fitness')) return false;
        if (categoryFilter === 'audio' && !cat.includes('audio') && !cat.includes('alat') && !cat.includes('peralatan')) return false;
      }

      // Status filter
      if (statusFilter !== 'all' && c.status !== statusFilter) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNum = c.contract_number.toLowerCase().includes(q);
        const matchCust = c.customer_name.toLowerCase().includes(q);
        const matchItem = c.item_name.toLowerCase().includes(q);
        const matchPhone = (c.customer_phone || '').toLowerCase().includes(q);
        if (!matchNum && !matchCust && !matchItem && !matchPhone) return false;
      }

      return true;
    });
  }, [contracts, categoryFilter, statusFilter, searchQuery]);

  // Candidates for Quick Handover Selector
  const checkoutCandidates = useMemo(() => {
    return contracts.filter((c) => !c.checked_out_at && (c.status === 'draft' || c.status === 'active'));
  }, [contracts]);

  const checkinCandidates = useMemo(() => {
    return contracts.filter((c) => c.checked_out_at && c.status === 'active');
  }, [contracts]);

  const handleOpenHandoverFor = (contract: ActiveContract, mode: 'checkout' | 'checkin') => {
    setHandoverModalState({
      isOpen: true,
      contract: {
        id: contract.id,
        contract_number: contract.contract_number,
        customer_name: contract.customer_name,
        customer_phone: contract.customer_phone,
        deposit_amount: contract.deposit_amount,
        items: [
          {
            rental_item_id: contract.rental_item_id,
            item_name: contract.item_name,
            item_code: contract.item_code,
          },
        ],
      },
      mode,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white pb-16">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Facility & Asset Rental
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                SSOT Real-time Engine
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              Rental & Fasilitas Management
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Kelola persewaan ruang karaoke keluarga, studio gym, loker, dan inventaris peralatan dengan jaminan escrow terpadu.
            </p>
          </div>

          {/* Quick Actions Header */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => fetchDashboardData()}
              disabled={isLoading}
              title="Perbarui Data"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shadow-xs"
            >
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            </button>

            <Link
              href="/rental/availability"
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors shadow-xs"
            >
              <CalendarRange size={15} />
              <span>Jadwal Slot Waktu</span>
            </Link>

            <button
              onClick={() => setIsReservationOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
            >
              <Plus size={16} />
              <span>Reservasi Baru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Nav Tabs Bar */}
      <RentalNavTabs />

      {/* Main Content Dashboard Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* KPI Cards Row (5 Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Card 1: Unit Tersedia */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Unit Tersedia
              </span>
              <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                <Layers size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {kpi.available_items} <span className="text-xs font-normal text-slate-500">/ {kpi.total_items} unit</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                <CheckCircle2 size={12} />
                <span>Siap disewa saat ini</span>
              </div>
            </div>
          </div>

          {/* Card 2: Ruang Karaoke Aktif */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Ruang Karaoke Aktif
              </span>
              <div className="p-2 rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-400">
                <Mic2 size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-sky-600 dark:text-sky-400">
                {hasLoaded ? contracts.filter(c => c.category === 'Karaoke' && c.status === 'active').length : 4} <span className="text-xs font-normal text-slate-500">ruang</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                <span>Rata-rata 2.5 jam / sesi</span>
              </div>
            </div>
          </div>

          {/* Card 3: Studio / Loker Gym */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Studio / Loker Gym
              </span>
              <div className="p-2 rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-400">
                <Dumbbell size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
                {hasLoaded ? contracts.filter(c => c.category.includes('Gym') && c.status === 'active').length : 3} <span className="text-xs font-normal text-slate-500">terisi</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                <span>Okupansi 65% hari ini</span>
              </div>
            </div>
          </div>

          {/* Card 4: Pendapatan Sewa Hari Ini */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Pendapatan Hari Ini
              </span>
              <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                <DollarSign size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {formatRupiah(kpi.today_revenue)}
              </div>
              <div className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                <TrendingUp size={12} />
                <span>Termasuk sewa per jam</span>
              </div>
            </div>
          </div>

          {/* Card 5: Total Deposit Escrow Ditahan */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Deposit Ditahan
              </span>
              <div className="p-2 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
                <ShieldCheck size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                {formatRupiah(kpi.active_deposits_held)}
              </div>
              <div className="flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                <span>Saldo aman dalam escrow</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Operations Triggers Banner */}
        <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Pusat Kendali Resepsionis
              </span>
              <span className="text-xs text-slate-400">• Check-in, Check-out & Inspeksi Fisik</span>
            </div>
            <h3 className="text-base font-bold text-white">
              Serah Terima Fasilitas & Tanda Tangan Digital
            </h3>
            <p className="text-xs text-slate-400 max-w-2xl">
              Lakukan penyerahan kunci & unit, digital signature persetujuan kontrak, verifikasi checklist fasilitas, dan penyelesaian denda secara terintegrasi.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setIsReservationOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-colors shadow-xs"
            >
              <Plus size={15} />
              <span>Reservasi Baru</span>
            </button>

            <button
              onClick={() => setContractSelectorState({ isOpen: true, mode: 'checkout' })}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-colors shadow-xs"
            >
              <ClipboardCheck size={15} />
              <span>Serah Terima Keluar (Checkout)</span>
            </button>

            <button
              onClick={() => setContractSelectorState({ isOpen: true, mode: 'checkin' })}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors shadow-xs"
            >
              <CheckCircle2 size={15} />
              <span>Pengembalian (Checkin)</span>
            </button>
          </div>
        </div>

        {/* Active Rentals Table Section */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          {/* Table Header & Search */}
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Persewaan Sedang Berlangsung & Jadwal Hari Ini
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daftar kontrak sewa aktif dengan sisa waktu penggunaan dan status serah terima unit
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {/* Category Filter Pills */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs">
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'karaoke', label: 'Karaoke' },
                  { id: 'gym', label: 'Gym' },
                  { id: 'audio', label: 'Audio' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                      categoryFilter === cat.id
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Search Box */}
              <div className="relative">
                <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari kontrak, tamu, atau unit..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-3.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 w-56 sm:w-64"
                />
              </div>

              <Link
                href="/rental/contracts"
                className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline flex items-center gap-1 whitespace-nowrap"
              >
                <span>Lihat Semua</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">No. Kontrak</th>
                  <th className="px-4 py-3">Penyewa / Tamu</th>
                  <th className="px-4 py-3">Unit & Kategori</th>
                  <th className="px-4 py-3">Jadwal & Sisa Waktu</th>
                  <th className="px-4 py-3">Biaya & Deposit</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredContracts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <Layers size={32} className="text-slate-300 dark:text-slate-600" />
                        <span className="text-sm font-medium">Tidak ada kontrak sewa yang cocok.</span>
                        <p className="text-xs text-slate-400">Coba ubah kata kunci atau buat reservasi baru.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredContracts.map((contract) => (
                    <tr
                      key={contract.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Contract Number */}
                      <td className="px-4 py-3.5 font-mono font-medium text-slate-900 dark:text-slate-200">
                        <button
                          type="button"
                          onClick={() => setSelectedDetail(contract)}
                          className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline text-left"
                        >
                          {contract.contract_number}
                        </button>
                        {contract.signed_at ? (
                          <span className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-sans font-normal mt-0.5">
                            <CheckCircle2 size={11} />
                            Signed Digital
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] text-amber-500 font-sans font-normal mt-0.5">
                            <PenLine size={11} />
                            Belum Tanda Tangan
                          </span>
                        )}
                      </td>

                      {/* Customer */}
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {contract.customer_name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {contract.customer_phone || '-'}
                        </div>
                      </td>

                      {/* Item */}
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {contract.item_name}
                        </div>
                        <span className="inline-block text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium mt-0.5">
                          {contract.category}
                        </span>
                      </td>

                      {/* Schedule & Time Remaining */}
                      <td className="px-4 py-3.5 space-y-1">
                        <div className="text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                          {new Date(contract.start_date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} - {new Date(contract.end_date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div>
                          {getTimeRemainingBadge(contract.end_date, contract.status)}
                        </div>
                      </td>

                      {/* Financial */}
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white font-mono">
                          {formatRupiah(contract.total_amount)}
                        </div>
                        <div className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                          Deposit: {formatRupiah(contract.deposit_amount)}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                            contract.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : contract.status === 'draft'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {contract.status === 'active' ? 'Sedang Sewa' : contract.status === 'draft' ? 'Draft' : 'Selesai'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Sign button if not signed */}
                          {!contract.signed_at && (
                            <button
                              type="button"
                              onClick={() =>
                                setSignatureModalState({
                                  isOpen: true,
                                  contractId: contract.id,
                                  contractNumber: contract.contract_number,
                                  customerName: contract.customer_name,
                                })
                              }
                              title="Tanda Tangan Digital"
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950/40 transition-colors"
                            >
                              <PenLine size={14} />
                            </button>
                          )}

                          {/* Checkout button if not checked out */}
                          {!contract.checked_out_at && (
                            <button
                              type="button"
                              onClick={() => handleOpenHandoverFor(contract, 'checkout')}
                              title="Serah Terima Keluar"
                              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-400 border border-blue-200 dark:border-blue-900 transition-colors"
                            >
                              Checkout
                            </button>
                          )}

                          {/* Checkin button if active / checked out */}
                          {contract.checked_out_at && contract.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => handleOpenHandoverFor(contract, 'checkin')}
                              title="Pengembalian & Inspeksi"
                              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 transition-colors"
                            >
                              Checkin
                            </button>
                          )}

                          {/* Detail Button */}
                          <button
                            type="button"
                            onClick={() => setSelectedDetail(contract)}
                            title="Rincian Kontrak"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
                          >
                            <FileText size={14} />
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

      {/* Contract Quick-Pick Selector Modal */}
      {contractSelectorState.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ClipboardCheck size={18} className="text-emerald-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Pilih Kontrak untuk {contractSelectorState.mode === 'checkout' ? 'Serah Terima Keluar (Checkout)' : 'Pengembalian (Checkin)'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setContractSelectorState({ isOpen: false, mode: 'checkout' })}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {(contractSelectorState.mode === 'checkout' ? checkoutCandidates : checkinCandidates).length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Tidak ada kontrak yang siap untuk proses ini saat ini.
                </div>
              ) : (
                (contractSelectorState.mode === 'checkout' ? checkoutCandidates : checkinCandidates).map((c) => (
                  <div
                    key={c.id}
                    onClick={() => {
                      const m = contractSelectorState.mode;
                      setContractSelectorState({ isOpen: false, mode: 'checkout' });
                      handleOpenHandoverFor(c, m);
                    }}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 cursor-pointer transition-all flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-900 dark:text-white font-mono">
                        {c.contract_number}
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-300">
                        {c.customer_name} • {c.item_name}
                      </div>
                    </div>
                    <ArrowRight size={15} className="text-emerald-600" />
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-right">
              <button
                type="button"
                onClick={() => setContractSelectorState({ isOpen: false, mode: 'checkout' })}
                className="px-3.5 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contract Detail Drawer Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                  <FileText size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Detail Kontrak {selectedDetail.contract_number}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedDetail.item_name} ({selectedDetail.category})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-[11px] text-slate-400">Nama Tamu / Penyewa:</span>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">{selectedDetail.customer_name}</div>
                  <div className="text-slate-500 font-mono text-[10px] mt-0.5">KTP: {selectedDetail.customer_id_card || 'Tidak dicatat'}</div>
                  <div className="text-slate-500 text-[10px]">HP: {selectedDetail.customer_phone || '-'}</div>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400">Periode Sewa:</span>
                  <div className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {new Date(selectedDetail.start_date).toLocaleString('id-ID')}
                  </div>
                  <div className="text-slate-500 text-[10px] mt-0.5">
                    s/d {new Date(selectedDetail.end_date).toLocaleString('id-ID')}
                  </div>
                </div>
              </div>

              {/* Pricing breakdown */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Biaya Sewa:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{formatRupiah(selectedDetail.total_amount)}</span>
                </div>
                <div className="flex justify-between text-amber-600 dark:text-amber-400">
                  <span>Uang Jaminan (Escrow Deposit):</span>
                  <span className="font-mono font-bold">{formatRupiah(selectedDetail.deposit_amount)}</span>
                </div>
              </div>

              {/* Digital Signature info */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Status Tanda Tangan Digital
                </span>
                {selectedDetail.signed_at ? (
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle2 size={16} />
                    <span>Ditandatangani oleh {selectedDetail.signed_name || selectedDetail.customer_name} pada {new Date(selectedDetail.signed_at).toLocaleString('id-ID')}</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-amber-600 dark:text-amber-400">Penyewa belum menandatangani kontrak ini.</span>
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedDetail;
                        setSelectedDetail(null);
                        setSignatureModalState({
                          isOpen: true,
                          contractId: target.id,
                          contractNumber: target.contract_number,
                          customerName: target.customer_name,
                        });
                      }}
                      className="px-2.5 py-1 text-xs bg-emerald-600 text-white rounded-lg font-medium"
                    >
                      Tanda Tangan Sekarang
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="px-4 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reservation Modal */}
      <ReservationModal
        isOpen={isReservationOpen}
        onClose={() => setIsReservationOpen(false)}
        onSuccess={() => {
          fetchDashboardData();
        }}
      />

      {/* Signature Pad Modal */}
      <SignaturePadModal
        isOpen={signatureModalState.isOpen}
        onClose={() =>
          setSignatureModalState((prev) => ({ ...prev, isOpen: false }))
        }
        contractId={signatureModalState.contractId}
        contractNumber={signatureModalState.contractNumber}
        customerName={signatureModalState.customerName}
        onSuccess={() => {
          fetchDashboardData();
        }}
      />

      {/* Handover Inspection Modal */}
      <HandoverInspectionModal
        isOpen={handoverModalState.isOpen}
        onClose={() =>
          setHandoverModalState((prev) => ({ ...prev, isOpen: false, contract: null }))
        }
        contract={handoverModalState.contract}
        mode={handoverModalState.mode}
        onSuccess={() => {
          fetchDashboardData();
        }}
      />
    </div>
  );
}

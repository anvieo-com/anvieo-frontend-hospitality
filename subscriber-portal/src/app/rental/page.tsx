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
  Percent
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
  checked_out_at?: string | null;
  returned_at?: string | null;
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
    status: 'active',
    rental_item_id: 'b8180631-ec7b-4040-97f4-d53fbe988941',
    item_name: 'Ruang Karaoke VIP 1 (12 Pax)',
    item_code: 'KRK-VIP-01',
    category: 'Karaoke',
    start_date: new Date(Date.now() - 3600000).toISOString(),
    end_date: new Date(Date.now() + 5400000).toISOString(), // ~1.5 hours left
    total_amount: 750000,
    deposit_amount: 300000,
    signed_at: new Date(Date.now() - 3700000).toISOString(),
    checked_out_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'cnt-002',
    contract_number: 'RNT-202611-0082',
    customer_name: 'Ibu Sarah Paramitha',
    customer_phone: '0813-1122-3344',
    status: 'active',
    rental_item_id: 'b8180631-ec7b-4040-97f4-d53fbe988942',
    item_name: 'Studio Gym & Private Fitness',
    item_code: 'GYM-STD-01',
    category: 'Gym & Fitness',
    start_date: new Date(Date.now() - 1800000).toISOString(),
    end_date: new Date(Date.now() + 1800000).toISOString(), // ~30 min left
    total_amount: 350000,
    deposit_amount: 250000,
    signed_at: new Date(Date.now() - 1900000).toISOString(),
    checked_out_at: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: 'cnt-003',
    contract_number: 'RNT-202611-0083',
    customer_name: 'PT Media Kreasi Nusantara',
    customer_phone: '0821-5566-7788',
    status: 'draft',
    rental_item_id: 'b8180631-ec7b-4040-97f4-d53fbe988943',
    item_name: 'Sound System JBL 1000W + Proyektor Epson 4K',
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
    status: 'active',
    rental_item_id: 'b8180631-ec7b-4040-97f4-d53fbe988944',
    item_name: 'Ruang Karaoke Standar 2 (6 Pax)',
    item_code: 'KRK-STD-02',
    category: 'Karaoke',
    start_date: new Date(Date.now() - 7200000).toISOString(),
    end_date: new Date(Date.now() - 900000).toISOString(), // Overdue 15 mins!
    total_amount: 450000,
    deposit_amount: 200000,
    signed_at: new Date(Date.now() - 7300000).toISOString(),
    checked_out_at: new Date(Date.now() - 7200000).toISOString(),
  },
];

export default function RentalDashboardPage() {
  const [kpi, setKpi] = useState<DashboardKPI>(FALLBACK_KPI);
  const [contracts, setContracts] = useState<ActiveContract[]>(FALLBACK_ACTIVE_CONTRACTS);
  const [searchQuery, setSearchQuery] = useState('');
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

  // Fetch Dashboard Data
  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      // 1. Fetch KPI overview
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

      // 2. Fetch contracts
      const contractsRes = await api.get('/rental/contracts');
      const list = Array.isArray(contractsRes) ? contractsRes : contractsRes?.data || [];
      if (list.length > 0) {
        const mapped: ActiveContract[] = list.map((c: any) => ({
          id: c.id,
          contract_number: c.contract_number,
          customer_name: c.customer_name,
          customer_phone: c.customer_phone,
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
          checked_out_at: c.checked_out_at,
          returned_at: c.returned_at,
        }));
        setContracts(mapped);
      }
      setHasLoaded(true);
    } catch {
      // Fallback kept on error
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
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700 bg-rose-100 dark:bg-rose-950 dark:text-rose-400 px-2 py-0.5 rounded-full animate-pulse">
          <Clock size={12} />
          Lewat {overMins >= 60 ? `${Math.floor(overMins / 60)}j ${overMins % 60}m` : `${overMins} menit`}
        </span>
      );
    }

    if (diffMins < 30) {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-100 dark:bg-amber-950 dark:text-amber-400 px-2 py-0.5 rounded-full">
          <Clock size={12} />
          Sisa {diffMins} menit
        </span>
      );
    }

    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-400 px-2 py-0.5 rounded-full">
        <Clock size={12} />
        Sisa {hours}j {mins > 0 ? `${mins}m` : ''}
      </span>
    );
  };

  // Filtered contracts
  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.contract_number.toLowerCase().includes(q) ||
        c.customer_name.toLowerCase().includes(q) ||
        c.item_name.toLowerCase().includes(q)
      );
    });
  }, [contracts, searchQuery]);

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
              Kelola persewaan ruang karaoke keluarga, studio gym, loker, dan inventaris peralatan dengan jaminan escrow.
            </p>
          </div>

          {/* Quick Actions Header */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => fetchDashboardData()}
              disabled={isLoading}
              title="Perbarui Data"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
            >
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            </button>

            <Link
              href="/rental/availability"
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors shadow-xs"
            >
              <CalendarRange size={15} />
              <span>Lihat Jadwal Slot</span>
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
                <span>Siap digunakan saat ini</span>
              </div>
            </div>
          </div>

          {/* Card 2: Karaoke Sedang Digunakan */}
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
                <span>Rata-rata 2.5 jam/sesi</span>
              </div>
            </div>
          </div>

          {/* Card 3: Gym & Studio Terisi */}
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
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Operasional Cepat Meja Resepsionis
            </span>
            <h3 className="text-base font-bold text-white">
              Pusat Kendali Check-in, Check-out & Inspeksi Fisik
            </h3>
            <p className="text-xs text-slate-400 max-w-2xl">
              Lakukan serah terima kunci & unit, digital signature persetujuan kontrak, verifikasi checklist fasilitas, dan penyelesaian denda secara terintegrasi.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setIsReservationOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
            >
              <Plus size={15} />
              <span>Reservasi Baru</span>
            </button>

            <button
              onClick={() => {
                // Open checkout for first active or draft contract
                const target = contracts.find((c) => !c.checked_out_at) || contracts[0];
                if (target) {
                  setHandoverModalState({
                    isOpen: true,
                    contract: {
                      id: target.id,
                      contract_number: target.contract_number,
                      customer_name: target.customer_name,
                      deposit_amount: target.deposit_amount,
                      items: [{ rental_item_id: target.rental_item_id, item_name: target.item_name, item_code: target.item_code }],
                    },
                    mode: 'checkout',
                  });
                }
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-colors"
            >
              <ClipboardCheck size={15} />
              <span>Serah Terima Keluar (Checkout)</span>
            </button>

            <button
              onClick={() => {
                // Open checkin for active contract
                const target = contracts.find((c) => c.status === 'active') || contracts[0];
                if (target) {
                  setHandoverModalState({
                    isOpen: true,
                    contract: {
                      id: target.id,
                      contract_number: target.contract_number,
                      customer_name: target.customer_name,
                      deposit_amount: target.deposit_amount,
                      items: [{ rental_item_id: target.rental_item_id, item_name: target.item_name, item_code: target.item_code }],
                    },
                    mode: 'checkin',
                  });
                }
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            >
              <CheckCircle2 size={15} />
              <span>Pengembalian (Checkin)</span>
            </button>
          </div>
        </div>

        {/* Active Rentals Table Section */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          {/* Table Header & Search */}
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Persewaan Sedang Berlangsung & Jadwal Hari Ini
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daftar kontrak sewa aktif dengan sisa waktu penggunaan dan status serah terima
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari kontrak, tamu, atau unit..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-3.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 w-64"
                />
              </div>

              <Link
                href="/rental/contracts"
                className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline flex items-center gap-1 whitespace-nowrap"
              >
                <span>Lihat Semua Kontrak</span>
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
                  <th className="px-4 py-3">Total Biaya & Deposit</th>
                  <th className="px-4 py-3">Status Kontrak</th>
                  <th className="px-4 py-3 text-right">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredContracts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      Tidak ada kontrak sewa yang cocok dengan pencarian.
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
                        {contract.contract_number}
                        {contract.signed_at ? (
                          <span className="block text-[10px] text-emerald-600 dark:text-emerald-400 font-sans font-normal">
                            Signed Digital
                          </span>
                        ) : (
                          <span className="block text-[10px] text-amber-500 font-sans font-normal">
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
                        <span className="inline-block text-[10px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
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
                        <div className="text-[10px] text-amber-600 dark:text-amber-400">
                          Dep: {formatRupiah(contract.deposit_amount)}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                            contract.status === 'active'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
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
                              onClick={() =>
                                setHandoverModalState({
                                  isOpen: true,
                                  contract: {
                                    id: contract.id,
                                    contract_number: contract.contract_number,
                                    customer_name: contract.customer_name,
                                    deposit_amount: contract.deposit_amount,
                                    items: [
                                      {
                                        rental_item_id: contract.rental_item_id,
                                        item_name: contract.item_name,
                                        item_code: contract.item_code,
                                      },
                                    ],
                                  },
                                  mode: 'checkout',
                                })
                              }
                              title="Serah Terima Keluar"
                              className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-400 border border-blue-200 dark:border-blue-900 transition-colors"
                            >
                              Checkout
                            </button>
                          )}

                          {/* Checkin button if active / checked out */}
                          {contract.checked_out_at && contract.status === 'active' && (
                            <button
                              type="button"
                              onClick={() =>
                                setHandoverModalState({
                                  isOpen: true,
                                  contract: {
                                    id: contract.id,
                                    contract_number: contract.contract_number,
                                    customer_name: contract.customer_name,
                                    deposit_amount: contract.deposit_amount,
                                    items: [
                                      {
                                        rental_item_id: contract.rental_item_id,
                                        item_name: contract.item_name,
                                        item_code: contract.item_code,
                                      },
                                    ],
                                  },
                                  mode: 'checkin',
                                })
                              }
                              title="Pengembalian & Inspeksi"
                              className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 transition-colors"
                            >
                              Checkin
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
        </div>
      </div>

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

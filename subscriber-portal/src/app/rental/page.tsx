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

  const [contractSelectorState, setContractSelectorState] = useState<{
    isOpen: boolean;
    mode: 'checkout' | 'checkin';
  }>({
    isOpen: false,
    mode: 'checkout',
  });

  const [selectedDetail, setSelectedDetail] = useState<ActiveContract | null>(null);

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
      // Fallback
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const formatRupiah = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

  const getTimeRemainingBadge = (endDateStr: string, status: string) => {
    if (status === 'ended') {
      return <span className="chip" style={{ background: 'var(--surface-hover)', color: 'var(--text-sub)' }}>Selesai</span>;
    }

    const end = new Date(endDateStr).getTime();
    const now = Date.now();
    const diffMs = end - now;
    const diffMins = Math.round(diffMs / 60000);

    if (diffMins < 0) {
      const overMins = Math.abs(diffMins);
      return <span className="chip chip-danger" style={{ fontWeight: 700 }}>Lewat {overMins} Menit</span>;
    }

    if (diffMins <= 30) {
      return <span className="chip chip-warning" style={{ fontWeight: 700 }}>Sisa {diffMins} Menit</span>;
    }

    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return (
      <span className="chip chip-info">
        <Clock size={11} style={{ marginRight: 3 }} />
        {hours > 0 ? `${hours}j ${mins}m` : `${mins}m`}
      </span>
    );
  };

  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      if (categoryFilter !== 'all') {
        const cat = (c.category || '').toLowerCase();
        if (categoryFilter === 'karaoke' && !cat.includes('karaoke')) return false;
        if (categoryFilter === 'gym' && !cat.includes('gym') && !cat.includes('fitness')) return false;
        if (categoryFilter === 'audio' && !cat.includes('audio') && !cat.includes('alat') && !cat.includes('peralatan')) return false;
      }

      if (statusFilter !== 'all' && c.status !== statusFilter) {
        return false;
      }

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
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarRange size={18} color="var(--brand, #2563eb)" />
            <span>Rental &amp; Fasilitas Management</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Manajemen Persewaan Ruang Karaoke, Studio Gym, Loker &amp; Peralatan Acara
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn erp-btn-secondary"
            onClick={() => fetchDashboardData()}
            disabled={isLoading}
            title="Refresh Data"
          >
            <RefreshCw size={14} className={isLoading ? 'erp-spin' : ''} />
            <span>Refresh</span>
          </button>

          <Link
            href="/rental/availability"
            className="erp-btn erp-btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            <CalendarRange size={14} />
            <span>Jadwal Slot</span>
          </Link>

          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={() => setIsReservationOpen(true)}
          >
            <Plus size={14} />
            <span>Reservasi Baru</span>
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="erp-scroll">
        <RentalNavTabs />

        {/* KPI Mini Stats Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Unit Tersedia</span>
              <Layers size={16} color="#10b981" />
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {kpi.available_items} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-faint)' }}>/ {kpi.total_items} unit</span>
            </div>
            <div style={{ fontSize: 11, color: '#10b981', marginTop: 2, fontWeight: 600 }}>Siap disewa hari ini</div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Karaoke Aktif</span>
              <Mic2 size={16} color="#0284c7" />
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#0284c7', marginTop: 4 }}>
              {hasLoaded ? contracts.filter(c => c.category === 'Karaoke' && c.status === 'active').length : 4} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-faint)' }}>ruang</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Rata-rata 2.5 jam/sesi</div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Studio / Loker Gym</span>
              <Dumbbell size={16} color="#8b5cf6" />
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#8b5cf6', marginTop: 4 }}>
              {hasLoaded ? contracts.filter(c => c.category.includes('Gym') && c.status === 'active').length : 3} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-faint)' }}>terisi</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Okupansi 65% hari ini</div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Pendapatan Hari Ini</span>
              <DollarSign size={16} color="#10b981" />
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
              {formatRupiah(kpi.today_revenue)}
            </div>
            <div style={{ fontSize: 11, color: '#10b981', marginTop: 2, fontWeight: 600 }}>Sewa per jam &amp; harian</div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Deposit Escrow</span>
              <ShieldCheck size={16} color="#d97706" />
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#d97706', marginTop: 4 }}>
              {formatRupiah(kpi.active_deposits_held)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Saldo jaminan aman</div>
          </div>
        </div>

        {/* Quick Operations Banner */}
        <div 
          className="erp-card" 
          style={{
            padding: '14px 18px',
            marginBottom: 16,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--brand)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <ClipboardCheck size={14} />
              <span>Pusat Kendali Resepsionis</span>
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', marginTop: 2 }}>
              Serah Terima Fasilitas &amp; Tanda Tangan Digital
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Lakukan penyerahan unit keluar (checkout), pengembalian (checkin), digital signature, serta klaim denda secara cepat.
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="erp-btn erp-btn-secondary"
              onClick={() => setContractSelectorState({ isOpen: true, mode: 'checkout' })}
            >
              <ClipboardCheck size={14} />
              <span>Checkout Keluar</span>
            </button>
            <button
              type="button"
              className="erp-btn erp-btn-secondary"
              onClick={() => setContractSelectorState({ isOpen: true, mode: 'checkin' })}
            >
              <CheckCircle2 size={14} />
              <span>Checkin Kembali</span>
            </button>
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={() => setIsReservationOpen(true)}
            >
              <Plus size={14} />
              <span>Reservasi Baru</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div 
          className="erp-card" 
          style={{
            padding: '12px 16px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          {/* Category Filter Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'Semua Fasilitas' },
              { id: 'karaoke', label: 'Karaoke' },
              { id: 'gym', label: 'Gym & Fitness' },
              { id: 'audio', label: 'Audio & Alat' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`erp-btn erp-btn-sm ${categoryFilter === cat.id ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', minWidth: 260, flex: 1, maxWidth: 360 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              type="text"
              className="erp-input"
              style={{ paddingLeft: 34, height: 32, fontSize: 12 }}
              placeholder="Cari no. kontrak, tamu, atau unit..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Active Rentals Table */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="erp-card-label">
              <CalendarRange size={14} />
              <span>Persewaan Sedang Berlangsung &amp; Jadwal Hari Ini</span>
            </span>
            <Link
              href="/rental/contracts"
              style={{ fontSize: 12, color: 'var(--brand)', textDecoration: 'none', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}
            >
              <span>Lihat Semua Kontrak</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No. Kontrak</th>
                  <th>Penyewa / Tamu</th>
                  <th>Unit &amp; Kategori</th>
                  <th>Jadwal &amp; Sisa Waktu</th>
                  <th>Biaya &amp; Deposit</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Aksi Cepat</th>
                </tr>
              </thead>
              <tbody>
                {filteredContracts.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-faint)' }}>
                      <Layers size={28} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                      <div style={{ fontSize: 13, fontWeight: 600 }}>Tidak ada kontrak sewa yang cocok.</div>
                      <div style={{ fontSize: 11 }}>Coba ubah kata kunci pencarian atau buat reservasi baru.</div>
                    </td>
                  </tr>
                ) : (
                  filteredContracts.map((contract) => (
                    <tr key={contract.id}>
                      {/* Contract Number */}
                      <td>
                        <button
                          type="button"
                          onClick={() => setSelectedDetail(contract)}
                          style={{ background: 'none', border: 'none', padding: 0, color: 'var(--brand)', fontWeight: 700, fontFamily: 'monospace', cursor: 'pointer', textAlign: 'left' }}
                        >
                          {contract.contract_number}
                        </button>
                        <div>
                          {contract.signed_at ? (
                            <span className="chip chip-success" style={{ fontSize: 9, padding: '1px 5px', marginTop: 2 }}>
                              Signed Digital
                            </span>
                          ) : (
                            <span className="chip chip-warning" style={{ fontSize: 9, padding: '1px 5px', marginTop: 2 }}>
                              Belum TTD
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Customer */}
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                          {contract.customer_name}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          {contract.customer_phone || '-'}
                        </div>
                      </td>

                      {/* Item */}
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                          {contract.item_name}
                        </div>
                        <span className="chip" style={{ fontSize: 9, padding: '1px 5px', marginTop: 2, background: 'var(--surface-hover)', color: 'var(--text-sub)' }}>
                          {contract.category}
                        </span>
                      </td>

                      {/* Schedule */}
                      <td>
                        <div style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--text-main)' }}>
                          {new Date(contract.start_date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} - {new Date(contract.end_date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div style={{ marginTop: 2 }}>
                          {getTimeRemainingBadge(contract.end_date, contract.status)}
                        </div>
                      </td>

                      {/* Financial */}
                      <td>
                        <div style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-main)' }}>
                          {formatRupiah(contract.total_amount)}
                        </div>
                        <div style={{ fontSize: 10, color: '#d97706', fontWeight: 600 }}>
                          Dep: {formatRupiah(contract.deposit_amount)}
                        </div>
                      </td>

                      {/* Status */}
                      <td>
                        <span className={`chip ${contract.status === 'active' ? 'chip-success' : contract.status === 'draft' ? 'chip-warning' : 'chip-info'}`}>
                          {contract.status === 'active' ? 'Sedang Sewa' : contract.status === 'draft' ? 'Draft' : 'Selesai'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          {!contract.signed_at && (
                            <button
                              type="button"
                              className="erp-btn erp-btn-sm erp-btn-secondary"
                              onClick={() =>
                                setSignatureModalState({
                                  isOpen: true,
                                  contractId: contract.id,
                                  contractNumber: contract.contract_number,
                                  customerName: contract.customer_name,
                                })
                              }
                              title="Tanda Tangan Digital"
                            >
                              <PenLine size={13} />
                              <span>TTD</span>
                            </button>
                          )}

                          {!contract.checked_out_at && (
                            <button
                              type="button"
                              className="erp-btn erp-btn-sm erp-btn-primary"
                              onClick={() => handleOpenHandoverFor(contract, 'checkout')}
                              title="Serah Terima Keluar"
                            >
                              Checkout
                            </button>
                          )}

                          {contract.checked_out_at && contract.status === 'active' && (
                            <button
                              type="button"
                              className="erp-btn erp-btn-sm erp-btn-secondary"
                              onClick={() => handleOpenHandoverFor(contract, 'checkin')}
                              title="Pengembalian Unit"
                            >
                              Checkin
                            </button>
                          )}

                          <button
                            type="button"
                            className="erp-btn-icon erp-btn-icon-sm"
                            onClick={() => setSelectedDetail(contract)}
                            title="Rincian Kontrak"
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
        <div className="erp-modal-overlay" onClick={() => setContractSelectorState({ isOpen: false, mode: 'checkout' })}>
          <div className="erp-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ fontSize: 14 }}>
                Pilih Kontrak untuk {contractSelectorState.mode === 'checkout' ? 'Serah Terima Keluar' : 'Pengembalian (Checkin)'}
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setContractSelectorState({ isOpen: false, mode: 'checkout' })}>
                <X size={15} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ maxHeight: 320, padding: 12 }}>
              {(contractSelectorState.mode === 'checkout' ? checkoutCandidates : checkinCandidates).length === 0 ? (
                <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)', fontSize: 12 }}>
                  Tidak ada kontrak yang siap diproses saat ini.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(contractSelectorState.mode === 'checkout' ? checkoutCandidates : checkinCandidates).map((c) => (
                    <div
                      key={c.id}
                      onClick={() => {
                        const m = contractSelectorState.mode;
                        setContractSelectorState({ isOpen: false, mode: 'checkout' });
                        handleOpenHandoverFor(c, m);
                      }}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: 'var(--surface)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 12,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontFamily: 'monospace' }}>{c.contract_number}</div>
                        <div style={{ color: 'var(--text-sub)' }}>{c.customer_name} &bull; {c.item_name}</div>
                      </div>
                      <ArrowRight size={14} color="var(--brand)" />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="erp-modal-footer">
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => setContractSelectorState({ isOpen: false, mode: 'checkout' })}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contract Detail Modal */}
      {selectedDetail && (
        <div className="erp-modal-overlay" onClick={() => setSelectedDetail(null)}>
          <div className="erp-modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">
                Detail Kontrak #{selectedDetail.contract_number}
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setSelectedDetail(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
              <div style={{ padding: 12, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-hover)' }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{selectedDetail.customer_name}</div>
                <div style={{ color: 'var(--text-sub)', marginTop: 2 }}>KTP: {selectedDetail.customer_id_card || 'Tidak dicatat'} &bull; HP: {selectedDetail.customer_phone || '-'}</div>
                <div style={{ marginTop: 6, color: 'var(--text-main)' }}>Unit: <strong>{selectedDetail.item_name}</strong> ({selectedDetail.category})</div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}>
                <div>
                  <span style={{ color: 'var(--text-sub)' }}>Total Biaya Sewa:</span>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{formatRupiah(selectedDetail.total_amount)}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ color: '#d97706' }}>Deposit Escrow:</span>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#d97706' }}>{formatRupiah(selectedDetail.deposit_amount)}</div>
                </div>
              </div>

              {selectedDetail.signed_at && (
                <div style={{ padding: 10, borderRadius: 8, border: '1px solid #10b981', background: 'rgba(16,185,129,0.06)', color: '#10b981', fontWeight: 600 }}>
                  <CheckCircle2 size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: '-2px' }} />
                  Ditandatangani secara digital oleh {selectedDetail.signed_name || selectedDetail.customer_name} pada {new Date(selectedDetail.signed_at).toLocaleString('id-ID')}
                </div>
              )}
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setSelectedDetail(null)}>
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
        onClose={() => setSignatureModalState((prev) => ({ ...prev, isOpen: false }))}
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
        onClose={() => setHandoverModalState((prev) => ({ ...prev, isOpen: false, contract: null }))}
        contract={handoverModalState.contract}
        mode={handoverModalState.mode}
        onSuccess={() => {
          fetchDashboardData();
        }}
      />
    </div>
  );
}

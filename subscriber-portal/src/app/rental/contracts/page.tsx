'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  FileText, 
  Search, 
  Filter, 
  Plus, 
  PenLine, 
  ClipboardCheck, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  DollarSign, 
  User, 
  Phone, 
  ShieldCheck, 
  RefreshCw, 
  Eye, 
  X,
  FileCheck2,
  Printer,
  ChevronRight,
  PrinterIcon
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import RentalNavTabs from '../components/RentalNavTabs';
import ReservationModal from '../components/ReservationModal';
import SignaturePadModal from '../components/SignaturePadModal';
import HandoverInspectionModal, { HandoverContract } from '../components/HandoverInspectionModal';

interface ContractItem {
  id: string;
  rental_item_id: string;
  item_name: string;
  item_code: string;
  quantity: number;
  rate: number;
  amount: number;
  checked_out_at?: string | null;
  returned_at?: string | null;
}

interface ContractRecord {
  id: string;
  contract_number: string;
  customer_name: string;
  customer_phone?: string;
  customer_id_card?: string;
  status: 'draft' | 'active' | 'ended' | 'cancelled';
  start_date: string;
  end_date: string;
  rate_period: string;
  billing_type: string;
  periods: number;
  rent_amount: number;
  discount: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  deposit_amount: number;
  signed_name?: string | null;
  signature?: string | null;
  signed_at?: string | null;
  terms?: string | null;
  notes?: string | null;
  checked_out_at?: string | null;
  returned_at?: string | null;
  ended_at?: string | null;
  items: ContractItem[];
}

const FALLBACK_CONTRACTS: ContractRecord[] = [
  {
    id: 'cnt-001',
    contract_number: 'RNT-202611-0081',
    customer_name: 'Bpk. Hendra Gunawan',
    customer_phone: '0812-9876-5432',
    customer_id_card: '3273012903850001',
    status: 'active',
    start_date: new Date(Date.now() - 3600000).toISOString(),
    end_date: new Date(Date.now() + 5400000).toISOString(),
    rate_period: 'hour',
    billing_type: 'upfront',
    periods: 2.5,
    rent_amount: 625000,
    discount: 0,
    tax_rate: 0.10,
    tax_amount: 62500,
    total_amount: 687500,
    deposit_amount: 300000,
    signed_name: 'Hendra Gunawan',
    signature: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    signed_at: new Date(Date.now() - 3700000).toISOString(),
    terms: 'Dilarang membawa makanan & minuman dari luar ruangan. Kerusakan perangkat mikrofon dikenakan penggantian part.',
    notes: 'Tamu request 2 mic wireless tambahan dan kabel HDMI.',
    checked_out_at: new Date(Date.now() - 3600000).toISOString(),
    returned_at: null,
    items: [
      {
        id: 'it-1',
        rental_item_id: 'item-krk-01',
        item_name: 'Ruang Karaoke VIP 1 (12 Pax)',
        item_code: 'KRK-VIP-01',
        quantity: 1,
        rate: 250000,
        amount: 625000,
        checked_out_at: new Date(Date.now() - 3600000).toISOString(),
      },
    ],
  },
  {
    id: 'cnt-002',
    contract_number: 'RNT-202611-0082',
    customer_name: 'Ibu Sarah Paramitha',
    customer_phone: '0813-1122-3344',
    customer_id_card: '3174095509920003',
    status: 'active',
    start_date: new Date(Date.now() - 1800000).toISOString(),
    end_date: new Date(Date.now() + 1800000).toISOString(),
    rate_period: 'hour',
    billing_type: 'upfront',
    periods: 1,
    rent_amount: 175000,
    discount: 0,
    tax_rate: 0.10,
    tax_amount: 17500,
    total_amount: 192500,
    deposit_amount: 250000,
    signed_name: 'Sarah Paramitha',
    signature: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    signed_at: new Date(Date.now() - 1900000).toISOString(),
    terms: 'Menjaga kebersihan matras dan tidak merusak cermin studio.',
    notes: 'Sesi latihan privat instruktur yoga',
    checked_out_at: new Date(Date.now() - 1800000).toISOString(),
    returned_at: null,
    items: [
      {
        id: 'it-2',
        rental_item_id: 'item-gym-01',
        item_name: 'Studio Gym & Yoga Private',
        item_code: 'GYM-STD-01',
        quantity: 1,
        rate: 175000,
        amount: 175000,
        checked_out_at: new Date(Date.now() - 1800000).toISOString(),
      },
    ],
  },
  {
    id: 'cnt-003',
    contract_number: 'RNT-202611-0083',
    customer_name: 'PT Media Kreasi Nusantara',
    customer_phone: '0821-5566-7788',
    customer_id_card: '01.234.567.8-012.000',
    status: 'draft',
    start_date: new Date(Date.now() + 7200000).toISOString(),
    end_date: new Date(Date.now() + 36000000).toISOString(),
    rate_period: 'day',
    billing_type: 'upfront',
    periods: 1,
    rent_amount: 1350000,
    discount: 0,
    tax_rate: 0.10,
    tax_amount: 135000,
    total_amount: 1485000,
    deposit_amount: 900000,
    signed_name: null,
    signature: null,
    signed_at: null,
    terms: 'Pengembalian peralatan selambatnya pukul 22:00 WIB hari yang sama.',
    notes: 'Acara gathering kantor di ballroom mini',
    checked_out_at: null,
    returned_at: null,
    items: [
      {
        id: 'it-3a',
        rental_item_id: 'item-snd-01',
        item_name: 'Sound System JBL PartyBox 1000W',
        item_code: 'SND-JBL-01',
        quantity: 1,
        rate: 750000,
        amount: 750000,
      },
      {
        id: 'it-3b',
        rental_item_id: 'item-eqp-02',
        item_name: 'Proyektor Epson 4K + Screen 120"',
        item_code: 'PRJ-EPS-01',
        quantity: 1,
        rate: 600000,
        amount: 600000,
      },
    ],
  },
  {
    id: 'cnt-004',
    contract_number: 'RNT-202611-0080',
    customer_name: 'Bpk. Ahmad Fauzi',
    customer_phone: '0819-3344-5566',
    customer_id_card: '3201019002880005',
    status: 'ended',
    start_date: new Date(Date.now() - 86400000).toISOString(),
    end_date: new Date(Date.now() - 79200000).toISOString(),
    rate_period: 'hour',
    billing_type: 'upfront',
    periods: 2,
    rent_amount: 300000,
    discount: 0,
    tax_rate: 0.10,
    tax_amount: 30000,
    total_amount: 330000,
    deposit_amount: 200000,
    signed_name: 'Ahmad Fauzi',
    signature: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    signed_at: new Date(Date.now() - 86500000).toISOString(),
    checked_out_at: new Date(Date.now() - 86400000).toISOString(),
    returned_at: new Date(Date.now() - 79200000).toISOString(),
    ended_at: new Date(Date.now() - 79200000).toISOString(),
    items: [
      {
        id: 'it-4',
        rental_item_id: 'item-krk-02',
        item_name: 'Ruang Karaoke Standar 2 (6 Pax)',
        item_code: 'KRK-STD-02',
        quantity: 1,
        rate: 150000,
        amount: 300000,
        checked_out_at: new Date(Date.now() - 86400000).toISOString(),
        returned_at: new Date(Date.now() - 79200000).toISOString(),
      },
    ],
  },
];

export default function RentalContractsPage() {
  const [contracts, setContracts] = useState<ContractRecord[]>(FALLBACK_CONTRACTS);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Selected contract for detail modal
  const [selectedDetail, setSelectedDetail] = useState<ContractRecord | null>(null);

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

  const fetchContracts = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/rental/contracts');
      const list = Array.isArray(res) ? res : res?.data || [];
      if (list.length > 0) {
        setContracts(list);
      }
    } catch {
      // Keep fallback
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContracts();
  }, [fetchContracts]);

  const formatRupiah = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      // Status filter
      if (statusFilter !== 'all' && c.status !== statusFilter) {
        return false;
      }
      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNumber = c.contract_number.toLowerCase().includes(q);
        const matchName = c.customer_name.toLowerCase().includes(q);
        const matchCard = (c.customer_id_card || '').toLowerCase().includes(q);
        const matchItem = c.items.some((i) => i.item_name.toLowerCase().includes(q));
        if (!matchNumber && !matchName && !matchCard && !matchItem) {
          return false;
        }
      }
      return true;
    });
  }, [contracts, statusFilter, searchQuery]);

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white pb-16">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Legal & Contract Center
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Digital Agreement & Signature Pad
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              Daftar Kontrak Sewa & Perjanjian Fasilitas
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Monitoring kontrak persewaan, pembubuhan tanda tangan digital penyewa, serah terima unit, dan rekonsiliasi deposit.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => fetchContracts()}
              disabled={isLoading}
              title="Perbarui Data Kontrak"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shadow-xs"
            >
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            </button>

            <button
              onClick={() => setIsReservationOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
            >
              <Plus size={16} />
              <span>Buat Kontrak Sewa Baru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Nav Tabs Bar */}
      <RentalNavTabs />

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Filters & Search Toolbar */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {[
              { id: 'all', label: 'Semua Status' },
              { id: 'draft', label: 'Draft (Belum TTD)' },
              { id: 'active', label: 'Aktif (Sedang Sewa)' },
              { id: 'ended', label: 'Selesai' },
              { id: 'cancelled', label: 'Dibatalkan' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === st.id
                    ? 'bg-slate-900 text-white dark:bg-emerald-600 dark:text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari no. kontrak, penyewa, atau KTP..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Contracts Table */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">No. Kontrak</th>
                  <th className="px-4 py-3">Penyewa & Identitas</th>
                  <th className="px-4 py-3">Fasilitas / Item</th>
                  <th className="px-4 py-3">Periode Waktu</th>
                  <th className="px-4 py-3">Biaya & Deposit</th>
                  <th className="px-4 py-3">Status Kontrak</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredContracts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <FileText size={32} className="text-slate-300 dark:text-slate-600" />
                        <span className="text-sm font-medium">Tidak ada kontrak sewa ditemukan.</span>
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
                          className="hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline text-left block"
                        >
                          {contract.contract_number}
                        </button>
                        {contract.signed_at ? (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-sans mt-0.5">
                            <CheckCircle2 size={11} />
                            Digital Signed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] text-amber-500 font-sans mt-0.5">
                            <PenLine size={11} />
                            Belum TTD
                          </span>
                        )}
                      </td>

                      {/* Customer */}
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {contract.customer_name}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <User size={12} className="text-slate-400" />
                          <span>KTP: {contract.customer_id_card || '-'}</span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {contract.customer_phone || '-'}
                        </div>
                      </td>

                      {/* Items */}
                      <td className="px-4 py-3.5">
                        <div className="space-y-1">
                          {contract.items.map((it) => (
                            <div key={it.id} className="flex items-center gap-1.5">
                              <span className="font-medium text-slate-800 dark:text-slate-200">
                                {it.item_name}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400">
                                ({it.item_code})
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>

                      {/* Schedule */}
                      <td className="px-4 py-3.5">
                        <div className="text-slate-800 dark:text-slate-200 font-mono text-[11px]">
                          {new Date(contract.start_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })} • {new Date(contract.start_date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="text-slate-500 text-[10px] font-mono">
                          s/d {new Date(contract.end_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })} • {new Date(contract.end_date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      {/* Financial */}
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900 dark:text-white font-mono">
                          {formatRupiah(contract.total_amount)}
                        </div>
                        <div className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                          Escrow Dep: {formatRupiah(contract.deposit_amount)}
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
                              : contract.status === 'ended'
                              ? 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          }`}
                        >
                          {contract.status === 'active'
                            ? 'Sedang Sewa'
                            : contract.status === 'draft'
                            ? 'Draft Belum TTD'
                            : contract.status === 'ended'
                            ? 'Selesai'
                            : 'Dibatalkan'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Sign button */}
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
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors shadow-xs"
                            >
                              <PenLine size={14} />
                            </button>
                          )}

                          {/* Handover Checkout button */}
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
                                    customer_phone: contract.customer_phone,
                                    deposit_amount: contract.deposit_amount,
                                    items: contract.items.map((i) => ({
                                      rental_item_id: i.rental_item_id,
                                      item_name: i.item_name,
                                      item_code: i.item_code,
                                    })),
                                  },
                                  mode: 'checkout',
                                })
                              }
                              title="Serah Terima Keluar"
                              className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-400 border border-blue-200 dark:border-blue-900 transition-colors shadow-xs"
                            >
                              Checkout
                            </button>
                          )}

                          {/* Handover Checkin button */}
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
                                    customer_phone: contract.customer_phone,
                                    deposit_amount: contract.deposit_amount,
                                    items: contract.items.map((i) => ({
                                      rental_item_id: i.rental_item_id,
                                      item_name: i.item_name,
                                      item_code: i.item_code,
                                    })),
                                  },
                                  mode: 'checkin',
                                })
                              }
                              title="Pengembalian & Inspeksi"
                              className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 transition-colors shadow-xs"
                            >
                              Checkin
                            </button>
                          )}

                          {/* Detail button */}
                          <button
                            type="button"
                            onClick={() => setSelectedDetail(contract)}
                            title="Rincian Dokumen Kontrak"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-xs"
                          >
                            <Eye size={14} />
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

      {/* Contract Detail & Print Drawer Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                  <FileText size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Dokumen Kontrak #{selectedDetail.contract_number}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Perjanjian Sewa Ruang & Fasilitas Operasional
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-xs">
              {/* Customer & Status Banner */}
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-400 block text-[11px]">Nama Penyewa:</span>
                  <span className="font-bold text-slate-900 dark:text-white text-sm block">
                    {selectedDetail.customer_name}
                  </span>
                  <span className="text-slate-500 font-mono text-[11px] block mt-0.5">
                    KTP/Identitas: {selectedDetail.customer_id_card || 'Tidak dicatat'}
                  </span>
                  <span className="text-slate-500 text-[11px] block">
                    No. Handphone: {selectedDetail.customer_phone || '-'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Status Kontrak:</span>
                  <span className="font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 text-sm block">
                    {selectedDetail.status}
                  </span>
                  <span className="text-slate-500 text-[11px] block mt-0.5">
                    Mulai: {new Date(selectedDetail.start_date).toLocaleString('id-ID')}
                  </span>
                  <span className="text-slate-500 text-[11px] block">
                    Selesai: {new Date(selectedDetail.end_date).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                  Daftar Fasilitas / Unit Tersewa
                </h4>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-500 uppercase">
                      <tr>
                        <th className="p-2.5">Item / Fasilitas</th>
                        <th className="p-2.5">Kode</th>
                        <th className="p-2.5 text-right">Tarif</th>
                        <th className="p-2.5 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {selectedDetail.items.map((it) => (
                        <tr key={it.id}>
                          <td className="p-2.5 font-medium text-slate-800 dark:text-slate-200">{it.item_name}</td>
                          <td className="p-2.5 font-mono text-slate-400">{it.item_code}</td>
                          <td className="p-2.5 text-right font-mono">{formatRupiah(it.rate)}</td>
                          <td className="p-2.5 text-right font-mono font-semibold">{formatRupiah(it.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pricing Breakdown */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Biaya Sewa Pokok:</span>
                  <span className="font-mono font-semibold">{formatRupiah(selectedDetail.rent_amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Pajak (PB1/PPN 10%):</span>
                  <span className="font-mono font-semibold">{formatRupiah(selectedDetail.tax_amount)}</span>
                </div>
                <div className="flex justify-between text-amber-600 dark:text-amber-400">
                  <span className="font-medium">Uang Jaminan (Security Deposit Escrow):</span>
                  <span className="font-mono font-bold">{formatRupiah(selectedDetail.deposit_amount)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  <span>Total Tagihan di Muka:</span>
                  <span className="font-mono">{formatRupiah(selectedDetail.total_amount)}</span>
                </div>
              </div>

              {/* Terms & Notes */}
              {selectedDetail.terms && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
                  <strong className="block text-slate-800 dark:text-slate-200 mb-0.5">Syarat & Ketentuan Sewa:</strong>
                  {selectedDetail.terms}
                </div>
              )}

              {/* Digital Signature Preview */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                  Tanda Tangan Digital Persetujuan
                </h4>
                {selectedDetail.signed_at ? (
                  <div className="space-y-2">
                    {selectedDetail.signature ? (
                      <div className="p-2 bg-white rounded-lg border border-slate-200 inline-block shadow-xs">
                        <img
                          src={selectedDetail.signature}
                          alt="Signature"
                          className="h-20 w-auto object-contain"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium">
                        <CheckCircle2 size={16} />
                        <span>Dokumen telah ditandatangani secara elektronik.</span>
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500">
                      Tertanda secara sah oleh: <strong>{selectedDetail.signed_name || selectedDetail.customer_name}</strong>
                      {selectedDetail.signed_at && ` pada ${new Date(selectedDetail.signed_at).toLocaleString('id-ID')}`}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 italic">Belum ditandatangani oleh penyewa.</span>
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
                      className="px-3 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl shadow-xs"
                    >
                      Buka Pad TTD
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Printer size={14} />
                <span>Cetak Perjanjian</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl transition-colors"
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
          fetchContracts();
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
          fetchContracts();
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
          fetchContracts();
        }}
      />
    </div>
  );
}

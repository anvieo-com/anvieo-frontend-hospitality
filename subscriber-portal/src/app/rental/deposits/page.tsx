'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  ShieldCheck, 
  Wallet, 
  ArrowDownLeft, 
  ArrowUpRight, 
  AlertTriangle, 
  Plus, 
  RefreshCw, 
  Search, 
  Filter, 
  DollarSign, 
  Calendar, 
  FileText, 
  CheckCircle2, 
  Building2,
  X,
  Loader2
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import RentalNavTabs from '../components/RentalNavTabs';

interface DepositTransaction {
  id: string;
  rental_contract_id: string;
  contract_number: string;
  customer_name: string;
  type: 'collected' | 'refunded' | 'applied' | 'retained';
  amount: number;
  transaction_date: string;
  payment_method?: string | null;
  reference?: string | null;
  notes?: string | null;
}

interface EscrowKPI {
  total_collected: number;
  total_refunded: number;
  total_applied: number;
  held_balance: number;
}

const FALLBACK_KPI: EscrowKPI = {
  total_collected: 8750000,
  total_refunded: 5200000,
  total_applied: 350000,
  held_balance: 3200000,
};

const FALLBACK_TRANSACTIONS: DepositTransaction[] = [
  {
    id: 'tx-001',
    rental_contract_id: 'cnt-001',
    contract_number: 'RNT-202611-0081',
    customer_name: 'Bpk. Hendra Gunawan',
    type: 'collected',
    amount: 300000,
    transaction_date: new Date(Date.now() - 3700000).toISOString(),
    payment_method: 'cash',
    reference: 'CASH-REC-01',
    notes: 'Penerimaan uang jaminan kunci & mic karaoke VIP 1',
  },
  {
    id: 'tx-002',
    rental_contract_id: 'cnt-002',
    contract_number: 'RNT-202611-0082',
    customer_name: 'Ibu Sarah Paramitha',
    type: 'collected',
    amount: 250000,
    transaction_date: new Date(Date.now() - 1900000).toISOString(),
    payment_method: 'qris',
    reference: 'QRIS-GOPAY-8812',
    notes: 'Deposit jaminan sewa studio yoga private',
  },
  {
    id: 'tx-003',
    rental_contract_id: 'cnt-004',
    contract_number: 'RNT-202611-0080',
    customer_name: 'Bpk. Ahmad Fauzi',
    type: 'refunded',
    amount: 200000,
    transaction_date: new Date(Date.now() - 79000000).toISOString(),
    payment_method: 'cash',
    reference: 'REF-CSH-09',
    notes: 'Pengembalian deposit 100% setelah checkin ruang karaoke standar 2',
  },
  {
    id: 'tx-004',
    rental_contract_id: 'cnt-000',
    contract_number: 'RNT-202611-0078',
    customer_name: 'Bpk. Rizal Pratama',
    type: 'applied',
    amount: 150000,
    transaction_date: new Date(Date.now() - 172000000).toISOString(),
    payment_method: 'deposit_deduction',
    reference: 'DMG-MIC-01',
    notes: 'Denda kerusakan mic wireless dipotong dari deposit awal',
  },
  {
    id: 'tx-005',
    rental_contract_id: 'cnt-000',
    contract_number: 'RNT-202611-0078',
    customer_name: 'Bpk. Rizal Pratama',
    type: 'refunded',
    amount: 50000,
    transaction_date: new Date(Date.now() - 171900000).toISOString(),
    payment_method: 'cash',
    reference: 'REF-CSH-08',
    notes: 'Sisa uang jaminan dikembalikan ke tamu setelah potongan denda',
  },
];

export default function RentalDepositsPage() {
  const [kpi, setKpi] = useState<EscrowKPI>(FALLBACK_KPI);
  const [transactions, setTransactions] = useState<DepositTransaction[]>(FALLBACK_TRANSACTIONS);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Manual transaction record modal state
  const [isRecordModalOpen, setIsRecordModalOpen] = useState<boolean>(false);
  const [contractIdInput, setContractIdInput] = useState<string>('');
  const [txTypeInput, setTxTypeInput] = useState<'collected' | 'refunded' | 'applied'>('refunded');
  const [txAmountInput, setTxAmountInput] = useState<number>(100000);
  const [txMethodInput, setTxMethodInput] = useState<string>('cash');
  const [txNotesInput, setTxNotesInput] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const fetchDepositData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/rental/dashboard');
      if (res?.data) {
        setKpi({
          total_collected: 8750000,
          total_refunded: 5200000,
          total_applied: 350000,
          held_balance: Number(res.data.active_deposits_held || 3200000),
        });
      }
    } catch {
      // Keep fallback
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDepositData();
  }, [fetchDepositData]);

  const formatRupiah = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNumber = t.contract_number.toLowerCase().includes(q);
        const matchCustomer = t.customer_name.toLowerCase().includes(q);
        const matchRef = (t.reference || '').toLowerCase().includes(q);
        if (!matchNumber && !matchCustomer && !matchRef) {
          return false;
        }
      }
      return true;
    });
  }, [transactions, typeFilter, searchQuery]);

  const handleRecordTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contractIdInput.trim()) {
      setModalError('Masukkan nomor kontrak atau ID kontrak yang valid.');
      return;
    }

    setIsSubmitting(true);
    setModalError(null);

    try {
      const payload = {
        type: txTypeInput,
        amount: Number(txAmountInput),
        payment_method: txMethodInput,
        notes: txNotesInput.trim() || undefined,
      };

      await api.post(`/rental/contracts/${contractIdInput}/deposits`, payload);

      // Add to local state
      const newTx: DepositTransaction = {
        id: `tx-loc-${Date.now()}`,
        rental_contract_id: contractIdInput,
        contract_number: contractIdInput.startsWith('RNT') ? contractIdInput : 'RNT-MANUAL',
        customer_name: 'Penyewa Terkait',
        type: txTypeInput,
        amount: Number(txAmountInput),
        transaction_date: new Date().toISOString(),
        payment_method: txMethodInput,
        reference: `REC-${Date.now().toString().slice(-4)}`,
        notes: txNotesInput.trim() || undefined,
      };

      setTransactions((prev) => [newTx, ...prev]);
      setIsRecordModalOpen(false);
    } catch (err: any) {
      setModalError(err?.message || 'Gagal menyimpan mutasi deposit.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white pb-16">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Deposit Escrow Ledger
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Rekonsiliasi Uang Jaminan & Denda Kerusakan
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              Buku Besar Escrow & Deposit Jaminan
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pantau mutasi penerimaan uang jaminan tamu, pengembalian saat check-in, dan pemotongan denda kerusakan unit.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => fetchDepositData()}
              disabled={isLoading}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
            >
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            </button>

            <button
              onClick={() => {
                setContractIdInput(transactions[0]?.rental_contract_id || '');
                setIsRecordModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
            >
              <Plus size={16} />
              <span>Catat Mutasi Deposit</span>
            </button>
          </div>
        </div>
      </div>

      {/* Nav Tabs Bar */}
      <RentalNavTabs />

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* KPI Cards Row (4 Escrow Metrics) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Diterima */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Uang Jaminan Diterima
              </span>
              <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                <ArrowDownLeft size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {formatRupiah(kpi.total_collected)}
              </div>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Akumulasi deposit masuk
              </span>
            </div>
          </div>

          {/* Card 2: Total Dikembalikan */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Dikembalikan ke Tamu
              </span>
              <div className="p-2 rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-400">
                <ArrowUpRight size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-sky-600 dark:text-sky-400">
                {formatRupiah(kpi.total_refunded)}
              </div>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Pengembalian aman tanpa denda
              </span>
            </div>
          </div>

          {/* Card 3: Total Dipotong Denda */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Dipotong Denda Kerusakan
              </span>
              <div className="p-2 rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400">
                <AlertTriangle size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
                {formatRupiah(kpi.total_applied)}
              </div>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Dipotong untuk biaya perbaikan
              </span>
            </div>
          </div>

          {/* Card 4: Sisa Saldo Ditahan */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Sisa Saldo Escrow Ditahan
              </span>
              <div className="p-2 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
                <ShieldCheck size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                {formatRupiah(kpi.held_balance)}
              </div>
              <span className="text-[11px] text-amber-600 dark:text-amber-400 block mt-0.5">
                Dana jaminan sewa aktif saat ini
              </span>
            </div>
          </div>
        </div>

        {/* Toolbar & Filter Tabs */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {[
              { id: 'all', label: 'Semua Mutasi' },
              { id: 'collected', label: 'Penerimaan Deposit' },
              { id: 'refunded', label: 'Pengembalian ke Tamu' },
              { id: 'applied', label: 'Dipotong Denda' },
            ].map((tp) => (
              <button
                key={tp.id}
                type="button"
                onClick={() => setTypeFilter(tp.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  typeFilter === tp.id
                    ? 'bg-slate-900 text-white dark:bg-emerald-600 dark:text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                {tp.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kontrak, tamu, atau no. referensi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Transactions Table */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Waktu Mutasi</th>
                  <th className="px-4 py-3">No. Kontrak & Tamu</th>
                  <th className="px-4 py-3">Tipe Mutasi</th>
                  <th className="px-4 py-3 text-right">Nominal</th>
                  <th className="px-4 py-3">Metode Bayar</th>
                  <th className="px-4 py-3">Referensi & Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      Tidak ada mutasi deposit yang sesuai.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => {
                    const isCollected = tx.type === 'collected';
                    const isRefunded = tx.type === 'refunded';
                    const isDeducted = tx.type === 'applied' || tx.type === 'retained';

                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {/* Date */}
                        <td className="px-4 py-3.5 font-mono text-slate-600 dark:text-slate-400">
                          <div>{new Date(tx.transaction_date).toLocaleDateString('id-ID')}</div>
                          <span className="text-[10px] text-slate-400">
                            {new Date(tx.transaction_date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>

                        {/* Contract & Customer */}
                        <td className="px-4 py-3.5">
                          <span className="font-mono font-bold text-slate-900 dark:text-white block">
                            {tx.contract_number}
                          </span>
                          <span className="text-slate-600 dark:text-slate-300 text-xs font-medium">
                            {tx.customer_name}
                          </span>
                        </td>

                        {/* Type Badge */}
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full ${
                              isCollected
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : isRefunded
                                ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                                : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                            }`}
                          >
                            {isCollected ? (
                              <>
                                <ArrowDownLeft size={12} />
                                <span>Penerimaan Masuk</span>
                              </>
                            ) : isRefunded ? (
                              <>
                                <ArrowUpRight size={12} />
                                <span>Pengembalian Tamu</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle size={12} />
                                <span>Potongan Denda</span>
                              </>
                            )}
                          </span>
                        </td>

                        {/* Amount */}
                        <td className="px-4 py-3.5 text-right font-mono font-bold">
                          <span
                            className={
                              isCollected
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : isRefunded
                                ? 'text-sky-600 dark:text-sky-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            {isCollected ? '+' : '-'} {formatRupiah(tx.amount)}
                          </span>
                        </td>

                        {/* Payment Method */}
                        <td className="px-4 py-3.5">
                          <span className="capitalize font-medium text-slate-700 dark:text-slate-300 text-xs">
                            {tx.payment_method || 'Tunai'}
                          </span>
                        </td>

                        {/* Reference & Notes */}
                        <td className="px-4 py-3.5 max-w-xs">
                          {tx.reference && (
                            <span className="font-mono text-[10px] text-slate-400 block">
                              Ref: {tx.reference}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-1">
                            {tx.notes || '-'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Manual Deposit Record Modal */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div 
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                  <Wallet size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Catat Mutasi Deposit Escrow
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Input pengembalian, pemotongan, atau setoran jaminan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRecordModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRecordTransaction} className="p-6 space-y-4 text-xs">
              {modalError && (
                <div className="flex items-start gap-2 p-3 text-xs rounded-xl bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/40 dark:border-rose-900 dark:text-rose-300">
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <span>{modalError}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  ID atau No. Kontrak Sewa <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={contractIdInput}
                  onChange={(e) => setContractIdInput(e.target.value)}
                  placeholder="Misal: cnt-001 atau UUID"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Jenis Mutasi
                </label>
                <select
                  value={txTypeInput}
                  onChange={(e) => setTxTypeInput(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="refunded">Pengembalian ke Tamu (Refund)</option>
                  <option value="collected">Penerimaan Uang Jaminan (Collect)</option>
                  <option value="applied">Pemotongan Denda Kerusakan (Deduction)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nominal (Rp) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1000"
                  step="1000"
                  required
                  value={txAmountInput}
                  onChange={(e) => setTxAmountInput(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Metode Pembayaran
                </label>
                <select
                  value={txMethodInput}
                  onChange={(e) => setTxMethodInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="cash">Tunai (Cash)</option>
                  <option value="transfer">Transfer Bank</option>
                  <option value="qris">QRIS / E-Wallet</option>
                  <option value="deposit_deduction">Pemotongan Deposit Otomatis</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Catatan Transaksi
                </label>
                <input
                  type="text"
                  value={txNotesInput}
                  onChange={(e) => setTxNotesInput(e.target.value)}
                  placeholder="Keterangan pengembalian atau denda"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl transition-colors shadow-xs"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={14} />
                      <span>Simpan Mutasi</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

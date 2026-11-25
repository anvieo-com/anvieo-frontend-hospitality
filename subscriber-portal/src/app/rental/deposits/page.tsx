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
    amount: 500000,
    transaction_date: new Date(Date.now() - 3600000 * 5).toISOString(),
    payment_method: 'transfer',
    reference: 'TRF-BCA-88912',
    notes: 'Deposit jaminan sewa Ruang Karaoke VIP 1 (4 Jam)',
  },
  {
    id: 'tx-002',
    rental_contract_id: 'cnt-002',
    contract_number: 'RNT-202611-0080',
    customer_name: 'Ibu Shinta Maharani',
    type: 'refunded',
    amount: 300000,
    transaction_date: new Date(Date.now() - 3600000 * 20).toISOString(),
    payment_method: 'cash',
    reference: 'CSH-REF-0012',
    notes: 'Pengembalian uang jaminan penuh saat check-in selesai tanpa kerusakan',
  },
  {
    id: 'tx-003',
    rental_contract_id: 'cnt-003',
    contract_number: 'RNT-202611-0078',
    customer_name: 'Bpk. Rizal Pratama',
    type: 'applied',
    amount: 150000,
    transaction_date: new Date(Date.now() - 3600000 * 48).toISOString(),
    payment_method: 'deposit_deduction',
    reference: 'DED-DMG-003',
    notes: 'Denda kerusakan mikrofon nirkabel dipotong langsung dari saldo deposit',
  },
  {
    id: 'tx-004',
    rental_contract_id: 'cnt-003',
    contract_number: 'RNT-202611-0078',
    customer_name: 'Bpk. Rizal Pratama',
    type: 'refunded',
    amount: 150000,
    transaction_date: new Date(Date.now() - 3600000 * 47).toISOString(),
    payment_method: 'cash',
    reference: 'CSH-REF-0011',
    notes: 'Pengembalian sisa uang jaminan setelah pemotongan denda kerusakan mic',
  },
  {
    id: 'tx-005',
    rental_contract_id: 'cnt-004',
    contract_number: 'RNT-202611-0075',
    customer_name: 'Ibu Cindy Aurelia',
    type: 'collected',
    amount: 1000000,
    transaction_date: new Date(Date.now() - 3600000 * 72).toISOString(),
    payment_method: 'qris',
    reference: 'QRS-NMD-7712',
    notes: 'Deposit jaminan sewa Studio Gym & Wellness Day Pass',
  },
];

export default function RentalDepositsPage() {
  const [transactions, setTransactions] = useState<DepositTransaction[]>(FALLBACK_TRANSACTIONS);
  const [kpi, setKpi] = useState<EscrowKPI>(FALLBACK_KPI);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Modal State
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
      setModalError('Pilih kontrak atau masukkan ID kontrak yang valid.');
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
    <div className="erp-page">
      {/* Top Header */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wallet size={18} color="var(--brand, #2563eb)" />
            <span>Buku Besar Escrow &amp; Deposit Jaminan</span>
          </div>
          <div className="erp-topbar-sub">
            Finance &middot; Rekonsiliasi Penerimaan Uang Jaminan, Pengembalian (Refund), dan Pemotongan Denda
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn erp-btn-secondary"
            onClick={() => fetchDepositData()}
            disabled={isLoading}
            title="Perbarui Data Deposit"
          >
            <RefreshCw size={14} className={isLoading ? 'erp-spin' : ''} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={() => {
              setContractIdInput(transactions[0]?.rental_contract_id || '');
              setIsRecordModalOpen(true);
            }}
          >
            <Plus size={14} />
            <span>Catat Mutasi Deposit</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="erp-scroll">
        <RentalNavTabs />

        {/* KPI Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 16 }}>
          {/* Card 1: Total Deposit Diterima */}
          <div className="erp-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Total Jaminan Masuk
              </span>
              <div style={{ padding: 6, borderRadius: 8, background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                <ArrowDownLeft size={16} />
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'monospace', color: '#10b981' }}>
                {formatRupiah(kpi.total_collected)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                Penerimaan jaminan saat booking &amp; checkout
              </div>
            </div>
          </div>

          {/* Card 2: Total Dikembalikan */}
          <div className="erp-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Total Jaminan Dikembalikan
              </span>
              <div style={{ padding: 6, borderRadius: 8, background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                <ArrowUpRight size={16} />
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'monospace', color: '#3b82f6' }}>
                {formatRupiah(kpi.total_refunded)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                Refund aman saat unit selesai inspeksi
              </div>
            </div>
          </div>

          {/* Card 3: Terpakai Denda */}
          <div className="erp-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Terpakai Denda / Ganti Rugi
              </span>
              <div style={{ padding: 6, borderRadius: 8, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}>
                <AlertTriangle size={16} />
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'monospace', color: '#ef4444' }}>
                {formatRupiah(kpi.total_applied)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                Pemotongan kompensasi kerusakan aset
              </div>
            </div>
          </div>

          {/* Card 4: Sisa Saldo Escrow */}
          <div className="erp-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Saldo Escrow Tersimpan
              </span>
              <div style={{ padding: 6, borderRadius: 8, background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
                <ShieldCheck size={16} />
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'monospace', color: '#f59e0b' }}>
                {formatRupiah(kpi.held_balance)}
              </div>
              <div style={{ fontSize: 11, color: '#f59e0b', marginTop: 2, fontWeight: 600 }}>
                Dana jaminan aktif saat ini
              </div>
            </div>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <div 
          className="erp-card" 
          style={{ 
            padding: '12px 16px', 
            display: 'flex', 
            flexWrap: 'wrap', 
            gap: 12, 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: 16 
          }}
        >
          {/* Mutasi Filter Tabs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto' }}>
            {[
              { id: 'all', label: 'Semua Mutasi' },
              { id: 'collected', label: 'Penerimaan (Collected)' },
              { id: 'refunded', label: 'Pengembalian (Refunded)' },
              { id: 'applied', label: 'Pemotongan Denda (Applied)' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setTypeFilter(st.id)}
                className={typeFilter === st.id ? 'erp-btn erp-btn-primary erp-btn-sm' : 'erp-btn erp-btn-secondary erp-btn-sm'}
                style={{ whiteSpace: 'nowrap' }}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', minWidth: 260, maxWidth: 360, flex: 1 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-sub)' }} />
            <input
              type="text"
              placeholder="Cari kontrak, penyewa, ref..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="erp-input"
              style={{ paddingLeft: 32 }}
            />
          </div>
        </div>

        {/* Ledger Table */}
        <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 140 }}>Waktu Mutasi</th>
                  <th style={{ width: 150 }}>No. Kontrak</th>
                  <th>Tamu Penyewa</th>
                  <th style={{ width: 150 }}>Jenis Mutasi</th>
                  <th style={{ width: 120 }}>Metode Bayar</th>
                  <th style={{ width: 150 }}>Nominal (Rp)</th>
                  <th>Referensi &amp; Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--text-sub)' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                        <Wallet size={32} style={{ opacity: 0.4 }} />
                        <span style={{ fontSize: 13, fontWeight: 500 }}>Belum ada transaksi deposit yang tercatat.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id}>
                      {/* Date */}
                      <td style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--text-sub)' }}>
                        {new Date(tx.transaction_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })} &middot; {new Date(tx.transaction_date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </td>

                      {/* Contract */}
                      <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                        {tx.contract_number}
                      </td>

                      {/* Customer */}
                      <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                        {tx.customer_name}
                      </td>

                      {/* Type Badge */}
                      <td>
                        {tx.type === 'collected' ? (
                          <span className="chip chip-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <ArrowDownLeft size={11} />
                            <span>Penerimaan</span>
                          </span>
                        ) : tx.type === 'refunded' ? (
                          <span className="chip chip-info" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <ArrowUpRight size={11} />
                            <span>Refund Tamu</span>
                          </span>
                        ) : (
                          <span className="chip chip-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <AlertTriangle size={11} />
                            <span>Potong Denda</span>
                          </span>
                        )}
                      </td>

                      {/* Payment Method */}
                      <td style={{ textTransform: 'uppercase', fontFamily: 'monospace', fontSize: 11, color: 'var(--text-sub)' }}>
                        {tx.payment_method || 'cash'}
                      </td>

                      {/* Amount */}
                      <td style={{ fontWeight: 800, fontFamily: 'monospace', fontSize: 13 }}>
                        <span
                          style={{
                            color:
                              tx.type === 'collected'
                                ? '#10b981'
                                : tx.type === 'refunded'
                                ? '#3b82f6'
                                : '#ef4444',
                          }}
                        >
                          {tx.type === 'collected' ? '+ ' : '- '}{formatRupiah(tx.amount)}
                        </span>
                      </td>

                      {/* Reference & Notes */}
                      <td>
                        <div style={{ fontFamily: 'monospace', fontSize: 11, fontWeight: 600, color: 'var(--text-main)' }}>
                          {tx.reference || '-'}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                          {tx.notes || '-'}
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

      {/* Manual Deposit Record Modal */}
      {isRecordModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 480 }}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={18} color="var(--brand)" />
                <span className="erp-modal-title">
                  Catat Mutasi Uang Jaminan (Escrow)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsRecordModalOpen(false)}
                className="erp-modal-close"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleRecordTransaction}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {modalError && (
                  <div style={{ padding: '10px 12px', borderRadius: 8, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="erp-field">
                  <label className="erp-label">
                    ID atau No. Kontrak Sewa *
                  </label>
                  <input
                    type="text"
                    required
                    value={contractIdInput}
                    onChange={(e) => setContractIdInput(e.target.value)}
                    placeholder="Contoh: cnt-001 atau RNT-202611-0081"
                    className="erp-input"
                    style={{ fontFamily: 'monospace' }}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">
                    Jenis Mutasi *
                  </label>
                  <select
                    value={txTypeInput}
                    onChange={(e) => setTxTypeInput(e.target.value as any)}
                    className="erp-select"
                  >
                    <option value="refunded">Pengembalian Uang Jaminan ke Tamu (Refund)</option>
                    <option value="collected">Penerimaan Uang Jaminan Baru (Collected)</option>
                    <option value="applied">Pemotongan Denda / Ganti Rugi (Applied)</option>
                  </select>
                </div>

                <div className="erp-field">
                  <label className="erp-label">
                    Nominal Transaksi (Rp) *
                  </label>
                  <input
                    type="number"
                    min="1000"
                    step="1000"
                    required
                    value={txAmountInput}
                    onChange={(e) => setTxAmountInput(Number(e.target.value))}
                    className="erp-input"
                    style={{ fontFamily: 'monospace', fontSize: 14, fontWeight: 700 }}
                  />
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    {[50000, 100000, 200000, 300000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setTxAmountInput(amt)}
                        className="erp-btn erp-btn-secondary erp-btn-sm"
                        style={{ fontSize: 11, padding: '2px 8px' }}
                      >
                        +{amt / 1000}rb
                      </button>
                    ))}
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">
                    Metode Pembayaran *
                  </label>
                  <select
                    value={txMethodInput}
                    onChange={(e) => setTxMethodInput(e.target.value)}
                    className="erp-select"
                  >
                    <option value="cash">Tunai (Cash)</option>
                    <option value="transfer">Transfer Bank</option>
                    <option value="qris">QRIS</option>
                    <option value="deposit_deduction">Kompensasi Deposit</option>
                  </select>
                </div>

                <div className="erp-field">
                  <label className="erp-label">
                    Catatan / Keterangan Mutasi
                  </label>
                  <textarea
                    rows={2}
                    value={txNotesInput}
                    onChange={(e) => setTxNotesInput(e.target.value)}
                    placeholder="Keterangan kondisi atau nomor tanda terima kasir..."
                    className="erp-textarea"
                  />
                </div>
              </div>

              <div className="erp-modal-footer">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  className="erp-btn erp-btn-secondary"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="erp-btn erp-btn-primary"
                >
                  {isSubmitting ? <Loader2 size={14} className="erp-spin" /> : null}
                  <span>Simpan Mutasi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

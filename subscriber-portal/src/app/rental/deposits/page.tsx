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
import { api, apiErrorMessage } from '@/lib/api';
import { journalNotice } from '@/lib/journalNotice';
import RentalNavTabs from '../components/RentalNavTabs';
import { DIRECT_METHODS } from '../components/RentalPaymentFields';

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

interface ContractOption {
  id: string;
  contract_number: string;
  customer_name: string;
  status: string;
}

const EMPTY_KPI: EscrowKPI = { total_collected: 0, total_refunded: 0, total_applied: 0, held_balance: 0 };

export default function RentalDepositsPage() {
  const [transactions, setTransactions] = useState<DepositTransaction[]>([]);
  const [kpi, setKpi] = useState<EscrowKPI>(EMPTY_KPI);
  const [contracts, setContracts] = useState<ContractOption[]>([]);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Modal State
  const [isRecordModalOpen, setIsRecordModalOpen] = useState<boolean>(false);
  const [contractIdInput, setContractIdInput] = useState<string>('');
  const [txTypeInput, setTxTypeInput] = useState<DepositTransaction['type']>('collected');
  const [txAmountInput, setTxAmountInput] = useState<number>(100000);
  const [txMethodInput, setTxMethodInput] = useState<string>('cash');
  const [txNotesInput, setTxNotesInput] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const fetchDepositData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [deposits, list] = await Promise.all([
        api.get<{ data: DepositTransaction[]; totals: Record<DepositTransaction['type'], number> }>('/rental/deposits'),
        api.get<{ data: ContractOption[] }>('/rental/contracts'),
      ]);
      const total = (kind: DepositTransaction['type']) => Number(deposits.totals[kind]) || 0;
      setTransactions(deposits.data);
      setContracts(list.data.filter(c => c.status !== 'cancelled'));
      setKpi({
        total_collected: total('collected'),
        total_refunded: total('refunded'),
        total_applied: total('applied') + total('retained'),
        held_balance: total('collected') - total('refunded') - total('applied') - total('retained'),
      });
    } catch (err) {
      setNotice({ text: apiErrorMessage(err, 'Data uang jaminan gagal dimuat.'), ok: false });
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

  const movesMoney = txTypeInput === 'collected' || txTypeInput === 'refunded';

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
        payment_method: movesMoney ? txMethodInput : null,
        notes: txNotesInput.trim() || undefined,
      };

      const res = await api.post<{ journal_pending: string | null }>(`/rental/contracts/${contractIdInput}/deposits`, payload);
      setIsRecordModalOpen(false);
      setTxNotesInput('');
      setNotice({ text: `Mutasi uang jaminan tersimpan.${journalNotice(res)}`, ok: !res.journal_pending });
      fetchDepositData();
    } catch (err) {
      setModalError(apiErrorMessage(err, 'Gagal menyimpan mutasi deposit.'));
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
              setContractIdInput('');
              setModalError(null);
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

        {notice && (
          <div role="status" className="erp-card" style={{ padding: '10px 14px', marginBottom: 12, display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, color: notice.ok ? '#047857' : '#b45309' }}>
            <span>{notice.text}</span>
            <button type="button" className="erp-modal-close" aria-label="Tutup pesan" onClick={() => setNotice(null)}><X size={14} /></button>
          </div>
        )}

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
                            <span>{tx.type === 'retained' ? 'Hangus' : 'Potong Denda'}</span>
                          </span>
                        )}
                      </td>

                      {/* Payment Method */}
                      <td style={{ textTransform: 'uppercase', fontFamily: 'monospace', fontSize: 11, color: 'var(--text-sub)' }}>
                        {tx.type === 'collected' || tx.type === 'refunded' ? tx.payment_method : '-'}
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
                  <label className="erp-label" htmlFor="deposit-contract">Kontrak sewa *</label>
                  <select id="deposit-contract" required className="erp-select" value={contractIdInput} onChange={(e) => setContractIdInput(e.target.value)}>
                    <option value="">Pilih kontrak</option>
                    {contracts.map(c => <option key={c.id} value={c.id}>{c.contract_number} - {c.customer_name}</option>)}
                  </select>
                </div>

                <div className="erp-field">
                  <label className="erp-label">
                    Jenis Mutasi *
                  </label>
                  <select
                    value={txTypeInput}
                    onChange={(e) => setTxTypeInput(e.target.value as DepositTransaction['type'])}
                    className="erp-select"
                  >
                    <option value="collected">Uang jaminan diterima</option>
                    <option value="refunded">Dikembalikan ke penyewa</option>
                    <option value="applied">Dipotong untuk denda atau ganti rugi</option>
                    <option value="retained">Hangus karena batal</option>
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

                {movesMoney && (
                  <div className="erp-field">
                    <label className="erp-label" htmlFor="deposit-method">Cara bayar *</label>
                    <select id="deposit-method" value={txMethodInput} onChange={(e) => setTxMethodInput(e.target.value)} className="erp-select">
                      {DIRECT_METHODS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                )}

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

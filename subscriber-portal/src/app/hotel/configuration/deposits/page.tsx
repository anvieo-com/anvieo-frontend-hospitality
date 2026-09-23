'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Shield, Plus, Edit2, Trash2, RefreshCw, Search,
  CheckCircle, AlertCircle, X, Check, Save,
  ArrowUpRight, DollarSign, Sparkles, Tag,
  History, Wallet, CreditCard, Banknote, ShieldAlert,
  ArrowRight, CornerDownRight, FileText, CheckSquare,
  Percent, ChevronRight, Info, AlertTriangle
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── Interfaces ───────────────────────────────────────────────
export interface ExtraChargeOption {
  id: string;
  code: string;
  alias?: string;
  name: string;
  category: string;
  price: number;
  taxable?: boolean;
}

export interface DepositItem {
  id: string;
  tenant_id?: string;
  alias: string;
  name: string;
  description: string;
  linked_extra_charge_id?: string | null;
  linked_extra_charge_alias?: string | null;
  linked_extra_charge_name?: string | null;
  linked_extra_charge_category?: string | null;
  default_rate: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface FolioDepositTransaction {
  id: string;
  transaction_id: string;
  folio_id: string;
  deposit_alias: string;
  payment_type_alias: string;
  currency_code: string;
  original_amount: number;
  remaining_balance: number;
  applied_amount: number;
  status: 'HELD' | 'PARTIALLY_APPLIED' | 'FULLY_APPLIED' | 'REFUNDED' | 'FORFEITED';
  notes?: string;
  created_by?: string;
  created_at?: string;
}

export default function DepositsPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/configuration/deposits');

  // ── State ──────────────────────────────────────────────────
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [deposits, setDeposits] = useState<DepositItem[]>([]);
  const [extraCharges, setExtraCharges] = useState<ExtraChargeOption[]>([]);
  const [transactions, setTransactions] = useState<FolioDepositTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [linkageFilter, setLinkageFilter] = useState<'all' | 'linked' | 'general'>('all');

  // Modal: Create / Edit Deposit Configuration
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    alias: '',
    name: '',
    description: '',
    linked_extra_charge_id: '',
    default_rate: 0,
    is_active: true,
  });
  const [submitting, setSubmitting] = useState(false);

  // Drawer 1: Escrow Transaction History
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [historySearchFolio, setHistorySearchFolio] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('ALL');

  // Drawer 2: Interactive Deposit Lifecycle Simulator
  const [isSimulatorDrawerOpen, setIsSimulatorDrawerOpen] = useState(false);
  const [simulatorTab, setSimulatorTab] = useState<'collect' | 'apply' | 'refund' | 'forfeit'>('collect');
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<any | null>(null);

  // Simulator Form States
  const [simCollect, setSimCollect] = useState({
    folio_id: 'FOLIO-101',
    deposit_alias: 'ECD',
    payment_type: 'CASH',
    amount: 100000,
    notes: 'Jaminan tamu check-in Room 302',
  });

  const [simApply, setSimApply] = useState({
    transaction_id: '',
    bill_charge_amount: 60000,
    notes: 'Potong tagihan Laundry & Room Service',
  });

  const [simRefund, setSimRefund] = useState({
    transaction_id: '',
    notes: 'Pengembalian sisa deposit tunai saat check-out',
  });

  const [simForfeit, setSimForfeit] = useState({
    transaction_id: '',
    reason: 'Kunci akses hilang saat berenang',
  });

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Fetch Master Data ──────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [depData, ecData, txData] = await Promise.all([
        api.get<DepositItem[]>('/hotel-config/deposits'),
        api.get<ExtraChargeOption[]>('/hotel-config/extra-charges').catch(() => []),
        api.get<FolioDepositTransaction[]>('/hotel-config/deposits/transactions').catch(() => []),
      ]);

      setDeposits(Array.isArray(depData) ? depData : []);
      setExtraCharges(Array.isArray(ecData) ? ecData : []);
      setTransactions(Array.isArray(txData) ? txData : []);
    } catch (err: any) {
      console.error('Failed to load deposits:', err);
      notify('Gagal memuat konfigurasi deposits: ' + (err.message || 'Network Error'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Filter Deposits ────────────────────────────────────────
  const filteredDeposits = useMemo(() => {
    return deposits.filter((d) => {
      // Search
      const term = search.toLowerCase();
      const matchSearch =
        d.alias.toLowerCase().includes(term) ||
        d.name.toLowerCase().includes(term) ||
        (d.description && d.description.toLowerCase().includes(term)) ||
        (d.linked_extra_charge_alias && d.linked_extra_charge_alias.toLowerCase().includes(term)) ||
        (d.linked_extra_charge_name && d.linked_extra_charge_name.toLowerCase().includes(term));

      // Status
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && d.is_active) ||
        (statusFilter === 'inactive' && !d.is_active);

      // Linkage
      const matchLinkage =
        linkageFilter === 'all' ||
        (linkageFilter === 'linked' && !!d.linked_extra_charge_id) ||
        (linkageFilter === 'general' && !d.linked_extra_charge_id);

      return matchSearch && matchStatus && matchLinkage;
    });
  }, [deposits, search, statusFilter, linkageFilter]);

  // ── Metrics Calculation ────────────────────────────────────
  const metrics = useMemo(() => {
    const activeConfigs = deposits.filter((d) => d.is_active).length;
    const linkedConfigs = deposits.filter((d) => !!d.linked_extra_charge_id).length;

    // Escrow balances from held transactions
    const totalHeldEscrow = transactions
      .filter((t) => t.status === 'HELD' || t.status === 'PARTIALLY_APPLIED')
      .reduce((acc, t) => acc + (Number(t.remaining_balance) || 0), 0);

    const activeTxCount = transactions.filter(
      (t) => t.status === 'HELD' || t.status === 'PARTIALLY_APPLIED'
    ).length;

    return {
      totalConfigs: deposits.length,
      activeConfigs,
      linkedConfigs,
      totalHeldEscrow,
      activeTxCount,
      totalTx: transactions.length,
    };
  }, [deposits, transactions]);

  // ── Filter Transactions in History Drawer ──────────────────
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const matchFolio =
        !historySearchFolio ||
        t.folio_id.toLowerCase().includes(historySearchFolio.toLowerCase()) ||
        t.transaction_id.toLowerCase().includes(historySearchFolio.toLowerCase()) ||
        t.deposit_alias.toLowerCase().includes(historySearchFolio.toLowerCase());

      const matchStatus =
        historyStatusFilter === 'ALL' || t.status === historyStatusFilter;

      return matchFolio && matchStatus;
    });
  }, [transactions, historySearchFolio, historyStatusFilter]);

  // ── Modal Handlers (Create / Edit) ─────────────────────────
  const handleOpenCreate = () => {
    setEditingId(null);
    setForm({
      alias: '',
      name: '',
      description: '',
      linked_extra_charge_id: '',
      default_rate: 0,
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: DepositItem) => {
    setEditingId(item.id);
    setForm({
      alias: item.alias,
      name: item.name,
      description: item.description || '',
      linked_extra_charge_id: item.linked_extra_charge_id || '',
      default_rate: Number(item.default_rate) || 0,
      is_active: item.is_active,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.alias.trim()) {
      notify('Kode Alias deposit harus diisi!', false);
      return;
    }
    if (!form.name.trim()) {
      notify('Nama jenis deposit harus diisi!', false);
      return;
    }

    setSubmitting(true);
    try {
      const payload: any = {
        alias: form.alias.trim().toUpperCase(),
        name: form.name.trim(),
        description: form.description.trim(),
        linked_extra_charge_id: form.linked_extra_charge_id || null,
        default_rate: Number(form.default_rate) || 0,
        is_active: form.is_active,
      };

      if (editingId) {
        await api.put(`/hotel-config/deposits/${editingId}`, payload);
        notify(`Konfigurasi deposit ${payload.alias} berhasil diperbarui!`);
      } else {
        await api.post('/hotel-config/deposits', payload);
        notify(`Konfigurasi deposit baru ${payload.alias} berhasil ditambahkan!`);
      }

      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      notify('Gagal menyimpan deposit: ' + (err.message || 'Error'), false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: DepositItem) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus konfigurasi deposit "${item.alias} - ${item.name}"?`)) return;

    try {
      await api.delete(`/hotel-config/deposits/${item.id}`);
      notify(`Konfigurasi deposit ${item.alias} berhasil dihapus.`);
      fetchData();
    } catch (err: any) {
      notify('Gagal menghapus deposit: ' + (err.message || 'Error'), false);
    }
  };

  // ── Simulator Execution Handlers ───────────────────────────
  const handleOpenSimulator = (
    tab: 'collect' | 'apply' | 'refund' | 'forfeit' = 'collect',
    targetTxId?: string
  ) => {
    setSimulatorTab(tab);
    setSimResult(null);

    // Auto pick transaction if provided or pick first active
    const activeTx = transactions.filter(
      (t) => t.status === 'HELD' || t.status === 'PARTIALLY_APPLIED'
    );
    const chosenTxId = targetTxId || (activeTx.length > 0 ? activeTx[0].transaction_id : '');

    if (chosenTxId) {
      setSimApply((prev) => ({ ...prev, transaction_id: chosenTxId }));
      setSimRefund((prev) => ({ ...prev, transaction_id: chosenTxId }));
      setSimForfeit((prev) => ({ ...prev, transaction_id: chosenTxId }));
    }

    // Set default collect from available configs
    if (deposits.length > 0) {
      const firstDep = deposits[0];
      setSimCollect((prev) => ({
        ...prev,
        deposit_alias: firstDep.alias,
        amount: Number(firstDep.default_rate) || 100000,
      }));
    }

    setIsSimulatorDrawerOpen(true);
  };

  const handleExecuteCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simCollect.folio_id.trim()) {
      notify('Nomor Folio Tamu harus diisi!', false);
      return;
    }
    if (simCollect.amount <= 0) {
      notify('Nominal deposit harus lebih besar dari 0!', false);
      return;
    }

    setSimLoading(true);
    try {
      const res = await api.post('/hotel-config/deposits/collect', {
        folio_id: simCollect.folio_id.trim(),
        deposit_alias: simCollect.deposit_alias,
        amount: simCollect.amount,
        payment_type_alias: simCollect.payment_type,
        notes: simCollect.notes,
      });
      setSimResult({ type: 'collect', data: res });
      notify('Deposit berhasil diterima & dicatat sebagai Liabilitas Escrow!');
      fetchData();
    } catch (err: any) {
      notify('Gagal menerima deposit: ' + (err.message || 'Error'), false);
    } finally {
      setSimLoading(false);
    }
  };

  const handleExecuteApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simApply.transaction_id) {
      notify('Pilih transaksi deposit yang ingin dipotong!', false);
      return;
    }
    if (simApply.bill_charge_amount <= 0) {
      notify('Nominal tagihan harus lebih besar dari 0!', false);
      return;
    }

    setSimLoading(true);
    try {
      const res = await api.post('/hotel-config/deposits/apply', {
        transaction_id: simApply.transaction_id,
        bill_charge_amount: simApply.bill_charge_amount,
        notes: simApply.notes,
      });
      setSimResult({ type: 'apply', data: res });
      notify('Berhasil mengimbangi (offset) tagihan dari saldo deposit!');
      fetchData();
    } catch (err: any) {
      notify('Gagal memotong deposit: ' + (err.message || 'Error'), false);
    } finally {
      setSimLoading(false);
    }
  };

  const handleExecuteRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simRefund.transaction_id) {
      notify('Pilih transaksi deposit yang ingin di-refund!', false);
      return;
    }

    setSimLoading(true);
    try {
      const res = await api.post('/hotel-config/deposits/refund', {
        transaction_id: simRefund.transaction_id,
        notes: simRefund.notes,
      });
      setSimResult({ type: 'refund', data: res });
      notify('Sisa saldo deposit berhasil dikembalikan ke tamu!');
      fetchData();
    } catch (err: any) {
      notify('Gagal melakukan refund: ' + (err.message || 'Error'), false);
    } finally {
      setSimLoading(false);
    }
  };

  const handleExecuteForfeit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simForfeit.transaction_id) {
      notify('Pilih transaksi deposit yang ingin dideklarasikan hangus!', false);
      return;
    }

    setSimLoading(true);
    try {
      const res = await api.post('/hotel-config/deposits/forfeit', {
        transaction_id: simForfeit.transaction_id,
        reason: simForfeit.reason,
      });
      setSimResult({ type: 'forfeit', data: res });
      notify('Saldo deposit dialihkan menjadi pendapatan denda hotel.');
      fetchData();
    } catch (err: any) {
      notify('Gagal declare forfeit: ' + (err.message || 'Error'), false);
    } finally {
      setSimLoading(false);
    }
  };

  // Helper badge for status (nowrap for clean ledger display)
  const renderStatusBadge = (status: string) => {
    const badgeStyle: React.CSSProperties = {
      display: 'inline-block',
      whiteSpace: 'nowrap',
      padding: '2px 8px',
      borderRadius: 4,
      fontSize: 11,
      fontWeight: 700,
      lineHeight: 1.4,
    };

    switch (status) {
      case 'HELD':
        return (
          <span
            style={{
              ...badgeStyle,
              backgroundColor: 'rgba(245, 158, 11, 0.15)',
              color: '#d97706',
              border: '1px solid rgba(245, 158, 11, 0.3)',
            }}
          >
            HELD (Jaminan)
          </span>
        );
      case 'PARTIALLY_APPLIED':
        return (
          <span
            style={{
              ...badgeStyle,
              backgroundColor: 'rgba(59, 130, 246, 0.15)',
              color: '#2563eb',
              border: '1px solid rgba(59, 130, 246, 0.3)',
            }}
          >
            PARTIALLY APPLIED
          </span>
        );
      case 'FULLY_APPLIED':
        return (
          <span
            style={{
              ...badgeStyle,
              backgroundColor: 'rgba(16, 185, 129, 0.15)',
              color: '#059669',
              border: '1px solid rgba(16, 185, 129, 0.3)',
            }}
          >
            FULLY APPLIED
          </span>
        );
      case 'REFUNDED':
        return (
          <span
            style={{
              ...badgeStyle,
              backgroundColor: 'rgba(139, 92, 246, 0.15)',
              color: '#7c3aed',
              border: '1px solid rgba(139, 92, 246, 0.3)',
            }}
          >
            REFUNDED
          </span>
        );
      case 'FORFEITED':
        return (
          <span
            style={{
              ...badgeStyle,
              backgroundColor: 'rgba(239, 68, 68, 0.15)',
              color: '#dc2626',
              border: '1px solid rgba(239, 68, 68, 0.3)',
            }}
          >
            FORFEITED (Hangus)
          </span>
        );
      default:
        return <span className="chip" style={{ whiteSpace: 'nowrap' }}>{status}</span>;
    }
  };

  return (
    <div className="erp-page">
      {/* 1. Loading & Toast Overlays */}
      <LoadingOverlay loading={loading} text="Memuat konfigurasi Guest Deposits & Escrow..." />
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 99999 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* 2. Pinned Top Bar (64px height) */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={18} color="var(--brand)" />
            <span>Deposits & Guest Escrow Engine</span>
          </div>
          <div className="erp-topbar-sub">
            Konfigurasi Tab &middot; Uang Titipan Tamu &middot; Extra Charge Linkage &middot; Guest Ledger Liability Engine
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="erp-btn"
            onClick={fetchData}
            title="Muat Ulang Data (Refresh)"
            aria-label="Muat Ulang Data"
            style={{ padding: '0 10px', height: 32, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <RefreshCw size={14} />
          </button>
          <button
            className="erp-btn"
            onClick={() => setIsHistoryDrawerOpen(true)}
            title={`Riwayat Escrow & Buku Kasir (${transactions.length} transaksi)`}
            aria-label="Riwayat Escrow"
            style={{
              padding: '0 10px',
              height: 32,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative'
            }}
          >
            <History size={14} />
            {transactions.length > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -4,
                  background: 'var(--brand)',
                  color: '#fff',
                  fontSize: 9,
                  fontWeight: 800,
                  borderRadius: 8,
                  padding: '1px 4px',
                  lineHeight: 1,
                  minWidth: 14,
                  textAlign: 'center'
                }}
              >
                {transactions.length}
              </span>
            )}
          </button>
          <button
            className="erp-btn"
            onClick={() => handleOpenSimulator('collect')}
            title="Simulator Siklus Deposit: Collect, Offset Tagihan, Refund, Hangus"
            aria-label="Simulator Siklus Deposit"
            style={{
              padding: '0 10px',
              height: 32,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--brand)',
              borderColor: 'var(--brand)'
            }}
          >
            <Sparkles size={14} />
          </button>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate}>
              <Plus size={14} /> Tambah Deposit
            </button>
          )}
        </div>
      </div>

      {/* 3. Scrollable Content Area */}
      <main className="erp-scroll">
        {/* A. KPI Stat Cards (Compact & Streamlined) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 12,
            marginBottom: 16,
          }}
        >
          {/* Card 1: Total Master Deposit Types */}
          <div className="erp-card" style={{ padding: '10px 14px', borderLeft: '3px solid var(--brand)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.3 }}>
              Master Konfigurasi
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {metrics.totalConfigs} Jenis Jaminan
            </div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 2, fontWeight: 600 }}>
              {metrics.activeConfigs} aktif dari {metrics.totalConfigs} tipe
            </div>
          </div>

          {/* Card 2: Total Active Escrow Liability */}
          <div className="erp-card" style={{ padding: '10px 14px', borderLeft: '3px solid #f59e0b' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.3 }}>
              Saldo Escrow (Liability)
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#d97706', marginTop: 4 }}>
              Rp {metrics.totalHeldEscrow.toLocaleString('id-ID')}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              {metrics.activeTxCount} transaksi HELD / berjalan
            </div>
          </div>

          {/* Card 3: Dedicated Allocation to Extra Charges */}
          <div className="erp-card" style={{ padding: '10px 14px', borderLeft: '3px solid #10b981' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.3 }}>
              Terikat Layanan
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {metrics.linkedConfigs} Layanan Ekstra
            </div>
            <div style={{ fontSize: 11, color: '#059669', marginTop: 2, fontWeight: 600 }}>
              Prioritas offset Laundry / Minibar
            </div>
          </div>

          {/* Card 4: Accounting Rule Notice */}
          <div className="erp-card" style={{ padding: '10px 14px', borderLeft: '3px solid #6366f1' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.3 }}>
              Ledger Akuntansi
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              Guest Ledger Escrow
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Titipan kasir (bukan revenue)
            </div>
          </div>
        </div>

        {/* B. Filter and Search Bar */}
        <div
          className="erp-card"
          style={{
            padding: '12px 16px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 280 }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: 360 }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-sub)',
                }}
              />
              <input
                type="text"
                className="erp-input"
                placeholder="Cari alias, nama jenis, atau extra charge..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: 32, width: '100%' }}
              />
            </div>

            <select
              className="erp-select"
              value={statusFilter}
              onChange={(e: any) => setStatusFilter(e.target.value)}
              style={{ width: 150 }}
            >
              <option value="all">Semua Status ({deposits.length})</option>
              <option value="active">Hanya Aktif ({deposits.filter((d) => d.is_active).length})</option>
              <option value="inactive">Non-Aktif ({deposits.filter((d) => !d.is_active).length})</option>
            </select>

            <select
              className="erp-select"
              value={linkageFilter}
              onChange={(e: any) => setLinkageFilter(e.target.value)}
              style={{ width: 190 }}
            >
              <option value="all">Semua Keterikatan</option>
              <option value="linked">Terikat Extra Charge</option>
              <option value="general">Jaminan Umum (Bebas)</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="erp-btn"
              onClick={() => setIsHistoryDrawerOpen(true)}
              style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <History size={13} />
              <span>Buka Buku Kasir Escrow</span>
            </button>
          </div>
        </div>

        {/* C. Main Data Table (Anti-Gepeng, Merged Columns, Sticky Header/Footer) */}
        <div
          className="erp-card"
          style={{
            padding: 0,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            border: '1px solid var(--border)',
            borderRadius: 8,
          }}
        >
          <div
            style={{
              padding: '12px 18px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--surface)',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Shield size={16} color="var(--brand)" />
              <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                Daftar Konfigurasi Jenis Deposit ({filteredDeposits.length})
              </span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Total: <strong>{deposits.length}</strong> master deposit terdaftar
            </span>
          </div>

          <div style={{ overflowX: 'auto', maxHeight: 'calc(100vh - 290px)', position: 'relative' }}>
            <table className="erp-table" style={{ margin: 0, width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
              <thead
                style={{
                  position: 'sticky',
                  top: 0,
                  zIndex: 10,
                  background: 'var(--card-bg, #fff)',
                  margin: 0,
                }}
              >
                <tr>
                  <th style={{ minWidth: 260 }}>Jenis Deposit &amp; Peruntukan</th>
                  <th style={{ width: 220 }}>Keterikatan Layanan (Linkage)</th>
                  <th style={{ width: 160, textAlign: 'right' }}>Tarif Acuan (Default)</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredDeposits.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-sub)' }}>
                      <Shield size={32} style={{ margin: '0 auto 8px', opacity: 0.3 }} />
                      <div>Tidak ada data deposit yang sesuai dengan kriteria filter.</div>
                    </td>
                  </tr>
                ) : (
                  filteredDeposits.map((item) => (
                    <tr key={item.id}>
                      {/* 1. Merged: Alias, Nama & Deskripsi / Syarat Pengembalian */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              padding: '2px 7px',
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 800,
                              letterSpacing: 0.5,
                              backgroundColor: 'rgba(99, 102, 241, 0.12)',
                              color: 'var(--brand)',
                              border: '1px solid rgba(99, 102, 241, 0.25)',
                              fontFamily: 'monospace',
                            }}
                          >
                            {item.alias}
                          </span>
                          <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>
                            {item.name}
                          </span>
                        </div>
                        <div style={{ color: 'var(--text-sub)', fontSize: 11, lineHeight: 1.4, marginTop: 4 }}>
                          {item.description || (
                            <span style={{ color: 'var(--text-faint)', fontStyle: 'italic' }}>
                              Jaminan umum guest ledger (bebas).
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 2. Extra Charge Linkage (Neat & Polished Presentation) */}
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {item.linked_extra_charge_alias ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {/* Badge alias + nama */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span
                                style={{
                                  fontFamily: 'monospace',
                                  fontSize: 10,
                                  fontWeight: 800,
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  backgroundColor: 'rgba(16, 185, 129, 0.12)',
                                  color: '#059669',
                                  border: '1px solid rgba(16, 185, 129, 0.25)',
                                  lineHeight: 1.4,
                                  flexShrink: 0,
                                }}
                              >
                                {item.linked_extra_charge_alias}
                              </span>
                              <span style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-main)' }}>
                                {item.linked_extra_charge_name || 'Layanan Ekstra'}
                              </span>
                            </div>
                            {/* Kategori */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#059669', fontWeight: 500 }}>
                              <Tag size={10} style={{ flexShrink: 0 }} />
                              <span>
                                {item.linked_extra_charge_category
                                  ? `Offset ${item.linked_extra_charge_category.toUpperCase()}`
                                  : 'Alokasi Khusus'}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  backgroundColor: 'var(--surface-hover)',
                                  color: 'var(--text-sub)',
                                  border: '1px solid var(--border)',
                                  lineHeight: 1.4,
                                  flexShrink: 0,
                                }}
                              >
                                BEBAS
                              </span>
                              <span style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-main)' }}>
                                Jaminan Umum
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--text-sub)' }}>
                              <Shield size={10} style={{ flexShrink: 0 }} />
                              <span>Guest Ledger · Kamar &amp; Outlet</span>
                            </div>
                          </div>
                        )}
                      </td>

                      {/* 3. Default Rate */}
                      <td style={{ textAlign: 'right' }}>
                        {item.default_rate > 0 ? (
                          <div>
                            <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13, fontFamily: 'monospace' }}>
                              Rp {Number(item.default_rate).toLocaleString('id-ID')}
                            </span>
                            <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Tarif Standar</div>
                          </div>
                        ) : (
                          <span
                            style={{
                              padding: '2px 6px',
                              borderRadius: 4,
                              fontSize: 10,
                              fontWeight: 700,
                              backgroundColor: 'var(--surface-hover)',
                              color: 'var(--text-sub)',
                              border: '1px solid var(--border)',
                            }}
                          >
                            Fleksibel (Kasir)
                          </span>
                        )}
                      </td>

                      {/* 4. Status */}
                      <td style={{ textAlign: 'center' }}>
                        {item.is_active ? (
                          <span className="chip chip-success" style={{ fontSize: 10 }}>Aktif</span>
                        ) : (
                          <span className="chip chip-inactive" style={{ fontSize: 10 }}>Non-Aktif</span>
                        )}
                      </td>

                      {/* 5. Actions */}
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                          <button
                            className="erp-btn"
                            style={{ padding: '4px 6px', height: 26 }}
                            onClick={() => {
                              setSimCollect((prev) => ({
                                ...prev,
                                deposit_alias: item.alias,
                                amount: Number(item.default_rate) || 100000,
                              }));
                              handleOpenSimulator('collect');
                            }}
                            title="Simulasi Terima Deposit Ini"
                          >
                            <Sparkles size={12} color="var(--brand)" />
                          </button>
                          {canUpdate && (
                            <button
                              className="erp-btn"
                              style={{ padding: '4px 6px', height: 26 }}
                              onClick={() => handleOpenEdit(item)}
                              title="Edit Konfigurasi"
                            >
                              <Edit2 size={12} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              className="erp-btn erp-btn-danger"
                              style={{ padding: '4px 6px', height: 26 }}
                              onClick={() => handleDelete(item)}
                              title="Hapus Konfigurasi"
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

          <div
            style={{
              padding: '10px 18px',
              borderTop: '1px solid var(--border)',
              backgroundColor: 'var(--surface-hover)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11,
              color: 'var(--text-sub)',
              position: 'sticky',
              bottom: 0,
              zIndex: 10,
              margin: 0,
              flexShrink: 0,
            }}
          >
            <div>
              Menampilkan <strong>{filteredDeposits.length}</strong> dari total <strong>{deposits.length}</strong> jenis deposit.
            </div>
            <div style={{ display: 'flex', gap: 16 }}>
              <span>
                Prioritas Offset: <strong>Dedicated Extra Charge &rarr; Room Charge</strong>
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* ── Modal: Tambah / Edit Deposit ─────────────────────── */}
      {mounted && isModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          onClick={() => setIsModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: 20,
          }}
        >
          <div
            className="erp-modal"
            style={{
              width: '100%',
              maxWidth: 580,
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface)',
              borderRadius: 12,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              position: 'relative',
              zIndex: 100000,
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="erp-modal-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shield size={18} color="var(--brand)" />
                <span className="erp-modal-title" style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-main)' }}>
                  {editingId ? 'Edit Konfigurasi Deposit' : 'Tambah Konfigurasi Deposit Baru'}
                </span>
              </div>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsModalOpen(false)}
                style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title="Tutup Formulir"
              >
                <X size={15} />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                overflow: 'hidden',
                minHeight: 0,
              }}
            >
              <div
                className="erp-modal-body"
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 12 }}>
                  {/* Alias */}
                  <div className="erp-field">
                    <label className="erp-label">
                      Alias (Kode) <span style={{ color: 'red' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="e.g. ECD"
                      maxLength={10}
                      value={form.alias}
                      onChange={(e) => setForm({ ...form, alias: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>

                  {/* Name */}
                  <div className="erp-field">
                    <label className="erp-label">
                      Nama Deposit <span style={{ color: 'red' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="e.g. Extra Charge Deposit"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* Description */}
                <div className="erp-field">
                  <label className="erp-label">Keterangan &amp; Syarat Pengembalian</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    placeholder="e.g. Uang jaminan layanan laundry & konsumsi minibar kamar. Dikembalikan saat check-out jika tagihan nol."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>

                {/* Extra Charge Linkage */}
                <div className="erp-field">
                  <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Tag size={13} color="var(--brand)" />
                    <span>Extra Charge Linkage (Dedicated Allocation)</span>
                  </label>
                  <select
                    className="erp-select"
                    value={form.linked_extra_charge_id}
                    onChange={(e) => setForm({ ...form, linked_extra_charge_id: e.target.value })}
                  >
                    <option value="">-- Tidak Terikat (Jaminan Umum / Kamar) --</option>
                    {extraCharges.map((ec) => (
                      <option key={ec.id} value={ec.id}>
                        [{ec.code || ec.alias}] {ec.name} (Rp {Number(ec.price).toLocaleString('id-ID')})
                      </option>
                    ))}
                  </select>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                    Jika diikatkan ke Extra Charge, sistem memprioritaskan saldo deposit ini untuk memotong tagihan
                    layanan tersebut sebelum memotong tagihan kamar.
                  </div>
                </div>

                {/* Default Rate */}
                <div className="erp-field">
                  <label className="erp-label">Rate Standar / Default Amount (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    className="erp-input"
                    placeholder="0"
                    value={form.default_rate}
                    onChange={(e) => setForm({ ...form, default_rate: parseFloat(e.target.value) || 0 })}
                  />
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                    Besaran nominal standar jaminan yang otomatis terisi saat registrasi (misal 100.000). Masukkan 0 jika
                    nominal fleksibel ditentukan kasir saat transaksi.
                  </div>
                </div>

                {/* Active Checkbox */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 4 }}>
                  <input
                    type="checkbox"
                    id="dep-active"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    style={{ cursor: 'pointer', width: 16, height: 16 }}
                  />
                  <label htmlFor="dep-active" style={{ fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                    Status Aktif (Tersedia di Kasir Front Desk)
                  </label>
                </div>
              </div>

              <div
                className="erp-modal-footer"
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: 10,
                  padding: '14px 20px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--surface)',
                  flexShrink: 0,
                }}
              >
                <button type="button" className="erp-btn" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={submitting}>
                  <Save size={14} /> {submitting ? 'Menyimpan...' : (editingId ? 'Perbarui Konfigurasi' : 'Simpan Konfigurasi')}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── Drawer 1: Escrow Transaction History & Audit Ledger ── */}
      {mounted && isHistoryDrawerOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-drawer-overlay"
          onClick={() => setIsHistoryDrawerOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'flex-end',
            zIndex: 99999,
          }}
        >
          <div
            className="erp-drawer"
            style={{
              width: '100%',
              maxWidth: 860,
              minWidth: 360,
              height: '100vh',
              maxHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface)',
              boxShadow: '-10px 0 30px -5px rgba(0, 0, 0, 0.3)',
              position: 'relative',
              zIndex: 100000,
              borderRadius: 0,
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="erp-drawer-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <History size={18} color="var(--brand)" />
                <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-main)' }}>
                  Buku Kasir Escrow &amp; Riwayat Transaksi Jaminan Tamu
                </span>
              </div>
              <button
                type="button"
                className="erp-drawer-close"
                onClick={() => setIsHistoryDrawerOpen(false)}
                title="Tutup Riwayat"
              >
                <X size={16} />
              </button>
            </div>

            <div
              className="erp-drawer-body"
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              {/* Drawer Filters */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
                  <Search
                    size={14}
                    style={{
                      position: 'absolute',
                      left: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-sub)',
                    }}
                  />
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Filter No. Folio / ID Transaksi / Alias..."
                    value={historySearchFolio}
                    onChange={(e) => setHistorySearchFolio(e.target.value)}
                    style={{ paddingLeft: 32, width: '100%' }}
                  />
                </div>

                <select
                  className="erp-select"
                  value={historyStatusFilter}
                  onChange={(e) => setHistoryStatusFilter(e.target.value)}
                  style={{ width: 180 }}
                >
                  <option value="ALL">Semua Status Transaksi</option>
                  <option value="HELD">HELD (Jaminan Aktif)</option>
                  <option value="PARTIALLY_APPLIED">PARTIALLY APPLIED</option>
                  <option value="FULLY_APPLIED">FULLY APPLIED</option>
                  <option value="REFUNDED">REFUNDED (Dikembalikan)</option>
                  <option value="FORFEITED">FORFEITED (Hangus/Denda)</option>
                </select>

                <button
                  className="erp-btn"
                  onClick={() => {
                    setHistorySearchFolio('');
                    setHistoryStatusFilter('ALL');
                  }}
                  title="Reset Filter"
                >
                  Reset
                </button>
              </div>

              {/* Transactions Table (Anti-Gepeng, Merged Columns, Sticky Header) */}
              <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 6, maxHeight: 'calc(100vh - 200px)' }}>
                <table className="erp-table" style={{ margin: 0, width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)' }}>
                    <tr>
                      <th style={{ minWidth: 230 }}>Transaksi &amp; No. Folio</th>
                      <th style={{ width: 140, textAlign: 'right' }}>Nominal Awal</th>
                      <th style={{ width: 160, textAlign: 'right' }}>Terpotong / Sisa</th>
                      <th style={{ width: 150, textAlign: 'center', whiteSpace: 'nowrap' }}>Status</th>
                      <th style={{ width: 120, textAlign: 'center' }}>Aksi Cepat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-sub)' }}>
                          <History size={28} style={{ margin: '0 auto 6px', opacity: 0.3 }} />
                          <div>Belum ada data transaksi deposit yang sesuai filter.</div>
                        </td>
                      </tr>
                    ) : (
                      filteredTransactions.map((tx) => (
                        <tr key={tx.id}>
                          {/* 1. Transaksi & Folio (Merged) */}
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 12, fontFamily: 'monospace' }}>
                                {tx.transaction_id}
                              </span>
                              <span
                                style={{
                                  padding: '1px 5px',
                                  borderRadius: 3,
                                  fontSize: 10,
                                  fontWeight: 700,
                                  backgroundColor: 'rgba(99, 102, 241, 0.1)',
                                  color: 'var(--brand)',
                                }}
                              >
                                {tx.deposit_alias}
                              </span>
                              <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-sub)', border: '1px solid var(--border)', padding: '1px 4px', borderRadius: 3 }}>
                                {tx.payment_type_alias}
                              </span>
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 600, marginTop: 2 }}>
                              Folio: {tx.folio_id}
                            </div>
                            {tx.notes && (
                              <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2, lineHeight: 1.3 }}>
                                {tx.notes}
                              </div>
                            )}
                          </td>

                          {/* 2. Nominal Awal */}
                          <td style={{ textAlign: 'right', fontSize: 12, fontFamily: 'monospace' }}>
                            Rp {Number(tx.original_amount).toLocaleString('id-ID')}
                          </td>

                          {/* 3. Terpotong & Sisa Saldo (Merged) */}
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 12, fontWeight: 700, color: '#059669', fontFamily: 'monospace' }}>
                              Rp {Number(tx.remaining_balance).toLocaleString('id-ID')}
                            </div>
                            <div style={{ fontSize: 10, color: '#dc2626', fontFamily: 'monospace' }}>
                              Potong: Rp {Number(tx.applied_amount || 0).toLocaleString('id-ID')}
                            </div>
                          </td>

                          {/* 4. Status */}
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>
                            {renderStatusBadge(tx.status)}
                          </td>

                          {/* 5. Aksi Cepat */}
                          <td style={{ textAlign: 'center' }}>
                            {tx.status === 'HELD' || tx.status === 'PARTIALLY_APPLIED' ? (
                              <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                                <button
                                  className="erp-btn"
                                  style={{ padding: '2px 8px', fontSize: 11, height: 24 }}
                                  onClick={() => {
                                    setIsHistoryDrawerOpen(false);
                                    handleOpenSimulator('apply', tx.transaction_id);
                                  }}
                                  title="Potong Tagihan dari Deposit Ini"
                                >
                                  Potong
                                </button>
                                <button
                                  className="erp-btn"
                                  style={{ padding: '2px 8px', fontSize: 11, height: 24, color: '#7c3aed', borderColor: '#7c3aed' }}
                                  onClick={() => {
                                    setIsHistoryDrawerOpen(false);
                                    handleOpenSimulator('refund', tx.transaction_id);
                                  }}
                                  title="Kembalikan Sisa Saldo ke Tamu"
                                >
                                  Refund
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: 10, color: 'var(--text-sub)', fontStyle: 'italic' }}>Selesai</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div
              className="erp-drawer-footer"
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                padding: '14px 20px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <button className="erp-btn" onClick={() => setIsHistoryDrawerOpen(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Drawer 2: Interactive Deposit Lifecycle Simulator ── */}
      {mounted && isSimulatorDrawerOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-drawer-overlay"
          onClick={() => setIsSimulatorDrawerOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'flex-end',
            zIndex: 99999,
          }}
        >
          <div
            className="erp-drawer"
            style={{
              width: '100%',
              maxWidth: 620,
              minWidth: 340,
              height: '100vh',
              maxHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface)',
              boxShadow: '-10px 0 30px -5px rgba(0, 0, 0, 0.3)',
              position: 'relative',
              zIndex: 100000,
              borderRadius: 0,
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="erp-drawer-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={18} color="var(--brand)" />
                <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-main)' }}>
                  Simulator Siklus Transaksi Guest Deposit &amp; Escrow
                </span>
              </div>
              <button
                type="button"
                className="erp-drawer-close"
                onClick={() => setIsSimulatorDrawerOpen(false)}
                title="Tutup Simulator"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-drawer-body" style={{ padding: 16 }}>
              {/* Tab Navigation */}
              <div
                style={{
                  display: 'flex',
                  borderBottom: '1px solid var(--border)',
                  marginBottom: 16,
                  gap: 4,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSimulatorTab('collect');
                    setSimResult(null);
                  }}
                  style={{
                    padding: '8px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    border: 'none',
                    borderBottom: simulatorTab === 'collect' ? '2px solid var(--brand)' : '2px solid transparent',
                    color: simulatorTab === 'collect' ? 'var(--brand)' : 'var(--text-sub)',
                    backgroundColor: 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  1. Terima Deposit (Collect)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSimulatorTab('apply');
                    setSimResult(null);
                  }}
                  style={{
                    padding: '8px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    border: 'none',
                    borderBottom: simulatorTab === 'apply' ? '2px solid var(--brand)' : '2px solid transparent',
                    color: simulatorTab === 'apply' ? 'var(--brand)' : 'var(--text-sub)',
                    backgroundColor: 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  2. Potong Tagihan (Apply)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSimulatorTab('refund');
                    setSimResult(null);
                  }}
                  style={{
                    padding: '8px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    border: 'none',
                    borderBottom: simulatorTab === 'refund' ? '2px solid var(--brand)' : '2px solid transparent',
                    color: simulatorTab === 'refund' ? 'var(--brand)' : 'var(--text-sub)',
                    backgroundColor: 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  3. Kembalikan (Refund)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSimulatorTab('forfeit');
                    setSimResult(null);
                  }}
                  style={{
                    padding: '8px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    border: 'none',
                    borderBottom: simulatorTab === 'forfeit' ? '2px solid #ef4444' : '2px solid transparent',
                    color: simulatorTab === 'forfeit' ? '#ef4444' : 'var(--text-sub)',
                    backgroundColor: 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  4. Hangus / Denda (Forfeit)
                </button>
              </div>

              {/* TAB 1: COLLECT DEPOSIT */}
              {simulatorTab === 'collect' && (
                <form onSubmit={handleExecuteCollect} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 6,
                      backgroundColor: 'rgba(99, 102, 241, 0.08)',
                      border: '1px solid rgba(99, 102, 241, 0.2)',
                      fontSize: 12,
                      color: 'var(--text-main)',
                      lineHeight: 1.4,
                    }}
                  >
                    <strong>Tahap 1: Menerima Jaminan Tamu</strong>
                    <br />
                    Tamu menyetorkan uang jaminan saat registrasi check-in. Sistem mencatatnya sebagai{' '}
                    <strong>Liabilitas Tamu (Guest Ledger Escrow)</strong>, bukan pendapatan hotel.
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className="erp-field">
                      <label className="erp-label">No. Folio Tamu</label>
                      <input
                        type="text"
                        className="erp-input"
                        value={simCollect.folio_id}
                        onChange={(e) => setSimCollect({ ...simCollect, folio_id: e.target.value })}
                        required
                      />
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Pilih Jenis Deposit</label>
                      <select
                        className="erp-select"
                        value={simCollect.deposit_alias}
                        onChange={(e) => {
                          const alias = e.target.value;
                          const found = deposits.find((d) => d.alias === alias);
                          setSimCollect({
                            ...simCollect,
                            deposit_alias: alias,
                            amount: found && found.default_rate > 0 ? Number(found.default_rate) : simCollect.amount,
                          });
                        }}
                      >
                        {deposits.map((d) => (
                          <option key={d.id} value={d.alias}>
                            [{d.alias}] {d.name} {d.default_rate > 0 ? `(Rp ${Number(d.default_rate).toLocaleString('id-ID')})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className="erp-field">
                      <label className="erp-label">Metode Pembayaran</label>
                      <select
                        className="erp-select"
                        value={simCollect.payment_type}
                        onChange={(e) => setSimCollect({ ...simCollect, payment_type: e.target.value })}
                      >
                        <option value="CASH">Tunai (Cash)</option>
                        <option value="VISA">Visa Credit Card</option>
                        <option value="MASTER">MasterCard</option>
                        <option value="QRIS">QRIS Dinamis</option>
                        <option value="TRANSFER">Bank Transfer</option>
                      </select>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Nominal Deposit (Rp)</label>
                      <input
                        type="number"
                        min={1000}
                        step={5000}
                        className="erp-input"
                        value={simCollect.amount}
                        onChange={(e) => setSimCollect({ ...simCollect, amount: parseFloat(e.target.value) || 0 })}
                        required
                      />
                    </div>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Catatan Transaksi</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={simCollect.notes}
                      onChange={(e) => setSimCollect({ ...simCollect, notes: e.target.value })}
                    />
                  </div>

                  <button type="submit" className="erp-btn erp-btn-primary" disabled={simLoading} style={{ marginTop: 6 }}>
                    <Save size={14} /> {simLoading ? 'Menyimpan...' : 'Eksekusi Penerimaan Deposit (HELD)'}
                  </button>
                </form>
              )}

              {/* TAB 2: APPLY / OFFSET TO BILL */}
              {simulatorTab === 'apply' && (
                <form onSubmit={handleExecuteApply} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 6,
                      backgroundColor: 'rgba(59, 130, 246, 0.08)',
                      border: '1px solid rgba(59, 130, 246, 0.2)',
                      fontSize: 12,
                      color: 'var(--text-main)',
                      lineHeight: 1.4,
                    }}
                  >
                    <strong>Tahap 2: Alokasi & Pengurangan Tagihan (Offset)</strong>
                    <br />
                    Saldo deposit dialokasikan untuk memotong tagihan incidental (Laundry, F&B, Minibar) atau tagihan kamar.
                    Jurnal: <em>Dr Liability Escrow &rarr; Cr Folio Balance</em>.
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Pilih Transaksi Deposit Aktif</label>
                    <select
                      className="erp-select"
                      value={simApply.transaction_id}
                      onChange={(e) => setSimApply({ ...simApply, transaction_id: e.target.value })}
                      required
                    >
                      <option value="">-- Pilih Transaksi HELD / PARTIAL --</option>
                      {transactions
                        .filter((t) => t.status === 'HELD' || t.status === 'PARTIALLY_APPLIED')
                        .map((t) => (
                          <option key={t.id} value={t.transaction_id}>
                            [{t.transaction_id}] {t.folio_id} &middot; {t.deposit_alias} &middot; Sisa: Rp{' '}
                            {Number(t.remaining_balance).toLocaleString('id-ID')} ({t.status})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Nominal Tagihan Layanan yang Mau Dipotong (Rp)</label>
                    <input
                      type="number"
                      min={1000}
                      step={5000}
                      className="erp-input"
                      value={simApply.bill_charge_amount}
                      onChange={(e) => setSimApply({ ...simApply, bill_charge_amount: parseFloat(e.target.value) || 0 })}
                      required
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Keterangan Layanan / Extra Charge</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={simApply.notes}
                      onChange={(e) => setSimApply({ ...simApply, notes: e.target.value })}
                    />
                  </div>

                  <button type="submit" className="erp-btn erp-btn-primary" disabled={simLoading} style={{ marginTop: 6 }}>
                    <Percent size={14} /> {simLoading ? 'Memproses Offset...' : 'Alokasikan ke Tagihan (Apply to Bill)'}
                  </button>
                </form>
              )}

              {/* TAB 3: REFUND REMAINING */}
              {simulatorTab === 'refund' && (
                <form onSubmit={handleExecuteRefund} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 6,
                      backgroundColor: 'rgba(139, 92, 246, 0.08)',
                      border: '1px solid rgba(139, 92, 246, 0.2)',
                      fontSize: 12,
                      color: 'var(--text-main)',
                      lineHeight: 1.4,
                    }}
                  >
                    <strong>Tahap 3: Pengembalian Sisa Deposit Saat Check-out</strong>
                    <br />
                    Jika seluruh tagihan folio sudah lunas atau nol, sisa saldo uang titipan dikembalikan secara penuh
                    kepada tamu via metode pembayaran awal (Tunai / Void Kartu).
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Pilih Transaksi Deposit yang Ada Sisa Saldo</label>
                    <select
                      className="erp-select"
                      value={simRefund.transaction_id}
                      onChange={(e) => setSimRefund({ ...simRefund, transaction_id: e.target.value })}
                      required
                    >
                      <option value="">-- Pilih Transaksi untuk Refund --</option>
                      {transactions
                        .filter(
                          (t) =>
                            (t.status === 'HELD' || t.status === 'PARTIALLY_APPLIED') &&
                            Number(t.remaining_balance) > 0
                        )
                        .map((t) => (
                          <option key={t.id} value={t.transaction_id}>
                            [{t.transaction_id}] {t.folio_id} &middot; Sisa Saldo: Rp{' '}
                            {Number(t.remaining_balance).toLocaleString('id-ID')} via {t.payment_type_alias}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Catatan Pengembalian</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={simRefund.notes}
                      onChange={(e) => setSimRefund({ ...simRefund, notes: e.target.value })}
                    />
                  </div>

                  <button
                    type="submit"
                    className="erp-btn"
                    disabled={simLoading}
                    style={{
                      marginTop: 6,
                      backgroundColor: '#7c3aed',
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: 700,
                    }}
                  >
                    <DollarSign size={14} /> {simLoading ? 'Memproses Refund...' : 'Kembalikan Sisa Saldo ke Tamu (Refund)'}
                  </button>
                </form>
              )}

              {/* TAB 4: FORFEIT PENALTY */}
              {simulatorTab === 'forfeit' && (
                <form onSubmit={handleExecuteForfeit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 6,
                      backgroundColor: 'rgba(239, 68, 68, 0.08)',
                      border: '1px solid rgba(239, 68, 68, 0.25)',
                      fontSize: 12,
                      color: '#b91c1c',
                      lineHeight: 1.4,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                      <AlertTriangle size={14} />
                      <span>Tahap 4: Penalti Kehilangan / Kerusakan (Forfeit)</span>
                    </div>
                    Deposit hangus dan dialihkan menjadi pendapatan denda hotel jika terjadi kehilangan kartu kunci,
                    kerusakan remote, atau pelanggaran tata tertib properti.
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Pilih Transaksi Deposit</label>
                    <select
                      className="erp-select"
                      value={simForfeit.transaction_id}
                      onChange={(e) => setSimForfeit({ ...simForfeit, transaction_id: e.target.value })}
                      required
                    >
                      <option value="">-- Pilih Transaksi Deposit --</option>
                      {transactions
                        .filter(
                          (t) =>
                            (t.status === 'HELD' || t.status === 'PARTIALLY_APPLIED') &&
                            Number(t.remaining_balance) > 0
                        )
                        .map((t) => (
                          <option key={t.id} value={t.transaction_id}>
                            [{t.transaction_id}] {t.folio_id} ({t.deposit_alias}) &middot; Sisa: Rp{' '}
                            {Number(t.remaining_balance).toLocaleString('id-ID')}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Alasan Denda / Penalti</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={simForfeit.reason}
                      onChange={(e) => setSimForfeit({ ...simForfeit, reason: e.target.value })}
                      placeholder="e.g. Kartu kunci akses hilang di kolam renang"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="erp-btn erp-btn-danger"
                    disabled={simLoading}
                    style={{ marginTop: 6, fontWeight: 700 }}
                  >
                    <ShieldAlert size={14} />{' '}
                    {simLoading ? 'Mengklaim Penalti...' : 'Klaim Sebagai Pendapatan Denda Hotel (Forfeit)'}
                  </button>
                </form>
              )}

              {/* SIMULATION RESULT FEEDBACK CARD */}
              {simResult && (
                <div
                  style={{
                    marginTop: 16,
                    padding: 14,
                    borderRadius: 6,
                    backgroundColor: 'var(--surface-hover)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                    <CheckCircle size={15} color="#10b981" />
                    <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                      Hasil Eksekusi Simulasi Engine
                    </span>
                  </div>

                  <div style={{ fontSize: 12, color: 'var(--text-main)', lineHeight: 1.5 }}>
                    <div>
                      Pesan: <strong>{simResult.data?.message}</strong>
                    </div>
                    {simResult.data?.applied_amount !== undefined && (
                      <div style={{ marginTop: 4 }}>
                        Terpotong Tagihan: <strong>Rp {simResult.data.applied_amount.toLocaleString('id-ID')}</strong> | Sisa
                        Tagihan Folio: <strong>Rp {simResult.data.remaining_bill.toLocaleString('id-ID')}</strong>
                      </div>
                    )}
                    {simResult.data?.deposit_remaining !== undefined && (
                      <div>
                        Sisa Saldo Deposit: <strong>Rp {simResult.data.deposit_remaining.toLocaleString('id-ID')}</strong> | Status:{' '}
                        <strong>{simResult.data.deposit_status}</strong>
                      </div>
                    )}
                    {simResult.data?.refund_amount !== undefined && (
                      <div>
                        Nominal Refund: <strong>Rp {simResult.data.refund_amount.toLocaleString('id-ID')}</strong> via{' '}
                        <strong>{simResult.data.refund_via}</strong>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div
              className="erp-drawer-footer"
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                padding: '14px 20px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <button className="erp-btn" onClick={() => setIsSimulatorDrawerOpen(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

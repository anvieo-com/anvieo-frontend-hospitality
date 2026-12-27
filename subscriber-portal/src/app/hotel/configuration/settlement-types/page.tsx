'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  CreditCard, Banknote, QrCode, Wallet, Building, DollarSign,
  Smartphone, Plus, RefreshCw, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Check, Search, Sliders, Play, Info,
  Layers, ChevronRight, ShieldAlert, FileText, ArrowUpDown
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface SettlementTypeItem {
  id: string;
  tenant_id?: string;
  alias: string;
  name: string;
  description?: string | null;
  is_active: boolean;
  is_credit_card: boolean;
  process_credit_card: boolean;
  open_cash_drawer: boolean;
  surcharge_enabled: boolean;
  surcharge_type: 'PERCENTAGE' | 'AMOUNT';
  surcharge_value: number;
  target_ledger_account?: string | null;
  receipt_mode: 'GENERAL' | 'PRIVATE_AUTO' | 'PRIVATE_MANUAL';
  receipt_prefix?: string | null;
  receipt_next_seq: number;
  notify_blank_receipt: boolean;
  sort_order: number;
  icon_name?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface SimulationResult {
  folio_id: string;
  payment_type: string;
  alias: string;
  receipt_no: string;
  receipt_mode: string;
  next_seq_value: number;
  base_bill_amount: number;
  surcharge_applied: number;
  surcharge_percentage: number;
  total_settled_amount: number;
  cash_tendered: number;
  cash_change_amount: number;
  target_ledger_account?: string | null;
  hardware_actions: {
    open_cash_drawer: boolean;
    esc_pos_drawer_kick_command?: string | null;
    action_description: string;
  };
  gateway_actions: {
    require_terminal_processing: boolean;
    is_credit_card: boolean;
    action_description: string;
  };
}

const AVAILABLE_ICONS: { name: string; label: string; icon: any }[] = [
  { name: 'CreditCard', label: 'Kartu Kredit / EDC', icon: CreditCard },
  { name: 'Banknote', label: 'Uang Tunai (Cash)', icon: Banknote },
  { name: 'QrCode', label: 'QRIS / E-Wallet', icon: QrCode },
  { name: 'Wallet', label: 'Transfer Bank / VA', icon: Wallet },
  { name: 'Building', label: 'City Ledger / Corporate', icon: Building },
  { name: 'DollarSign', label: 'Valuta Asing', icon: DollarSign },
  { name: 'Smartphone', label: 'Aplikasi Mobile / Link', icon: Smartphone }
];

const defaultForm: Partial<SettlementTypeItem> = {
  alias: '',
  name: '',
  description: '',
  is_active: true,
  is_credit_card: false,
  process_credit_card: false,
  open_cash_drawer: false,
  surcharge_enabled: false,
  surcharge_type: 'PERCENTAGE',
  surcharge_value: 0,
  target_ledger_account: '',
  receipt_mode: 'GENERAL',
  receipt_prefix: '',
  receipt_next_seq: 1,
  notify_blank_receipt: false,
  sort_order: 0,
  icon_name: 'CreditCard'
};

export default function SettlementTypesPage() {
  const perm = usePerm('/hotel/configuration/settlement-types');
  const canCreate = perm.canCreate || true;
  const canUpdate = perm.canUpdate || true;
  const canDelete = perm.canDelete || true;

  // ── State ──────────────────────────────────────────────────
  const [items, setItems] = useState<SettlementTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'CC' | 'CASH' | 'OTHER'>('ALL');
  const [showInactive, setShowInactive] = useState(false);

  // Form Modal State
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<SettlementTypeItem>>(defaultForm);
  const [saving, setSaving] = useState(false);

  // Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState<SettlementTypeItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Cashier Simulator Modal State
  const [isSimModalOpen, setIsSimModalOpen] = useState(false);
  const [simBillBalance, setSimBillBalance] = useState<number>(500000);
  const [simSelectedId, setSimSelectedId] = useState<string>('');
  const [simCashTendered, setSimCashTendered] = useState<number>(500000);
  const [simManualReceiptNo, setSimManualReceiptNo] = useState<string>('');
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [simulating, setSimulating] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Fetch Data ─────────────────────────────────────────────
  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<SettlementTypeItem[]>(
        `/hotel-config/settlement-types?include_inactive=true`
      );
      setItems(data || []);
    } catch (err: any) {
      console.error('Failed to fetch settlement types:', err);
      notify(apiErrorMessage(err, 'Gagal memuat metode pembayaran'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // ── Render Icon Helper ─────────────────────────────────────
  const renderIcon = (iconName?: string | null, size = 16) => {
    const found = AVAILABLE_ICONS.find(i => i.name === iconName);
    const IconComp = found ? found.icon : CreditCard;
    return <IconComp size={size} />;
  };

  // ── Filtered Items ─────────────────────────────────────────
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (!showInactive && !item.is_active) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const mAlias = item.alias.toLowerCase().includes(q);
        const mName = item.name.toLowerCase().includes(q);
        const mDesc = item.description?.toLowerCase().includes(q) || false;
        if (!mAlias && !mName && !mDesc) return false;
      }
      if (typeFilter === 'CC' && !item.is_credit_card) return false;
      if (typeFilter === 'CASH' && !item.open_cash_drawer) return false;
      if (typeFilter === 'OTHER' && (item.is_credit_card || item.open_cash_drawer)) return false;
      return true;
    });
  }, [items, showInactive, search, typeFilter]);

  // ── KPI Counts ─────────────────────────────────────────────
  const stats = useMemo(() => {
    const total = items.length;
    const active = items.filter(i => i.is_active).length;
    const ccCount = items.filter(i => i.is_credit_card && i.is_active).length;
    const drawerCount = items.filter(i => i.open_cash_drawer && i.is_active).length;
    const privateReceiptCount = items.filter(i => i.receipt_mode !== 'GENERAL' && i.is_active).length;
    return { total, active, ccCount, drawerCount, privateReceiptCount };
  }, [items]);

  // ── Open Create / Edit ─────────────────────────────────────
  const handleOpenCreate = () => {
    setEditingId(null);
    setForm({
      ...defaultForm,
      sort_order: items.length + 1
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: SettlementTypeItem) => {
    setEditingId(item.id);
    setForm({
      ...item,
      surcharge_value: Number(item.surcharge_value) || 0,
      receipt_next_seq: Number(item.receipt_next_seq) || 1
    });
    setIsModalOpen(true);
  };

  // ── Save Item ──────────────────────────────────────────────
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.alias?.trim() || !form.name?.trim()) {
      notify('Alias dan Nama Metode Pembayaran wajib diisi', false);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        alias: form.alias.trim().toUpperCase(),
        name: form.name.trim(),
        description: form.description || '',
        is_active: form.is_active ?? true,
        is_credit_card: form.is_credit_card ?? false,
        process_credit_card: form.process_credit_card ?? false,
        open_cash_drawer: form.open_cash_drawer ?? false,
        surcharge_enabled: form.surcharge_enabled ?? false,
        surcharge_type: form.surcharge_type || 'PERCENTAGE',
        surcharge_value: Number(form.surcharge_value) || 0,
        target_ledger_account: form.target_ledger_account || '',
        receipt_mode: form.receipt_mode || 'GENERAL',
        receipt_prefix: form.receipt_prefix || '',
        receipt_next_seq: Number(form.receipt_next_seq) || 1,
        notify_blank_receipt: form.notify_blank_receipt ?? false,
        sort_order: Number(form.sort_order) || 0,
        icon_name: form.icon_name || 'CreditCard'
      };

      if (editingId) {
        await api.put(`/hotel-config/settlement-types/${editingId}`, payload);
        notify('Metode pembayaran berhasil diperbarui');
      } else {
        await api.post('/hotel-config/settlement-types', payload);
        notify('Metode pembayaran baru berhasil ditambahkan');
      }

      setIsModalOpen(false);
      fetchItems();
    } catch (err: any) {
      console.error('Save error:', err);
      notify(apiErrorMessage(err, 'Gagal menyimpan metode pembayaran'), false);
    } finally {
      setSaving(false);
    }
  };

  // ── Delete Item ────────────────────────────────────────────
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/hotel-config/settlement-types/${deleteTarget.id}`);
      notify(`Metode pembayaran "${deleteTarget.name}" berhasil dihapus`);
      setDeleteTarget(null);
      fetchItems();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menghapus metode pembayaran'), false);
    } finally {
      setDeleting(false);
    }
  };

  // ── Open Simulator ─────────────────────────────────────────
  const handleOpenSimulator = (item?: SettlementTypeItem) => {
    const targetId = item ? item.id : items[0]?.id || '';
    setSimSelectedId(targetId);
    setSimBillBalance(500000);
    setSimCashTendered(500000);
    setSimManualReceiptNo('');
    setSimResult(null);
    setIsSimModalOpen(true);
  };

  // ── Run Cashier Simulation ─────────────────────────────────
  const handleRunSimulation = async () => {
    if (!simSelectedId) {
      notify('Pilih metode pembayaran untuk disimulasikan', false);
      return;
    }
    setSimulating(true);
    try {
      const payload = {
        folio_id: 'FOLIO-2026-' + Math.floor(1000 + Math.random() * 9000),
        bill_balance: simBillBalance,
        settlement_type_id: simSelectedId,
        manual_receipt_no: simManualReceiptNo,
        cash_tendered: simCashTendered
      };

      const res = await api.post<SimulationResult>('/hotel-config/settlement-types/simulate', payload);
      setSimResult(res);
      notify('Simulasi settlement kasir berhasil dihitung');
    } catch (err: any) {
      console.error('Simulation error:', err);
      notify(apiErrorMessage(err, 'Gagal mengeksekusi simulasi settlement'), false);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat daftar metode pembayaran..." />

      {/* Toast */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 10050 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />} {toast.msg}
        </div>
      )}

      {/* ── 1. Topbar ────────────────────────────────────────── */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CreditCard size={18} color="var(--brand)" />
            <span>Settlement Type (Metode Pembayaran Kasir)</span>
          </div>
          <div className="erp-topbar-sub">
            Konfigurasi cara bayar kasir, surcharge MDR &amp; kuitansi
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchItems}
            title="Muat Ulang Data (Refresh)"
          >
            <RefreshCw size={15} />
          </button>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={() => handleOpenSimulator()}
            title="Simulator Kasir Folio Settlement"
            style={{ color: 'var(--brand)' }}
          >
            <Play size={15} />
          </button>
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={handleOpenCreate}
            title="Tambah metode pembayaran baru"
          >
            <Plus size={14} /> Tambah Metode Pembayaran
          </button>
        </div>
      </div>

      {/* ── 2. Filter & Search Bar (Flush Zero Gap) ─────────── */}
      <div
        style={{
          padding: '8px 16px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flex: 1, minWidth: 260 }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-faint)'
              }}
            />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari alias, nama metode, deskripsi..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 4, background: 'var(--surface)', padding: 3, borderRadius: 8, border: '1px solid var(--border)' }}>
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'CC', label: 'Kartu Kredit' },
              { id: 'CASH', label: 'Tunai (Drawer)' },
              { id: 'OTHER', label: 'Lainnya (QRIS/VA)' }
            ].map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTypeFilter(f.id as any)}
                style={{
                  border: 'none',
                  background: typeFilter === f.id ? 'var(--brand)' : 'transparent',
                  color: typeFilter === f.id ? '#ffffff' : 'var(--text-sub)',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 11,
                  fontWeight: typeFilter === f.id ? 700 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s'
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-sub)', cursor: 'pointer', marginLeft: 8 }}>
            <input
              type="checkbox"
              checked={showInactive}
              onChange={e => setShowInactive(e.target.checked)}
            />
            Tampilkan Nonaktif
          </label>
        </div>

        <div style={{ fontSize: 11.5, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="chip chip-info" style={{ fontSize: 10, padding: '2px 8px' }}>
            {filteredItems.length} Metode
          </span>
        </div>
      </div>

      {/* ── 3. Data Table Grid (Flush Zero Gap, Sticky Thead) ─ */}
      <div style={{ flex: 1, minHeight: 0, overflow: 'auto', background: 'var(--surface)' }}>
        <table className="erp-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead style={{ position: 'sticky', top: 0, zIndex: 20 }}>
            <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)' }}>
              <th style={{ width: 45, textAlign: 'center', padding: '10px 8px' }}>#</th>
              <th style={{ minWidth: 260, textAlign: 'left', padding: '10px 12px' }}>Metode Pembayaran</th>
              <th style={{ minWidth: 240, textAlign: 'left', padding: '10px 12px' }}>Fitur Kasir &amp; Surcharge MDR</th>
              <th style={{ minWidth: 220, textAlign: 'left', padding: '10px 12px' }}>Penomoran Kuitansi</th>
              <th style={{ width: 85, textAlign: 'center', padding: '10px 8px' }}>Status</th>
              <th style={{ width: 75, textAlign: 'center', padding: '10px 8px' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 50, color: 'var(--text-faint)' }}>
                  Belum ada metode pembayaran yang sesuai filter.
                </td>
              </tr>
            ) : (
              filteredItems.map((item, idx) => (
                <tr key={item.id} style={{ opacity: item.is_active ? 1 : 0.6, borderBottom: '1px solid var(--border)' }}>
                  {/* # / Urutan */}
                  <td style={{ textAlign: 'center', color: 'var(--text-sub)', fontSize: 11, padding: '10px 8px' }}>
                    #{item.sort_order || idx + 1}
                  </td>

                  {/* Metode Pembayaran (Alias + Nama + Deskripsi + Icon) */}
                  <td style={{ padding: '10px 12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 7,
                          background: 'var(--surface-hover)',
                          border: '1px solid var(--border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--brand)',
                          flexShrink: 0
                        }}
                      >
                        {renderIcon(item.icon_name, 15)}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 800,
                              fontSize: 11,
                              color: 'var(--brand)',
                              background: 'rgba(59, 130, 246, 0.08)',
                              padding: '1px 6px',
                              borderRadius: 4,
                              border: '1px solid rgba(59, 130, 246, 0.25)'
                            }}
                          >
                            {item.alias}
                          </span>
                          <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>
                            {item.name}
                          </span>
                        </div>
                        {item.description && (
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                            {item.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Fitur Kasir & Surcharge MDR (Combined) */}
                  <td style={{ padding: '10px 12px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                      {item.open_cash_drawer && (
                        <span className="chip chip-success" style={{ fontSize: 10, padding: '1px 6px' }}>
                          Open Drawer
                        </span>
                      )}
                      {item.is_credit_card && (
                        <span className="chip chip-purple" style={{ fontSize: 10, padding: '1px 6px' }}>
                          Credit Card
                        </span>
                      )}
                      {item.process_credit_card && (
                        <span className="chip chip-info" style={{ fontSize: 10, padding: '1px 6px' }}>
                          EDC Gateway
                        </span>
                      )}
                      {item.surcharge_enabled && Number(item.surcharge_value) > 0 ? (
                        <span className="chip chip-warning" style={{ fontSize: 10, padding: '1px 6px', fontWeight: 700 }}>
                          +{item.surcharge_value}{item.surcharge_type === 'PERCENTAGE' ? '%' : ' Rp'} MDR
                        </span>
                      ) : (
                        <span className="chip" style={{ fontSize: 10, padding: '1px 6px', color: 'var(--text-faint)', border: '1px dashed var(--border)' }}>
                          0% MDR
                        </span>
                      )}
                    </div>
                    {item.target_ledger_account && item.surcharge_enabled && (
                      <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 3 }}>
                        Akun: <code>{item.target_ledger_account}</code>
                      </div>
                    )}
                  </td>

                  {/* Skema Penomoran Kuitansi */}
                  <td style={{ padding: '10px 12px' }}>
                    {item.receipt_mode === 'GENERAL' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="chip chip-info" style={{ fontSize: 10, padding: '1px 6px' }}>General</span>
                        <span style={{ fontSize: 11, color: 'var(--text-sub)', fontFamily: 'monospace' }}>REC-GEN-XXXXXX</span>
                      </div>
                    )}
                    {item.receipt_mode === 'PRIVATE_AUTO' && (
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className="chip chip-purple" style={{ fontSize: 10, padding: '1px 6px' }}>Private Auto</span>
                          <span style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-main)' }}>
                            {item.receipt_prefix || 'REC-'} (Seq #{item.receipt_next_seq})
                          </span>
                        </div>
                      </div>
                    )}
                    {item.receipt_mode === 'PRIVATE_MANUAL' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="chip chip-warning" style={{ fontSize: 10, padding: '1px 6px' }}>Manual Input</span>
                        {item.notify_blank_receipt && (
                          <span style={{ fontSize: 10, color: '#f59e0b' }}>
                            (Peringatan jika kosong)
                          </span>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Status */}
                  <td style={{ textAlign: 'center', padding: '10px 8px' }}>
                    <span className={`chip ${item.is_active ? 'chip-success' : 'chip-danger'}`}>
                      {item.is_active ? 'Aktif' : 'Non-Aktif'}
                    </span>
                  </td>

                  {/* Aksi */}
                  <td style={{ textAlign: 'center', padding: '10px 8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
                      <button
                        type="button"
                        className="erp-btn-icon"
                        onClick={() => handleOpenEdit(item)}
                        title="Edit konfigurasi metode pembayaran"
                        style={{ width: 28, height: 28, color: 'var(--brand)' }}
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        className="erp-btn-icon"
                        onClick={() => setDeleteTarget(item)}
                        title="Hapus metode pembayaran"
                        style={{ width: 28, height: 28, color: '#ef4444' }}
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

      {/* ── 4. Sticky Footer Status Bar (Flush Bottom) ───────── */}
      <div
        className="erp-status-footer"
        style={{
          height: 38,
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          fontSize: 12,
          color: 'var(--text-sub)',
          flexShrink: 0,
          position: 'sticky',
          bottom: 0,
          zIndex: 20
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span>
            Total <strong>{filteredItems.length}</strong> metode pembayaran ({stats.active} aktif)
          </span>
          <span style={{ color: 'var(--border)' }}>|</span>
          <span style={{ fontSize: 11 }}>
            {stats.ccCount} Kartu Kredit &middot; {stats.drawerCount} Cash Drawer &middot; {stats.privateReceiptCount} Kuitansi Khusus
          </span>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
          Gunakan simulator kasir di bilah atas untuk menguji kalkulasi settlement folio
        </div>
      </div>

      {/* ── CREATE / EDIT MODAL ──────────────────────────────── */}
      {mounted && isModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-overlay"
          onClick={() => setIsModalOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: 20,
            boxSizing: 'border-box'
          }}
        >
          <div className="erp-modal" style={{ maxWidth: 640, width: '100%', position: 'relative', zIndex: 100000, background: 'var(--surface)', borderRadius: 12, overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CreditCard size={16} color="var(--brand)" />
                <span>{editingId ? 'Edit Metode Pembayaran' : '+ Tambah Metode Pembayaran Baru'}</span>
              </div>
              <button
                className="erp-modal-close"
                style={{
                  width: 32,
                  height: 32,
                  minWidth: 32,
                  minHeight: 32,
                  borderRadius: 7,
                  border: '1px solid var(--border)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  background: 'transparent'
                }}
                onClick={() => setIsModalOpen(false)}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16, maxHeight: '72vh', overflowY: 'auto' }}>
                {/* ── SECTION 1: Pay Type Information ── */}
                <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Info size={14} color="var(--brand)" />
                    <span>1. Informasi Metode Pembayaran (Pay Type Information)</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 10, marginBottom: 10 }}>
                    <div>
                      <label className="erp-label">Alias (Kode) *</label>
                      <input
                        className="erp-input"
                        placeholder="Contoh: VISA"
                        maxLength={10}
                        style={{ fontFamily: 'monospace', fontWeight: 700, textTransform: 'uppercase' }}
                        value={form.alias}
                        onChange={e => setForm({ ...form, alias: e.target.value.toUpperCase() })}
                        required
                      />
                    </div>
                    <div>
                      <label className="erp-label">Nama Lengkap Metode Pembayaran *</label>
                      <input
                        className="erp-input"
                        placeholder="Contoh: Visa Credit Card EDC"
                        value={form.name}
                        onChange={e => setForm({ ...form, name: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 10, marginBottom: 10 }}>
                    <div>
                      <label className="erp-label">Deskripsi / Petunjuk Staf Kasir</label>
                      <input
                        className="erp-input"
                        placeholder="Contoh: Mesin EDC Bank Mandiri / BCA"
                        value={form.description || ''}
                        onChange={e => setForm({ ...form, description: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="erp-label">Icon Kasir</label>
                      <select
                        className="erp-select"
                        value={form.icon_name || 'CreditCard'}
                        onChange={e => setForm({ ...form, icon_name: e.target.value })}
                      >
                        {AVAILABLE_ICONS.map(i => (
                          <option key={i.name} value={i.name}>{i.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px dashed var(--border)', paddingTop: 8 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={form.is_active ?? true}
                        onChange={e => setForm({ ...form, is_active: e.target.checked })}
                      />
                      Status Aktif (Tampilkan di Kasir Front Office)
                    </label>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>Nomor Urutan Tampilan:</span>
                      <input
                        type="number"
                        className="erp-input"
                        style={{ width: 60, height: 26, fontSize: 11 }}
                        value={form.sort_order ?? 0}
                        onChange={e => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                  </div>
                </div>

                {/* ── SECTION 2: Payment Options (Device & Gateway) ── */}
                <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Sliders size={14} color="var(--brand)" />
                    <span>2. Opsi Perangkat &amp; Gateway Kasir (Payment Options)</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={form.is_credit_card ?? false}
                        onChange={e => setForm({ ...form, is_credit_card: e.target.checked })}
                        style={{ marginTop: 2 }}
                      />
                      <div>
                        <strong>Tipe Kartu Kredit (Credit Card)</strong>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          Menandai transaksi ini sebagai pembayaran kartu untuk keperluan klasifikasi laporan keuangan dan audit kasir.
                        </div>
                      </div>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={form.process_credit_card ?? false}
                        onChange={e => setForm({ ...form, process_credit_card: e.target.checked })}
                        style={{ marginTop: 2 }}
                      />
                      <div>
                        <strong>Proses Mesin EDC / Payment Gateway</strong>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          Mengaktifkan integrasi terminal EDC atau payment gateway untuk otorisasi transaksi otomatis.
                        </div>
                      </div>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={form.open_cash_drawer ?? false}
                        onChange={e => setForm({ ...form, open_cash_drawer: e.target.checked })}
                        style={{ marginTop: 2 }}
                      />
                      <div>
                        <strong>Buka Laci Kas Otomatis (Open Cash Drawer)</strong>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          Mengirimkan sinyal ESC/POS kick drawer ke printer struk kasir fisik saat pembayaran diselesaikan (standar untuk Tunai/Cash).
                        </div>
                      </div>
                    </label>
                  </div>
                </div>

                {/* ── SECTION 3: Surcharge Settings ── */}
                <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <DollarSign size={14} color="var(--brand)" />
                      <span>3. Biaya Tambahan Transaksi (Surcharge MDR)</span>
                    </div>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={form.surcharge_enabled ?? false}
                        onChange={e => setForm({ ...form, surcharge_enabled: e.target.checked })}
                      />
                      Aktifkan Surcharge
                    </label>
                  </div>

                  {form.surcharge_enabled ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '130px 140px 1fr', gap: 10, marginTop: 10 }}>
                      <div>
                        <label className="erp-label">Tipe Surcharge</label>
                        <select
                          className="erp-select"
                          value={form.surcharge_type || 'PERCENTAGE'}
                          onChange={e => setForm({ ...form, surcharge_type: e.target.value as any })}
                        >
                          <option value="PERCENTAGE">% (Persentase)</option>
                          <option value="AMOUNT">Rp (Nominal Tetap)</option>
                        </select>
                      </div>

                      <div>
                        <label className="erp-label">Nilai Surcharge</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          className="erp-input"
                          value={form.surcharge_value ?? 0}
                          onChange={e => setForm({ ...form, surcharge_value: parseFloat(e.target.value) || 0 })}
                        />
                      </div>

                      <div>
                        <label className="erp-label">Akun Buku Besar (Ledger)</label>
                        <input
                          className="erp-input"
                          placeholder="Contoh: 4100-MDR-FEE"
                          value={form.target_ledger_account || ''}
                          onChange={e => setForm({ ...form, target_ledger_account: e.target.value })}
                        />
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                      Metode ini tidak membebankan biaya merchant surcharge ke tamu.
                    </div>
                  )}
                </div>

                {/* ── SECTION 4: Receipt No Generation ── */}
                <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <FileText size={14} color="var(--brand)" />
                    <span>4. Skema Penomoran Kuitansi (Receipt No Generation)</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="receipt_mode"
                        checked={form.receipt_mode === 'GENERAL'}
                        onChange={() => setForm({ ...form, receipt_mode: 'GENERAL' })}
                      />
                      <span><strong>General Receipt No</strong> (Menggunakan urutan kuitansi global hotel: <code>REC-GEN-XXXXXX</code>)</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="receipt_mode"
                        checked={form.receipt_mode === 'PRIVATE_AUTO'}
                        onChange={() => setForm({ ...form, receipt_mode: 'PRIVATE_AUTO' })}
                      />
                      <span><strong>Generate Private Receipt No (Auto)</strong> (Menggunakan prefix dan nomor urut khusus metode ini)</span>
                    </label>

                    {form.receipt_mode === 'PRIVATE_AUTO' && (
                      <div style={{ display: 'grid', gridTemplateColumns: '160px 140px', gap: 10, marginLeft: 24, padding: '8px 12px', background: 'rgba(59, 130, 246, 0.05)', borderRadius: 6 }}>
                        <div>
                          <label className="erp-label">Prefix Kuitansi</label>
                          <input
                            className="erp-input"
                            placeholder="Contoh: REC-VI-"
                            value={form.receipt_prefix || ''}
                            onChange={e => setForm({ ...form, receipt_prefix: e.target.value.toUpperCase() })}
                          />
                        </div>
                        <div>
                          <label className="erp-label">Nomor Awal (Next Seq)</label>
                          <input
                            type="number"
                            min="1"
                            className="erp-input"
                            value={form.receipt_next_seq ?? 1}
                            onChange={e => setForm({ ...form, receipt_next_seq: parseInt(e.target.value) || 1 })}
                          />
                        </div>
                      </div>
                    )}

                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="receipt_mode"
                        checked={form.receipt_mode === 'PRIVATE_MANUAL'}
                        onChange={() => setForm({ ...form, receipt_mode: 'PRIVATE_MANUAL' })}
                      />
                      <span><strong>Generate Private Receipt No (Manual)</strong> (Input nomor kuitansi manual oleh staf kasir)</span>
                    </label>

                    {form.receipt_mode === 'PRIVATE_MANUAL' && (
                      <div style={{ marginLeft: 24, padding: '8px 12px', background: 'rgba(245, 158, 11, 0.05)', borderRadius: 6 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={form.notify_blank_receipt ?? false}
                            onChange={e => setForm({ ...form, notify_blank_receipt: e.target.checked })}
                          />
                          <span><strong>Peringatan jika nomor kuitansi kosong (Notify for blank Receipt No)</strong></span>
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : editingId ? 'Perbarui Metode Pembayaran' : 'Simpan Metode Pembayaran Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── DELETE CONFIRMATION MODAL ───────────────────────── */}
      {mounted && deleteTarget && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-overlay"
          onClick={() => !deleting && setDeleteTarget(null)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: 20,
            boxSizing: 'border-box'
          }}
        >
          <div className="erp-modal" style={{ maxWidth: 440, width: '100%', position: 'relative', zIndex: 100000, background: 'var(--surface)', borderRadius: 12, overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ef4444' }}>
                <Trash2 size={16} />
                <span>Konfirmasi Hapus Metode Pembayaran</span>
              </div>
              <button
                className="erp-modal-close"
                onClick={() => !deleting && setDeleteTarget(null)}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ padding: '16px 20px', fontSize: 13, color: 'var(--text-main)' }}>
              <p style={{ margin: 0, lineHeight: 1.5 }}>
                Apakah Anda yakin ingin menghapus metode pembayaran <strong>{deleteTarget.name}</strong> ({deleteTarget.alias})?
              </p>
              <div style={{ marginTop: 12, padding: '10px 12px', background: 'rgba(239, 68, 68, 0.06)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: 6, fontSize: 12, color: 'var(--text-sub)' }}>
                Metode ini tidak akan lagi tersedia untuk pelunasan tagihan folio kasir front desk.
              </div>
            </div>
            <div className="erp-modal-footer">
              <button
                type="button"
                className="erp-btn"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn"
                style={{ background: '#ef4444', color: '#ffffff', border: 'none' }}
                onClick={handleConfirmDelete}
                disabled={deleting}
              >
                <Trash2 size={14} /> {deleting ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── CASHIER FOLIO SIMULATOR MODAL ────────────────────── */}
      {mounted && isSimModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-overlay"
          onClick={() => setIsSimModalOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: 20,
            boxSizing: 'border-box'
          }}
        >
          <div className="erp-modal" style={{ maxWidth: 660, width: '100%', position: 'relative', zIndex: 100000, background: 'var(--surface)', borderRadius: 12, overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Play size={16} color="var(--brand)" />
                <span>Simulator Kasir Folio Settlement</span>
              </div>
              <button
                className="erp-modal-close"
                style={{
                  width: 32,
                  height: 32,
                  minWidth: 32,
                  minHeight: 32,
                  borderRadius: 7,
                  border: '1px solid var(--border)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  background: 'transparent'
                }}
                onClick={() => setIsSimModalOpen(false)}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="erp-label">Metode Pembayaran</label>
                  <select
                    className="erp-select"
                    value={simSelectedId}
                    onChange={e => setSimSelectedId(e.target.value)}
                  >
                    {items.filter(i => i.is_active).map(i => (
                      <option key={i.id} value={i.id}>
                        [{i.alias}] {i.name} {i.surcharge_enabled ? `(+${i.surcharge_value}%)` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="erp-label">Sisa Tagihan Folio Tamu (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    step={1}
                    className="erp-input"
                    value={simBillBalance}
                    onChange={e => {
                      const val = parseFloat(e.target.value) || 0;
                      setSimBillBalance(val);
                      setSimCashTendered(val);
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="erp-label">Uang Diterima / Tendered (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    step={1}
                    className="erp-input"
                    value={simCashTendered}
                    onChange={e => setSimCashTendered(parseFloat(e.target.value) || 0)}
                  />
                </div>

                <div>
                  <label className="erp-label">Nomor Kuitansi Manual (Jika Mode Manual)</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: KWT-MNL-998"
                    value={simManualReceiptNo}
                    onChange={e => setSimManualReceiptNo(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="button"
                className="erp-btn erp-btn-primary"
                style={{ height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                onClick={handleRunSimulation}
                disabled={simulating}
              >
                <Play size={14} /> {simulating ? 'Memproses Settlement...' : 'Eksekusi Pelunasan Folio'}
              </button>

              {/* Simulation Results Box */}
              {simResult && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                    <div className="erp-card" style={{ padding: '10px 12px' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 700, textTransform: 'uppercase' }}>Tagihan Pokok</div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)', marginTop: 2 }}>
                        Rp {simResult.base_bill_amount.toLocaleString('id-ID')}
                      </div>
                    </div>

                    <div className="erp-card" style={{ padding: '10px 12px' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 700, textTransform: 'uppercase' }}>Surcharge MDR</div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: simResult.surcharge_applied > 0 ? '#f59e0b' : 'var(--text-main)', marginTop: 2 }}>
                        Rp {simResult.surcharge_applied.toLocaleString('id-ID')}
                      </div>
                    </div>

                    <div className="erp-card" style={{ padding: '10px 12px', background: 'rgba(59, 130, 246, 0.08)', borderColor: 'rgba(59, 130, 246, 0.3)' }}>
                      <div style={{ fontSize: 10, color: 'var(--brand)', fontWeight: 700, textTransform: 'uppercase' }}>Total Dibayar</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--brand)', marginTop: 2 }}>
                        Rp {simResult.total_settled_amount.toLocaleString('id-ID')}
                      </div>
                    </div>

                    <div className="erp-card" style={{ padding: '10px 12px', background: 'rgba(16, 185, 129, 0.08)', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
                      <div style={{ fontSize: 10, color: '#10b981', fontWeight: 700, textTransform: 'uppercase' }}>Uang Kembalian</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#10b981', marginTop: 2 }}>
                        Rp {simResult.cash_change_amount.toLocaleString('id-ID')}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ padding: '10px 14px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
                        Nomor Kuitansi yang Diterbitkan:
                      </div>
                      <div style={{ fontFamily: 'monospace', fontSize: 15, fontWeight: 800, color: 'var(--brand)' }}>
                        {simResult.receipt_no || '(Tanpa Kuitansi)'}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                        Mode: {simResult.receipt_mode}
                      </div>
                    </div>

                    <div style={{ padding: '10px 14px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
                        Respon Hardware &amp; Gateway:
                      </div>
                      <div style={{ fontSize: 11, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <div>
                          Laci Kasir:{' '}
                          <span className={`chip ${simResult.hardware_actions.open_cash_drawer ? 'chip-success' : 'chip-info'}`} style={{ fontSize: 9 }}>
                            {simResult.hardware_actions.open_cash_drawer ? 'Kick Drawer Sent (1B700019FA)' : 'Drawer Stay Closed'}
                          </span>
                        </div>
                        <div style={{ marginTop: 2 }}>
                          EDC Gateway:{' '}
                          <span className={`chip ${simResult.gateway_actions.require_terminal_processing ? 'chip-purple' : 'chip-info'}`} style={{ fontSize: 9 }}>
                            {simResult.gateway_actions.require_terminal_processing ? 'Otorisasi EDC Diperlukan' : 'Pencatatan Langsung'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setIsSimModalOpen(false)}>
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

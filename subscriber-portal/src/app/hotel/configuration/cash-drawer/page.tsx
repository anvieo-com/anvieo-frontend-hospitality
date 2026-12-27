'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Coins, Banknote, Plus, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Search, Layers, Sparkles, RefreshCw,
  ArrowUpDown, ArrowDown, ArrowUp, DollarSign, Wallet,
  ShieldAlert, Eye, Check, AlertTriangle
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── Interfaces ──────────────────────────────────────────────────
interface CashDrawerDenominationItem {
  id: string;
  currency_code: string;
  currency_sign: string;
  denomination_value: number;
  type: 'BILL' | 'COIN' | string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

interface StatsData {
  total_count: number;
  bill_count: number;
  coin_count: number;
  active_count: number;
  inactive_count: number;
  currencies: { currency_code: string; currency_sign: string; count: number }[];
}

const PRESET_CURRENCIES = [
  { code: 'IDR', sign: 'Rp', name: 'Indonesian Rupiah', defaultType: 'BILL' },
  { code: 'USD', sign: '$', name: 'US Dollar', defaultType: 'BILL' },
  { code: 'GBP', sign: '£', name: 'British Pound', defaultType: 'BILL' },
  { code: 'INR', sign: 'Rs', name: 'Indian Rupee', defaultType: 'BILL' },
  { code: 'EUR', sign: '€', name: 'Euro', defaultType: 'BILL' },
  { code: 'SGD', sign: 'S$', name: 'Singapore Dollar', defaultType: 'BILL' },
  { code: 'MYR', sign: 'RM', name: 'Malaysian Ringgit', defaultType: 'BILL' },
  { code: 'AUD', sign: 'A$', name: 'Australian Dollar', defaultType: 'BILL' },
  { code: 'JPY', sign: '¥', name: 'Japanese Yen', defaultType: 'BILL' },
  { code: 'CNY', sign: '¥', name: 'Chinese Yuan', defaultType: 'BILL' },
  { code: 'SAR', sign: 'SR', name: 'Saudi Riyal', defaultType: 'BILL' },
  { code: 'AED', sign: 'AED', name: 'UAE Dirham', defaultType: 'BILL' }
];

export default function CashDrawerDenominationsPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Data States
  const [items, setItems] = useState<CashDrawerDenominationItem[]>([]);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [currencyFilter, setCurrencyFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortField, setSortField] = useState<'currency_sign' | 'denomination_value' | 'type' | 'sort_order' | 'is_active'>('currency_sign');
  const [sortAsc, setSortAsc] = useState(true);

  // Modal State: Add / Edit
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<CashDrawerDenominationItem | null>(null);
  const [form, setForm] = useState({
    currency_code: 'IDR',
    currency_sign: 'Rp',
    denomination_value: '',
    type: 'BILL',
    sort_order: 0,
    is_active: true
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Modal State: Delete
  const [deleteTarget, setDeleteTarget] = useState<CashDrawerDenominationItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Modal State: Seed Confirm
  const [showSeedModal, setShowSeedModal] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Fetch Function ─────────────────────────────────────────────
  const fetchDenominations = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/hotel-config/cash-drawer/denominations');
      if (res && res.items) {
        setItems(res.items);
        if (res.stats) setStats(res.stats);
      } else if (Array.isArray(res)) {
        setItems(res);
      }
    } catch (err: any) {
      console.error('Fetch Cash Drawer Denominations error:', err);
      notify(apiErrorMessage(err, 'Gagal memuat master pecahan kasir.'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDenominations();
  }, [fetchDenominations]);

  // ── Format Helper for Locale Display ──────────────────────────
  const formatDenomDisplay = (val: number, code: string, sign: string) => {
    const isInteger = Number.isInteger(val) || val % 1 === 0;
    if (code === 'IDR' || code === 'JPY' || code === 'KRW') {
      return `${sign} ${Math.round(val).toLocaleString('id-ID')}`;
    }
    if (isInteger) {
      return `${sign} ${val.toLocaleString('en-US')}`;
    }
    return `${sign} ${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // ── Seeder Handler ─────────────────────────────────────────────
  const handleSeedBaseline = async () => {
    setSeeding(true);
    try {
      const res = await api.post('/hotel-config/cash-drawer/denominations/seed', {});
      notify(apiErrorMessage(res, 'Baseline seeder USD, IDR, GBP, INR berhasil dimuat!'));
      setShowSeedModal(false);
      await fetchDenominations();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menginisialisasi seeder'), false);
    } finally {
      setSeeding(false);
    }
  };

  // ── Form Modal Handlers ────────────────────────────────────────
  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormError(null);
    setForm({
      currency_code: currencyFilter !== 'ALL' ? currencyFilter : 'IDR',
      currency_sign: currencyFilter !== 'ALL'
        ? (PRESET_CURRENCIES.find(c => c.code === currencyFilter)?.sign || 'Rp')
        : 'Rp',
      denomination_value: '',
      type: 'BILL',
      sort_order: 0,
      is_active: true
    });
    setShowModal(true);
  };

  const handleOpenEdit = (item: CashDrawerDenominationItem) => {
    setEditingItem(item);
    setFormError(null);
    setForm({
      currency_code: item.currency_code,
      currency_sign: item.currency_sign,
      denomination_value: String(item.denomination_value),
      type: item.type,
      sort_order: item.sort_order,
      is_active: item.is_active
    });
    setShowModal(true);
  };

  const handleCurrencySelectChange = (code: string) => {
    const preset = PRESET_CURRENCIES.find(p => p.code === code);
    setForm(prev => ({
      ...prev,
      currency_code: code,
      currency_sign: preset ? preset.sign : prev.currency_sign
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const valNum = parseFloat(form.denomination_value);
    if (isNaN(valNum) || valNum <= 0) {
      setFormError('Nominal pecahan harus berupa angka lebih besar dari 0 (contoh: 100000 atau 0.25).');
      return;
    }

    if (!form.currency_code.trim() || !form.currency_sign.trim()) {
      setFormError('Mata uang dan simbol wajib diisi.');
      return;
    }

    // Client-side Composite Unique check
    const isDuplicate = items.some(it =>
      it.currency_code.toUpperCase() === form.currency_code.trim().toUpperCase() &&
      Number(it.denomination_value) === valNum &&
      (!editingItem || it.id !== editingItem.id)
    );

    if (isDuplicate) {
      setFormError(`Pecahan nominal ${valNum} untuk mata uang ${form.currency_code.toUpperCase()} (${form.currency_sign}) sudah terdaftar.`);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        currency_code: form.currency_code.trim().toUpperCase(),
        currency_sign: form.currency_sign.trim(),
        denomination_value: valNum,
        type: form.type,
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active
      };

      if (editingItem) {
        await api.put(`/hotel-config/cash-drawer/denominations/${editingItem.id}`, payload);
        notify(`Pecahan ${payload.currency_sign} ${valNum} berhasil diperbarui.`);
      } else {
        await api.post('/hotel-config/cash-drawer/denominations', payload);
        notify(`Pecahan baru ${payload.currency_sign} ${valNum} berhasil ditambahkan.`);
      }

      setShowModal(false);
      await fetchDenominations();
    } catch (err: any) {
      setFormError(apiErrorMessage(err, 'Terjadi kesalahan saat menyimpan data.'));
    } finally {
      setSaving(false);
    }
  };

  // ── Delete Handler ─────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/hotel-config/cash-drawer/denominations/${deleteTarget.id}`);
      notify(`Pecahan ${deleteTarget.currency_sign} ${deleteTarget.denomination_value} berhasil dihapus.`);
      setDeleteTarget(null);
      await fetchDenominations();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menghapus pecahan.'), false);
    } finally {
      setDeleting(false);
    }
  };

  // ── Quick Toggle Status ────────────────────────────────────────
  const handleToggleStatus = async (item: CashDrawerDenominationItem) => {
    try {
      await api.post(`/hotel-config/cash-drawer/denominations/${item.id}/toggle`, {});
      notify(`Pecahan ${item.currency_sign} ${item.denomination_value} berhasil ${!item.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`);
      setItems(prev => prev.map(x => x.id === item.id ? { ...x, is_active: !x.is_active } : x));
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal mengubah status pecahan.'), false);
    }
  };

  // ── Sorting Toggle ─────────────────────────────────────────────
  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      // Default descending for numeric denomination_value, ascending for others
      setSortAsc(field === 'denomination_value' ? false : true);
    }
  };

  // ── Filtered & Sorted Items ────────────────────────────────────
  const filteredAndSortedItems = useMemo(() => {
    let list = [...items];

    // Filter: Currency
    if (currencyFilter !== 'ALL') {
      list = list.filter(it => it.currency_code.toUpperCase() === currencyFilter.toUpperCase());
    }

    // Filter: Type (BILL / COIN)
    if (typeFilter !== 'ALL') {
      list = list.filter(it => it.type.toUpperCase() === typeFilter.toUpperCase());
    }

    // Filter: Status
    if (statusFilter !== 'ALL') {
      const activeBool = statusFilter === 'ACTIVE';
      list = list.filter(it => it.is_active === activeBool);
    }

    // Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(it =>
        it.currency_code.toLowerCase().includes(q) ||
        it.currency_sign.toLowerCase().includes(q) ||
        String(it.denomination_value).includes(q) ||
        it.type.toLowerCase().includes(q)
      );
    }

    // Sort: Default ORDER BY currency_sign ASC, denomination_value DESC
    list.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'currency_sign') {
        comparison = a.currency_sign.localeCompare(b.currency_sign);
        if (comparison === 0) {
          // Secondary sort: denomination_value DESC
          return b.denomination_value - a.denomination_value;
        }
      } else if (sortField === 'denomination_value') {
        comparison = a.denomination_value - b.denomination_value;
      } else if (sortField === 'type') {
        comparison = a.type.localeCompare(b.type);
      } else if (sortField === 'sort_order') {
        comparison = a.sort_order - b.sort_order;
      } else if (sortField === 'is_active') {
        comparison = Number(a.is_active) - Number(b.is_active);
      }
      return sortAsc ? comparison : -comparison;
    });

    return list;
  }, [items, currencyFilter, typeFilter, statusFilter, searchQuery, sortField, sortAsc]);

  // Unique currencies in the active data set for tab filters
  const availableCurrencies = useMemo(() => {
    if (stats?.currencies && stats.currencies.length > 0) {
      return stats.currencies;
    }
    const map = new Map<string, { currency_code: string; currency_sign: string; count: number }>();
    items.forEach(it => {
      const curr = map.get(it.currency_code) || { currency_code: it.currency_code, currency_sign: it.currency_sign, count: 0 };
      curr.count += 1;
      map.set(it.currency_code, curr);
    });
    return Array.from(map.values());
  }, [items, stats]);

  return (
    <div className="erp-page" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* 1. Loading Overlay */}
      <LoadingOverlay loading={loading} text="Memuat pecahan uang kasir..." />

      {/* 2. Toast Notification */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 20,
            right: 24,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            padding: '10px 18px',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 500,
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#ffffff'
          }}
        >
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* 3. Topbar (Pinned at top, 64px, flush) */}
      <div
        className="erp-topbar"
        style={{
          height: 64,
          flexShrink: 0,
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0 24px',
          background: 'var(--surface)'
        }}
      >
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Wallet size={19} color="var(--brand)" />
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
              Cash Drawer Denominations
            </span>
          </div>
          <div className="erp-topbar-sub" style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
            Miscellaneous &middot; Kasir &amp; Laci Kas &middot; Pengaturan Pecahan Uang Fisik (Kertas &amp; Logam) saat Cash Drop, Float Count &amp; Shift Closing
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* 1. Inisialisasi Standar - ICON ONLY */}
          <button
            type="button"
            className="erp-btn-icon"
            onClick={() => setShowSeedModal(true)}
            title="Inisialisasi Standar Baseline (USD, IDR, GBP, INR)"
            style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              border: '1px solid var(--border, #e2e8f0)',
              color: '#f59e0b',
              background: 'var(--surface, #ffffff)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <Sparkles size={16} />
          </button>

          {/* 2. Muat Ulang Data / Refresh - ICON ONLY */}
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchDenominations}
            disabled={loading}
            title="Muat Ulang Data"
            style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              border: '1px solid var(--border, #e2e8f0)',
              color: 'var(--text-main, #0f172a)',
              background: 'var(--surface, #ffffff)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>

          <div style={{ width: 1, height: 22, background: 'var(--border, #e2e8f0)', margin: '0 4px' }} />

          {/* 3. Tambah Pecahan */}
          <button
            className="erp-btn erp-btn-primary"
            onClick={handleOpenAdd}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, height: 34, padding: '0 14px' }}
          >
            <Plus size={14} />
            <span>Tambah Pecahan</span>
          </button>
        </div>
      </div>

      {/* 4. Scrollable Main Content Area */}
      <div
        className="erp-scroll"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: '12px 20px 0'
        }}
      >
        {/* Compact KPI Stat Strip (Persimpel agar tidak menumpuk di atas) */}
        <div
          className="erp-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '7px 14px',
            marginBottom: 10,
            flexShrink: 0,
            flexWrap: 'wrap',
            fontSize: 12
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
            <Wallet size={14} color="var(--brand)" />
            <span style={{ color: 'var(--text-sub)' }}>Total Pecahan:</span>
            <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
              {stats ? stats.total_count : items.length}
            </span>
            <span style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 600 }}>
              ({stats ? stats.active_count : items.filter(x => x.is_active).length} Aktif &middot; {stats ? stats.inactive_count : items.filter(x => !x.is_active).length} Non-Aktif)
            </span>
          </div>

          <div style={{ width: 1, height: 16, background: 'var(--border)' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
            <Banknote size={14} color="#10b981" />
            <span style={{ color: 'var(--text-sub)' }}>Uang Kertas (Bill):</span>
            <span style={{ fontWeight: 700, color: '#10b981' }}>
              {stats ? stats.bill_count : items.filter(x => x.type === 'BILL').length} Nominal
            </span>
          </div>

          <div style={{ width: 1, height: 16, background: 'var(--border)' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
            <Coins size={14} color="#f59e0b" />
            <span style={{ color: 'var(--text-sub)' }}>Uang Logam (Coin):</span>
            <span style={{ fontWeight: 700, color: '#f59e0b' }}>
              {stats ? stats.coin_count : items.filter(x => x.type === 'COIN').length} Nominal
            </span>
          </div>

          <div style={{ width: 1, height: 16, background: 'var(--border)' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
            <DollarSign size={14} color="#8b5cf6" />
            <span style={{ color: 'var(--text-sub)' }}>Valuta Aktif:</span>
            <span style={{ fontWeight: 700, color: '#8b5cf6' }}>
              {availableCurrencies.length} Valuta
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              ({availableCurrencies.map(c => `${c.currency_code} (${c.currency_sign})`).join(', ') || '-'})
            </span>
          </div>
        </div>

        {/* Currency Tab Pills & Filter Row */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexShrink: 0, overflowX: 'auto', paddingBottom: 2 }}>
          <button
            onClick={() => setCurrencyFilter('ALL')}
            style={{
              height: 28,
              padding: '0 12px',
              fontSize: 11.5,
              fontWeight: 600,
              borderRadius: 6,
              cursor: 'pointer',
              border: currencyFilter === 'ALL' ? '1px solid var(--brand)' : '1px solid var(--border)',
              background: currencyFilter === 'ALL' ? 'var(--brand)' : 'var(--surface)',
              color: currencyFilter === 'ALL' ? '#ffffff' : 'var(--text-main)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.15s ease'
            }}
          >
            <span>Semua Mata Uang</span>
            <span
              style={{
                fontSize: 10,
                padding: '1px 6px',
                borderRadius: 10,
                background: currencyFilter === 'ALL' ? 'rgba(255,255,255,0.25)' : 'var(--border)',
                color: currencyFilter === 'ALL' ? '#ffffff' : 'var(--text-sub)'
              }}
            >
              {items.length}
            </span>
          </button>

          {availableCurrencies.map(c => {
            const isSelected = currencyFilter === c.currency_code;
            return (
              <button
                key={c.currency_code}
                onClick={() => setCurrencyFilter(c.currency_code)}
                style={{
                  height: 28,
                  padding: '0 12px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  borderRadius: 6,
                  cursor: 'pointer',
                  border: isSelected ? '1px solid var(--brand)' : '1px solid var(--border)',
                  background: isSelected ? 'var(--brand)' : 'var(--surface)',
                  color: isSelected ? '#ffffff' : 'var(--text-main)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{c.currency_code} ({c.currency_sign})</span>
                <span
                  style={{
                    fontSize: 10,
                    padding: '1px 6px',
                    borderRadius: 10,
                    background: isSelected ? 'rgba(255,255,255,0.25)' : 'var(--border)',
                    color: isSelected ? '#ffffff' : 'var(--text-sub)'
                  }}
                >
                  {c.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Master Table Container (Full Height, Flush) */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, gap: 10 }}>
          {/* Search & Secondary Filters Bar */}
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
            <div style={{ flex: 1, position: 'relative', minWidth: 200 }}>
              <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
              <input
                className="erp-input"
                style={{ paddingLeft: 30, fontSize: 11.5, height: 32 }}
                placeholder="Cari mata uang, simbol, nominal pecahan..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)' }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <select
              className="erp-select"
              style={{ width: 160, height: 32, fontSize: 11.5 }}
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
            >
              <option value="ALL">Semua Jenis Fisik</option>
              <option value="BILL">Uang Kertas (Bill)</option>
              <option value="COIN">Uang Logam (Coin)</option>
            </select>

            <select
              className="erp-select"
              style={{ width: 140, height: 32, fontSize: 11.5 }}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Semua Status</option>
              <option value="ACTIVE">Aktif</option>
              <option value="INACTIVE">Non-Aktif</option>
            </select>
          </div>

          {/* Table Card (Takes all remaining vertical space) */}
          <div
            className="erp-card"
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              marginBottom: 0
            }}
          >
            <div
              className="erp-card-header"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 14px',
                flexShrink: 0
              }}
            >
              <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <Layers size={14} color="var(--brand)" />
                <span style={{ fontWeight: 700 }}>
                  Daftar Pecahan Kasir ({filteredAndSortedItems.length} dari {items.length} data)
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 400 }}>
                  &middot; Diurutkan otomatis: Mata Uang (A-Z) &rarr; Nominal Terbesar ke Terkecil
                </span>
              </div>
            </div>

            {/* Scrollable Table Body */}
            <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
              <table className="erp-table" style={{ width: '100%' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                  <tr>
                    <th
                      style={{ width: 140, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                      onClick={() => handleSort('currency_sign')}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                        <span>Mata Uang</span>
                        {sortField === 'currency_sign' ? (
                          sortAsc ? <ArrowUp size={12} color="var(--brand)" /> : <ArrowDown size={12} color="var(--brand)" />
                        ) : (
                          <ArrowUpDown size={11} color="var(--text-faint)" />
                        )}
                      </div>
                    </th>

                    <th
                      style={{ cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                      onClick={() => handleSort('denomination_value')}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                        <span>Nominal Pecahan (Denomination)</span>
                        {sortField === 'denomination_value' ? (
                          sortAsc ? <ArrowUp size={12} color="var(--brand)" /> : <ArrowDown size={12} color="var(--brand)" />
                        ) : (
                          <ArrowUpDown size={11} color="var(--text-faint)" />
                        )}
                      </div>
                    </th>

                    <th
                      style={{ width: 160, cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                      onClick={() => handleSort('type')}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                        <span>Jenis Fisik</span>
                        {sortField === 'type' ? (
                          sortAsc ? <ArrowUp size={12} color="var(--brand)" /> : <ArrowDown size={12} color="var(--brand)" />
                        ) : (
                          <ArrowUpDown size={11} color="var(--text-faint)" />
                        )}
                      </div>
                    </th>

                    <th
                      style={{ width: 90, textAlign: 'center', cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                      onClick={() => handleSort('sort_order')}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                        <span>Urutan</span>
                        {sortField === 'sort_order' ? (
                          sortAsc ? <ArrowUp size={12} color="var(--brand)" /> : <ArrowDown size={12} color="var(--brand)" />
                        ) : (
                          <ArrowUpDown size={11} color="var(--text-faint)" />
                        )}
                      </div>
                    </th>

                    <th
                      style={{ width: 110, textAlign: 'center', cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                      onClick={() => handleSort('is_active')}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                        <span>Status</span>
                        {sortField === 'is_active' ? (
                          sortAsc ? <ArrowUp size={12} color="var(--brand)" /> : <ArrowDown size={12} color="var(--brand)" />
                        ) : (
                          <ArrowUpDown size={11} color="var(--text-faint)" />
                        )}
                      </div>
                    </th>

                    <th style={{ width: 90, textAlign: 'center', whiteSpace: 'nowrap' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAndSortedItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-faint)' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                          <Wallet size={32} strokeWidth={1.5} color="var(--text-faint)" />
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-main)' }}>
                            Tidak ada pecahan uang yang sesuai
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                            {searchQuery || currencyFilter !== 'ALL' || typeFilter !== 'ALL' || statusFilter !== 'ALL'
                              ? 'Coba sesuaikan kata kunci pencarian atau reset filter di atas.'
                              : 'Klik tombol "Inisialisasi Standar" untuk memuat seeder USD, IDR, GBP, INR atau buat pecahan baru.'}
                          </div>
                          {!items.length && (
                            <button
                              className="erp-btn erp-btn-primary"
                              onClick={() => setShowSeedModal(true)}
                              style={{ marginTop: 6, fontSize: 11.5 }}
                            >
                              <Sparkles size={13} />
                              <span>Muat Seeder Standar Sekarang</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredAndSortedItems.map(item => {
                      const isBill = item.type === 'BILL';
                      return (
                        <tr key={item.id} style={{ opacity: item.is_active ? 1 : 0.6 }}>
                          {/* Mata Uang */}
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  width: 24,
                                  height: 24,
                                  borderRadius: 4,
                                  background: 'var(--border)',
                                  fontWeight: 800,
                                  fontSize: 11,
                                  color: 'var(--brand)',
                                  flexShrink: 0
                                }}
                              >
                                {item.currency_sign}
                              </span>
                              <span style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--text-main)' }}>
                                {item.currency_code}
                              </span>
                              <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                                ({item.currency_sign})
                              </span>
                            </div>
                          </td>

                          {/* Nominal Pecahan */}
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, whiteSpace: 'nowrap' }}>
                              <span
                                style={{
                                  fontFamily: 'monospace',
                                  fontSize: 14,
                                  fontWeight: 800,
                                  color: isBill ? 'var(--text-main)' : '#b45309'
                                }}
                              >
                                {formatDenomDisplay(item.denomination_value, item.currency_code, item.currency_sign)}
                              </span>
                              <span style={{ fontSize: 10.5, color: 'var(--text-faint)', fontStyle: 'italic' }}>
                                ({item.denomination_value})
                              </span>
                            </div>
                          </td>

                          {/* Jenis Fisik */}
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <span
                              className={`chip ${isBill ? 'chip-success' : 'chip-warning'}`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: 11,
                                padding: '3px 8px',
                                fontWeight: 600,
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {isBill ? <Banknote size={12} /> : <Coins size={12} />}
                              <span>{isBill ? 'Uang Kertas (Bill)' : 'Uang Logam (Coin)'}</span>
                            </span>
                          </td>

                          {/* Urutan */}
                          <td style={{ textAlign: 'center', fontSize: 11.5, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                            {item.sort_order}
                          </td>

                          {/* Status */}
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                            <button
                              onClick={() => handleToggleStatus(item)}
                              title={item.is_active ? 'Klik untuk non-aktifkan' : 'Klik untuk aktifkan'}
                              style={{
                                border: 'none',
                                background: 'transparent',
                                cursor: 'pointer',
                                padding: 0
                              }}
                            >
                              <span
                                className={`chip ${item.is_active ? 'chip-success' : 'chip-danger'}`}
                                style={{ fontSize: 11, padding: '2px 8px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
                              >
                                {item.is_active ? 'Aktif' : 'Non-Aktif'}
                              </span>
                            </button>
                          </td>

                          {/* Aksi */}
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <button
                                className="erp-btn-icon"
                                title="Edit Pecahan"
                                onClick={() => handleOpenEdit(item)}
                                style={{ width: 28, height: 28 }}
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                className="erp-btn-icon"
                                title="Hapus Pecahan"
                                onClick={() => setDeleteTarget(item)}
                                style={{ width: 28, height: 28, color: '#ef4444' }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Sticky Card Footer (Zero gap, flush) */}
            <div
              className="erp-card-footer"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 14px',
                borderTop: '1px solid var(--border)',
                flexShrink: 0,
                background: 'var(--surface)',
                fontSize: 11.5,
                color: 'var(--text-sub)'
              }}
            >
              <div>
                Menampilkan <b>{filteredAndSortedItems.length}</b> dari total <b>{items.length}</b> pecahan fisik terdaftar.
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span>
                  Kertas: <b>{items.filter(x => x.type === 'BILL').length}</b> &middot; Logam: <b>{items.filter(x => x.type === 'COIN').length}</b>
                </span>
                <span>
                  Aktif: <b style={{ color: '#10b981' }}>{items.filter(x => x.is_active).length}</b>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Modal: Add / Edit Denomination */}
      {mounted && showModal && createPortal(
        <div className="erp-overlay" onClick={() => !saving && setShowModal(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 520, width: '92%' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Wallet size={17} color="var(--brand)" />
                <div className="erp-modal-title" style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
                  {editingItem ? 'Edit Pecahan Uang Kasir' : 'Tambah Pecahan Uang Kasir'}
                </div>
              </div>
              <button
                className="erp-btn-icon"
                onClick={() => !saving && setShowModal(false)}
                disabled={saving}
                style={{ width: 28, height: 28 }}
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="erp-modal-body" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {formError && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 6,
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid #ef4444',
                      color: '#ef4444',
                      fontSize: 12,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}
                  >
                    <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Row 1: Mata Uang & Simbol */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 5 }}>
                      Mata Uang (Currency) *
                    </label>
                    <select
                      className="erp-select"
                      style={{ width: '100%', fontSize: 12 }}
                      value={form.currency_code}
                      onChange={e => handleCurrencySelectChange(e.target.value)}
                      required
                    >
                      {PRESET_CURRENCIES.map(p => (
                        <option key={p.code} value={p.code}>
                          {p.code} ({p.sign}) - {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 5 }}>
                      Simbol *
                    </label>
                    <input
                      className="erp-input"
                      style={{ width: '100%', fontSize: 12, fontWeight: 700 }}
                      placeholder="Rp, $, £"
                      value={form.currency_sign}
                      onChange={e => setForm({ ...form, currency_sign: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* Row 2: Nominal Pecahan (Denomination) - FIXED LABEL */}
                <div className="erp-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                    <label className="erp-label" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                      Nominal Pecahan (Denomination) *
                    </label>
                    <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                      Tipe angka desimal/bulat &gt; 0
                    </span>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <span
                      style={{
                        position: 'absolute',
                        left: 12,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        fontWeight: 700,
                        fontSize: 12,
                        color: 'var(--brand)'
                      }}
                    >
                      {form.currency_sign}
                    </span>
                    <input
                      type="number"
                      step="any"
                      min="0.0001"
                      className="erp-input"
                      style={{
                        width: '100%',
                        paddingLeft: 44,
                        fontSize: 13,
                        fontWeight: 700,
                        fontFamily: 'monospace'
                      }}
                      placeholder="contoh: 100000 atau 50 atau 0.25"
                      value={form.denomination_value}
                      onChange={e => setForm({ ...form, denomination_value: e.target.value })}
                      required
                    />
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 4 }}>
                    Ganti label &apos;Currency&apos; lama menjadi nominal angka pecahan fisik laci kas.
                  </div>
                </div>

                {/* Row 3: Jenis Fisik (BILL vs COIN) & Urutan */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 5 }}>
                      Jenis Fisik Uang *
                    </label>
                    <select
                      className="erp-select"
                      style={{ width: '100%', fontSize: 12 }}
                      value={form.type}
                      onChange={e => setForm({ ...form, type: e.target.value })}
                      required
                    >
                      <option value="BILL">Uang Kertas (Banknote / Bill)</option>
                      <option value="COIN">Uang Logam (Coin / Receh)</option>
                    </select>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 5 }}>
                      Urutan Hitung
                    </label>
                    <input
                      type="number"
                      className="erp-input"
                      style={{ width: '100%', fontSize: 12 }}
                      value={form.sort_order}
                      onChange={e => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>

                {/* Row 4: Status Aktif Toggle */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 4 }}>
                  <input
                    type="checkbox"
                    id="is_active_toggle"
                    checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                    style={{ width: 16, height: 16, cursor: 'pointer', accentColor: 'var(--brand)' }}
                  />
                  <label htmlFor="is_active_toggle" style={{ fontSize: 12, fontWeight: 600, cursor: 'pointer', color: 'var(--text-main)' }}>
                    Pecahan Aktif (Dapat dihitung kasir saat Shift Closing / Float Count)
                  </label>
                </div>
              </div>

              <div
                className="erp-modal-footer"
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 8,
                  padding: '12px 18px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--surface)'
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  style={{ fontSize: 12 }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={saving}
                  style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  {saving ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Check size={13} />
                      <span>{editingItem ? 'Simpan Perubahan' : 'Tambah Pecahan'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* 6. Modal: Delete Confirmation */}
      {mounted && deleteTarget && createPortal(
        <div className="erp-overlay" onClick={() => !deleting && setDeleteTarget(null)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 420, width: '90%' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ef4444' }}>
                <AlertTriangle size={18} />
                <div className="erp-modal-title" style={{ fontSize: 15, fontWeight: 700 }}>
                  Hapus Pecahan Kas?
                </div>
              </div>
            </div>
            <div className="erp-modal-body" style={{ padding: '18px', fontSize: 12.5, color: 'var(--text-main)', lineHeight: 1.5 }}>
              Apakah Anda yakin ingin menghapus pecahan nominal{' '}
              <b>{deleteTarget.currency_sign} {deleteTarget.denomination_value}</b> ({deleteTarget.currency_code})?
              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 8 }}>
                Tindakan ini permanen. Jika pecahan hanya ditarik sementara, Anda dapat mengubah statusnya menjadi <b>Non-Aktif</b> alih-alih menghapusnya.
              </div>
            </div>
            <div
              className="erp-modal-footer"
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                padding: '12px 18px',
                borderTop: '1px solid var(--border)'
              }}
            >
              <button
                className="erp-btn"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                style={{ fontSize: 12 }}
              >
                Batal
              </button>
              <button
                className="erp-btn"
                onClick={handleDelete}
                disabled={deleting}
                style={{
                  fontSize: 12,
                  background: '#ef4444',
                  borderColor: '#ef4444',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 7. Modal: Seed Baseline Confirmation */}
      {mounted && showSeedModal && createPortal(
        <div className="erp-overlay" onClick={() => !seeding && setShowSeedModal(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 460, width: '90%' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--brand)' }}>
                <Sparkles size={18} />
                <div className="erp-modal-title" style={{ fontSize: 15, fontWeight: 700 }}>
                  Inisialisasi Standar Seeder Kasir
                </div>
              </div>
            </div>
            <div className="erp-modal-body" style={{ padding: '18px', fontSize: 12.5, color: 'var(--text-main)', lineHeight: 1.5 }}>
              Sistem akan memuat atau melengkapi denominasi baseline mata uang fisik:
              <ul style={{ paddingLeft: 18, marginTop: 8, marginBottom: 8, fontSize: 11.5, color: 'var(--text-sub)' }}>
                <li><b>IDR (Rp):</b> 100.000 s/d 100 (Kertas &amp; Koin)</li>
                <li><b>USD ($):</b> $100.00 s/d $0.01 (Bills &amp; Cents)</li>
                <li><b>GBP (£):</b> £50.00 s/d £0.10 (Bills &amp; Pence)</li>
                <li><b>INR (Rs):</b> Rs 2000.00 s/d Rs 10.00 (Rupees)</li>
              </ul>
              Data yang sudah ada tidak akan diduplikasi (Composite Unique protected).
            </div>
            <div
              className="erp-modal-footer"
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                padding: '12px 18px',
                borderTop: '1px solid var(--border)'
              }}
            >
              <button
                className="erp-btn"
                onClick={() => setShowSeedModal(false)}
                disabled={seeding}
                style={{ fontSize: 12 }}
              >
                Batal
              </button>
              <button
                className="erp-btn erp-btn-primary"
                onClick={handleSeedBaseline}
                disabled={seeding}
                style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                {seeding ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    <span>Memproses Seeder...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={13} />
                    <span>Jalankan Inisialisasi</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

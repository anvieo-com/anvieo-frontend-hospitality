'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DollarSign, RefreshCw, Plus, Edit2, Trash2, Search,
  CheckCircle, AlertCircle, X, Check, Globe, Calendar,
  ArrowRightLeft, History, Star, ArrowUpRight, ArrowDownRight,
  Calculator, Sparkles, TrendingUp, HelpCircle, Layers, ShieldCheck
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── Interfaces ───────────────────────────────────────────────
export interface ExchangeRateItem {
  id: string;
  tenant_id: string;
  currency_code: string;
  currency_name: string;
  country_name: string;
  symbol: string;
  is_prefix: boolean;
  decimal_places: number;
  rate_to_base: number;
  buy_rate: number;
  sell_rate: number;
  is_base: boolean;
  effective_date: string;
  source: string;
  is_active: boolean;
  updated_at?: string;
  base_currency_code: string;
  rate_display?: string;
  inverse_rate?: number;
  buy_rp?: number;
  sell_rp?: number;
  spread_rp?: number;
  spread_pct?: number;
}

export interface HistoryItem {
  id: string;
  currency_code: string;
  rate_to_base: number;
  buy_rate?: number;
  sell_rate?: number;
  rate_rp?: number;
  buy_rp?: number;
  sell_rp?: number;
  spread_rp?: number;
  spread_pct?: number;
  effective_date: string;
  source: string;
  status: string;
  created_by?: string;
  created_at?: string;
  notes?: string;
}

export interface ConvertResult {
  from_currency: string;
  to_currency: string;
  original_amount: number;
  converted_amount: number;
  from_formatted: string;
  to_formatted: string;
  rate_used: number;
  base_currency: string;
  formula: string;
  effective_date: string;
}

// ── Preset Currencies for Quick Selection ────────────────────
const PRESET_CURRENCIES = [
  { code: 'IDR', name: 'Indonesian Rupiah', country: 'Indonesia', symbol: 'Rp', is_prefix: true, decimal_places: 0 },
  { code: 'USD', name: 'US Dollar', country: 'United States', symbol: '$', is_prefix: true, decimal_places: 2 },
  { code: 'EUR', name: 'Euro', country: 'European Union', symbol: '€', is_prefix: true, decimal_places: 2 },
  { code: 'SGD', name: 'Singapore Dollar', country: 'Singapore', symbol: 'S$', is_prefix: true, decimal_places: 2 },
  { code: 'AUD', name: 'Australian Dollar', country: 'Australia', symbol: 'A$', is_prefix: true, decimal_places: 2 },
  { code: 'MYR', name: 'Malaysian Ringgit', country: 'Malaysia', symbol: 'RM', is_prefix: true, decimal_places: 2 },
  { code: 'JPY', name: 'Japanese Yen', country: 'Japan', symbol: '¥', is_prefix: true, decimal_places: 0 },
  { code: 'GBP', name: 'British Pound', country: 'United Kingdom', symbol: '£', is_prefix: true, decimal_places: 2 },
  { code: 'CNY', name: 'Chinese Yuan', country: 'China', symbol: '¥', is_prefix: true, decimal_places: 2 },
  { code: 'SAR', name: 'Saudi Riyal', country: 'Saudi Arabia', symbol: 'SR', is_prefix: false, decimal_places: 2 },
  { code: 'AED', name: 'UAE Dirham', country: 'United Arab Emirates', symbol: 'AED', is_prefix: false, decimal_places: 2 },
  { code: 'THB', name: 'Thai Baht', country: 'Thailand', symbol: '฿', is_prefix: true, decimal_places: 2 },
  { code: 'INR', name: 'Indian Rupee', country: 'India', symbol: 'Rs', is_prefix: false, decimal_places: 2 },
];

export default function ExchangeRatesPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/configuration/exchange-rates');

  // ── State ──────────────────────────────────────────────────
  const [rates, setRates] = useState<ExchangeRateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'foreign' | 'base' | 'active'>('all');
  const [syncingApi, setSyncingApi] = useState(false);

  // Modals & Drawers
  const [selectedProvider, setSelectedProvider] = useState<string>('bi');
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [activeTableView, setActiveTableView] = useState<'standard' | 'spread'>('standard');
  const [isCurrencyModalOpen, setIsCurrencyModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ExchangeRateItem | null>(null);
  const [isRateModalOpen, setIsRateModalOpen] = useState(false);
  const [activeRateTarget, setActiveRateTarget] = useState<ExchangeRateItem | null>(null);
  const [rupiahRateInput, setRupiahRateInput] = useState<string>('');
  const [buyRupiahInput, setBuyRupiahInput] = useState<string>('');
  const [sellRupiahInput, setSellRupiahInput] = useState<string>('');
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [historyTargetCode, setHistoryTargetCode] = useState<string>('');
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Converter Drawer
  const [isConverterOpen, setIsConverterOpen] = useState(false);
  const [convertAmount, setConvertAmount] = useState<string>('1000000');
  const [convertFrom, setConvertFrom] = useState<string>('IDR');
  const [convertTo, setConvertTo] = useState<string>('USD');
  const [convertDate, setConvertDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [convertResult, setConvertResult] = useState<ConvertResult | null>(null);
  const [converting, setConverting] = useState(false);

  // Form States
  const [currencyForm, setCurrencyForm] = useState({
    currency_code: '',
    currency_name: '',
    country_name: 'United States',
    symbol: '$',
    is_prefix: true,
    decimal_places: 2,
    rate_to_base: '0.0000615385',
    is_base: false,
    is_active: true,
  });

  const [rateForm, setRateForm] = useState({
    rate_to_base: '0.0000615385',
    buy_rate: '',
    sell_rate: '',
    effective_date: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const [submitting, setSubmitting] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Fetch Rates ────────────────────────────────────────────
  const fetchRates = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<ExchangeRateItem[]>('/hotel-config/exchange-rates');
      setRates(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed to load exchange rates:', err);
      notify('Gagal memuat kurs valuta: ' + (err.message || 'Error'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  // Active Base Currency (Always defaults to IDR if present)
  const baseCurrency = useMemo(() => {
    return rates.find(r => r.is_base) || rates.find(r => r.currency_code === 'IDR') || rates[0] || null;
  }, [rates]);

  // Set default convert currencies when rates load
  useEffect(() => {
    if (baseCurrency) {
      setConvertFrom(baseCurrency.currency_code);
      const foreign = rates.find(r => r.currency_code === 'USD') || rates.find(r => !r.is_base);
      if (foreign) {
        setConvertTo(foreign.currency_code);
      }
    }
  }, [baseCurrency, rates]);

  // ── Filtered Rates ─────────────────────────────────────────
  const filteredRates = useMemo(() => {
    return rates.filter((r) => {
      if (filterType === 'foreign' && r.is_base) return false;
      if (filterType === 'base' && !r.is_base) return false;
      if (filterType === 'active' && !r.is_active) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        r.currency_code.toLowerCase().includes(q) ||
        r.currency_name.toLowerCase().includes(q) ||
        r.country_name.toLowerCase().includes(q) ||
        r.symbol.toLowerCase().includes(q)
      );
    });
  }, [rates, search, filterType]);

  // ── Live API Sync ──────────────────────────────────────────
  const handleSyncApi = async () => {
    setSyncingApi(true);
    try {
      const res = await api.post<{ message: string; rates: Record<string, number>; provider?: any }>(
        `/hotel-config/exchange-rates/sync-api?provider=${selectedProvider}`,
        {}
      );
      notify(res.message || 'Sinkronisasi kurs live API berhasil!');
      fetchRates();
    } catch (err: any) {
      console.error('API Sync failed:', err);
      notify('Gagal sinkronisasi API: ' + (err.message || 'Periksa koneksi jaringan'), false);
    } finally {
      setSyncingApi(false);
    }
  };

  // ── Open Currency Modal ────────────────────────────────────
  const handleOpenCreateCurrency = () => {
    setEditingItem(null);
    setCurrencyForm({
      currency_code: '',
      currency_name: '',
      country_name: 'United States',
      symbol: '$',
      is_prefix: true,
      decimal_places: 2,
      rate_to_base: '1.0000000000',
      is_base: false,
      is_active: true,
    });
    setIsCurrencyModalOpen(true);
  };

  const handleOpenEditCurrency = (item: ExchangeRateItem) => {
    setEditingItem(item);
    setCurrencyForm({
      currency_code: item.currency_code,
      currency_name: item.currency_name,
      country_name: item.country_name || 'Global',
      symbol: item.symbol || '$',
      is_prefix: item.is_prefix,
      decimal_places: item.decimal_places,
      rate_to_base: String(item.rate_to_base),
      is_base: item.is_base,
      is_active: item.is_active,
    });
    setIsCurrencyModalOpen(true);
  };

  const handlePresetSelect = (code: string) => {
    const preset = PRESET_CURRENCIES.find(p => p.code === code);
    if (preset) {
      setCurrencyForm(prev => ({
        ...prev,
        currency_code: preset.code,
        currency_name: preset.name,
        country_name: preset.country,
        symbol: preset.symbol,
        is_prefix: preset.is_prefix,
        decimal_places: preset.decimal_places,
      }));
    }
  };

  const handleSaveCurrency = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingItem) {
        // Update metadata
        await api.put(`/hotel-config/exchange-rates/${editingItem.id}`, {
          currency_name: currencyForm.currency_name,
          country_name: currencyForm.country_name,
          symbol: currencyForm.symbol,
          is_prefix: currencyForm.is_prefix,
          decimal_places: Number(currencyForm.decimal_places),
          is_active: currencyForm.is_active,
        });
        notify(`Mata uang ${editingItem.currency_code} berhasil diperbarui.`);
      } else {
        // Create new currency
        await api.post('/hotel-config/exchange-rates', {
          currency_code: currencyForm.currency_code.toUpperCase().trim(),
          currency_name: currencyForm.currency_name,
          country_name: currencyForm.country_name,
          symbol: currencyForm.symbol,
          is_prefix: currencyForm.is_prefix,
          decimal_places: Number(currencyForm.decimal_places),
          rate_to_base: parseFloat(currencyForm.rate_to_base) || 1.0,
          is_base: currencyForm.is_base,
          is_active: currencyForm.is_active,
        });
        notify(`Mata uang ${currencyForm.currency_code.toUpperCase()} berhasil ditambahkan.`);
      }
      setIsCurrencyModalOpen(false);
      fetchRates();
    } catch (err: any) {
      notify('Gagal menyimpan mata uang: ' + (err.message || 'Error'), false);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Open Rate Modal ────────────────────────────────────────
  const handleOpenRateModal = (item: ExchangeRateItem) => {
    setActiveRateTarget(item);
    const curRate = Number(item.rate_to_base);
    let initialRupiah = '';
    if (item.inverse_rate && item.inverse_rate > 0) {
      initialRupiah = String(Math.round(item.inverse_rate));
    } else if (curRate > 0 && curRate < 1) {
      initialRupiah = String(Math.round(1 / curRate));
    } else {
      initialRupiah = String(curRate);
    }
    setRupiahRateInput(initialRupiah);

    const bRate = Number(item.buy_rate || item.rate_to_base);
    const sRate = Number(item.sell_rate || item.rate_to_base);
    const initialBuyRp = item.buy_rp || (bRate > 0 && bRate < 1 ? Math.round(1 / bRate) : (Number(initialRupiah) || 0));
    const initialSellRp = item.sell_rp || (sRate > 0 && sRate < 1 ? Math.round(1 / sRate) : (Number(initialRupiah) || 0));

    setBuyRupiahInput(initialBuyRp > 0 ? String(initialBuyRp) : initialRupiah);
    setSellRupiahInput(initialSellRp > 0 ? String(initialSellRp) : initialRupiah);

    setRateForm({
      rate_to_base: String(item.rate_to_base),
      buy_rate: String(item.buy_rate || item.rate_to_base),
      sell_rate: String(item.sell_rate || item.rate_to_base),
      effective_date: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setIsRateModalOpen(true);
  };

  const handleSaveRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRateTarget) return;
    setSubmitting(true);
    try {
      await api.post(`/hotel-config/exchange-rates/${activeRateTarget.id}/rate`, {
        rate_to_base: parseFloat(rateForm.rate_to_base),
        buy_rate: rateForm.buy_rate ? parseFloat(rateForm.buy_rate) : undefined,
        sell_rate: rateForm.sell_rate ? parseFloat(rateForm.sell_rate) : undefined,
        effective_date: rateForm.effective_date,
        notes: rateForm.notes,
      });
      notify(`Kurs baru untuk ${activeRateTarget.currency_code} per tanggal ${rateForm.effective_date} berhasil dicatat.`);
      setIsRateModalOpen(false);
      fetchRates();
    } catch (err: any) {
      notify('Gagal memperbarui kurs: ' + (err.message || 'Error'), false);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Set Base Currency ──────────────────────────────────────
  const handleSetBaseCurrency = async (item: ExchangeRateItem) => {
    if (item.is_base) return;
    if (!confirm(`Konfirmasi: Jadikan mata uang ${item.currency_code} (${item.symbol}) sebagai Base Currency acuan baru hotel?\nNilai kurs ${item.currency_code} akan menjadi tetap 1.0000000000.`)) {
      return;
    }
    try {
      await api.post(`/hotel-config/exchange-rates/${item.id}/set-base`, {});
      notify(`Mata uang ${item.currency_code} kini menjadi Base Currency acuan hotel.`);
      fetchRates();
    } catch (err: any) {
      notify('Gagal mengubah base currency: ' + (err.message || 'Error'), false);
    }
  };

  // ── Delete Currency ────────────────────────────────────────
  const handleDeleteCurrency = async (item: ExchangeRateItem) => {
    if (item.is_base) {
      notify('Base Currency tidak dapat dihapus.', false);
      return;
    }
    if (!confirm(`Hapus mata uang ${item.currency_code} (${item.currency_name}) dari daftar sistem?`)) {
      return;
    }
    try {
      await api.delete(`/hotel-config/exchange-rates/${item.id}`);
      notify(`Mata uang ${item.currency_code} berhasil dihapus.`);
      fetchRates();
    } catch (err: any) {
      notify('Gagal menghapus: ' + (err.message || 'Error'), false);
    }
  };

  // ── Fetch History ──────────────────────────────────────────
  const handleOpenHistoryDrawer = async (currencyCode: string = '') => {
    setHistoryTargetCode(currencyCode);
    setIsHistoryDrawerOpen(true);
    setHistoryLoading(true);
    try {
      const q = currencyCode ? `?currency_code=${currencyCode}&limit=100` : '?limit=100';
      const data = await api.get<HistoryItem[]>(`/hotel-config/exchange-rates/history${q}`);
      setHistoryList(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed to load history:', err);
      notify('Gagal memuat histori: ' + (err.message || 'Error'), false);
    } finally {
      setHistoryLoading(false);
    }
  };

  // ── Calculator Simulation ──────────────────────────────────
  const handleSimulateConversion = async () => {
    if (!convertAmount || isNaN(Number(convertAmount))) {
      notify('Masukkan jumlah nominal yang valid.', false);
      return;
    }
    setConverting(true);
    try {
      const res = await api.post<ConvertResult>('/hotel-config/exchange-rates/convert', {
        amount: parseFloat(convertAmount),
        from_currency: convertFrom,
        to_currency: convertTo,
        transaction_date: convertDate || undefined,
      });
      setConvertResult(res);
    } catch (err: any) {
      notify('Gagal menghitung konversi: ' + (err.message || 'Error'), false);
    } finally {
      setConverting(false);
    }
  };

  // Auto calculate when opening calculator
  useEffect(() => {
    if (isConverterOpen && convertFrom && convertTo) {
      handleSimulateConversion();
    }
  }, [isConverterOpen, convertFrom, convertTo]);

  // Swap currencies in converter
  const handleSwapConvertCurrencies = () => {
    const temp = convertFrom;
    setConvertFrom(convertTo);
    setConvertTo(temp);
  };

  return (
    <div className="erp-page">
      {/* 1. Loading & Toast Overlays */}
      <LoadingOverlay loading={loading} text="Memuat konfigurasi kurs valuta..." />
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 99999 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* 2. Top Bar (Pinned at top, 64px height) */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Globe size={18} color="var(--brand)" />
            <span>Exchange Rates & Multi-Currency Engine</span>
          </div>
          <div className="erp-topbar-sub">
            Pengaturan nilai tukar mata uang & kurs harian folio tamu
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="erp-btn-icon"
            onClick={fetchRates}
            title="Muat Ulang Kurs (Refresh)"
            aria-label="Muat Ulang Kurs"
          >
            <RefreshCw size={15} />
          </button>
          <button
            className="erp-btn-icon"
            onClick={() => handleOpenHistoryDrawer('')}
            title="Lihat Log Riwayat Perubahan Kurs"
            aria-label="Riwayat Kurs"
          >
            <History size={15} />
          </button>
          <button
            className="erp-btn-icon"
            onClick={() => setIsConverterOpen(true)}
            title="Buka Simulator & Kalkulator Konversi Kurs"
            aria-label="Kalkulator Kurs"
          >
            <Calculator size={15} />
          </button>

          {/* Muat Kurs Live Button (Opens Provider Selection Modal) */}
          <button
            className="erp-btn"
            onClick={() => setIsSyncModalOpen(true)}
            disabled={syncingApi}
            style={{ fontWeight: 600, height: 32 }}
            title="Pilih Bank / Sumber Data Kurs Live"
          >
            <Sparkles size={14} color="#f59e0b" className={syncingApi ? 'erp-spin' : ''} />
            <span>Muat Kurs Live</span>
          </button>

          {canCreate && (
            <button
              className="erp-btn erp-btn-primary"
              onClick={handleOpenCreateCurrency}
              style={{ height: 32 }}
            >
              <Plus size={14} /> Tambah Mata Uang
            </button>
          )}
        </div>
      </div>

      {/* 3. Scrollable Content Area */}
      <main className="erp-scroll">
        {/* A. KPI Stat Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: 12,
            marginBottom: 16
          }}
        >
          {/* Card 1: Base Currency Master */}
          <div
            className="erp-card"
            style={{
              padding: '14px 18px',
              borderLeft: '4px solid #10b981',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 4
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Mata Uang Acuan (Base Currency)
              </span>
              <span
                className="chip chip-success"
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '2px 8px'
                }}
              >
                <CheckCircle size={10} /> 1.00 &middot; Acuan Default
              </span>
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main)', marginTop: 2, letterSpacing: '-0.01em' }}>
              {baseCurrency?.currency_code || 'IDR'}({baseCurrency?.symbol || 'Rp'}) &middot; {baseCurrency?.currency_name || 'Indonesian Rupiah'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Acuan Profil Organisasi Properti
            </div>
          </div>

          {/* Card 2: Foreign Currencies Active */}
          <div className="erp-card" style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Valuta Asing Terdaftar
              </div>
              <span className="chip chip-info" style={{ fontSize: 10, fontWeight: 700 }}>
                {rates.filter(r => !r.is_base && r.is_active).length} Aktif
              </span>
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4, letterSpacing: '-0.02em' }}>
              {rates.filter(r => !r.is_base).length} Mata Uang
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Tersedia untuk transaksi kasir & folio
            </div>
          </div>

          {/* Card 3: Live API Status */}
          <div className="erp-card" style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Sumber Kurs API
              </div>
              <span
                className="chip"
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  background: ['bi', 'bca', 'mandiri'].includes(selectedProvider) ? 'rgba(16, 185, 129, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                  color: ['bi', 'bca', 'mandiri'].includes(selectedProvider) ? '#10b981' : '#3b82f6'
                }}
              >
                {['bi', 'bca', 'mandiri'].includes(selectedProvider) ? 'Dalam Negeri' : 'Luar Negeri'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
              <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)' }}>
                {selectedProvider === 'bi' && 'Bank Indonesia (JISDOR)'}
                {selectedProvider === 'bca' && 'Bank Central Asia (BCA)'}
                {selectedProvider === 'mandiri' && 'Bank Mandiri (Special)'}
                {selectedProvider === 'exchangerate_api' && 'ExchangeRate-API'}
                {selectedProvider === 'frankfurter' && 'Frankfurter API'}
              </span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Live Multi-Provider &middot; Base IDR
            </div>
          </div>

          {/* Card 4: Benchmark Pasar */}
          <div className="erp-card" style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Benchmark USD
              </div>
              <span className="chip" style={{ fontSize: 10, fontWeight: 700 }}>
                Kurs Acuan
              </span>
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)', marginTop: 4, letterSpacing: '-0.02em' }}>
              Rp {(rates.find(r => r.currency_code === 'USD')?.inverse_rate || 16250).toLocaleString('id-ID', { maximumFractionDigits: 0 })}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              SGD: Rp {(rates.find(r => r.currency_code === 'SGD')?.inverse_rate || 12540).toLocaleString('id-ID', { maximumFractionDigits: 0 })} &middot; EUR: Rp {(rates.find(r => r.currency_code === 'EUR')?.inverse_rate || 17580).toLocaleString('id-ID', { maximumFractionDigits: 0 })}
            </div>
          </div>
        </div>

        {/* B. Filter & View Mode Bar */}
        <div
          className="erp-card"
          style={{
            padding: '10px 14px',
            marginBottom: 16,
            display: 'flex',
            gap: 10,
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flex: 1, minWidth: 280 }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-faint)'
                }}
              />
              <input
                className="erp-input"
                style={{ paddingLeft: 30, fontSize: 12, height: 32 }}
                placeholder="Cari kode ISO (USD, EUR, SGD), nama valuta, negara, atau simbol..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <select
              className="erp-select"
              style={{ width: 190, height: 32, fontSize: 12 }}
              value={filterType}
              onChange={e => setFilterType(e.target.value as any)}
            >
              <option value="all">Semua Mata Uang ({rates.length})</option>
              <option value="foreign">Hanya Valuta Asing ({rates.filter(r => !r.is_base).length})</option>
              <option value="base">Hanya Base Currency ({rates.filter(r => r.is_base).length})</option>
              <option value="active">Hanya Status Aktif</option>
            </select>
          </div>

          {/* Toggle Tampilan: Format Valuta vs Tabel Perbedaan Kurs */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: 'var(--surface-hover)', padding: 3, borderRadius: 6, border: '1px solid var(--border)' }}>
            <button
              type="button"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                fontSize: 11,
                fontWeight: activeTableView === 'standard' ? 700 : 500,
                borderRadius: 4,
                border: 'none',
                background: activeTableView === 'standard' ? 'var(--card-bg)' : 'transparent',
                color: activeTableView === 'standard' ? 'var(--brand)' : 'var(--text-sub)',
                cursor: 'pointer',
                boxShadow: activeTableView === 'standard' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none'
              }}
              onClick={() => setActiveTableView('standard')}
            >
              <Layers size={13} />
              Format Valuta
            </button>
            <button
              type="button"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                fontSize: 11,
                fontWeight: activeTableView === 'spread' ? 700 : 500,
                borderRadius: 4,
                border: 'none',
                background: activeTableView === 'spread' ? 'var(--card-bg)' : 'transparent',
                color: activeTableView === 'spread' ? 'var(--brand)' : 'var(--text-sub)',
                cursor: 'pointer',
                boxShadow: activeTableView === 'spread' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none'
              }}
              onClick={() => setActiveTableView('spread')}
            >
              <TrendingUp size={13} />
              Tabel Perbedaan Kurs & Spread
            </button>
          </div>
        </div>

        {/* C. Primary Data Table */}
        <div
          className="erp-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            padding: 0,
            overflow: 'hidden',
            marginBottom: 0
          }}
        >
          {/* Card Header */}
          <div
            className="erp-card-header"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 16px',
              margin: 0,
              borderBottom: '1px solid var(--border)'
            }}
          >
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {activeTableView === 'spread' ? <TrendingUp size={14} color="var(--brand)" /> : <Globe size={14} color="var(--brand)" />}
              <span style={{ fontWeight: 700 }}>
                {activeTableView === 'spread' ? `Tabel Perbedaan Kurs & Margin Spread Kasir (${filteredRates.length})` : `Daftar Kurs & Mata Uang Properti (${filteredRates.length})`}
              </span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              {activeTableView === 'spread'
                ? 'Perbandingan Kurs Acuan (Mid), Kurs Beli (Kasir Terima), Kurs Jual, dan Selisih Spread'
                : 'Mata uang dengan badge hijau adalah Base Currency Acuan (IDR)'}
            </div>
          </div>

          {/* Table Scroll Area with Sticky Header */}
          <div
            style={{
              overflowX: 'auto',
              overflowY: 'auto',
              maxHeight: 'calc(100vh - 360px)',
              margin: 0,
              padding: 0
            }}
          >
            {activeTableView === 'spread' ? (
              /* ── TABEL PERBEDAAN KURS & SPREAD KASIR (MERGED 6 KOLOM) ── */
              <table className="erp-table" style={{ width: '100%', margin: 0, borderCollapse: 'separate', borderSpacing: 0 }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)' }}>
                  <tr>
                    <th style={{ minWidth: 200, position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)' }}>
                      Valuta &amp; Negara
                    </th>
                    <th style={{ width: 160, textAlign: 'right', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)' }}>
                      Kurs Acuan (Mid Rate)
                    </th>
                    <th style={{ width: 190, textAlign: 'right', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)' }}>
                      Kurs Kasir (Beli &amp; Jual)
                    </th>
                    <th style={{ width: 180, textAlign: 'right', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)' }}>
                      Spread Margin &amp; Status
                    </th>
                    <th style={{ width: 160, textAlign: 'center', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)' }}>
                      Sumber &amp; Efektif
                    </th>
                    <th style={{ width: 110, textAlign: 'center', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)' }}>
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRates.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                        Tidak ditemukan data valuta yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRates.map((item) => {
                      const isBase = item.is_base;
                      const inv = item.inverse_rate || (item.rate_to_base > 0 ? 1 / item.rate_to_base : 0);
                      const buy_rp = item.buy_rp || (item.buy_rate > 0 ? 1 / item.buy_rate : inv);
                      const sell_rp = item.sell_rp || (item.sell_rate > 0 ? 1 / item.sell_rate : inv);
                      const spread_rp = isBase ? 0 : Math.round(sell_rp - buy_rp);
                      const spread_pct = isBase || inv === 0 ? 0 : ((spread_rp / inv) * 100);

                      return (
                        <tr
                          key={item.id}
                          style={{
                            backgroundColor: isBase ? 'rgba(16, 185, 129, 0.04)' : undefined,
                            borderLeft: isBase ? '3px solid #10b981' : '3px solid transparent'
                          }}
                        >
                          {/* 1. Valuta & Negara (Merged) */}
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span
                                style={{
                                  fontFamily: 'monospace',
                                  fontSize: 13,
                                  fontWeight: 800,
                                  color: isBase ? '#10b981' : 'var(--brand)',
                                  background: isBase ? 'rgba(16, 185, 129, 0.1)' : 'var(--surface-hover)',
                                  padding: '2px 7px',
                                  borderRadius: 4,
                                  border: `1px solid ${isBase ? 'rgba(16, 185, 129, 0.25)' : 'var(--border)'}`
                                }}
                              >
                                {item.currency_code} ({item.symbol})
                              </span>
                              {isBase && (
                                <span className="chip chip-success" style={{ fontSize: 9, padding: '1px 5px' }}>Base</span>
                              )}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 3 }}>
                              <strong style={{ color: 'var(--text-main)' }}>{item.currency_name}</strong> &middot; {item.country_name}
                            </div>
                          </td>

                          {/* 2. Kurs Acuan (Mid Rate) */}
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            {isBase ? (
                              <div>
                                <span style={{ fontWeight: 800, color: '#10b981', fontFamily: 'monospace', fontSize: 13 }}>Rp 1.00</span>
                                <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Acuan Default Properti</div>
                              </div>
                            ) : (
                              <div>
                                <div style={{ fontWeight: 800, color: 'var(--text-main)', fontFamily: 'monospace', fontSize: 13 }}>
                                  Rp {inv >= 100 ? inv.toLocaleString('id-ID', { maximumFractionDigits: 0 }) : inv.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
                                </div>
                                <div style={{ fontSize: 10, color: 'var(--text-sub)', fontFamily: 'monospace' }}>
                                  1 IDR = {item.rate_to_base < 0.001 ? item.rate_to_base.toFixed(7) : item.rate_to_base.toFixed(4)}
                                </div>
                              </div>
                            )}
                          </td>

                          {/* 3. Kurs Kasir: Beli & Jual (Merged) */}
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            {isBase ? (
                              <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Tetap Rp 1.00</span>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'flex-end' }}>
                                <div style={{ fontSize: 12, fontWeight: 700, color: '#059669', fontFamily: 'monospace' }}>
                                  <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-sub)', marginRight: 4 }}>Beli:</span>
                                  Rp {buy_rp >= 100 ? buy_rp.toLocaleString('id-ID', { maximumFractionDigits: 0 }) : buy_rp.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
                                </div>
                                <div style={{ fontSize: 12, fontWeight: 700, color: '#2563eb', fontFamily: 'monospace' }}>
                                  <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-sub)', marginRight: 4 }}>Jual:</span>
                                  Rp {sell_rp >= 100 ? sell_rp.toLocaleString('id-ID', { maximumFractionDigits: 0 }) : sell_rp.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
                                </div>
                              </div>
                            )}
                          </td>

                          {/* 4. Spread Margin & Status (Merged) */}
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            {isBase ? (
                              <span className="chip chip-success" style={{ fontSize: 9 }}>Acuan Dasar</span>
                            ) : (
                              <div>
                                <div style={{ fontWeight: 800, color: spread_rp > 0 ? '#10b981' : 'var(--text-sub)', fontFamily: 'monospace', fontSize: 12 }}>
                                  {spread_rp > 0 ? `+Rp ${spread_rp.toLocaleString('id-ID')}` : 'Rp 0'}
                                  {' '}
                                  <span style={{ fontSize: 10, fontWeight: 700, color: spread_pct >= 1.0 ? '#10b981' : '#d97706' }}>
                                    ({spread_pct > 0 ? `+${spread_pct.toFixed(2)}%` : '0%'})
                                  </span>
                                </div>
                                <div style={{ marginTop: 2 }}>
                                  {spread_pct >= 1.0 ? (
                                    <span className="chip chip-success" style={{ fontSize: 9, padding: '1px 5px', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                      <ShieldCheck size={10} /> Margin Sehat
                                    </span>
                                  ) : spread_pct > 0 ? (
                                    <span className="chip chip-warning" style={{ fontSize: 9, padding: '1px 5px', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                      <TrendingUp size={10} /> Margin Tipis
                                    </span>
                                  ) : (
                                    <span className="chip" style={{ fontSize: 9, color: 'var(--text-sub)', padding: '1px 5px' }}>Tanpa Spread</span>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>

                          {/* 5. Sumber & Efektif (Merged) */}
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                            <span
                              className="chip"
                              style={{
                                fontSize: 10,
                                fontWeight: 600,
                                background: item.source.includes('Bank') || item.source.includes('BCA') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                                color: item.source.includes('Bank') || item.source.includes('BCA') ? '#10b981' : '#3b82f6',
                                maxWidth: 150,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                display: 'inline-block'
                              }}
                              title={item.source}
                            >
                              {item.source}
                            </span>
                            <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>{item.effective_date}</div>
                          </td>

                          {/* 6. Aksi */}
                          <td style={{ textAlign: 'center' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <button
                                className="erp-btn"
                                style={{ height: 26, fontSize: 11, padding: '2px 8px' }}
                                onClick={() => handleOpenRateModal(item)}
                                title="Sesuaikan Kurs Beli, Jual, & Margin"
                              >
                                <Edit2 size={11} /> Edit
                              </button>
                              <button
                                className="erp-btn-icon"
                                style={{ width: 26, height: 26 }}
                                onClick={() => handleOpenHistoryDrawer(item.currency_code)}
                                title="Lihat Log Riwayat Kurs"
                              >
                                <History size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            ) : (
              /* ── TABEL STANDAR FORMAT MATA UANG (MERGED 6 KOLOM) ── */
              <table className="erp-table" style={{ width: '100%', margin: 0, borderCollapse: 'separate', borderSpacing: 0 }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)' }}>
                  <tr>
                    <th style={{ minWidth: 200, position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)' }}>
                      Valuta &amp; Negara
                    </th>
                    <th style={{ width: 160, textAlign: 'center', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)' }}>
                      Format &amp; Desimal
                    </th>
                    <th style={{ width: 200, textAlign: 'right', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)' }}>
                      Nilai Kurs / Terhadap Rupiah
                    </th>
                    <th style={{ width: 160, textAlign: 'center', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)' }}>
                      Sumber &amp; Efektif
                    </th>
                    <th style={{ width: 90, textAlign: 'center', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)' }}>
                      Status
                    </th>
                    <th style={{ width: 120, textAlign: 'center', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)' }}>
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRates.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                        Tidak ditemukan konfigurasi mata uang yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRates.map((item) => {
                      const isBase = item.is_base;
                      const inv = item.inverse_rate || (item.rate_to_base > 0 ? 1 / item.rate_to_base : 0);
                      return (
                        <tr
                          key={item.id}
                          style={{
                            backgroundColor: isBase ? 'rgba(16, 185, 129, 0.04)' : undefined,
                            borderLeft: isBase ? '3px solid #10b981' : '3px solid transparent'
                          }}
                        >
                          {/* 1. Valuta & Negara (Merged) */}
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span
                                style={{
                                  fontFamily: 'monospace',
                                  fontSize: 13,
                                  fontWeight: 800,
                                  color: isBase ? '#10b981' : 'var(--brand)',
                                  background: isBase ? 'rgba(16, 185, 129, 0.1)' : 'var(--surface-hover)',
                                  padding: '2px 7px',
                                  borderRadius: 4,
                                  border: `1px solid ${isBase ? 'rgba(16, 185, 129, 0.25)' : 'var(--border)'}`
                                }}
                              >
                                {item.currency_code} ({item.symbol})
                              </span>
                              {isBase && (
                                <span
                                  style={{
                                    fontSize: 9,
                                    fontWeight: 800,
                                    color: '#fff',
                                    background: '#10b981',
                                    padding: '1px 6px',
                                    borderRadius: 3,
                                    textTransform: 'uppercase'
                                  }}
                                >
                                  Base Acuan
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 3 }}>
                              <strong style={{ color: 'var(--text-main)' }}>{item.currency_name}</strong> &middot; {item.country_name}
                            </div>
                          </td>

                          {/* 2. Format & Desimal (Merged) */}
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 600,
                                padding: '2px 8px',
                                borderRadius: 4,
                                background: 'var(--surface-hover)',
                                border: '1px solid var(--border)'
                              }}
                            >
                              {item.is_prefix ? `Prefix (${item.symbol}100)` : `Suffix (100 ${item.symbol})`}
                            </span>
                            <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 3 }}>
                              {item.decimal_places} digit desimal
                            </div>
                          </td>

                          {/* 3. Nilai Kurs per 1 Base / IDR */}
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            {isBase ? (
                              <div>
                                <span
                                  style={{
                                    fontFamily: 'monospace',
                                    fontWeight: 800,
                                    fontSize: 13,
                                    color: '#10b981',
                                    background: 'rgba(16, 185, 129, 0.1)',
                                    padding: '2px 8px',
                                    borderRadius: 4,
                                    border: '1px solid rgba(16, 185, 129, 0.25)'
                                  }}
                                >
                                  1.0000000000
                                </span>
                                <div style={{ fontSize: 10, color: '#10b981', marginTop: 3, fontWeight: 600 }}>
                                  Acuan Profil Organisasi (IDR)
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 13, color: 'var(--text-main)' }}>
                                  {item.rate_display || `1 ${item.currency_code} = Rp ${inv >= 100 ? inv.toLocaleString('id-ID', { maximumFractionDigits: 0 }) : inv.toLocaleString('id-ID', { maximumFractionDigits: 2 })}`}
                                </div>
                                <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2, fontFamily: 'monospace' }}>
                                  1 IDR = {item.is_prefix ? `${item.symbol} ` : ''}{item.rate_to_base < 0.001 ? item.rate_to_base.toFixed(7) : item.rate_to_base.toFixed(4)}{!item.is_prefix ? ` ${item.symbol}` : ''}
                                </div>
                              </div>
                            )}
                          </td>

                          {/* 4. Sumber & Tanggal Efektif (Merged) */}
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                            <span
                              className="chip"
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                background: item.source.includes('Bank') || item.source.includes('BCA') ? 'rgba(16, 185, 129, 0.1)' : item.source === 'API' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                                color: item.source.includes('Bank') || item.source.includes('BCA') ? '#10b981' : item.source === 'API' ? '#3b82f6' : '#f59e0b',
                                border: `1px solid ${item.source.includes('Bank') || item.source.includes('BCA') ? 'rgba(16, 185, 129, 0.25)' : item.source === 'API' ? 'rgba(59, 130, 246, 0.25)' : 'rgba(245, 158, 11, 0.25)'}`,
                                maxWidth: 140,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                display: 'inline-block'
                              }}
                              title={item.source}
                            >
                              {item.source}
                            </span>
                            <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>{item.effective_date}</div>
                          </td>

                          {/* 5. Status */}
                          <td style={{ textAlign: 'center' }}>
                            <span className={`chip ${item.is_active ? 'chip-success' : 'chip-warning'}`} style={{ fontSize: 10, padding: '2px 7px' }}>
                              {item.is_active ? 'Aktif' : 'Non-Aktif'}
                            </span>
                          </td>

                          {/* 6. Aksi */}
                          <td style={{ textAlign: 'center' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              {!isBase && canUpdate && (
                                <button
                                  className="erp-btn-icon"
                                  title="Update Kurs Efektif Baru"
                                  onClick={() => handleOpenRateModal(item)}
                                  style={{ color: 'var(--brand)' }}
                                >
                                  <TrendingUp size={13} />
                                </button>
                              )}
                              <button
                                className="erp-btn-icon"
                                title="Lihat Riwayat Perubahan Kurs"
                                onClick={() => handleOpenHistoryDrawer(item.currency_code)}
                              >
                                <History size={13} />
                              </button>
                              {canUpdate && (
                                <button
                                  className="erp-btn-icon"
                                  title="Edit Metadata Mata Uang"
                                  onClick={() => handleOpenEditCurrency(item)}
                                >
                                  <Edit2 size={13} />
                                </button>
                              )}
                              {!isBase && canDelete && (
                                <button
                                  className="erp-btn-icon"
                                  title="Hapus Mata Uang"
                                  onClick={() => handleDeleteCurrency(item)}
                                  style={{ color: '#ef4444' }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>

          {/* Sticky Card Footer (menempel ke bawah, zero bottom margin) */}
          <div
            className="erp-card-footer"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              position: 'sticky',
              bottom: 0,
              zIndex: 10,
              margin: 0,
              marginBottom: 0,
              padding: '10px 16px',
              background: 'var(--card-bg, #fff)',
              borderTop: '1px solid var(--border)'
            }}
          >
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Total: {filteredRates.length} mata uang &middot; Base Acuan Properti: <strong>{baseCurrency?.currency_code} ({baseCurrency?.symbol} &middot; {baseCurrency?.currency_name})</strong>
            </span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                className="erp-btn"
                style={{ height: 28, padding: '0 10px', fontSize: 11 }}
                onClick={() => setIsConverterOpen(true)}
              >
                <Calculator size={12} /> Buka Kalkulator Kurs
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 3B. MODAL: Pemilihan Provider Sync Kurs Live              */}
      {/* ══════════════════════════════════════════════════════════ */}
      {isSyncModalOpen && (
        <div className="erp-overlay" onClick={() => setIsSyncModalOpen(false)}>
          <div className="erp-modal" style={{ maxWidth: 480, width: '100%' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={16} color="#f59e0b" />
                <span>Pilih Sumber Data Kurs Live</span>
              </div>
              <button
                className="erp-modal-close"
                onClick={() => setIsSyncModalOpen(false)}
                title="Tutup"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: 0, lineHeight: 1.4 }}>
                Silakan pilih penyedia data kurs valuta asing terhadap <strong>Rupiah Indonesia (IDR)</strong>. Nilai tukar kurs tengah (mid), kurs beli kasir, dan kurs jual kasir akan diperbarui secara otomatis.
              </p>

              <div className="erp-field">
                <label className="erp-label">Penyedia Kurs (Bank / Pasar Valas) *</label>
                <select
                  className="erp-select"
                  value={selectedProvider}
                  onChange={e => setSelectedProvider(e.target.value)}
                  style={{ height: 38, fontSize: 13, fontWeight: 600 }}
                >
                  <optgroup label="Dalam Negeri (Bank Nasional)">
                    <option value="bi">Bank Indonesia (JISDOR &amp; Kurs Transaksi BI)</option>
                    <option value="bca">Bank Central Asia (BCA e-Rate Komersial)</option>
                    <option value="mandiri">Bank Mandiri (Special Rate Valas)</option>
                  </optgroup>
                  <optgroup label="Luar Negeri (Pasar Global)">
                    <option value="exchangerate_api">ExchangeRate-API (Pasar Valas Global)</option>
                    <option value="frankfurter">Frankfurter API (European Central Bank)</option>
                  </optgroup>
                </select>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  background: 'var(--surface-hover)',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  fontSize: 12
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: 3 }}>
                  {selectedProvider === 'bi' && 'Bank Indonesia (JISDOR)'}
                  {selectedProvider === 'bca' && 'Bank Central Asia (BCA e-Rate)'}
                  {selectedProvider === 'mandiri' && 'Bank Mandiri (Special Rate)'}
                  {selectedProvider === 'exchangerate_api' && 'ExchangeRate-API (Global)'}
                  {selectedProvider === 'frankfurter' && 'Frankfurter API (ECB)'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                  {selectedProvider === 'bi' && 'Referensi resmi Bank Indonesia dengan acuan JISDOR dan kurs transaksi antarbank, cocok untuk standardisasi pembukuan hotel nasional.'}
                  {selectedProvider === 'bca' && 'Menggunakan kurs transaksi komersial perbankan retail BCA e-Rate dengan spread beli/jual kasir ~0.8% untuk transaksi kasir hotel.'}
                  {selectedProvider === 'mandiri' && 'Menggunakan kurs transaksi Special Rate Bank Mandiri dengan spread komersial ~0.8% yang kompetitif.'}
                  {selectedProvider === 'exchangerate_api' && 'Agregator pasar terbuka valas global dengan pembaruan harian pasar internasional.'}
                  {selectedProvider === 'frankfurter' && 'Data referensi resmi bank sentral Eropa European Central Bank (ECB) untuk pasangan valuta utama.'}
                </div>
              </div>
            </div>

            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setIsSyncModalOpen(false)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                disabled={syncingApi}
                onClick={async () => {
                  await handleSyncApi();
                  setIsSyncModalOpen(false);
                }}
              >
                <Sparkles size={14} className={syncingApi ? 'erp-spin' : ''} />
                {syncingApi ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 4. MODAL: Tambah / Edit Mata Uang                         */}
      {/* ══════════════════════════════════════════════════════════ */}
      {isCurrencyModalOpen && (
        <div className="erp-overlay" onClick={() => setIsCurrencyModalOpen(false)}>
          <div className="erp-modal" style={{ maxWidth: 620 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">
                {editingItem ? `Edit Konfigurasi Mata Uang: ${editingItem.currency_code}` : 'Tambah Mata Uang Baru'}
              </div>
              <button
                className="erp-modal-close"
                onClick={() => setIsCurrencyModalOpen(false)}
                title="Tutup Formulir"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveCurrency}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Quick Presets (Only when creating) */}
                {!editingItem && (
                  <div>
                    <label className="erp-label" style={{ marginBottom: 6, display: 'block' }}>
                      Pilih dari Preset Valuta Populer (Otomatis mengisi format & simbol):
                    </label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {PRESET_CURRENCIES.map(p => (
                        <button
                          type="button"
                          key={p.code}
                          className="erp-btn"
                          style={{
                            height: 26,
                            padding: '0 8px',
                            fontSize: 11,
                            fontWeight: currencyForm.currency_code === p.code ? 700 : 500,
                            borderColor: currencyForm.currency_code === p.code ? 'var(--brand)' : 'var(--border)',
                            background: currencyForm.currency_code === p.code ? 'var(--surface-hover)' : undefined
                          }}
                          onClick={() => handlePresetSelect(p.code)}
                        >
                          {p.code} ({p.symbol})
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Kode ISO Mata Uang (3 Huruf) *</label>
                    <input
                      className="erp-input"
                      placeholder="Misal: USD, GBP, INR, IDR"
                      maxLength={10}
                      value={currencyForm.currency_code}
                      onChange={e => setCurrencyForm({ ...currencyForm, currency_code: e.target.value.toUpperCase() })}
                      disabled={!!editingItem}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Simbol Mata Uang *</label>
                    <input
                      className="erp-input"
                      placeholder="Misal: $, £, Rs, Rp, €"
                      maxLength={10}
                      value={currencyForm.symbol}
                      onChange={e => setCurrencyForm({ ...currencyForm, symbol: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Mata Uang *</label>
                    <input
                      className="erp-input"
                      placeholder="Misal: Indian Rupee, British Pound"
                      value={currencyForm.currency_name}
                      onChange={e => setCurrencyForm({ ...currencyForm, currency_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nama Negara / Asal *</label>
                    <input
                      className="erp-input"
                      placeholder="Misal: India, United Kingdom, Indonesia"
                      value={currencyForm.country_name}
                      onChange={e => setCurrencyForm({ ...currencyForm, country_name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Penempatan Simbol (Sign As) *</label>
                    <div style={{ display: 'flex', gap: 16, marginTop: 6 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="signPlacement"
                          checked={currencyForm.is_prefix === true}
                          onChange={() => setCurrencyForm({ ...currencyForm, is_prefix: true })}
                        />
                        <strong>Prefix</strong> (di depan: {currencyForm.symbol || '$'}100)
                      </label>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="signPlacement"
                          checked={currencyForm.is_prefix === false}
                          onChange={() => setCurrencyForm({ ...currencyForm, is_prefix: false })}
                        />
                        <strong>Suffix</strong> (di belakang: 100 {currencyForm.symbol || 'Rs'})
                      </label>
                    </div>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Presisi Desimal (Decimal Places) *</label>
                    <select
                      className="erp-select"
                      value={currencyForm.decimal_places}
                      onChange={e => setCurrencyForm({ ...currencyForm, decimal_places: parseInt(e.target.value, 10) })}
                    >
                      <option value={0}>0 digit desimal (misal: IDR Rp 150.000, JPY ¥150)</option>
                      <option value={1}>1 digit desimal</option>
                      <option value={2}>2 digit desimal (standar: USD $100.00, INR 40.00 Rs)</option>
                      <option value={3}>3 digit desimal</option>
                      <option value={4}>4 digit desimal (tingkat presisi valas bank)</option>
                    </select>
                  </div>
                </div>

                {/* Rate to base (only when creating) */}
                {!editingItem && (
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Nilai Kurs Awal (per 1 IDR) *</label>
                      <input
                        className="erp-input"
                        type="number"
                        step="0.0000000001"
                        placeholder="Misal: 0.0000615385"
                        value={currencyForm.rate_to_base}
                        onChange={e => setCurrencyForm({ ...currencyForm, rate_to_base: e.target.value })}
                        disabled={currencyForm.is_base}
                        required
                      />
                      <span style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                        Contoh: jika 1 USD = Rp 16.250, ketik <strong>0.0000615385</strong> (atau dapat disinkronkan live dari API).
                      </span>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Status Base Currency</label>
                      <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="chip chip-success" style={{ fontSize: 10 }}>Acuan Central</span>
                        <span>Mata uang acuan utama adalah <strong>IDR (Rupiah Indonesia)</strong>.</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Status Toggle */}
                <div style={{ marginTop: 4 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={currencyForm.is_active}
                      onChange={e => setCurrencyForm({ ...currencyForm, is_active: e.target.checked })}
                    />
                    <span>Aktifkan mata uang ini untuk transaksi & tagihan tamu</span>
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsCurrencyModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : (editingItem ? 'Perbarui Mata Uang' : 'Simpan Mata Uang Baru')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 5. MODAL: Update Kurs Manual (Effective Date)             */}
      {/* ══════════════════════════════════════════════════════════ */}
      {isRateModalOpen && activeRateTarget && (
        <div className="erp-overlay" onClick={() => setIsRateModalOpen(false)}>
          <div className="erp-modal" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">
                Update Kurs Efektif: {activeRateTarget.currency_code} ({activeRateTarget.currency_name})
              </div>
              <button
                className="erp-modal-close"
                onClick={() => setIsRateModalOpen(false)}
                title="Tutup Formulir"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveRate}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div
                  style={{
                    padding: '12px 16px',
                    background: 'var(--surface-hover)',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    fontSize: 12
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>Base Acuan Hotel: <strong>{baseCurrency?.currency_code} ({baseCurrency?.symbol})</strong></div>
                    <span className="chip chip-success" style={{ fontSize: 10 }}>Acuan Profil Organisasi</span>
                  </div>
                  <div style={{ color: 'var(--text-sub)', marginTop: 4 }}>
                    Kurs Saat Ini: <strong>1 {activeRateTarget.currency_code} = Rp {rupiahRateInput ? Number(rupiahRateInput).toLocaleString('id-ID') : '-'}</strong> &middot; 1 IDR = {activeRateTarget.symbol} {activeRateTarget.rate_to_base}
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nilai Kurs dalam Rupiah (1 {activeRateTarget.currency_code} = Rp ?) *</label>
                    <input
                      className="erp-input"
                      type="number"
                      step="any"
                      placeholder="Misal: 16500"
                      value={rupiahRateInput}
                      onChange={e => {
                        const val = e.target.value;
                        setRupiahRateInput(val);
                        const num = parseFloat(val);
                        if (!isNaN(num) && num > 0) {
                          setRateForm(prev => ({ ...prev, rate_to_base: (1 / num).toFixed(10) }));
                        }
                      }}
                      required
                    />
                    <span style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                      Ketik nilai Rupiah per 1 {activeRateTarget.currency_code} (misal: 16250).
                    </span>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Rate to Base (per 1 IDR) *</label>
                    <input
                      className="erp-input"
                      type="number"
                      step="0.0000000001"
                      value={rateForm.rate_to_base}
                      onChange={e => {
                        const val = e.target.value;
                        setRateForm({ ...rateForm, rate_to_base: val });
                        const r = parseFloat(val);
                        if (!isNaN(r) && r > 0) {
                          setRupiahRateInput(String(Math.round(1 / r)));
                        }
                      }}
                      required
                    />
                    <span style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                      Unit {activeRateTarget.currency_code} per 1 IDR (otomatis terhitung).
                    </span>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Tanggal Efektif (Effective Date) *</label>
                  <input
                    className="erp-input"
                    type="date"
                    value={rateForm.effective_date}
                    onChange={e => setRateForm({ ...rateForm, effective_date: e.target.value })}
                    required
                  />
                  <span style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                    Transaksi kasir & folio pada tanggal ini akan memakai kurs ini.
                  </span>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Kurs Beli Kasir (Tamu Bayar dlm Rupiah)</label>
                    <input
                      className="erp-input"
                      type="number"
                      step="any"
                      placeholder="Misal: 16100"
                      value={buyRupiahInput}
                      onChange={e => {
                        const val = e.target.value;
                        setBuyRupiahInput(val);
                        const num = parseFloat(val);
                        if (!isNaN(num) && num > 0) {
                          setRateForm(prev => ({ ...prev, buy_rate: (1 / num).toFixed(10) }));
                        } else {
                          setRateForm(prev => ({ ...prev, buy_rate: '' }));
                        }
                      }}
                    />
                    <span style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                      Nilai IDR saat tamu membayar tagihan folio hotel.
                    </span>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Kurs Jual Kasir (Tukar Valas dlm Rupiah)</label>
                    <input
                      className="erp-input"
                      type="number"
                      step="any"
                      placeholder="Misal: 16350"
                      value={sellRupiahInput}
                      onChange={e => {
                        const val = e.target.value;
                        setSellRupiahInput(val);
                        const num = parseFloat(val);
                        if (!isNaN(num) && num > 0) {
                          setRateForm(prev => ({ ...prev, sell_rate: (1 / num).toFixed(10) }));
                        } else {
                          setRateForm(prev => ({ ...prev, sell_rate: '' }));
                        }
                      }}
                    />
                    <span style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                      Nilai IDR saat kasir menjual / menukarkan valas kepada tamu.
                    </span>
                  </div>
                </div>

                {/* Live Preview Spread Margin Kasir */}
                {Number(buyRupiahInput) > 0 && Number(sellRupiahInput) > 0 && (
                  <div
                    style={{
                      padding: '10px 14px',
                      background: 'rgba(16, 185, 129, 0.08)',
                      border: '1px solid rgba(16, 185, 129, 0.25)',
                      borderRadius: 8,
                      fontSize: 12,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 8
                    }}
                  >
                    <div style={{ display: 'flex', gap: 14 }}>
                      <div>
                        <span style={{ color: 'var(--text-sub)', display: 'block', fontSize: 10 }}>KURS BELI:</span>
                        <strong style={{ color: '#059669' }}>Rp {Number(buyRupiahInput).toLocaleString('id-ID')}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-sub)', display: 'block', fontSize: 10 }}>KURS JUAL:</span>
                        <strong style={{ color: '#2563eb' }}>Rp {Number(sellRupiahInput).toLocaleString('id-ID')}</strong>
                      </div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-sub)', display: 'block', fontSize: 10 }}>SPREAD MARGIN KASIR:</span>
                      <strong style={{ color: Number(sellRupiahInput) - Number(buyRupiahInput) >= 0 ? '#059669' : '#dc2626' }}>
                        Rp {(Number(sellRupiahInput) - Number(buyRupiahInput)).toLocaleString('id-ID')}
                        {' '}({rupiahRateInput && Number(rupiahRateInput) > 0 ? (((Number(sellRupiahInput) - Number(buyRupiahInput)) / Number(rupiahRateInput)) * 100).toFixed(2) : '0'}%)
                      </strong>
                    </div>
                  </div>
                )}

                <div className="erp-field">
                  <label className="erp-label">Catatan Revisi / Alasan Perubahan Kurs</label>
                  <input
                    className="erp-input"
                    placeholder="Misal: Penyesuaian fluktuasi pasar valas harian"
                    value={rateForm.notes}
                    onChange={e => setRateForm({ ...rateForm, notes: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsRateModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Terapkan Kurs Efektif'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 6. DRAWER: Riwayat Kurs Historis (History Audit)          */}
      {/* ══════════════════════════════════════════════════════════ */}
      {isHistoryDrawerOpen && (
        <div className="erp-overlay" onClick={() => setIsHistoryDrawerOpen(false)}>
          <div
            className="erp-drawer erp-drawer-half"
            style={{ maxWidth: 940, width: '100%' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <History size={16} color="var(--brand)" />
                <span>
                  Log Riwayat Kurs Historis {historyTargetCode ? `(${historyTargetCode})` : '(Semua Valuta)'}
                </span>
              </div>
              <button
                className="erp-drawer-close"
                onClick={() => setIsHistoryDrawerOpen(false)}
                title="Tutup Panel Riwayat"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
              {/* Filter by currency buttons inside history */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                <button
                  type="button"
                  className="erp-btn"
                  style={{
                    height: 26,
                    fontSize: 11,
                    fontWeight: historyTargetCode === '' ? 700 : 400,
                    background: historyTargetCode === '' ? 'var(--surface-hover)' : undefined
                  }}
                  onClick={() => handleOpenHistoryDrawer('')}
                >
                  Semua
                </button>
                {rates.map(r => (
                  <button
                    type="button"
                    key={r.id}
                    className="erp-btn"
                    style={{
                      height: 26,
                      fontSize: 11,
                      fontWeight: historyTargetCode === r.currency_code ? 700 : 400,
                      borderColor: historyTargetCode === r.currency_code ? 'var(--brand)' : 'var(--border)',
                      background: historyTargetCode === r.currency_code ? 'var(--surface-hover)' : undefined
                    }}
                    onClick={() => handleOpenHistoryDrawer(r.currency_code)}
                  >
                    {r.currency_code}
                  </button>
                ))}
              </div>

              {historyLoading ? (
                <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-sub)' }}>
                  Memuat data riwayat...
                </div>
              ) : historyList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  Belum ada catatan log riwayat untuk kriteria ini.
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th style={{ width: 95 }}>Tanggal</th>
                        <th style={{ width: 65 }}>Valuta</th>
                        <th style={{ textAlign: 'right', minWidth: 120 }}>Kurs Acuan (Rp)</th>
                        <th style={{ textAlign: 'right', minWidth: 110 }}>Beli Kasir</th>
                        <th style={{ textAlign: 'right', minWidth: 110 }}>Jual Kasir</th>
                        <th style={{ textAlign: 'right', minWidth: 110 }}>Spread Margin</th>
                        <th style={{ width: 100, textAlign: 'center' }}>Sumber</th>
                        <th style={{ width: 120 }}>Operator</th>
                        <th style={{ minWidth: 140 }}>Catatan Log</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyList.map(h => {
                        const midRp = h.rate_rp || (h.rate_to_base > 0 && h.rate_to_base < 1 ? Math.round(1 / h.rate_to_base) : h.rate_to_base);
                        const buyRp = h.buy_rp || (h.buy_rate && h.buy_rate > 0 && h.buy_rate < 1 ? Math.round(1 / h.buy_rate) : undefined);
                        const sellRp = h.sell_rp || (h.sell_rate && h.sell_rate > 0 && h.sell_rate < 1 ? Math.round(1 / h.sell_rate) : undefined);
                        const spreadRp = h.spread_rp !== undefined && h.spread_rp !== null ? h.spread_rp : (buyRp && sellRp ? sellRp - buyRp : undefined);
                        const spreadPct = h.spread_pct !== undefined && h.spread_pct !== null ? h.spread_pct : (spreadRp && midRp > 0 ? ((spreadRp / midRp) * 100).toFixed(2) : undefined);

                        const isBI = h.source?.includes('Bank Indonesia') || h.source === 'BI';
                        const isBCA = h.source?.includes('BCA');
                        const isMandiri = h.source?.includes('Mandiri');
                        const isAPI = h.source?.includes('API') || h.source?.includes('ExchangeRate') || h.source?.includes('Frankfurter');

                        return (
                          <tr key={h.id}>
                            <td style={{ fontWeight: 600, fontSize: 11, whiteSpace: 'nowrap' }}>{h.effective_date}</td>
                            <td>
                              <span
                                style={{
                                  fontFamily: 'monospace',
                                  fontWeight: 700,
                                  color: 'var(--brand)'
                                }}
                              >
                                {h.currency_code}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                                Rp {Math.round(midRp).toLocaleString('id-ID')}
                              </div>
                              <div style={{ fontSize: 9, color: 'var(--text-faint)', fontFamily: 'monospace' }}>
                                1 IDR = {h.rate_to_base}
                              </div>
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              {buyRp ? (
                                <span style={{ color: '#059669', fontWeight: 600 }}>
                                  Rp {Math.round(buyRp).toLocaleString('id-ID')}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--text-faint)' }}>-</span>
                              )}
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              {sellRp ? (
                                <span style={{ color: '#2563eb', fontWeight: 600 }}>
                                  Rp {Math.round(sellRp).toLocaleString('id-ID')}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--text-faint)' }}>-</span>
                              )}
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              {spreadRp !== undefined ? (
                                <div>
                                  <span
                                    className="chip chip-success"
                                    style={{ fontSize: 10, padding: '1px 6px', fontWeight: 700 }}
                                  >
                                    +{spreadPct}%
                                  </span>
                                  <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                                    Rp {Math.round(spreadRp).toLocaleString('id-ID')}
                                  </div>
                                </div>
                              ) : (
                                <span style={{ color: 'var(--text-faint)' }}>-</span>
                              )}
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <span
                                className="chip"
                                style={{
                                  fontSize: 10,
                                  fontWeight: 600,
                                  whiteSpace: 'nowrap',
                                  background: isBI
                                    ? 'rgba(37, 99, 235, 0.12)'
                                    : isBCA
                                    ? 'rgba(16, 185, 129, 0.12)'
                                    : isMandiri
                                    ? 'rgba(245, 158, 11, 0.12)'
                                    : isAPI
                                    ? 'rgba(139, 92, 246, 0.12)'
                                    : 'rgba(100, 116, 139, 0.12)',
                                  color: isBI
                                    ? '#2563eb'
                                    : isBCA
                                    ? '#059669'
                                    : isMandiri
                                    ? '#d97706'
                                    : isAPI
                                    ? '#8b5cf6'
                                    : 'var(--text-sub)'
                                }}
                              >
                                {h.source}
                              </span>
                            </td>
                            <td style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                              {h.created_by || 'System'}
                            </td>
                            <td style={{ fontSize: 11, color: 'var(--text-sub)', maxWidth: 220 }}>
                              {h.notes || '-'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setIsHistoryDrawerOpen(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 7. DRAWER: Simulator Konversi 2-Arah (Calculator)         */}
      {/* ══════════════════════════════════════════════════════════ */}
      {isConverterOpen && (
        <div className="erp-overlay" onClick={() => setIsConverterOpen(false)}>
          <div
            className="erp-drawer erp-drawer-half"
            style={{ maxWidth: 580, width: '100%' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calculator size={18} color="var(--brand)" />
                <span>Kalkulator & Simulator Konversi Kurs Folio</span>
              </div>
              <button
                className="erp-drawer-close"
                onClick={() => setIsConverterOpen(false)}
                title="Tutup Kalkulator"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                style={{
                  padding: '12px 16px',
                  background: 'var(--surface-hover)',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  fontSize: 12
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: 2 }}>
                  Algoritma Konversi Multi-Currency
                </div>
                <div style={{ color: 'var(--text-sub)' }}>
                  Perhitungan menggunakan presisi <code>Numeric(18, 10)</code> dengan metode pembulatan finansial <strong>Banker's Rounding (ROUND_HALF_UP)</strong> sesuai presisi desimal mata uang tujuan.
                </div>
              </div>

              {/* Input Amount */}
              <div className="erp-field">
                <label className="erp-label">Nominal Pembayaran / Tagihan *</label>
                <input
                  className="erp-input"
                  type="number"
                  step="any"
                  style={{ fontSize: 16, fontWeight: 700, height: 42 }}
                  value={convertAmount}
                  onChange={e => setConvertAmount(e.target.value)}
                  placeholder="Misal: 1000000"
                />
              </div>

              {/* Currencies Selection with Swap Button */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="erp-field" style={{ flex: 1 }}>
                  <label className="erp-label">Dari Mata Uang (From)</label>
                  <select
                    className="erp-select"
                    value={convertFrom}
                    onChange={e => setConvertFrom(e.target.value)}
                  >
                    {rates.map(r => (
                      <option key={r.id} value={r.currency_code}>
                        {r.currency_code} - {r.currency_name} ({r.symbol}) {r.is_base ? '★ Base' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  className="erp-btn-icon"
                  style={{ marginTop: 18, width: 38, height: 38 }}
                  onClick={handleSwapConvertCurrencies}
                  title="Tukar Posisi Mata Uang"
                >
                  <ArrowRightLeft size={16} />
                </button>

                <div className="erp-field" style={{ flex: 1 }}>
                  <label className="erp-label">Ke Mata Uang (To)</label>
                  <select
                    className="erp-select"
                    value={convertTo}
                    onChange={e => setConvertTo(e.target.value)}
                  >
                    {rates.map(r => (
                      <option key={r.id} value={r.currency_code}>
                        {r.currency_code} - {r.currency_name} ({r.symbol}) {r.is_base ? '★ Base' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Transaction Date for Historical lookup */}
              <div className="erp-field">
                <label className="erp-label">Tanggal Transaksi / Efektif</label>
                <input
                  className="erp-input"
                  type="date"
                  value={convertDate}
                  onChange={e => setConvertDate(e.target.value)}
                />
                <span style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                  Gunakan tanggal hari ini untuk kurs terkini, atau tanggal lampau untuk simulasi folio historis.
                </span>
              </div>

              {/* Calculate Button */}
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                style={{ height: 38, fontWeight: 700 }}
                onClick={handleSimulateConversion}
                disabled={converting}
              >
                {converting ? 'Menghitung...' : 'Hitung Konversi Sekarang'}
              </button>

              {/* Result Display Box */}
              {convertResult && (
                <div
                  style={{
                    padding: '16px 20px',
                    background: 'var(--surface-hover)',
                    borderRadius: 8,
                    border: '2px solid var(--brand)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                      Hasil Konversi Tagihan Tamu
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        color: 'var(--brand)',
                        background: 'rgba(59, 130, 246, 0.1)',
                        padding: '2px 7px',
                        borderRadius: 4
                      }}
                    >
                      Tanggal: {convertResult.effective_date}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ fontSize: 13, color: 'var(--text-sub)' }}>
                      Nominal Asli: <strong>{convertResult.from_formatted}</strong>
                    </div>
                    <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-main)' }}>
                      {convertResult.to_formatted}
                    </div>
                  </div>

                  <div
                    style={{
                      paddingTop: 10,
                      borderTop: '1px solid var(--border)',
                      fontSize: 12,
                      color: 'var(--text-sub)'
                    }}
                  >
                    <div>Rumus: <code style={{ color: 'var(--text-main)', fontWeight: 600 }}>{convertResult.formula}</code></div>
                    <div style={{ marginTop: 2 }}>
                      Kurs yang Digunakan: <strong>{convertResult.rate_used}</strong> &middot; Base Acuan: <strong>{convertResult.base_currency}</strong>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setIsConverterOpen(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

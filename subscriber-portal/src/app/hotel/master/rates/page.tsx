'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  DollarSign, Plus, Search, Edit2, Trash2, X, Save, RefreshCw,
  Clock, Calendar, Globe, AlertCircle, CheckCircle, ArrowUpDown,
  Sliders, Info, ChevronRight, ShieldCheck, Sun, Moon,
  MoreVertical, ChevronDown, PieChart, Utensils, Coffee,
  HelpCircle, Check, AlertTriangle, Layers, Percent, Hash, Minus
} from 'lucide-react';
import { api } from '@/lib/api';

interface RateTypeItem {
  id: string;
  alias: string;
  code: string;
  name: string;
  description: string;
  sort_key: number;
  is_inactive: boolean;
  is_active: boolean;
  is_web_rate_type: boolean;
  is_hourly: boolean;
  duration: number;
  plan_type: 'hours' | 'days' | 'week_days' | 'week_end';
  is_weekdays: boolean;
  is_weekend: boolean;
  meal_plan?: string;
  cancellation_policy?: string;
}

interface RevenueBreakdownRow {
  id?: string;
  breakdown_head: string;
  is_per_night: boolean;
  is_per_stay: boolean;
  on_arrival: boolean;
  on_departure: boolean;
  on_room: boolean;
  cost_adult: number;
  cost_child: number;
  day_use_cost_adult: number;
  day_use_cost_child: number;
  cost_per_room: number;
  is_amount: boolean;
  is_percentage: boolean;
  sort_order: number;
}

interface MealPlanSettingRow {
  id?: string;
  meal_plan_code: string;
  meal_plan_name: string;
  includes_breakfast: boolean;
  includes_lunch: boolean;
  includes_dinner: boolean;
  includes_snacks: boolean;
  notes: string;
}

interface FormState {
  id?: string;
  alias: string;
  name: string;
  description: string;
  sort_key: number;
  is_inactive: boolean;
  is_web_rate_type: boolean;
  plan_type: 'hours' | 'days' | 'week_days' | 'week_end';
  duration: number;
  meal_plan: string;
}

const defaultForm: FormState = {
  alias: '',
  name: '',
  description: '',
  sort_key: 0,
  is_inactive: false,
  is_web_rate_type: false,
  plan_type: 'days',
  duration: 1,
  meal_plan: 'RO',
};

// Indonesian Rupiah / Currency Formatting Helpers
const formatCurrencyDisplay = (val: number | undefined, isPercentage: boolean): string => {
  if (val === undefined || val === null || val === 0) return '';
  if (isPercentage) return String(val);
  return new Intl.NumberFormat('id-ID').format(val);
};

const parseCurrencyInput = (str: string, isPercentage: boolean): number => {
  if (isPercentage) {
    return parseFloat(str.replace(',', '.')) || 0;
  }
  const clean = str.replace(/[^0-9]/g, '');
  return clean ? parseInt(clean, 10) : 0;
};

// Standard PMS Stepper Input (Plus/Minus)
function StepperInput({
  value,
  onChange,
  min = 0,
  max = 9999,
  step = 1,
  unit = ''
}: {
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}) {
  const v = Number(value) || 0;

  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius, 6px)',
      background: 'var(--surface-card, #ffffff)',
      overflow: 'hidden',
      height: 32,
      width: '100%',
      maxWidth: 160
    }}>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          onChange(Math.max(min, v - step));
        }}
        disabled={v <= min}
        style={{
          width: 30,
          height: '100%',
          border: 'none',
          borderRight: '1px solid var(--border)',
          background: v <= min ? 'var(--surface-ground, #f8fafc)' : 'var(--surface-hover, #f1f5f9)',
          color: v <= min ? 'var(--text-muted, #94a3b8)' : 'var(--text-primary, #0f172a)',
          cursor: v <= min ? 'not-allowed' : 'pointer',
          fontSize: 16,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          userSelect: 'none',
          transition: 'all 0.15s ease'
        }}
        title="Kurangi"
      >
        <Minus size={12} strokeWidth={2.5} />
      </button>
      <input
        type="number"
        value={isNaN(v) ? '' : v}
        min={min}
        max={max}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === '') {
            onChange(min);
            return;
          }
          const parsed = parseInt(raw, 10);
          if (!isNaN(parsed)) {
            onChange(Math.min(max, Math.max(min, parsed)));
          }
        }}
        style={{
          flex: 1,
          border: 'none',
          outline: 'none',
          background: 'transparent',
          textAlign: 'center',
          fontWeight: 700,
          fontSize: 13,
          color: 'var(--text-primary, #0f172a)',
          padding: '0 4px',
          minWidth: 0
        }}
      />
      {unit && (
        <span style={{
          fontSize: 11,
          fontWeight: 600,
          color: 'var(--text-muted, #64748b)',
          paddingRight: 6,
          userSelect: 'none'
        }}>
          {unit}
        </span>
      )}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          onChange(Math.min(max, v + step));
        }}
        disabled={v >= max}
        style={{
          width: 30,
          height: '100%',
          border: 'none',
          borderLeft: '1px solid var(--border)',
          background: v >= max ? 'var(--surface-ground, #f8fafc)' : 'var(--surface-hover, #f1f5f9)',
          color: v >= max ? 'var(--text-muted, #94a3b8)' : 'var(--text-primary, #0f172a)',
          cursor: v >= max ? 'not-allowed' : 'pointer',
          fontSize: 16,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          userSelect: 'none',
          transition: 'all 0.15s ease'
        }}
        title="Tambah"
      >
        <Plus size={12} strokeWidth={2.5} />
      </button>
    </div>
  );
}

export default function MasterRatesPage() {
  const [rates, setRates] = useState<RateTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);

  // Rate form modal state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(defaultForm);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Dropdown options state
  const [openOptionsId, setOpenOptionsId] = useState<string | null>(null);

  // Slider 95% for Revenue Breakdown
  const [breakdownRate, setBreakdownRate] = useState<RateTypeItem | null>(null);
  const [breakdownRows, setBreakdownRows] = useState<RevenueBreakdownRow[]>([]);
  const [loadingBreakdown, setLoadingBreakdown] = useState(false);
  const [savingBreakdown, setSavingBreakdown] = useState(false);
  const [showGuide, setShowGuide] = useState(true);

  // Slider 95% for Meal Plan Settings
  const [mealPlanRate, setMealPlanRate] = useState<RateTypeItem | null>(null);
  const [mealPlanRows, setMealPlanRows] = useState<MealPlanSettingRow[]>([]);
  const [loadingMealPlan, setLoadingMealPlan] = useState(false);
  const [savingMealPlan, setSavingMealPlan] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = () => setOpenOptionsId(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  const fetchRates = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<RateTypeItem[]>('/hotel/rate-types?include_inactive=true');
      if (Array.isArray(data)) {
        setRates(data);
      } else {
        setRates([]);
      }
    } catch (e: any) {
      console.error('Failed to fetch rate types:', e);
      notify('Gagal memuat daftar tipe tarif: ' + (e.message || 'Error'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  // Filtered rates
  const filteredRates = useMemo(() => {
    return rates.filter((r) => {
      if (!showInactive && r.is_inactive) {
        return false;
      }
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        (r.alias && r.alias.toLowerCase().includes(q)) ||
        (r.name && r.name.toLowerCase().includes(q)) ||
        (r.description && r.description.toLowerCase().includes(q))
      );
    });
  }, [rates, search, showInactive]);

  // Open create form modal
  const handleOpenCreate = () => {
    setEditingId(null);
    const maxSort = rates.length > 0 ? Math.max(...rates.map(r => r.sort_key || 0)) + 1 : 1;
    setForm({
      ...defaultForm,
      sort_key: maxSort
    });
    setIsDrawerOpen(true);
  };

  // Open edit form modal
  const handleOpenEdit = (item: RateTypeItem) => {
    setEditingId(item.id);
    setForm({
      id: item.id,
      alias: item.alias || item.code || '',
      name: item.name || '',
      description: item.description || '',
      sort_key: item.sort_key ?? 0,
      is_inactive: !!item.is_inactive,
      is_web_rate_type: !!item.is_web_rate_type,
      plan_type: item.plan_type || (item.is_hourly ? 'hours' : item.is_weekdays ? 'week_days' : item.is_weekend ? 'week_end' : 'days'),
      duration: item.duration || 1,
      meal_plan: item.meal_plan || 'RO',
    });
    setIsDrawerOpen(true);
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.alias.trim()) {
      notify('Alias / Kode paket tarif wajib diisi', false);
      return;
    }
    if (!form.name.trim()) {
      notify('Nama paket tarif wajib diisi', false);
      return;
    }

    if (form.plan_type === 'week_days') {
      const existing = rates.find(r => r.id !== editingId && (r.plan_type === 'week_days' || r.is_weekdays));
      if (existing) {
        const confirmChange = window.confirm(
          `Hanya 1 tipe tarif yang dapat diset sebagai 'Week Days'. Saat ini dipegang oleh '${existing.name} (${existing.alias})'. Pindahkan ke tipe tarif ini?`
        );
        if (!confirmChange) return;
      }
    }
    if (form.plan_type === 'week_end') {
      const existing = rates.find(r => r.id !== editingId && (r.plan_type === 'week_end' || r.is_weekend));
      if (existing) {
        const confirmChange = window.confirm(
          `Hanya 1 tipe tarif yang dapat diset sebagai 'Week End'. Saat ini dipegang oleh '${existing.name} (${existing.alias})'. Pindahkan ke tipe tarif ini?`
        );
        if (!confirmChange) return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        alias: form.alias.trim().toUpperCase(),
        code: form.alias.trim().toUpperCase(),
        name: form.name.trim(),
        description: form.description.trim(),
        sort_key: Number(form.sort_key) || 0,
        is_inactive: !!form.is_inactive,
        is_active: !form.is_inactive,
        is_web_rate_type: !!form.is_web_rate_type,
        plan_type: form.plan_type,
        is_hourly: form.plan_type === 'hours',
        duration: form.plan_type === 'hours' || form.plan_type === 'days' ? Number(form.duration) || 1 : 1,
        is_weekdays: form.plan_type === 'week_days',
        is_weekend: form.plan_type === 'week_end',
        meal_plan: form.meal_plan
      };

      if (editingId) {
        await api.put(`/hotel/rate-types/${editingId}`, payload);
        notify('Paket tarif berhasil diperbarui');
      } else {
        await api.post('/hotel/rate-types', payload);
        notify('Paket tarif baru berhasil ditambahkan');
      }
      setIsDrawerOpen(false);
      fetchRates();
    } catch (err: any) {
      console.error(err);
      notify('Gagal menyimpan: ' + (err.message || 'Error'), false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Yakin ingin menghapus paket tarif "${name}"?`)) return;
    setDeletingId(id);
    try {
      await api.delete(`/hotel/rate-types/${id}`);
      notify('Paket tarif berhasil dihapus');
      fetchRates();
    } catch (err: any) {
      console.error(err);
      notify('Gagal menghapus: ' + (err.message || 'Error'), false);
    } finally {
      setDeletingId(null);
    }
  };

  // ══════════════════════════════════════════════════════════════
  // REVENUE BREAKDOWN HANDLERS (SLIDER 95%)
  // ══════════════════════════════════════════════════════════════
  const handleOpenBreakdown = async (rate: RateTypeItem) => {
    setBreakdownRate(rate);
    setLoadingBreakdown(true);
    try {
      const res = await api.get<RevenueBreakdownRow[]>(`/hotel/rate-types/${rate.id}/revenue-breakdown`);
      if (Array.isArray(res)) {
        setBreakdownRows(res);
      } else {
        setBreakdownRows([]);
      }
    } catch (e: any) {
      console.error('Failed to load revenue breakdown:', e);
      notify('Gagal memuat breakdown: ' + (e.message || 'Error'), false);
    } finally {
      setLoadingBreakdown(false);
    }
  };

  const handleAddBreakdownRow = (headName: string = '') => {
    const newRow: RevenueBreakdownRow = {
      breakdown_head: headName || 'New Revenue Head',
      is_per_night: true,
      is_per_stay: false,
      on_arrival: false,
      on_departure: false,
      on_room: false,
      cost_adult: 0,
      cost_child: 0,
      day_use_cost_adult: 0,
      day_use_cost_child: 0,
      cost_per_room: 0,
      is_amount: false,
      is_percentage: true,
      sort_order: breakdownRows.length + 1
    };
    setBreakdownRows([...breakdownRows, newRow]);
  };

  const handleUpdateBreakdownRow = (index: number, updates: Partial<RevenueBreakdownRow>) => {
    setBreakdownRows(prev => {
      const next = [...prev];
      const current = { ...next[index], ...updates };

      // Mutually exclusive: Per Night vs Per Stay
      if (updates.is_per_night !== undefined && updates.is_per_night) {
        current.is_per_stay = false;
        current.on_arrival = false;
        current.on_departure = false;
      } else if (updates.is_per_stay !== undefined && updates.is_per_stay) {
        current.is_per_night = false;
      }

      // On Arrival & On Departure only if Per Stay
      if (!current.is_per_stay) {
        current.on_arrival = false;
        current.on_departure = false;
      }

      // Mutually exclusive: Amount vs Percentage
      if (updates.is_amount !== undefined && updates.is_amount) {
        current.is_percentage = false;
      } else if (updates.is_percentage !== undefined && updates.is_percentage) {
        current.is_amount = false;
      }

      next[index] = current;
      return next;
    });
  };

  const handleRemoveBreakdownRow = (index: number) => {
    setBreakdownRows(prev => prev.filter((_, i) => i !== index));
  };

  // Percentage sum
  const percentageTotal = useMemo(() => {
    return breakdownRows
      .filter(r => r.is_percentage)
      .reduce((sum, r) => {
        const val = Number(r.on_room ? r.cost_per_room : r.cost_adult) || 0;
        return sum + val;
      }, 0);
  }, [breakdownRows]);

  const handleSaveBreakdown = async () => {
    if (!breakdownRate) return;
    setSavingBreakdown(true);
    try {
      await api.put(`/hotel/rate-types/${breakdownRate.id}/revenue-breakdown`, {
        items: breakdownRows
      });
      notify('Revenue breakdown berhasil disimpan!');
      setBreakdownRate(null);
    } catch (e: any) {
      console.error(e);
      notify('Gagal menyimpan breakdown: ' + (e.message || 'Error'), false);
    } finally {
      setSavingBreakdown(false);
    }
  };

  // ══════════════════════════════════════════════════════════════
  // MEAL PLAN SETTINGS HANDLERS (SLIDER 95%)
  // ══════════════════════════════════════════════════════════════
  const handleOpenMealPlan = async (rate: RateTypeItem) => {
    setMealPlanRate(rate);
    setLoadingMealPlan(true);
    try {
      const res = await api.get<MealPlanSettingRow[]>(`/hotel/rate-types/${rate.id}/meal-plans`);
      if (Array.isArray(res)) {
        setMealPlanRows(res);
      } else {
        setMealPlanRows([]);
      }
    } catch (e: any) {
      console.error('Failed to load meal plans:', e);
      notify('Gagal memuat meal plans: ' + (e.message || 'Error'), false);
    } finally {
      setLoadingMealPlan(false);
    }
  };

  const handleUpdateMealPlanRow = (index: number, updates: Partial<MealPlanSettingRow>) => {
    setMealPlanRows(prev => {
      const next = [...prev];
      next[index] = { ...next[index], ...updates };
      return next;
    });
  };

  const handleSaveMealPlan = async () => {
    if (!mealPlanRate) return;
    setSavingMealPlan(true);
    try {
      await api.put(`/hotel/rate-types/${mealPlanRate.id}/meal-plans`, {
        meal_plans: mealPlanRows
      });
      notify('Pengaturan Meal Plan berhasil disimpan!');
      setMealPlanRate(null);
    } catch (e: any) {
      console.error(e);
      notify('Gagal menyimpan meal plan: ' + (e.message || 'Error'), false);
    } finally {
      setSavingMealPlan(false);
    }
  };

  return (
    <div className="erp-page">
      {/* ══════════════════════════════════════════════════════════ */}
      {/* TOPBAR HEADER (Standard ANVIEO Hospitality Architecture)  */}
      {/* ══════════════════════════════════════════════════════════ */}
      <header className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 8,
            background: 'rgba(37, 99, 235, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--brand, #2563eb)',
            flexShrink: 0
          }}>
            <DollarSign size={20} />
          </div>
          <div>
            <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>Rate Types (Master Tipe Tarif)</span>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', fontFamily: 'monospace' }}>
                Tariff Plans &amp; Rates
              </span>
            </div>
            <div className="erp-topbar-sub">
              Master Data &middot; Tarif &amp; Pajak &middot; Skema Harga Kamar, Durasi Sewa, Revenue Breakdown &amp; Meal Plan &middot; {filteredRates.length} paket
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn"
            onClick={fetchRates}
            disabled={loading}
            title="Muat Ulang Data Tarif (Refresh)"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 14px' }}
          >
            <RefreshCw size={14} className={loading ? 'erp-spin' : ''} />
            <span>Muat Ulang</span>
          </button>
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={handleOpenCreate}
            title="Tambah Tipe Tarif Baru"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 16px', fontWeight: 600 }}
          >
            <Plus size={14} />
            <span>Tambah Rate Type</span>
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: 20,
          right: 20,
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 18px',
          borderRadius: 8,
          background: toast.ok ? '#10b981' : '#ef4444',
          color: '#fff',
          fontWeight: 600,
          fontSize: 13,
          boxShadow: '0 4px 14px rgba(0,0,0,0.18)'
        }}>
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* MAIN CONTENT AREA                                         */}
      {/* ══════════════════════════════════════════════════════════ */}
      <div className="erp-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* Search & Inactive Filter Card */}
        <div className="erp-card" style={{ padding: '12px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260, maxWidth: 440 }}>
              <div style={{ position: 'relative', width: '100%' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Cari berdasarkan alias, nama paket, atau keterangan..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ paddingLeft: 32, fontSize: 13, height: 34 }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <label style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12.5,
                fontWeight: 600,
                color: 'var(--text-main)',
                cursor: 'pointer',
                userSelect: 'none',
                padding: '6px 12px',
                borderRadius: 6,
                background: showInactive ? 'rgba(239, 68, 68, 0.08)' : 'var(--surface-hover)',
                border: showInactive ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid var(--border)',
                transition: 'all 0.15s ease'
              }}>
                <input
                  type="checkbox"
                  checked={showInactive}
                  onChange={(e) => setShowInactive(e.target.checked)}
                  style={{ width: 15, height: 15, accentColor: '#ef4444', cursor: 'pointer' }}
                />
                <span>Tampilkan Paket Nonaktif ({rates.filter(r => r.is_inactive).length})</span>
              </label>
            </div>
          </div>
        </div>

        {/* Master Rates Table Card */}
        <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 400, padding: 0, overflow: 'visible' }}>
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 18px', borderBottom: '1px solid var(--border)' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={14} color="var(--brand)" />
              <span>Daftar Skema Tipe Tarif ({filteredRates.length})</span>
            </div>
          </div>

          <div style={{ overflowX: 'visible', flex: 1 }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 65, textAlign: 'center' }}>Urutan</th>
                  <th style={{ minWidth: 240 }}>Paket Tarif (Alias &amp; Nama)</th>
                  <th style={{ width: 220 }}>Durasi &amp; Kanal Booking</th>
                  <th>Deskripsi</th>
                  <th style={{ width: 100 }}>Status</th>
                  <th style={{ width: 160, textAlign: 'center' }}>Aksi &amp; Opsi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
                      <RefreshCw size={24} className="erp-spin" style={{ margin: '0 auto 8px auto', display: 'block' }} />
                      Memuat skema tipe tarif...
                    </td>
                  </tr>
                ) : filteredRates.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--text-muted)' }}>
                      <DollarSign size={36} style={{ margin: '0 auto 12px auto', opacity: 0.3 }} />
                      <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>Tidak ada rate type yang sesuai</p>
                      <p style={{ fontSize: 13 }}>Klik "Tambah Rate Type" untuk mendefinisikan skema tarif baru.</p>
                    </td>
                  </tr>
                ) : (
                  filteredRates.map((r) => {
                    const isHourly = r.is_hourly || r.plan_type === 'hours';
                    const isWeekdays = r.is_weekdays || r.plan_type === 'week_days';
                    const isWeekend = r.is_weekend || r.plan_type === 'week_end';
                    const isOptionsOpen = openOptionsId === r.id;

                    return (
                      <tr key={r.id} style={{ opacity: r.is_inactive ? 0.6 : 1 }}>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: 26,
                            height: 26,
                            borderRadius: 4,
                            background: 'var(--surface-hover, #f1f5f9)',
                            fontWeight: 700,
                            fontSize: 12
                          }}>
                            {r.sort_key ?? 0}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                            <span style={{
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              fontSize: 11.5,
                              padding: '2px 7px',
                              background: 'rgba(59, 130, 246, 0.08)',
                              color: '#2563eb',
                              borderRadius: 4,
                              border: '1px solid rgba(59, 130, 246, 0.2)',
                              lineHeight: 1.2,
                              whiteSpace: 'nowrap'
                            }}>
                              {r.alias || r.code}
                            </span>
                            <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13.5 }}>
                              {r.name}
                            </span>
                          </div>
                          {r.meal_plan && (
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 2 }}>
                              Meal Plan: <span style={{ fontWeight: 500 }}>{r.meal_plan}</span>
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                            {isHourly ? (
                              <span className="chip" style={{ background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', fontWeight: 600, fontSize: 11.5 }}>
                                <Clock size={12} style={{ marginRight: 4 }} />
                                {r.duration || 1} Jam
                              </span>
                            ) : isWeekdays ? (
                              <span className="chip" style={{ background: '#e0e7ff', color: '#4338ca', border: '1px solid #c7d2fe', fontWeight: 600, fontSize: 11.5 }}>
                                <Sun size={12} style={{ marginRight: 4 }} />
                                Week Days
                              </span>
                            ) : isWeekend ? (
                              <span className="chip" style={{ background: '#fae8ff', color: '#86198f', border: '1px solid #f5d0fe', fontWeight: 600, fontSize: 11.5 }}>
                                <Moon size={12} style={{ marginRight: 4 }} />
                                Week End
                              </span>
                            ) : (
                              <span className="chip" style={{ background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0', fontWeight: 600, fontSize: 11.5 }}>
                                <Calendar size={12} style={{ marginRight: 4 }} />
                                {r.duration || 1} Hari
                              </span>
                            )}

                            {r.is_web_rate_type ? (
                              <span className="chip chip-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, padding: '2px 6px' }}>
                                <Globe size={11} /> Web OTA
                              </span>
                            ) : (
                              <span className="chip" style={{ background: 'var(--surface-hover, #f1f5f9)', color: 'var(--text-muted)', fontSize: 11, padding: '2px 6px' }}>
                                Offline Only
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ fontSize: 12.5, color: 'var(--text-muted)', maxWidth: 220 }}>
                          <span style={{
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden'
                          }}>
                            {r.description || '-'}
                          </span>
                        </td>
                        <td>
                          {r.is_inactive ? (
                            <span className="chip chip-danger">Nonaktif</span>
                          ) : (
                            <span className="chip chip-success">Aktif</span>
                          )}
                        </td>

                        {/* Actions + Options Dropdown */}
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            {/* Options Dropdown Trigger */}
                            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                className="erp-btn"
                                onClick={() => setOpenOptionsId(isOptionsOpen ? null : r.id)}
                                style={{
                                  padding: '3px 9px',
                                  fontSize: 12,
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  background: isOptionsOpen ? 'var(--surface-hover)' : 'var(--surface-card)',
                                  borderColor: isOptionsOpen ? '#3b82f6' : 'var(--border)'
                                }}
                              >
                                Options <ChevronDown size={12} />
                              </button>

                              {/* Dropdown Menu Popover */}
                              {isOptionsOpen && (
                                <div style={{
                                  position: 'absolute',
                                  top: '100%',
                                  right: 0,
                                  marginTop: 4,
                                  width: 230,
                                  background: 'var(--surface, #ffffff)',
                                  border: '1px solid var(--border)',
                                  borderRadius: 8,
                                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.25), 0 8px 10px -6px rgba(0,0,0,0.1)',
                                  zIndex: 1050,
                                  padding: '6px 0',
                                  textAlign: 'left'
                                }}>
                                  <div style={{ padding: '6px 12px', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                    Settings &amp; Matrix
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenOptionsId(null);
                                      handleOpenBreakdown(r);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 14px',
                                      background: 'none',
                                      border: 'none',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 10,
                                      fontSize: 13,
                                      fontWeight: 500,
                                      color: 'var(--text-primary)',
                                      cursor: 'pointer',
                                      textAlign: 'left'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--surface-hover, #f1f5f9)'}
                                    onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                                  >
                                    <PieChart size={15} style={{ color: '#3b82f6' }} />
                                    <span>Revenue Break Down</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenOptionsId(null);
                                      handleOpenMealPlan(r);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 14px',
                                      background: 'none',
                                      border: 'none',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 10,
                                      fontSize: 13,
                                      fontWeight: 500,
                                      color: 'var(--text-primary)',
                                      cursor: 'pointer',
                                      textAlign: 'left'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--surface-hover, #f1f5f9)'}
                                    onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                                  >
                                    <Utensils size={15} style={{ color: '#10b981' }} />
                                    <span>Meal Plan Settings</span>
                                  </button>

                                  <div style={{ height: 1, background: 'var(--border)', margin: '6px 0' }} />

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenOptionsId(null);
                                      handleOpenEdit(r);
                                    }}
                                    style={{
                                      width: '100%',
                                      padding: '8px 14px',
                                      background: 'none',
                                      border: 'none',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 10,
                                      fontSize: 13,
                                      fontWeight: 500,
                                      color: 'var(--text-primary)',
                                      cursor: 'pointer',
                                      textAlign: 'left'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--surface-hover, #f1f5f9)'}
                                    onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                                  >
                                    <Edit2 size={14} style={{ color: '#64748b' }} />
                                    <span>Edit Info Paket</span>
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Quick Edit */}
                            <button
                              type="button"
                              className="erp-btn-icon"
                              onClick={() => handleOpenEdit(r)}
                              title="Edit Rate Type"
                            >
                              <Edit2 size={13} />
                            </button>

                            {/* Quick Delete */}
                            <button
                              type="button"
                              className="erp-btn-icon"
                              style={{ color: '#ef4444' }}
                              onClick={() => handleDelete(r.id, r.name)}
                              disabled={deletingId === r.id}
                              title="Hapus Rate Type"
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
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* 95% SLIDER DRAWER: REVENUE BREAK DOWN SETTINGS                */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {breakdownRate && (
        <div className="erp-drawer-overlay" onClick={() => setBreakdownRate(null)}>
          <div className="erp-drawer" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <PieChart size={20} />
                </div>
                <div>
                  <h2 className="erp-drawer-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    Revenue Break Down Settings
                    <span style={{
                      fontSize: 12,
                      padding: '2px 8px',
                      borderRadius: 4,
                      background: 'rgba(59, 130, 246, 0.1)',
                      color: '#2563eb',
                      fontWeight: 700
                    }}>
                      {breakdownRate.alias}
                    </span>
                  </h2>
                  <p className="erp-subtitle" style={{ margin: 0 }}>
                    Skema pembagian pendapatan untuk <strong>{breakdownRate.name}</strong> ({breakdownRate.is_hourly ? 'Hourly' : 'Daily Stay'}).
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {breakdownRows.some(r => r.is_percentage) && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 12px',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    background: Math.abs(percentageTotal - 100) < 0.1 ? '#dcfce7' : '#fef3c7',
                    color: Math.abs(percentageTotal - 100) < 0.1 ? '#15803d' : '#b45309',
                    border: Math.abs(percentageTotal - 100) < 0.1 ? '1px solid #86efac' : '1px solid #fde68a'
                  }}>
                    {Math.abs(percentageTotal - 100) < 0.1 ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                    <span>Total Persentase: {percentageTotal.toFixed(1)}% {Math.abs(percentageTotal - 100) < 0.1 ? '(100% Valid)' : '(Ideal 100%)'}</span>
                  </div>
                )}

                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setShowGuide(!showGuide)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 32 }}
                >
                  <HelpCircle size={13} /> {showGuide ? 'Tutup Panduan' : 'Panduan Aturan'}
                </button>

                <button
                  type="button"
                  className="erp-drawer-close"
                  onClick={() => setBreakdownRate(null)}
                  title="Tutup"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {showGuide && (
                <div style={{
                  padding: '12px 16px',
                  borderRadius: 8,
                  background: 'var(--surface-hover, #f8fafc)',
                  border: '1px solid var(--border)',
                  fontSize: 12,
                  lineHeight: 1.6
                }}>
                  <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Info size={14} style={{ color: '#3b82f6' }} />
                    Panduan Logika Pengaturan (Special Settings Matrix)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10, color: 'var(--text-muted)' }}>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>• Per Night:</strong> Alokasi pendapatan otomatis dibagi dan diposting per malam saat <em>night audit</em>.
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>• Per Stay:</strong> Alokasi dibebankan 1 kali untuk keseluruhan durasi masa inap.
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>• On Arrival &amp; Departure:</strong> Sub-opsi khusus <em>Per Stay</em>, dibukukan saat Check-In atau Check-Out.
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>• On Room:</strong> Nilai flat per kamar tanpa melihat jumlah orang (*pax*).
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>• Cost Adult / Child:</strong> Alokasi dikalikan dinamis dengan jumlah orang dewasa &amp; anak.
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text-primary)' }}>• Amt. vs Per.:</strong> Nominal rupiah tetap (Amt.) atau persentase dari total paket (Per. ideal total 100%).
                    </div>
                  </div>
                </div>
              )}

              {/* Quick action bar */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>Tambah Pos Cepat:</span>
                  {['Breakfast', 'Dinner', 'Lunch', 'Evening Snacks', 'Room Tariff', 'Tax', 'Airport Shuttle', 'Spa'].map((head) => (
                    <button
                      key={head}
                      type="button"
                      onClick={() => handleAddBreakdownRow(head)}
                      className="chip"
                      style={{ cursor: 'pointer', background: 'var(--surface-card)', border: '1px solid var(--border)', fontSize: 11.5 }}
                    >
                      + {head}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={() => handleAddBreakdownRow()}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32 }}
                >
                  <Plus size={14} /> Tambah Baris Kosong
                </button>
              </div>

              {/* Matrix Table */}
              <div className="erp-card" style={{ padding: 0, overflow: 'auto' }}>
                {loadingBreakdown ? (
                  <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
                    <RefreshCw size={28} className="erp-spin" style={{ margin: '0 auto 10px auto', display: 'block' }} />
                    Memuat matriks revenue breakdown...
                  </div>
                ) : (
                  <table className="erp-table" style={{ minWidth: 1260, width: '100%', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: 'var(--surface-hover, #f8fafc)' }}>
                        <th rowSpan={2} style={{ width: 36, textAlign: 'center' }}>#</th>
                        <th rowSpan={2} style={{ minWidth: 160 }}>Pos Pendapatan</th>
                        <th rowSpan={2} style={{ width: 160, textAlign: 'center' }}>Aturan Posting</th>
                        <th colSpan={2} style={{ textAlign: 'center', borderBottom: '1px solid var(--border)' }}>Menginap (Overnight)</th>
                        <th colSpan={2} style={{ textAlign: 'center', borderBottom: '1px solid var(--border)' }}>Day Use</th>
                        <th rowSpan={2} style={{ width: 175, minWidth: 165, textAlign: 'center' }}>Flat per Kamar</th>
                        <th rowSpan={2} style={{ width: 105, textAlign: 'center' }}>Tipe Nilai</th>
                        <th rowSpan={2} style={{ width: 44, textAlign: 'center' }}>Aksi</th>
                      </tr>
                      <tr style={{ background: 'var(--surface-hover, #f8fafc)' }}>
                        <th style={{ width: 140, minWidth: 135, textAlign: 'right' }}>Dewasa (Rp)</th>
                        <th style={{ width: 140, minWidth: 135, textAlign: 'right' }}>Anak (Rp)</th>
                        <th style={{ width: 140, minWidth: 135, textAlign: 'right' }}>Dewasa (Rp)</th>
                        <th style={{ width: 140, minWidth: 135, textAlign: 'right' }}>Anak (Rp)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {breakdownRows.length === 0 ? (
                        <tr>
                          <td colSpan={10} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                            Belum ada pos breakdown. Klik "+ Tambah Baris" di atas.
                          </td>
                        </tr>
                      ) : (
                        breakdownRows.map((row, idx) => {
                          const isStay = row.is_per_stay;

                          return (
                            <tr key={idx} style={{ background: idx % 2 === 1 ? 'rgba(0,0,0,0.015)' : 'transparent' }}>
                              <td style={{ textAlign: 'center', fontWeight: 600, color: 'var(--text-muted)' }}>
                                {idx + 1}
                              </td>

                              <td>
                                <input
                                  type="text"
                                  className="erp-input"
                                  value={row.breakdown_head}
                                  onChange={(e) => handleUpdateBreakdownRow(idx, { breakdown_head: e.target.value })}
                                  placeholder="Nama Pos (cth: Room Tariff)..."
                                  style={{ fontWeight: 600, fontSize: 12, height: 32 }}
                                />
                              </td>

                              <td style={{ textAlign: 'center', padding: '6px 8px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                  <div style={{
                                    display: 'inline-flex',
                                    borderRadius: 6,
                                    overflow: 'hidden',
                                    border: '1px solid var(--border)',
                                    background: 'var(--surface-card)'
                                  }}>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateBreakdownRow(idx, { is_per_night: true, is_per_stay: false })}
                                      style={{
                                        padding: '2px 8px',
                                        border: 'none',
                                        fontSize: 11,
                                        fontWeight: 600,
                                        background: row.is_per_night ? 'var(--brand)' : 'transparent',
                                        color: row.is_per_night ? '#fff' : 'var(--text-muted)',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      Per Night
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateBreakdownRow(idx, { is_per_stay: true, is_per_night: false })}
                                      style={{
                                        padding: '2px 8px',
                                        border: 'none',
                                        fontSize: 11,
                                        fontWeight: 600,
                                        background: row.is_per_stay ? 'var(--brand)' : 'transparent',
                                        color: row.is_per_stay ? '#fff' : 'var(--text-muted)',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      Per Stay
                                    </button>
                                  </div>
                                  {isStay ? (
                                    <div style={{ display: 'inline-flex', gap: 8, fontSize: 10.5, color: 'var(--text-sub)' }}>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 3, cursor: 'pointer' }}>
                                        <input
                                          type="checkbox"
                                          checked={row.on_arrival}
                                          onChange={(e) => handleUpdateBreakdownRow(idx, { on_arrival: e.target.checked })}
                                          style={{ width: 13, height: 13, accentColor: 'var(--brand)' }}
                                        />
                                        <span>Arrival</span>
                                      </label>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 3, cursor: 'pointer' }}>
                                        <input
                                          type="checkbox"
                                          checked={row.on_departure}
                                          onChange={(e) => handleUpdateBreakdownRow(idx, { on_departure: e.target.checked })}
                                          style={{ width: 13, height: 13, accentColor: 'var(--brand)' }}
                                        />
                                        <span>Departure</span>
                                      </label>
                                    </div>
                                  ) : (
                                    <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>Otomatis Night Audit</span>
                                  )}
                                </div>
                              </td>

                              {/* Menginap Dewasa */}
                              <td style={{ width: 140, minWidth: 135, padding: '6px 8px' }}>
                                <div style={{ position: 'relative', width: '100%' }}>
                                  <span style={{
                                    position: 'absolute',
                                    left: 8,
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: row.on_room ? 'var(--text-faint)' : 'var(--text-sub)',
                                    pointerEvents: 'none'
                                  }}>
                                    {row.is_percentage ? '%' : 'Rp'}
                                  </span>
                                  <input
                                    type="text"
                                    className="erp-input"
                                    disabled={row.on_room}
                                    value={row.cost_adult === 0 ? '' : formatCurrencyDisplay(row.cost_adult, row.is_percentage)}
                                    onChange={(e) => handleUpdateBreakdownRow(idx, { cost_adult: parseCurrencyInput(e.target.value, row.is_percentage) })}
                                    placeholder="0"
                                    style={{
                                      height: 32,
                                      paddingLeft: row.is_percentage ? 22 : 30,
                                      paddingRight: 8,
                                      fontSize: 12.5,
                                      textAlign: 'right',
                                      fontFamily: 'monospace',
                                      fontWeight: 600,
                                      opacity: row.on_room ? 0.35 : 1
                                    }}
                                  />
                                </div>
                              </td>

                              {/* Menginap Anak */}
                              <td style={{ width: 140, minWidth: 135, padding: '6px 8px' }}>
                                <div style={{ position: 'relative', width: '100%' }}>
                                  <span style={{
                                    position: 'absolute',
                                    left: 8,
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: row.on_room ? 'var(--text-faint)' : 'var(--text-sub)',
                                    pointerEvents: 'none'
                                  }}>
                                    {row.is_percentage ? '%' : 'Rp'}
                                  </span>
                                  <input
                                    type="text"
                                    className="erp-input"
                                    disabled={row.on_room}
                                    value={row.cost_child === 0 ? '' : formatCurrencyDisplay(row.cost_child, row.is_percentage)}
                                    onChange={(e) => handleUpdateBreakdownRow(idx, { cost_child: parseCurrencyInput(e.target.value, row.is_percentage) })}
                                    placeholder="0"
                                    style={{
                                      height: 32,
                                      paddingLeft: row.is_percentage ? 22 : 30,
                                      paddingRight: 8,
                                      fontSize: 12.5,
                                      textAlign: 'right',
                                      fontFamily: 'monospace',
                                      fontWeight: 600,
                                      opacity: row.on_room ? 0.35 : 1
                                    }}
                                  />
                                </div>
                              </td>

                              {/* Day Use Dewasa */}
                              <td style={{ width: 140, minWidth: 135, padding: '6px 8px' }}>
                                <div style={{ position: 'relative', width: '100%' }}>
                                  <span style={{
                                    position: 'absolute',
                                    left: 8,
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: row.on_room ? 'var(--text-faint)' : 'var(--text-sub)',
                                    pointerEvents: 'none'
                                  }}>
                                    {row.is_percentage ? '%' : 'Rp'}
                                  </span>
                                  <input
                                    type="text"
                                    className="erp-input"
                                    disabled={row.on_room}
                                    value={row.day_use_cost_adult === 0 ? '' : formatCurrencyDisplay(row.day_use_cost_adult, row.is_percentage)}
                                    onChange={(e) => handleUpdateBreakdownRow(idx, { day_use_cost_adult: parseCurrencyInput(e.target.value, row.is_percentage) })}
                                    placeholder="0"
                                    style={{
                                      height: 32,
                                      paddingLeft: row.is_percentage ? 22 : 30,
                                      paddingRight: 8,
                                      fontSize: 12.5,
                                      textAlign: 'right',
                                      fontFamily: 'monospace',
                                      fontWeight: 600,
                                      opacity: row.on_room ? 0.35 : 1
                                    }}
                                  />
                                </div>
                              </td>

                              {/* Day Use Anak */}
                              <td style={{ width: 140, minWidth: 135, padding: '6px 8px' }}>
                                <div style={{ position: 'relative', width: '100%' }}>
                                  <span style={{
                                    position: 'absolute',
                                    left: 8,
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: row.on_room ? 'var(--text-faint)' : 'var(--text-sub)',
                                    pointerEvents: 'none'
                                  }}>
                                    {row.is_percentage ? '%' : 'Rp'}
                                  </span>
                                  <input
                                    type="text"
                                    className="erp-input"
                                    disabled={row.on_room}
                                    value={row.day_use_cost_child === 0 ? '' : formatCurrencyDisplay(row.day_use_cost_child, row.is_percentage)}
                                    onChange={(e) => handleUpdateBreakdownRow(idx, { day_use_cost_child: parseCurrencyInput(e.target.value, row.is_percentage) })}
                                    placeholder="0"
                                    style={{
                                      height: 32,
                                      paddingLeft: row.is_percentage ? 22 : 30,
                                      paddingRight: 8,
                                      fontSize: 12.5,
                                      textAlign: 'right',
                                      fontFamily: 'monospace',
                                      fontWeight: 600,
                                      opacity: row.on_room ? 0.35 : 1
                                    }}
                                  />
                                </div>
                              </td>

                              {/* Flat per Kamar */}
                              <td style={{ textAlign: 'center', width: 175, minWidth: 165, padding: '6px 8px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
                                  <label style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5,
                                    cursor: 'pointer',
                                    fontSize: 11,
                                    fontWeight: 600,
                                    color: row.on_room ? 'var(--brand)' : 'var(--text-muted)'
                                  }}>
                                    <input
                                      type="checkbox"
                                      checked={row.on_room}
                                      onChange={(e) => handleUpdateBreakdownRow(idx, { on_room: e.target.checked })}
                                      style={{ width: 14, height: 14, accentColor: 'var(--brand)', cursor: 'pointer' }}
                                    />
                                    <span>{row.on_room ? 'Flat Kamar (Aktif)' : 'Bukan Flat'}</span>
                                  </label>
                                  <div style={{ position: 'relative', width: '100%' }}>
                                    <span style={{
                                      position: 'absolute',
                                      left: 8,
                                      top: '50%',
                                      transform: 'translateY(-50%)',
                                      fontSize: 11,
                                      fontWeight: 700,
                                      color: row.on_room ? 'var(--brand)' : 'var(--text-sub)',
                                      pointerEvents: 'none'
                                    }}>
                                      {row.is_percentage ? '%' : 'Rp'}
                                    </span>
                                    <input
                                      type="text"
                                      className="erp-input"
                                      value={row.cost_per_room === 0 ? '' : formatCurrencyDisplay(row.cost_per_room, row.is_percentage)}
                                      onChange={(e) => handleUpdateBreakdownRow(idx, { cost_per_room: parseCurrencyInput(e.target.value, row.is_percentage) })}
                                      placeholder="0"
                                      style={{
                                        height: 32,
                                        paddingLeft: row.is_percentage ? 22 : 30,
                                        paddingRight: 8,
                                        fontSize: 12.5,
                                        textAlign: 'right',
                                        fontFamily: 'monospace',
                                        fontWeight: row.on_room ? 700 : 400,
                                        borderColor: row.on_room ? 'var(--brand)' : undefined,
                                        background: row.on_room ? 'var(--brand-light)' : undefined
                                      }}
                                    />
                                  </div>
                                </div>
                              </td>

                              <td style={{ textAlign: 'center', width: 105 }}>
                                <div style={{
                                  display: 'inline-flex',
                                  borderRadius: 6,
                                  overflow: 'hidden',
                                  border: '1px solid var(--border)',
                                  background: 'var(--surface-card)'
                                }}>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateBreakdownRow(idx, { is_amount: true, is_percentage: false })}
                                    style={{
                                      padding: '3px 8px',
                                      border: 'none',
                                      fontSize: 11,
                                      fontWeight: 600,
                                      background: row.is_amount ? '#10b981' : 'transparent',
                                      color: row.is_amount ? '#fff' : 'var(--text-muted)',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Amt.
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateBreakdownRow(idx, { is_percentage: true, is_amount: false })}
                                    style={{
                                      padding: '3px 8px',
                                      border: 'none',
                                      fontSize: 11,
                                      fontWeight: 600,
                                      background: row.is_percentage ? '#8b5cf6' : 'transparent',
                                      color: row.is_percentage ? '#fff' : 'var(--text-muted)',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Per. %
                                  </button>
                                </div>
                              </td>

                              <td style={{ textAlign: 'center', width: 44 }}>
                                <button
                                  type="button"
                                  className="erp-btn-icon"
                                  style={{ color: '#ef4444' }}
                                  onClick={() => handleRemoveBreakdownRow(idx)}
                                  title="Hapus baris pos pendapatan"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="erp-drawer-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  <strong>{breakdownRows.length}</strong> Pos Pendapatan
                </span>
                {breakdownRows.some(r => r.is_amount) && (
                  <span style={{ fontSize: 12, color: 'var(--text-main)', background: 'var(--surface-hover)', padding: '5px 12px', borderRadius: 6, border: '1px solid var(--border)' }}>
                    Total Est. Menginap Dewasa: <strong style={{ color: 'var(--brand)', fontFamily: 'monospace' }}>Rp {new Intl.NumberFormat('id-ID').format(breakdownRows.filter(r => r.is_amount && !r.on_room).reduce((sum, r) => sum + (r.cost_adult || 0), 0))}</strong>
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setBreakdownRate(null)}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleSaveBreakdown}
                  disabled={savingBreakdown || loadingBreakdown}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 18px', fontWeight: 600 }}
                >
                  <Save size={14} />
                  {savingBreakdown ? 'Menyimpan...' : 'Simpan Revenue Breakdown'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* 95% SLIDER DRAWER: MEAL PLAN SETTINGS                         */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {mealPlanRate && (
        <div className="erp-drawer-overlay" onClick={() => setMealPlanRate(null)}>
          <div className="erp-drawer" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Utensils size={20} />
                </div>
                <div>
                  <h2 className="erp-drawer-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    Meal Plan Settings &amp; Inclusions
                    <span style={{
                      fontSize: 12,
                      padding: '2px 8px',
                      borderRadius: 4,
                      background: 'rgba(16, 185, 129, 0.1)',
                      color: '#059669',
                      fontWeight: 700
                    }}>
                      {mealPlanRate.alias}
                    </span>
                  </h2>
                  <p className="erp-subtitle" style={{ margin: 0 }}>
                    Sinkronisasi hak fasilitas makan tamu (F&amp;B Inclusions) untuk paket tarif <strong>{mealPlanRate.name}</strong> dengan operasional restoran.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="erp-drawer-close"
                onClick={() => setMealPlanRate(null)}
                title="Tutup"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{
                padding: '12px 16px',
                borderRadius: 8,
                background: 'rgba(16, 185, 129, 0.05)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                fontSize: 12,
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}>
                <Coffee size={18} style={{ color: '#059669', flexShrink: 0 }} />
                <span>
                  Centang jenis makanan yang termasuk ke dalam hak makan tamu saat menginap dengan paket ini. Sistem FrontDesk dan Kasir Restoran POS akan otomatis memvalidasi voucher/kupon sarapan atau makan tamu sesuai pilihan berikut.
                </span>
              </div>

              {/* Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
                {mealPlanRows.map((plan, idx) => (
                  <div
                    key={plan.meal_plan_code || idx}
                    className="erp-card"
                    style={{
                      border: '1px solid var(--border)',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                      padding: 14
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
                      <div>
                        <span style={{
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          fontSize: 12.5,
                          padding: '2px 7px',
                          borderRadius: 4,
                          background: 'rgba(16, 185, 129, 0.1)',
                          color: '#059669',
                          marginRight: 6
                        }}>
                          {plan.meal_plan_code}
                        </span>
                        <span style={{ fontWeight: 700, fontSize: 13.5 }}>{plan.meal_plan_name}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, padding: '4px 0' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 12.5 }}>
                        <input
                          type="checkbox"
                          checked={plan.includes_breakfast}
                          onChange={(e) => handleUpdateMealPlanRow(idx, { includes_breakfast: e.target.checked })}
                          style={{ width: 15, height: 15, accentColor: '#10b981', cursor: 'pointer' }}
                        />
                        <span>🍳 <strong>Sarapan Pagi (Breakfast)</strong></span>
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 12.5 }}>
                        <input
                          type="checkbox"
                          checked={plan.includes_lunch}
                          onChange={(e) => handleUpdateMealPlanRow(idx, { includes_lunch: e.target.checked })}
                          style={{ width: 15, height: 15, accentColor: '#10b981', cursor: 'pointer' }}
                        />
                        <span>🍲 <strong>Makan Siang (Lunch)</strong></span>
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 12.5 }}>
                        <input
                          type="checkbox"
                          checked={plan.includes_dinner}
                          onChange={(e) => handleUpdateMealPlanRow(idx, { includes_dinner: e.target.checked })}
                          style={{ width: 15, height: 15, accentColor: '#10b981', cursor: 'pointer' }}
                        />
                        <span>🍽️ <strong>Makan Malam (Dinner)</strong></span>
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 12.5 }}>
                        <input
                          type="checkbox"
                          checked={plan.includes_snacks}
                          onChange={(e) => handleUpdateMealPlanRow(idx, { includes_snacks: e.target.checked })}
                          style={{ width: 15, height: 15, accentColor: '#10b981', cursor: 'pointer' }}
                        />
                        <span>☕ <strong>Snack / Afternoon Tea</strong></span>
                      </label>
                    </div>

                    <div className="erp-field" style={{ marginTop: 'auto', marginBottom: 0 }}>
                      <label className="erp-label" style={{ fontSize: 11, marginBottom: 2 }}>Catatan Khusus Restoran / Dapur</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Contoh: Buffet di Resto Utama pkl 06.00 - 10.00 WIB"
                        value={plan.notes}
                        onChange={(e) => handleUpdateMealPlanRow(idx, { notes: e.target.value })}
                        style={{ fontSize: 12, height: 30 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="erp-drawer-footer">
              <button
                type="button"
                className="erp-btn"
                onClick={() => setMealPlanRate(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleSaveMealPlan}
                disabled={savingMealPlan || loadingMealPlan}
              >
                <Save size={14} />
                {savingMealPlan ? 'Menyimpan...' : 'Simpan Pengaturan Meal Plan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* 2-COLUMN COMPACT MODAL: EDIT / CREATE RATE TYPE FORM           */}
      {/* ZERO VERTICAL SCROLL: Fits entirely on single screen (~490px)  */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" style={{ alignItems: 'center', justifyContent: 'center' }} onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-modal"
            style={{
              width: '100%',
              maxWidth: 780,
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '94vh',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', height: '100%', margin: 0 }}>
              {/* Header with Inactive Checkbox in Top Corner */}
              <div className="erp-modal-header" style={{
                padding: '12px 20px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--surface)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 34,
                    height: 34,
                    borderRadius: 7,
                    background: 'rgba(37, 99, 235, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--brand, #2563eb)'
                  }}>
                    <Sliders size={18} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: 15, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                      {editingId ? 'Edit Rate Type' : 'Tambah Rate Type Baru'}
                    </h2>
                    <p style={{ fontSize: 11.5, color: 'var(--text-muted)', margin: 0 }}>
                      Rate Type Information &middot; Definisi Skema Tarif &amp; Paket Kamar
                    </p>
                  </div>
                </div>

                {/* Top Corner: Inactive Checkbox + Close Button */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <label style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    color: form.is_inactive ? '#dc2626' : 'var(--text-main)',
                    cursor: 'pointer',
                    userSelect: 'none',
                    background: form.is_inactive ? 'rgba(239, 68, 68, 0.1)' : 'var(--surface-hover)',
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: form.is_inactive ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid var(--border)',
                    transition: 'all 0.15s ease'
                  }}>
                    <input
                      type="checkbox"
                      checked={form.is_inactive}
                      onChange={(e) => setForm({ ...form, is_inactive: e.target.checked })}
                      style={{ width: 15, height: 15, accentColor: '#ef4444', cursor: 'pointer' }}
                    />
                    <span>Inactive (Nonaktif)</span>
                  </label>

                  <button
                    type="button"
                    className="erp-modal-close"
                    onClick={() => setIsDrawerOpen(false)}
                    title="Tutup Formulir"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* 2-Column Compact Body (Fits without vertical scroll) */}
              <div style={{
                padding: '16px 20px',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 18,
                background: 'var(--surface)'
              }}>

                {/* LEFT COLUMN: Basic Rate Type Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                    <DollarSign size={15} style={{ color: 'var(--brand)' }} />
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                      Informasi Pokok Tarif
                    </span>
                  </div>

                  {/* Alias & Sort Key in One Compact Row */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className="erp-field" style={{ marginBottom: 0 }}>
                      <label className="erp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>
                        Alias / Kode <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="AP, CP, DLY"
                        maxLength={10}
                        required
                        value={form.alias}
                        onChange={(e) => setForm({ ...form, alias: e.target.value.toUpperCase() })}
                        style={{ fontFamily: 'monospace', fontWeight: 700, textTransform: 'uppercase', height: 32, fontSize: 12.5 }}
                      />
                    </div>

                    <div className="erp-field" style={{ marginBottom: 0 }}>
                      <label className="erp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>
                        Sort Key (Urutan)
                      </label>
                      <StepperInput
                        value={form.sort_key}
                        onChange={(val) => setForm({ ...form, sort_key: val })}
                        min={0}
                        max={999}
                        step={1}
                      />
                    </div>
                  </div>

                  {/* Name Input */}
                  <div className="erp-field" style={{ marginBottom: 0 }}>
                    <label className="erp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>
                      Nama Lengkap Paket Tarif <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Contoh: American Plan, Daily Deluxe, Weekly Stay"
                      maxLength={100}
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      style={{ height: 32, fontSize: 12.5 }}
                    />
                  </div>

                  {/* Meal Plan Select */}
                  <div className="erp-field" style={{ marginBottom: 0 }}>
                    <label className="erp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>
                      Meal Plan Standard
                    </label>
                    <select
                      className="erp-select"
                      value={form.meal_plan}
                      onChange={(e) => setForm({ ...form, meal_plan: e.target.value })}
                      style={{ height: 32, fontSize: 12 }}
                    >
                      <option value="RO">RO - Room Only (European Plan)</option>
                      <option value="BB">BB - Bed &amp; Breakfast (Continental Plan)</option>
                      <option value="HB">HB - Half Board (Modified American Plan)</option>
                      <option value="FB">FB - Full Board (American Plan)</option>
                      <option value="AI">AI - All Inclusive</option>
                    </select>
                  </div>

                  {/* Online Web Rate Checkbox */}
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 6,
                    background: form.is_web_rate_type ? 'rgba(37, 99, 235, 0.08)' : 'var(--surface-hover)',
                    border: form.is_web_rate_type ? '1px solid rgba(37, 99, 235, 0.3)' : '1px solid var(--border)',
                    cursor: 'pointer',
                    userSelect: 'none'
                  }}>
                    <input
                      type="checkbox"
                      checked={form.is_web_rate_type}
                      onChange={(e) => setForm({ ...form, is_web_rate_type: e.target.checked })}
                      style={{ width: 16, height: 16, accentColor: '#2563eb', cursor: 'pointer' }}
                    />
                    <div>
                      <span style={{ fontSize: 12, fontWeight: 700, display: 'block', color: 'var(--text-primary)' }}>
                        Web Rate Type (Online Booking)
                      </span>
                      <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        Dapat dijual melalui booking engine / website tamu.
                      </span>
                    </div>
                  </label>

                  {/* Description Textarea */}
                  <div className="erp-field" style={{ marginBottom: 0 }}>
                    <label className="erp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>
                      Deskripsi &amp; Syarat Ketentuan
                    </label>
                    <textarea
                      className="erp-input"
                      rows={2}
                      placeholder="Keterangan tambahan mengenai paket..."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      style={{ fontSize: 12, height: 50, resize: 'none' }}
                    />
                  </div>
                </div>

                {/* RIGHT COLUMN: Special Settings (Plan Types) */}
                <div style={{
                  padding: '14px',
                  borderRadius: 8,
                  background: 'var(--surface-hover, #f8fafc)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Sliders size={15} style={{ color: 'var(--brand)' }} />
                    <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)' }}>
                      Special Settings: Plan Types
                    </span>
                  </div>

                  {/* 2x2 Radio Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {/* Days */}
                    <label style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: form.plan_type === 'days' ? '2px solid #3b82f6' : '1px solid var(--border)',
                      background: form.plan_type === 'days' ? 'rgba(59, 130, 246, 0.08)' : 'var(--surface-card)',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="radio"
                        name="plan_type"
                        value="days"
                        checked={form.plan_type === 'days'}
                        onChange={() => setForm({ ...form, plan_type: 'days' })}
                        style={{ marginTop: 2, accentColor: '#3b82f6' }}
                      />
                      <div>
                        <span style={{ fontWeight: 700, fontSize: 12, display: 'block' }}>Days (Harian)</span>
                        <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Malam menginap</span>
                      </div>
                    </label>

                    {/* Hours */}
                    <label style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: form.plan_type === 'hours' ? '2px solid #3b82f6' : '1px solid var(--border)',
                      background: form.plan_type === 'hours' ? 'rgba(59, 130, 246, 0.08)' : 'var(--surface-card)',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="radio"
                        name="plan_type"
                        value="hours"
                        checked={form.plan_type === 'hours'}
                        onChange={() => setForm({ ...form, plan_type: 'hours' })}
                        style={{ marginTop: 2, accentColor: '#3b82f6' }}
                      />
                      <div>
                        <span style={{ fontWeight: 700, fontSize: 12, display: 'block' }}>Hours (Jam)</span>
                        <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Transit / Day Use</span>
                      </div>
                    </label>

                    {/* Week Days */}
                    <label style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: form.plan_type === 'week_days' ? '2px solid #3b82f6' : '1px solid var(--border)',
                      background: form.plan_type === 'week_days' ? 'rgba(59, 130, 246, 0.08)' : 'var(--surface-card)',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="radio"
                        name="plan_type"
                        value="week_days"
                        checked={form.plan_type === 'week_days'}
                        onChange={() => setForm({ ...form, plan_type: 'week_days' })}
                        style={{ marginTop: 2, accentColor: '#3b82f6' }}
                      />
                      <div>
                        <span style={{ fontWeight: 700, fontSize: 12, display: 'block' }}>Week Days</span>
                        <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Khusus hari kerja</span>
                      </div>
                    </label>

                    {/* Week End */}
                    <label style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: form.plan_type === 'week_end' ? '2px solid #3b82f6' : '1px solid var(--border)',
                      background: form.plan_type === 'week_end' ? 'rgba(59, 130, 246, 0.08)' : 'var(--surface-card)',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="radio"
                        name="plan_type"
                        value="week_end"
                        checked={form.plan_type === 'week_end'}
                        onChange={() => setForm({ ...form, plan_type: 'week_end' })}
                        style={{ marginTop: 2, accentColor: '#3b82f6' }}
                      />
                      <div>
                        <span style={{ fontWeight: 700, fontSize: 12, display: 'block' }}>Week End</span>
                        <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Khusus akhir pekan</span>
                      </div>
                    </label>
                  </div>

                  {/* Conditional Plan Settings Container */}
                  {form.plan_type === 'days' && (
                    <div style={{
                      padding: '10px 12px',
                      borderRadius: 6,
                      background: 'var(--surface-card)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                          Durasi Inap Default:
                        </span>
                        <StepperInput
                          value={form.duration}
                          onChange={(val) => setForm({ ...form, duration: val })}
                          min={1}
                          max={365}
                          step={1}
                          unit="Hari"
                        />
                      </div>

                      {/* Quick chips */}
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {[
                          { label: '1 Hari (Daily)', val: 1 },
                          { label: '7 Hari (Weekly)', val: 7 },
                          { label: '14 Hari', val: 14 },
                          { label: '30 Hari (Monthly)', val: 30 },
                        ].map((p) => (
                          <button
                            key={p.val}
                            type="button"
                            onClick={() => setForm({ ...form, duration: p.val })}
                            className="chip"
                            style={{
                              cursor: 'pointer',
                              padding: '2px 7px',
                              fontSize: 10.5,
                              background: form.duration === p.val ? '#3b82f6' : 'var(--surface-hover)',
                              color: form.duration === p.val ? '#ffffff' : 'var(--text-primary)',
                              border: '1px solid var(--border)'
                            }}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>

                      <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        Saat paket ini dipilih saat Check-In / Reservasi, lama inap otomatis terisi jumlah hari ini.
                      </span>
                    </div>
                  )}

                  {form.plan_type === 'hours' && (
                    <div style={{
                      padding: '10px 12px',
                      borderRadius: 6,
                      background: 'var(--surface-card)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                          Durasi Jam Sewa:
                        </span>
                        <StepperInput
                          value={form.duration}
                          onChange={(val) => setForm({ ...form, duration: val })}
                          min={1}
                          max={72}
                          step={1}
                          unit="Jam"
                        />
                      </div>
                      <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        Berapa jam paket transit/sewa singkat ini berlaku untuk tamu.
                      </span>
                    </div>
                  )}

                  {form.plan_type === 'week_days' && (
                    <div style={{ padding: '8px 10px', borderRadius: 6, background: '#e0e7ff', color: '#3730a3', fontSize: 11, display: 'flex', gap: 6, alignItems: 'center' }}>
                      <Info size={14} style={{ flexShrink: 0 }} />
                      <span>
                        Hanya 1 rate type yang dapat diset sebagai <strong>Week Days</strong>. Otomatis dibebankan untuk seluruh masa inap pada hari kerja tamu.
                      </span>
                    </div>
                  )}

                  {form.plan_type === 'week_end' && (
                    <div style={{ padding: '8px 10px', borderRadius: 6, background: '#fae8ff', color: '#701a75', fontSize: 11, display: 'flex', gap: 6, alignItems: 'center' }}>
                      <Info size={14} style={{ flexShrink: 0 }} />
                      <span>
                        Hanya 1 rate type yang dapat diset sebagai <strong>Week End</strong>. Otomatis menimpa (*overwrite*) tarif musiman pada malam akhir pekan tamu.
                      </span>
                    </div>
                  )}
                </div>

              </div>

              {/* Modal Footer */}
              <div className="erp-modal-footer" style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 10,
                background: 'var(--surface-hover)'
              }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsDrawerOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={saving}
                  style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Save size={14} />
                  <span>{saving ? 'Menyimpan...' : editingId ? 'Perbarui Paket Tarif' : 'Simpan Paket Tarif'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

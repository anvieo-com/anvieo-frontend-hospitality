'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Package, Plus, RefreshCw, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Check, Search, Sliders, Play, Info,
  Layers, ChevronRight, ShieldAlert, FileText, ArrowUpDown,
  RotateCcw, DollarSign, Moon, Sun, PhoneCall, Bed, Car,
  Coffee, Clock, Receipt
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface ExtraChargeTax {
  name: string;
  rate_percent: number;
}

interface ExtraChargeItem {
  id: string;
  tenant_id?: string;
  alias: string;
  code: string;
  name: string;
  description?: string;
  category: string;
  rate: number;
  price: number;
  taxable: boolean;
  charge_type: string;
  is_active: boolean;
  accounting_type: 'EXTRA_CHARGE' | 'PAYABLE' | 'RECEIVABLE';
  is_reoccurring: boolean;
  is_always_charge: boolean;
  is_phone_charge: boolean;
  taxes_json: ExtraChargeTax[];
  voucher_mode: 'GENERAL' | 'PRIVATE_MANUAL' | 'PRIVATE_AUTO';
  voucher_prefix?: string;
  voucher_next_seq: number;
  notify_blank_voucher: boolean;
  tax_breakdown?: Record<string, number>;
  total_tax?: number;
  total_rate?: number;
  created_at?: string;
  updated_at?: string;
}

interface FolioPostingResult {
  folio_id: string;
  posting_date: string;
  charge_alias: string;
  charge_name: string;
  category: string;
  accounting_type: string;
  voucher_mode: string;
  voucher_no: string;
  qty: number;
  notes?: string;
  base_rate: number;
  subtotal: number;
  taxes: Record<string, number>;
  total_tax: number;
  grand_total: number;
  room_number?: string;
  guest_name?: string;
}

const CATEGORIES = [
  'ALL',
  'Food & Beverage',
  'Housekeeping & Laundry',
  'Transportation',
  'Telephone & PABX',
  'Spa & Wellness',
  'Other Charges'
];

export default function ExtraChargesPage() {
  const [items, setItems] = useState<ExtraChargeItem[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [accountingFilter, setAccountingFilter] = useState('ALL');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modal State: Create / Edit
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [formData, setFormData] = useState<{
    alias: string;
    code: string;
    name: string;
    description: string;
    category: string;
    rate: number;
    taxable: boolean;
    charge_type: string;
    is_active: boolean;
    accounting_type: 'EXTRA_CHARGE' | 'PAYABLE' | 'RECEIVABLE';
    is_reoccurring: boolean;
    is_always_charge: boolean;
    is_phone_charge: boolean;
    taxes_json: ExtraChargeTax[];
    voucher_mode: 'GENERAL' | 'PRIVATE_MANUAL' | 'PRIVATE_AUTO';
    voucher_prefix: string;
    voucher_next_seq: number;
    notify_blank_voucher: boolean;
  }>({
    alias: '',
    code: '',
    name: '',
    description: '',
    category: 'Other Charges',
    rate: 0,
    taxable: true,
    charge_type: 'per_item',
    is_active: true,
    accounting_type: 'EXTRA_CHARGE',
    is_reoccurring: false,
    is_always_charge: false,
    is_phone_charge: false,
    taxes_json: [{ name: 'VAT', rate_percent: 10 }],
    voucher_mode: 'GENERAL',
    voucher_prefix: 'VCH-EX-',
    voucher_next_seq: 1,
    notify_blank_voucher: false,
  });

  // Modal State: Folio Simulation Engine
  const [showSimModal, setShowSimModal] = useState(false);
  const [simScenario, setSimScenario] = useState<'SINGLE_POST' | 'CHECK_IN_BATCH' | 'NIGHT_AUDIT_BATCH'>('SINGLE_POST');
  const [simFolioId, setSimFolioId] = useState('FOLIO-8801');
  const [simChargeAlias, setSimChargeAlias] = useState('');
  const [simQty, setSimQty] = useState(1);
  const [simManualVoucher, setSimManualVoucher] = useState('');
  const [simBusinessDate, setSimBusinessDate] = useState(new Date().toISOString().split('T')[0]);
  const [simRunning, setSimRunning] = useState(false);
  const [simResult, setSimResult] = useState<any>(null);


  // Notifications Toast
  const showNotification = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // Fetch Extra Charges Catalog
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/hotel-config/extra-charges');
      if (res && res.data) {
        setItems(res.data);
        setStats(res.stats);
      } else if (res && res.extra_charges) {
        setItems(res.extra_charges);
      }
    } catch (err: any) {
      console.error('Error fetching extra charges:', err);
      showNotification('Gagal memuat master Extra Charges: ' + (err.message || 'Error server'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Form Rate & Tax Live Calculations
  const calculatedTotalRate = useMemo(() => {
    const base = Number(formData.rate) || 0;
    let totalTax = 0;
    formData.taxes_json.forEach(t => {
      const pct = Number(t.rate_percent) || 0;
      totalTax += base * (pct / 100);
    });
    return {
      base,
      totalTax,
      totalRate: base + totalTax
    };
  }, [formData.rate, formData.taxes_json]);

  // Filtered List
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      // Category filter
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
        return false;
      }
      // Status filter
      if (statusFilter === 'active' && !item.is_active) return false;
      if (statusFilter === 'inactive' && item.is_active) return false;
      // Accounting filter
      if (accountingFilter !== 'ALL' && item.accounting_type !== accountingFilter) {
        return false;
      }
      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesAlias = (item.alias || item.code || '').toLowerCase().includes(q);
        const matchesName = (item.name || '').toLowerCase().includes(q);
        const matchesCategory = (item.category || '').toLowerCase().includes(q);
        const matchesDesc = (item.description || '').toLowerCase().includes(q);
        if (!matchesAlias && !matchesName && !matchesCategory && !matchesDesc) {
          return false;
        }
      }
      return true;
    });
  }, [items, selectedCategory, statusFilter, accountingFilter, search]);

  // Handle Open Create Modal
  const handleOpenCreate = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormData({
      alias: '',
      code: '',
      name: '',
      description: '',
      category: 'Housekeeping & Laundry',
      rate: 100000,
      taxable: true,
      charge_type: 'per_item',
      is_active: true,
      accounting_type: 'EXTRA_CHARGE',
      is_reoccurring: false,
      is_always_charge: false,
      is_phone_charge: false,
      taxes_json: [{ name: 'VAT', rate_percent: 10 }],
      voucher_mode: 'GENERAL',
      voucher_prefix: 'VCH-EX-',
      voucher_next_seq: 1,
      notify_blank_voucher: false,
    });
    setShowModal(true);
  };

  // Handle Open Edit Modal
  const handleOpenEdit = (item: ExtraChargeItem) => {
    setIsEditing(true);
    setEditingId(item.id);
    setFormData({
      alias: item.alias || item.code || '',
      code: item.code || item.alias || '',
      name: item.name || '',
      description: item.description || '',
      category: item.category || 'Other Charges',
      rate: item.rate ?? item.price ?? 0,
      taxable: item.taxable ?? true,
      charge_type: item.charge_type || 'per_item',
      is_active: item.is_active ?? true,
      accounting_type: item.accounting_type || 'EXTRA_CHARGE',
      is_reoccurring: !!item.is_reoccurring,
      is_always_charge: !!item.is_always_charge,
      is_phone_charge: !!item.is_phone_charge,
      taxes_json: Array.isArray(item.taxes_json) ? item.taxes_json : [],
      voucher_mode: item.voucher_mode || 'GENERAL',
      voucher_prefix: item.voucher_prefix || '',
      voucher_next_seq: item.voucher_next_seq || 1,
      notify_blank_voucher: !!item.notify_blank_voucher,
    });
    setShowModal(true);
  };

  // Save Extra Charge
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.alias.trim() || !formData.name.trim()) {
      showNotification('Alias dan Nama Layanan wajib diisi!', false);
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        ...formData,
        alias: formData.alias.trim().toUpperCase(),
        code: formData.alias.trim().toUpperCase(),
        rate: Number(formData.rate) || 0,
        price: Number(formData.rate) || 0,
      };

      if (isEditing && editingId) {
        await api.put(`/hotel-config/extra-charges/${editingId}`, payload);
        showNotification(`Extra charge '${payload.name}' berhasil diperbarui!`);
      } else {
        await api.post('/hotel-config/extra-charges', payload);
        showNotification(`Extra charge baru '${payload.name}' berhasil ditambahkan!`);
      }
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      console.error('Error saving extra charge:', err);
      showNotification(err.response?.data?.detail || err.message || 'Gagal menyimpan data', false);
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Extra Charge
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus extra charge '${name}'? Riwayat transaksi lama akan tetap dipertahankan.`)) return;
    try {
      await api.delete(`/hotel-config/extra-charges/${id}`);
      showNotification(`Layanan '${name}' berhasil dihapus.`);
      fetchData();
    } catch (err: any) {
      console.error('Error deleting extra charge:', err);
      showNotification('Gagal menghapus layanan: ' + (err.message || 'Error server'), false);
    }
  };

  // Quick Toggle Active
  const handleToggleActive = async (item: ExtraChargeItem) => {
    try {
      await api.put(`/hotel-config/extra-charges/${item.id}`, {
        is_active: !item.is_active
      });
      showNotification(`Status '${item.name}' diubah menjadi ${!item.is_active ? 'Aktif' : 'Non-Aktif'}`);
      fetchData();
    } catch (err: any) {
      showNotification('Gagal mengubah status', false);
    }
  };


  // Run Simulation Engine
  const handleRunSimulation = async () => {
    setSimRunning(true);
    setSimResult(null);
    try {
      const payload: any = {
        scenario: simScenario,
        business_date: simBusinessDate,
      };

      if (simScenario === 'SINGLE_POST') {
        payload.folio_id = simFolioId.trim() || 'FOLIO-8801';
        payload.charge_alias = simChargeAlias || (items[0]?.alias || 'EXBED');
        payload.qty = Number(simQty) || 1;
        payload.manual_voucher_no = simManualVoucher.trim() || null;
      } else if (simScenario === 'CHECK_IN_BATCH') {
        payload.folio_id = simFolioId.trim() || 'FOLIO-8801';
      } else if (simScenario === 'NIGHT_AUDIT_BATCH') {
        payload.in_house_stays = [
          { folio_id: 'FOLIO-101', room_number: '101', guest_name: 'Budi Santoso', is_in_house: true, assigned_recurring_charges: ['EXBED'] },
          { folio_id: 'FOLIO-102', room_number: '102', guest_name: 'Siti Rahma', is_in_house: true, assigned_recurring_charges: ['EXBED'] },
          { folio_id: 'FOLIO-103', room_number: '103', guest_name: 'Robert Smith', is_in_house: true, assigned_recurring_charges: [] },
          { folio_id: 'FOLIO-104', room_number: '104', guest_name: 'Jessica Tan', is_in_house: true, assigned_recurring_charges: ['EXBED'] }
        ];
      }

      const res = await api.post('/hotel-config/extra-charges/simulate', payload);
      setSimResult(res);
      showNotification('Simulasi posting folio berhasil dieksekusi!');
    } catch (err: any) {
      console.error('Simulation error:', err);
      showNotification('Gagal simulasi: ' + (err.response?.data?.detail || err.message), false);
    } finally {
      setSimRunning(false);
    }
  };


  // Add / Remove Tax row in form
  const handleAddTaxRow = () => {
    setFormData(prev => ({
      ...prev,
      taxes_json: [...prev.taxes_json, { name: 'Service Tax', rate_percent: 5 }]
    }));
  };

  const handleRemoveTaxRow = (index: number) => {
    setFormData(prev => ({
      ...prev,
      taxes_json: prev.taxes_json.filter((_, i) => i !== index)
    }));
  };

  const handleTaxChange = (index: number, field: 'name' | 'rate_percent', val: any) => {
    setFormData(prev => {
      const updated = [...prev.taxes_json];
      updated[index] = {
        ...updated[index],
        [field]: field === 'rate_percent' ? Number(val) || 0 : val
      };
      return { ...prev, taxes_json: updated };
    });
  };

  return (
    <div className="erp-page">
      {/* 1. Loading Overlay */}
      <LoadingOverlay loading={loading} text="Memuat katalog Extra Charges..." />

      {/* 2. Toast Notifications */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 18px',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            backgroundColor: toast.ok ? 'var(--brand)' : '#EF4444',
            color: '#FFFFFF',
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* 3. Pinned Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              backgroundColor: 'rgba(99, 102, 241, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--brand)'
            }}>
              <Package size={18} />
            </div>
            <span>Extra Charges & Ancillary Services</span>
          </div>
          <div className="erp-topbar-sub">
            Konfigurasi tarif layanan incidental, pajak mandiri &amp; otomasi folio
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchData}
            title="Refresh Data"
          >
            <RefreshCw size={15} />
          </button>
          <button
            type="button"
            className="erp-btn-icon"
            style={{ color: 'var(--brand)' }}
            onClick={() => {
              if (items.length > 0 && !simChargeAlias) {
                setSimChargeAlias(items[0].alias);
              }
              setShowSimModal(true);
            }}
            title="Simulasi Engine Posting Folio"
          >
            <Play size={15} />
          </button>
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={handleOpenCreate}
            title="Tambah Layanan Baru"
          >
            <Plus size={14} /> Tambah Layanan
          </button>
        </div>
      </div>

      {/* 4. KPI Stat Cards (Persimpel & Proporsional Anti-Gepeng) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 12,
          padding: '12px 16px',
          background: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0
        }}
      >
        {/* 1. Total Layanan */}
        <div
          className="erp-card"
          style={{
            padding: '12px 14px',
            margin: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: 84
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Total Layanan
            </span>
            <Package size={15} color="var(--brand)" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)', marginTop: 2 }}>
            {stats?.total ?? items.length} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-sub)' }}>Item</span>
          </div>
          <div style={{ fontSize: 11, color: '#10B981', marginTop: 2, fontWeight: 600 }}>
            {stats?.active ?? items.filter(i => i.is_active).length} Aktif di Katalog
          </div>
        </div>

        {/* 2. Reoccurring (Night Audit) */}
        <div
          className="erp-card"
          style={{
            padding: '12px 14px',
            margin: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: 84
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Night Audit
            </span>
            <Moon size={15} color="#6366F1" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#6366F1', marginTop: 2 }}>
            {stats?.reoccurring ?? items.filter(i => i.is_reoccurring).length} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-sub)' }}>Layanan</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
            Posting Tiap Malam
          </div>
        </div>

        {/* 3. Always Charge (Check-In) */}
        <div
          className="erp-card"
          style={{
            padding: '12px 14px',
            margin: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: 84
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Always Charge
            </span>
            <CheckCircle size={15} color="#10B981" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#10B981', marginTop: 2 }}>
            {stats?.always_charge ?? items.filter(i => i.is_always_charge).length} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-sub)' }}>Layanan</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
            Saat Check-In
          </div>
        </div>

        {/* 4. Telephone / PABX Hook */}
        <div
          className="erp-card"
          style={{
            padding: '12px 14px',
            margin: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: 84
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              PABX / Telepon
            </span>
            <PhoneCall size={15} color="#06B6D4" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#06B6D4', marginTop: 2 }}>
            {stats?.phone_charge ?? items.filter(i => i.is_phone_charge).length} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-sub)' }}>Layanan</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
            Billing Sambungan
          </div>
        </div>

        {/* 5. Klasifikasi Akuntansi */}
        <div
          className="erp-card"
          style={{
            padding: '12px 14px',
            margin: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: 84
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Akuntansi
            </span>
            <Receipt size={15} color="#10B981" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 2 }}>
            <span style={{ fontSize: 20, fontWeight: 800, color: '#10B981' }}>
              {stats?.accounting_types?.EXTRA_CHARGE ?? items.filter(i => i.accounting_type === 'EXTRA_CHARGE').length}
            </span>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>Rev</span>
            <span style={{ color: 'var(--border)', margin: '0 2px' }}>|</span>
            <span style={{ fontSize: 20, fontWeight: 800, color: '#F59E0B' }}>
              {stats?.accounting_types?.PAYABLE ?? items.filter(i => i.accounting_type === 'PAYABLE').length}
            </span>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>Titipan</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
            Pendapatan &amp; Titipan
          </div>
        </div>
      </div>

      {/* 5. Filter & Search Toolbar (Flush Zero Gap) */}
      <div
        style={{
          padding: '8px 16px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Search Input */}
          <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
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
              style={{ paddingLeft: 36, fontSize: 12 }}
              placeholder="Cari berdasarkan Alias (EXBED), Nama Layanan, atau Kategori..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* Status Filter */}
          <select
            className="erp-select"
            style={{ width: 140, fontSize: 12 }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="ALL">Semua Status</option>
            <option value="active">Hanya Aktif</option>
            <option value="inactive">Hanya Non-Aktif</option>
          </select>

          {/* Accounting Filter */}
          <select
            className="erp-select"
            style={{ width: 180, fontSize: 12 }}
            value={accountingFilter}
            onChange={e => setAccountingFilter(e.target.value)}
          >
            <option value="ALL">Semua Akuntansi</option>
            <option value="EXTRA_CHARGE">Revenue (Hotel)</option>
            <option value="PAYABLE">Payable (Titipan Pihak ke-3)</option>
            <option value="RECEIVABLE">Receivable (Piutang)</option>
          </select>
        </div>

        {/* Category Chips Bar */}
        <div style={{
          display: 'flex',
          gap: 6,
          overflowX: 'auto',
          paddingBottom: 2
        }}>
          {CATEGORIES.map(cat => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '3px 10px',
                  borderRadius: 14,
                  fontSize: 11,
                  fontWeight: isSelected ? 700 : 500,
                  border: '1px solid',
                  borderColor: isSelected ? 'var(--brand)' : 'var(--border)',
                  backgroundColor: isSelected ? 'var(--brand)' : 'transparent',
                  color: isSelected ? '#FFFFFF' : 'var(--text-sub)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease'
                }}
              >
                {cat === 'ALL' ? 'Semua Kategori' : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. Master Extra Charges Table (Zero Gap Card) */}
      <div
        className="erp-card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          margin: 0,
          borderRadius: 0,
          borderLeft: 'none',
          borderRight: 'none',
          borderBottom: 'none',
          flex: 1
        }}
      >
        <div style={{ overflowX: 'auto', overflowY: 'auto', flex: 1 }}>
          <table className="erp-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg)' }}>
                <tr>
                  <th style={{ minWidth: 230 }}>Nama Layanan &amp; Kategori</th>
                  <th style={{ minWidth: 220 }}>Struktur Tarif &amp; Pajak (Nett)</th>
                  <th style={{ minWidth: 260 }}>Aturan Posting, Akuntansi &amp; Voucher</th>
                  <th style={{ width: 85, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 75, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-sub)' }}>
                      <Package size={36} style={{ opacity: 0.3, margin: '0 auto 10px auto' }} />
                      <div style={{ fontWeight: 600, fontSize: 13 }}>Tidak ada layanan extra charge yang cocok.</div>
                      <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 4 }}>
                        Gunakan tombol "Tambah Layanan" untuk menambahkan item baru.
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredItems.map(item => {
                    const isExtraBed = item.alias === 'EXBED';
                    const isReoccurring = item.is_reoccurring;
                    const isAlwaysCharge = item.is_always_charge;
                    const isPhoneCharge = item.is_phone_charge;

                    return (
                      <tr key={item.id}>
                        {/* 1. Consolidated: Alias + Nama Layanan & Kategori */}
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{
                              padding: '2px 7px',
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 800,
                              fontFamily: 'monospace',
                              backgroundColor: 'rgba(99, 102, 241, 0.1)',
                              color: 'var(--brand)',
                              border: '1px solid rgba(99, 102, 241, 0.25)',
                              flexShrink: 0
                            }}>
                              {item.alias || item.code}
                            </span>
                            <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>
                              {item.name}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4, flexWrap: 'wrap' }}>
                            <span style={{
                              fontSize: 10,
                              fontWeight: 600,
                              color: 'var(--text-sub)',
                              backgroundColor: 'var(--card-bg)',
                              border: '1px solid var(--border)',
                              padding: '1px 6px',
                              borderRadius: 4
                            }}>
                              {item.category}
                            </span>
                            {item.charge_type && (
                              <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>
                                • {item.charge_type.replace('_', ' ')}
                              </span>
                            )}
                            {item.description && (
                              <span style={{ fontSize: 11, color: 'var(--text-faint)' }} title={item.description}>
                                &middot; {item.description.length > 36 ? item.description.substring(0, 36) + '...' : item.description}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Struktur Tarif & Pajak (Nett) - Grouped */}
                        <td>
                          <div>
                            <div style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: 13 }}>
                              Rp {(item.total_rate ?? item.rate ?? 0).toLocaleString('id-ID')}
                              <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--brand)', marginLeft: 4 }}>
                                Nett
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-sub)', marginTop: 2, flexWrap: 'wrap' }}>
                              <span>Dasar: Rp {(item.rate ?? item.price ?? 0).toLocaleString('id-ID')}</span>
                              <span style={{ color: 'var(--border)' }}>&middot;</span>
                              {(!item.taxes_json || item.taxes_json.length === 0) ? (
                                <span style={{ color: 'var(--text-faint)', fontSize: 10 }}>Bebas Pajak (0%)</span>
                              ) : (
                                <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 3 }}>
                                  {item.taxes_json.map((t, idx) => (
                                    <span
                                      key={idx}
                                      style={{
                                        fontSize: 9,
                                        padding: '1px 5px',
                                        borderRadius: 4,
                                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                                        color: '#10B981',
                                        fontWeight: 600,
                                        border: '1px solid rgba(16, 185, 129, 0.2)'
                                      }}
                                    >
                                      {t.name} {t.rate_percent}%
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Aturan Posting, Akuntansi & Voucher (Merged) */}
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {/* Otomasi & Akuntansi */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              {isReoccurring && (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                  fontSize: 10,
                                  fontWeight: 600,
                                  color: '#6366F1',
                                  backgroundColor: 'rgba(99, 102, 241, 0.1)',
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                }}>
                                  <Moon size={10} /> Night Audit
                                </span>
                              )}
                              {isAlwaysCharge && (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                  fontSize: 10,
                                  fontWeight: 600,
                                  color: '#10B981',
                                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                }}>
                                  <CheckCircle size={10} /> Auto Check-In
                                </span>
                              )}
                              {isPhoneCharge && (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                  fontSize: 10,
                                  fontWeight: 600,
                                  color: '#06B6D4',
                                  backgroundColor: 'rgba(6, 182, 212, 0.1)',
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                }}>
                                  <PhoneCall size={10} /> Hook PABX
                                </span>
                              )}
                              {!isReoccurring && !isAlwaysCharge && !isPhoneCharge && (
                                <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>Manual Kasir</span>
                              )}

                              <span style={{ color: 'var(--border)' }}>&middot;</span>

                              {item.accounting_type === 'EXTRA_CHARGE' && (
                                <span className="chip chip-success" style={{ fontSize: 9, padding: '1px 6px' }}>
                                  Revenue
                                </span>
                              )}
                              {item.accounting_type === 'PAYABLE' && (
                                <span className="chip chip-warning" style={{ fontSize: 9, padding: '1px 6px' }}>
                                  Titipan
                                </span>
                              )}
                              {item.accounting_type === 'RECEIVABLE' && (
                                <span className="chip chip-info" style={{ fontSize: 9, padding: '1px 6px' }}>
                                  Receivable
                                </span>
                              )}
                            </div>

                            {/* Voucher Mode */}
                            <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                              <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>Voucher: </span>
                              {item.voucher_mode === 'GENERAL' && 'General Sequence'}
                              {item.voucher_mode === 'PRIVATE_AUTO' && `Auto (${item.voucher_prefix || 'VCH-'}#${item.voucher_next_seq || 1})`}
                              {item.voucher_mode === 'PRIVATE_MANUAL' && (item.notify_blank_voucher ? 'Manual (Wajib Bon)' : 'Manual FO')}
                            </div>
                          </div>
                        </td>

                        {/* Active Toggle */}
                        <td style={{ textAlign: 'center' }}>
                          <button
                            onClick={() => handleToggleActive(item)}
                            className={`chip ${item.is_active ? 'chip-success' : 'chip-danger'}`}
                            style={{ cursor: 'pointer', border: 'none' }}
                            title="Klik untuk ubah status"
                          >
                            {item.is_active ? 'Aktif' : 'Nonaktif'}
                          </button>
                        </td>

                        {/* Actions */}
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                            <button
                              type="button"
                              className="erp-btn-icon"
                              style={{ width: 28, height: 28, color: 'var(--brand)' }}
                              onClick={() => handleOpenEdit(item)}
                              title="Edit Extra Charge"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              type="button"
                              className="erp-btn-icon"
                              style={{ width: 28, height: 28, color: '#ef4444' }}
                              onClick={() => handleDelete(item.id, item.name)}
                              title="Hapus Layanan"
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

      {/* 7. Sticky Bottom Status Bar (Zero Bottom Margin Flush) */}
      <footer
        style={{
          marginTop: 'auto',
          padding: '8px 16px',
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12,
          color: 'var(--text-sub)',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
            Total: {filteredItems.length} Layanan Extra
          </span>
          <span style={{ color: 'var(--border)' }}>&middot;</span>
          <span style={{ color: '#10B981' }}>
            {items.filter(i => i.is_active).length} Aktif
          </span>
          <span style={{ color: 'var(--border)' }}>&middot;</span>
          <span style={{ color: '#6366F1' }}>
            {items.filter(i => i.is_reoccurring).length} Night Audit
          </span>
          <span style={{ color: 'var(--border)' }}>&middot;</span>
          <span style={{ color: '#06B6D4' }}>
            {items.filter(i => i.is_phone_charge).length} PABX
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
            Posting engine &amp; voucher sequence active
          </span>
        </div>
      </footer>

      {/* 5. Create / Edit Extra Charge Slider Drawer (60% Width Compact) */}
      {mounted && showModal && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-overlay"
          onClick={() => setShowModal(false)}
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
            alignItems: 'stretch',
            zIndex: 99999,
            padding: 0,
            margin: 0,
            boxSizing: 'border-box'
          }}
        >
          <div
            style={{
              width: '60vw',
              minWidth: 480,
              maxWidth: '100vw',
              height: '100vh',
              backgroundColor: 'var(--surface)',
              boxShadow: '-10px 0 35px -5px rgba(0, 0, 0, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
              zIndex: 100000,
              animation: 'erp-drawer-in 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
              overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Header (Compact) */}
            <div
              style={{
                height: 54,
                padding: '0 20px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0,
                background: 'var(--surface)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 30,
                  height: 30,
                  borderRadius: 7,
                  backgroundColor: 'rgba(99, 102, 241, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--brand)'
                }}>
                  <Package size={16} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-main)', lineHeight: 1.2 }}>
                    {isEditing ? 'Edit Layanan Extra Charge' : 'Tambah Layanan Extra Charge'}
                  </h3>
                  <p style={{ margin: '1px 0 0 0', fontSize: 11, color: 'var(--text-sub)' }}>
                    {isEditing ? `Perbarui tarif & aturan untuk ${formData.alias || 'layanan'}` : 'Tarif, pengenaan pajak, dan otomasi posting'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                style={{ width: 28, height: 28, borderRadius: 6 }}
                onClick={() => setShowModal(false)}
                title="Tutup Formulir"
              >
                <X size={15} />
              </button>
            </div>

            {/* Form Body (Compact Layout) */}
            <form onSubmit={handleSave} style={{ flex: 1, overflowY: 'auto', padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Section 1: Identitas Layanan */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  1. Identitas Layanan &amp; Kategori
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr 140px', gap: 10 }}>
                  <div>
                    <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Alias / Kode *</label>
                    <input
                      className="erp-input"
                      placeholder="EXBED"
                      style={{ textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: 700, height: 32, fontSize: 12 }}
                      value={formData.alias}
                      onChange={e => setFormData({ ...formData, alias: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Nama Layanan *</label>
                    <input
                      className="erp-input"
                      placeholder="Extra Bed (+ Linen), Airport Shuttle..."
                      style={{ height: 32, fontSize: 12 }}
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Kategori</label>
                    <select
                      className="erp-select"
                      style={{ height: 32, fontSize: 12 }}
                      value={formData.category}
                      onChange={e => setFormData({ ...formData, category: e.target.value })}
                    >
                      {CATEGORIES.filter(c => c !== 'ALL').map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 10 }}>
                  <div>
                    <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Tipe Satuan Charge</label>
                    <select
                      className="erp-select"
                      style={{ height: 32, fontSize: 12 }}
                      value={formData.charge_type}
                      onChange={e => setFormData({ ...formData, charge_type: e.target.value })}
                    >
                      <option value="per_item">Per Item / Layanan</option>
                      <option value="per_night">Per Malam Menginap</option>
                      <option value="per_stay">Per Kunjungan (Stay)</option>
                      <option value="per_person">Per Orang / Tamu</option>
                    </select>
                  </div>
                  <div>
                    <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Deskripsi Singkat</label>
                    <input
                      className="erp-input"
                      style={{ height: 32, fontSize: 12 }}
                      placeholder="Keterangan SOP pembebanan item..."
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Nilai Tarif & Pajak Layanan */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  2. Nilai Tarif Dasar &amp; Konfigurasi Pajak Layanan
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Tarif Dasar (Rate) IDR *</label>
                    <input
                      type="number"
                      className="erp-input"
                      style={{ height: 32, fontSize: 12, fontWeight: 600 }}
                      placeholder="0"
                      value={formData.rate}
                      onChange={e => setFormData({ ...formData, rate: Number(e.target.value) || 0 })}
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Total Rate (Termasuk Pajak)</label>
                    <div style={{
                      height: 32,
                      padding: '0 12px',
                      backgroundColor: 'rgba(99, 102, 241, 0.08)',
                      borderRadius: 6,
                      fontWeight: 700,
                      color: 'var(--brand)',
                      fontSize: 13,
                      border: '1px solid rgba(99, 102, 241, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <span>Rp {calculatedTotalRate.totalRate.toLocaleString('id-ID')}</span>
                      <span style={{ fontSize: 10, fontWeight: 500, color: 'var(--text-sub)' }}>
                        Pajak: Rp {calculatedTotalRate.totalTax.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Pajak Khusus Layanan - Compact */}
                <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 7, padding: '10px 12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: formData.taxes_json.length > 0 ? 8 : 0 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>
                      Daftar Pajak Khusus Layanan (Independen dari Pajak Kamar)
                    </span>
                    <button
                      type="button"
                      className="erp-btn"
                      style={{ fontSize: 10, padding: '2px 7px', height: 24 }}
                      onClick={handleAddTaxRow}
                    >
                      <Plus size={10} /> Tambah Pajak
                    </button>
                  </div>

                  {formData.taxes_json.length === 0 ? (
                    <div style={{ fontSize: 10.5, color: 'var(--text-faint)', fontStyle: 'italic', padding: '2px 0' }}>
                      Bebas pajak khusus layanan (0%).
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {formData.taxes_json.map((tax, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <input
                            className="erp-input"
                            style={{ flex: 2, fontSize: 11, height: 28 }}
                            placeholder="Nama Pajak (PB1, PPN, Service...)"
                            value={tax.name}
                            onChange={e => handleTaxChange(idx, 'name', e.target.value)}
                          />
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
                            <input
                              type="number"
                              className="erp-input"
                              style={{ fontSize: 11, height: 28 }}
                              placeholder="10"
                              value={tax.rate_percent}
                              onChange={e => handleTaxChange(idx, 'rate_percent', e.target.value)}
                            />
                            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>%</span>
                          </div>
                          <button
                            type="button"
                            className="erp-btn erp-btn-danger"
                            style={{ padding: 4, height: 28, width: 28 }}
                            onClick={() => handleRemoveTaxRow(idx)}
                            title="Hapus Pajak"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Section 3: Perilaku Posting & Akuntansi */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  3. Perilaku Posting Otomatis &amp; Akuntansi
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Klasifikasi Akuntansi (Journal Target)</label>
                    <select
                      className="erp-select"
                      style={{ height: 32, fontSize: 12 }}
                      value={formData.accounting_type}
                      onChange={e => setFormData({ ...formData, accounting_type: e.target.value as any })}
                    >
                      <option value="EXTRA_CHARGE">EXTRA_CHARGE - Pendapatan Hotel Langsung</option>
                      <option value="PAYABLE">PAYABLE - Titipan / Utang Pihak Ketiga</option>
                      <option value="RECEIVABLE">RECEIVABLE - Tagihan Piutang</option>
                    </select>
                  </div>

                  <div>
                    <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Status Keaktifan</label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, height: 32, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={formData.is_active}
                        onChange={e => setFormData({ ...formData, is_active: e.target.checked })}
                      />
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                        Layanan Aktif (Dapat dipilih kasir)
                      </span>
                    </label>
                  </div>
                </div>

                {/* Automation Flags Compact Card */}
                <div style={{
                  backgroundColor: 'var(--card-bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 7,
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6
                }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={formData.is_reoccurring}
                      onChange={e => setFormData({ ...formData, is_reoccurring: e.target.checked })}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: '#6366F1' }}>
                        Reoccurring (Night Audit)
                      </span>
                      <span style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>
                        — Otomatis diposting tiap malam selama tamu in-house
                      </span>
                    </div>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={formData.is_always_charge}
                      onChange={e => setFormData({ ...formData, is_always_charge: e.target.checked })}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: '#10B981' }}>
                        Always Charge (Check-In)
                      </span>
                      <span style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>
                        — Otomatis ditagihkan saat proses check-in selesai
                      </span>
                    </div>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={formData.is_phone_charge}
                      onChange={e => setFormData({ ...formData, is_phone_charge: e.target.checked })}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: '#06B6D4' }}>
                        PABX / Telepon Hook
                      </span>
                      <span style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>
                        — Integrasi rekaman durasi dan pulsa PABX ke folio
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Section 4: Konfigurasi Voucher Number */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  4. Aturan Penomoran Voucher
                </div>

                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Mode Penomoran Voucher</label>
                  <select
                    className="erp-select"
                    style={{ height: 32, fontSize: 12 }}
                    value={formData.voucher_mode}
                    onChange={e => setFormData({ ...formData, voucher_mode: e.target.value as any })}
                  >
                    <option value="GENERAL">Generate general Voucher No (Urutan global properti)</option>
                    <option value="PRIVATE_AUTO">Generate private Voucher No - Auto (Prefix &amp; Nomor Urut Khusus)</option>
                    <option value="PRIVATE_MANUAL">Generate private Voucher No - Manual (Input Fisik Bon oleh Kasir)</option>
                  </select>
                </div>

                {formData.voucher_mode === 'PRIVATE_AUTO' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 7, padding: '10px 12px' }}>
                    <div>
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Prefix Voucher (Awalan)</label>
                      <input
                        className="erp-input"
                        style={{ height: 32, fontSize: 12 }}
                        placeholder="VCH-BED-, VCH-TR-..."
                        value={formData.voucher_prefix}
                        onChange={e => setFormData({ ...formData, voucher_prefix: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Start From (Nomor Urut Awal)</label>
                      <input
                        type="number"
                        className="erp-input"
                        style={{ height: 32, fontSize: 12 }}
                        value={formData.voucher_next_seq}
                        onChange={e => setFormData({ ...formData, voucher_next_seq: Number(e.target.value) || 1 })}
                      />
                    </div>
                  </div>
                )}

                {formData.voucher_mode === 'PRIVATE_MANUAL' && (
                  <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 7, padding: '10px 12px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={formData.notify_blank_voucher}
                        onChange={e => setFormData({ ...formData, notify_blank_voucher: e.target.checked })}
                      />
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-main)' }}>
                        Give notification on blank Voucher No (Cegah simpan transaksi jika kasir tidak menginput nomor bon)
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </form>

            {/* Drawer Actions */}
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 8,
              padding: '12px 20px',
              borderTop: '1px solid var(--border)',
              background: 'var(--surface)',
              flexShrink: 0
            }}>
              <button
                type="button"
                className="erp-btn"
                style={{ height: 32, fontSize: 12 }}
                onClick={() => setShowModal(false)}
                disabled={isSaving}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                style={{ height: 32, fontSize: 12 }}
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? 'Menyimpan...' : (isEditing ? 'Simpan Perubahan' : 'Buat Layanan')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 6. Interactive Folio Posting Simulator Modal */}
      {mounted && showSimModal && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-overlay"
          onClick={() => setShowSimModal(false)}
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
          <div
            className="erp-modal"
            style={{
              width: 780,
              maxWidth: '95vw',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              position: 'relative',
              zIndex: 100000,
              borderRadius: 12,
              overflow: 'hidden',
              background: 'var(--surface)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ flexShrink: 0 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Play size={16} color="var(--brand)" />
                  <span>Simulator Extra Charge Posting Engine</span>
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: 11, color: 'var(--text-sub)' }}>
                  Uji coba kalkulasi pajak, resolusi voucher number, hook check-in otomatis, dan batch recurring Night Audit.
                </p>
              </div>
              <button
                className="erp-modal-close"
                style={{ width: 32, height: 32, borderRadius: 8 }}
                onClick={() => setShowSimModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
              {/* Scenario Switcher Tabs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 16 }}>
                <button
                  type="button"
                  className={`erp-btn ${simScenario === 'SINGLE_POST' ? 'erp-btn-primary' : ''}`}
                  style={{ fontSize: 11, textAlign: 'center', justifyContent: 'center' }}
                  onClick={() => { setSimScenario('SINGLE_POST'); setSimResult(null); }}
                >
                  1. Single Folio Posting (Kasir)
                </button>
                <button
                  type="button"
                  className={`erp-btn ${simScenario === 'CHECK_IN_BATCH' ? 'erp-btn-primary' : ''}`}
                  style={{ fontSize: 11, textAlign: 'center', justifyContent: 'center' }}
                  onClick={() => { setSimScenario('CHECK_IN_BATCH'); setSimResult(null); }}
                >
                  2. Check-In Hook (Always Charge)
                </button>
                <button
                  type="button"
                  className={`erp-btn ${simScenario === 'NIGHT_AUDIT_BATCH' ? 'erp-btn-primary' : ''}`}
                  style={{ fontSize: 11, textAlign: 'center', justifyContent: 'center' }}
                  onClick={() => { setSimScenario('NIGHT_AUDIT_BATCH'); setSimResult(null); }}
                >
                  3. Night Audit Hook (Reoccurring)
                </button>
              </div>

              {/* Scenario 1 Parameters */}
              {simScenario === 'SINGLE_POST' && (
                <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 8, padding: 14, marginBottom: 16 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                    <div>
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Pilih Layanan Extra Charge</label>
                      <select
                        className="erp-select"
                        value={simChargeAlias}
                        onChange={e => setSimChargeAlias(e.target.value)}
                      >
                        {items.filter(i => i.is_active).map(i => (
                          <option key={i.alias} value={i.alias}>
                            {i.alias} - {i.name} (Rp {i.total_rate?.toLocaleString('id-ID')})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Nomor Folio Tamu</label>
                      <input
                        className="erp-input"
                        value={simFolioId}
                        onChange={e => setSimFolioId(e.target.value)}
                        placeholder="FOLIO-8801"
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                    <div>
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Jumlah (Qty)</label>
                      <input
                        type="number"
                        className="erp-input"
                        value={simQty}
                        min={1}
                        onChange={e => setSimQty(Number(e.target.value) || 1)}
                      />
                    </div>
                    <div>
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Tanggal Operasional</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={simBusinessDate}
                        onChange={e => setSimBusinessDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Voucher No (Khusus Manual)</label>
                      <input
                        className="erp-input"
                        placeholder="Input manual bon jika Private Manual..."
                        value={simManualVoucher}
                        onChange={e => setSimManualVoucher(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Scenario 2 Parameters */}
              {simScenario === 'CHECK_IN_BATCH' && (
                <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 8, padding: 14, marginBottom: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)', marginBottom: 8 }}>
                    Simulasi Otomatisasi Check-In:
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 12 }}>
                    Saat tamu check-in, sistem otomatis mencari seluruh layanan aktif yang memiliki bendera <code>is_always_charge = True</code> (seperti retribusi City Tax flat) dan langsung mencatatkannya ke folio.
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Folio Tamu Baru Check-In</label>
                      <input
                        className="erp-input"
                        value={simFolioId}
                        onChange={e => setSimFolioId(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Tanggal Check-In</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={simBusinessDate}
                        onChange={e => setSimBusinessDate(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Scenario 3 Parameters */}
              {simScenario === 'NIGHT_AUDIT_BATCH' && (
                <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 8, padding: 14, marginBottom: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)', marginBottom: 8 }}>
                    Simulasi Batch Job Night Audit:
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 12 }}>
                    Proses audit malam akan mengevaluasi seluruh tamu yang berstatus <em>In-House</em>. Setiap tamu yang memiliki fasilitas berulang (seperti Extra Bed) akan otomatis diposting transaksinya untuk tanggal operasional tersebut.
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Tanggal Night Audit</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={simBusinessDate}
                        onChange={e => setSimBusinessDate(e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <div style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 600, marginTop: 14 }}>
                        4 Kamar In-House Aktif diuji coba (Kamar 101, 102, 103, 104)
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Run Button */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleRunSimulation}
                  disabled={simRunning}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 18px' }}
                >
                  <Play size={14} />
                  {simRunning ? 'Memproses Simulasi...' : 'Jalankan Simulasi Posting'}
                </button>
              </div>

              {/* Simulation Results Output */}
              {simResult && (
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle size={15} color="#10B981" />
                      <span>Hasil Eksekusi Simulasi ({simResult.scenario})</span>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand)' }}>
                      Grand Total Tagihan: Rp {simResult.summary?.grand_total?.toLocaleString('id-ID')}
                    </span>
                  </div>

                  {simResult.postings?.length === 0 ? (
                    <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-sub)', fontSize: 12 }}>
                      Tidak ada postingan yang dihasilkan untuk kriteria skenario ini.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {simResult.postings.map((p: FolioPostingResult, idx: number) => (
                        <div
                          key={idx}
                          style={{
                            backgroundColor: 'var(--card-bg)',
                            border: '1px solid var(--border)',
                            borderRadius: 8,
                            padding: '12px 14px'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{
                                padding: '2px 6px',
                                borderRadius: 4,
                                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                                color: 'var(--brand)',
                                fontSize: 11,
                                fontWeight: 700
                              }}>
                                {p.charge_alias}
                              </span>
                              <span style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: 13 }}>
                                {p.charge_name}
                              </span>
                              {p.room_number && (
                                <span className="chip chip-info" style={{ fontSize: 10 }}>
                                  Kamar {p.room_number} &middot; {p.guest_name}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--brand)' }}>
                              Rp {p.grand_total?.toLocaleString('id-ID')}
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, fontSize: 11, color: 'var(--text-sub)' }}>
                            <div>
                              <strong>Folio:</strong> {p.folio_id}
                            </div>
                            <div>
                              <strong>No. Voucher:</strong>{' '}
                              <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#10B981' }}>
                                {p.voucher_no || '(Tanpa Voucher)'}
                              </span>
                            </div>
                            <div>
                              <strong>Qty:</strong> {p.qty}x (Rp {p.base_rate?.toLocaleString('id-ID')})
                            </div>
                            <div>
                              <strong>Subtotal:</strong> Rp {p.subtotal?.toLocaleString('id-ID')}
                            </div>
                            <div>
                              <strong>Pajak ({Object.keys(p.taxes || {}).join(', ') || '0%'}):</strong> Rp {p.total_tax?.toLocaleString('id-ID')}
                            </div>
                            <div>
                              <strong>Tipe Akun:</strong> {p.accounting_type}
                            </div>
                          </div>

                          {p.notes && (
                            <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 6, fontStyle: 'italic' }}>
                              Catatan: {p.notes}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}

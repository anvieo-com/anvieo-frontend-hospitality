'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Percent, DollarSign, RefreshCw, Save, CheckCircle, AlertCircle,
  X, Check, Layers, Clock, ShieldAlert, ArrowRight, Play,
  HelpCircle, Settings, Plus, Trash2, Sliders, Calendar,
  TrendingUp, Users, Info, ChevronRight, Eye, CheckSquare, Square
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface AdvanceSettings {
  apply_on_rack_rate: boolean;
  apply_after_discount: boolean;
  cascade_after_taxes: string[];
}

interface TaxItem {
  code: string;
  caption: string;
  is_active: boolean;
  exempt_after_days: number;
  apply_on_extra_adult: boolean;
  apply_on_extra_child: boolean;
  rate_type: 'PERCENT' | 'AMOUNT';
  rate_value: number;
  apply_on_pax: boolean;
  advance: AdvanceSettings;
}

interface SlabTier {
  from_amount: number;
  to_amount: number | null | string;
  tax_rates: Record<string, number>;
}

interface RentalTaxSetting {
  id?: string;
  tenant_id?: string;
  enable_slab_tax: boolean;
  effective_date: string;
  status: 'active' | 'pending_audit' | 'archived';
  taxes_json: TaxItem[];
  slabs_json: SlabTier[];
  notes?: string | null;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface TaxAuditLog {
  id: string;
  action: string;
  effective_date: string;
  executed_at: string;
  executed_by?: string | null;
  snapshot_json: any;
  remarks?: string | null;
}

interface SimulationDetail {
  code: string;
  caption: string;
  is_exempt: boolean;
  rate_type: string;
  applied_rate: number;
  base_amount: number;
  cascaded_amount: number;
  tax_amount: number;
  calculation_trace: string;
}

interface SimulationResult {
  taxes: Record<string, number>;
  tax_details: SimulationDetail[];
  total_tax: number;
  net_room_charge: number;
  total_extra_charges: number;
  grand_total: number;
  slab_matched_tier?: any;
}

const DEFAULT_TAXES: TaxItem[] = [
  {
    code: 'TAX1',
    caption: 'Pajak Daerah (PB1 / PHR)',
    is_active: true,
    exempt_after_days: 0,
    apply_on_extra_adult: true,
    apply_on_extra_child: true,
    rate_type: 'PERCENT',
    rate_value: 10.0,
    apply_on_pax: false,
    advance: { apply_on_rack_rate: false, apply_after_discount: true, cascade_after_taxes: [] }
  },
  {
    code: 'TAX2',
    caption: 'Service Charge',
    is_active: true,
    exempt_after_days: 0,
    apply_on_extra_adult: true,
    apply_on_extra_child: true,
    rate_type: 'PERCENT',
    rate_value: 5.0,
    apply_on_pax: false,
    advance: { apply_on_rack_rate: false, apply_after_discount: true, cascade_after_taxes: [] }
  },
  {
    code: 'TAX3',
    caption: 'Luxury Tax',
    is_active: false,
    exempt_after_days: 0,
    apply_on_extra_adult: false,
    apply_on_extra_child: false,
    rate_type: 'PERCENT',
    rate_value: 0.0,
    apply_on_pax: false,
    advance: { apply_on_rack_rate: false, apply_after_discount: true, cascade_after_taxes: [] }
  },
  {
    code: 'TAX4',
    caption: 'Pajak Tambahan',
    is_active: false,
    exempt_after_days: 0,
    apply_on_extra_adult: false,
    apply_on_extra_child: false,
    rate_type: 'PERCENT',
    rate_value: 0.0,
    apply_on_pax: false,
    advance: { apply_on_rack_rate: false, apply_after_discount: true, cascade_after_taxes: [] }
  }
];

export default function RentalTaxPage() {
  const { canCreate, canUpdate } = usePerm('/hotel/configuration/tax-info');

  // ── Tabs ───────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<'general' | 'info' | 'slab' | 'simulator' | 'history'>('general');

  // ── Server State ───────────────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [activeConfig, setActiveConfig] = useState<RentalTaxSetting | null>(null);
  const [pendingConfig, setPendingConfig] = useState<RentalTaxSetting | null>(null);
  const [isNightAuditPending, setIsNightAuditPending] = useState(false);
  const [historyList, setHistoryList] = useState<TaxAuditLog[]>([]);

  // ── Editable Working Form State ───────────────────────────
  const [effectiveDate, setEffectiveDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [enableSlabTax, setEnableSlabTax] = useState<boolean>(false);
  const [taxes, setTaxes] = useState<TaxItem[]>(DEFAULT_TAXES);
  const [slabs, setSlabs] = useState<SlabTier[]>([]);
  const [formNotes, setFormNotes] = useState<string>('');

  // ── Advance Settings Modal State ──────────────────────────
  const [editingAdvanceTaxCode, setEditingAdvanceTaxCode] = useState<string | null>(null);

  // ── Save Confirmation Modal State ─────────────────────────
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [saveApplyMode, setSaveApplyMode] = useState<'night_audit' | 'immediate'>('night_audit');
  const [saving, setSaving] = useState(false);

  // ── History Detail Modal ──────────────────────────────────
  const [inspectHistory, setInspectHistory] = useState<TaxAuditLog | null>(null);

  // ── Interactive Simulation State ──────────────────────────
  const [simRackRate, setSimRackRate] = useState<number>(1000000);
  const [simRoomRate, setSimRoomRate] = useState<number>(900000);
  const [simDiscount, setSimDiscount] = useState<number>(100000);
  const [simStayDay, setSimStayDay] = useState<number>(1);
  const [simPaxAdult, setSimPaxAdult] = useState<number>(2);
  const [simPaxChild, setSimPaxChild] = useState<number>(0);
  const [simExtraAdult, setSimExtraAdult] = useState<number>(50000);
  const [simExtraChild, setSimExtraChild] = useState<number>(0);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [simulating, setSimulating] = useState(false);

  // ── Toast Notification ────────────────────────────────────
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Fetch Server Data ──────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{
        active_config: RentalTaxSetting;
        pending_config: RentalTaxSetting | null;
        is_night_audit_pending: boolean;
        history: TaxAuditLog[];
      }>('/hotel-config/tax-info');

      if (res) {
        setActiveConfig(res.active_config);
        setPendingConfig(res.pending_config);
        setIsNightAuditPending(res.is_night_audit_pending);
        setHistoryList(res.history || []);

        // Load into working form (load pending if available to edit, otherwise active)
        const source = res.pending_config || res.active_config;
        if (source) {
          setEnableSlabTax(source.enable_slab_tax || false);
          setEffectiveDate(source.effective_date || new Date().toISOString().split('T')[0]);
          setFormNotes(source.notes || '');

          // Normalize taxes_json
          if (Array.isArray(source.taxes_json) && source.taxes_json.length > 0) {
            const merged = DEFAULT_TAXES.map(def => {
              const found = source.taxes_json.find(t => t.code === def.code);
              return found ? { ...def, ...found, advance: { ...def.advance, ...(found.advance || {}) } } : def;
            });
            setTaxes(merged);
          } else {
            setTaxes(DEFAULT_TAXES);
          }

          // Normalize slabs_json
          if (Array.isArray(source.slabs_json)) {
            setSlabs(source.slabs_json);
          } else {
            setSlabs([]);
          }
        }
      }
    } catch (err: any) {
      console.error('Failed to load tax configuration:', err);
      notify(apiErrorMessage(err, 'Gagal memuat konfigurasi pajak kamar'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Update Single Tax Field Helper ────────────────────────
  const updateTax = (code: string, fields: Partial<TaxItem>) => {
    setTaxes(prev => prev.map(t => (t.code === code ? { ...t, ...fields } : t)));
  };

  const updateTaxAdvance = (code: string, advanceFields: Partial<AdvanceSettings>) => {
    setTaxes(prev =>
      prev.map(t => (t.code === code ? { ...t, advance: { ...t.advance, ...advanceFields } } : t))
    );
  };

  // ── Slab Management ───────────────────────────────────────
  const addSlabTier = () => {
    const lastTier = slabs[slabs.length - 1];
    const nextFrom = lastTier && lastTier.to_amount ? Number(lastTier.to_amount) + 1 : 0;
    setSlabs([
      ...slabs,
      {
        from_amount: nextFrom,
        to_amount: '',
        tax_rates: { TAX1: 10, TAX2: 5, TAX3: 0, TAX4: 0 }
      }
    ]);
  };

  const removeSlabTier = (index: number) => {
    setSlabs(slabs.filter((_, i) => i !== index));
  };

  const updateSlabField = (index: number, field: 'from_amount' | 'to_amount', value: any) => {
    setSlabs(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const updateSlabTaxRate = (index: number, taxCode: string, rate: number) => {
    setSlabs(prev => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        tax_rates: { ...(copy[index].tax_rates || {}), [taxCode]: rate }
      };
      return copy;
    });
  };

  // ── Save Configuration ────────────────────────────────────
  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const payload = {
        enable_slab_tax: enableSlabTax,
        effective_date: effectiveDate,
        apply_mode: saveApplyMode,
        taxes: taxes.map(t => ({
          ...t,
          rate_value: Number(t.rate_value) || 0,
          exempt_after_days: Number(t.exempt_after_days) || 0
        })),
        slabs: slabs.map(s => ({
          from_amount: Number(s.from_amount) || 0,
          to_amount: s.to_amount === '' || s.to_amount === null || Number(s.to_amount) === -1 ? null : Number(s.to_amount),
          tax_rates: s.tax_rates || {}
        })),
        notes: formNotes
      };

      const res = await api.post<{ status: string; message: string }>('/hotel-config/tax-info', payload);
      notify(apiErrorMessage(res, 'Konfigurasi pajak berhasil disimpan'), true);
      setIsSaveModalOpen(false);
      fetchData();
    } catch (err: any) {
      console.error('Save error:', err);
      notify(apiErrorMessage(err, 'Gagal menyimpan konfigurasi pajak'), false);
    } finally {
      setSaving(false);
    }
  };

  // ── Manual Activate Pending Config ────────────────────────
  const handleActivatePending = async () => {
    if (!confirm('Apakah Anda yakin ingin mengaktifkan konfigurasi pending ini sekarang tanpa menunggu Night Audit?')) return;
    setLoading(true);
    try {
      const res = await api.post<{ status: string; message: string }>('/hotel-config/tax-info/activate', {});
      notify(apiErrorMessage(res, 'Konfigurasi pajak berhasil diaktifkan menjadi konfigurasi resmi.'), true);
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal mengaktifkan konfigurasi pending'), false);
    } finally {
      setLoading(false);
    }
  };

  // ── Run Real-Time Simulation ──────────────────────────────
  const runSimulation = async () => {
    setSimulating(true);
    try {
      const payload = {
        rack_rate: simRackRate,
        room_rate: simRoomRate,
        discount_amount: simDiscount,
        stay_day: simStayDay,
        pax_adult: simPaxAdult,
        pax_child: simPaxChild,
        extra_adult_charge: simExtraAdult,
        extra_child_charge: simExtraChild,
        enable_slab_tax: enableSlabTax,
        taxes: taxes,
        slabs: slabs.map(s => ({
          from_amount: Number(s.from_amount) || 0,
          to_amount: s.to_amount === '' || s.to_amount === null || Number(s.to_amount) === -1 ? null : Number(s.to_amount),
          tax_rates: s.tax_rates || {}
        }))
      };

      const res = await api.post<SimulationResult>('/hotel-config/tax-info/simulate', payload);
      setSimResult(res);
      notify('Kalkulasi simulasi berhasil dieksekusi', true);
    } catch (err: any) {
      console.error('Simulation error:', err);
      notify(apiErrorMessage(err, 'Gagal mengeksekusi simulasi'), false);
    } finally {
      setSimulating(false);
    }
  };

  // Auto-run simulation on tab switch if not already done
  useEffect(() => {
    if (activeTab === 'simulator' && !simResult) {
      runSimulation();
    }
  }, [activeTab]);

  const activeTaxCount = useMemo(() => taxes.filter(t => t.is_active && t.caption.trim()).length, [taxes]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat konfigurasi pajak kamar..." />

      {/* Toast Alert */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 10050 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />} {toast.msg}
        </div>
      )}

      {/* ── 1. Top Bar ────────────────────────────────────────── */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Percent size={18} color="var(--brand)" />
            <span>Rental Tax Configuration (Pajak Kamar)</span>
            <span className="chip chip-info" style={{ fontSize: 10, padding: '2px 8px' }}>
              PMS Hotel Standard
            </span>
          </div>
          <div className="erp-topbar-sub">
            Hotel Configuration &middot; Tariff Information &middot; Konfigurasi Pajak Sewa Kamar, Delayed Night Audit, Cascading &amp; Slab Tax
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchData} title="Muat ulang data konfigurasi">
            <RefreshCw size={14} /> Muat Ulang
          </button>
          <button
            className="erp-btn"
            onClick={() => {
              setActiveTab('simulator');
              runSimulation();
            }}
            title="Buka simulator kalkulasi pajak kamar"
          >
            <Play size={14} color="var(--brand)" /> Simulasi Cepat
          </button>
          <button
            className="erp-btn erp-btn-primary"
            onClick={() => setIsSaveModalOpen(true)}
            disabled={!canUpdate}
            title="Simpan konfigurasi pajak kamar"
          >
            <Save size={14} /> Simpan Konfigurasi
          </button>
        </div>
      </div>

      {/* ── 2. Scrollable Body ─────────────────────────────────── */}
      <div className="erp-scroll" style={{ padding: '16px 24px' }}>

        {/* Night Audit Pending Notice Banner */}
        {isNightAuditPending && pendingConfig && (
          <div
            className="erp-card"
            style={{
              padding: '14px 18px',
              marginBottom: 16,
              background: 'rgba(245, 158, 11, 0.08)',
              borderColor: 'rgba(245, 158, 11, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: 'rgba(245, 158, 11, 0.18)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#f59e0b',
                  flexShrink: 0
                }}
              >
                <Clock size={20} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                  Perubahan Tarif Pajak Menunggu Proses Night Audit
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Struktur pajak baru dijadwalkan mulai berlaku pada{' '}
                  <strong style={{ color: 'var(--brand)' }}>{pendingConfig.effective_date}</strong>. Reservasi aktif hari ini tetap menggunakan struktur berjalan sampai Night Audit selesai.
                </div>
              </div>
            </div>

            <button
              className="erp-btn"
              style={{
                borderColor: '#f59e0b',
                color: '#f59e0b',
                fontWeight: 600,
                fontSize: 11,
                padding: '6px 12px'
              }}
              onClick={handleActivatePending}
              title="Aktivasi langsung struktur pending tanpa menunggu Night Audit"
            >
              Aktivasi Sekarang (Manual Override)
            </button>
          </div>
        )}

        {/* Tab Navigation Navigation Bar */}
        <div
          style={{
            display: 'flex',
            gap: 4,
            borderBottom: '1px solid var(--border)',
            marginBottom: 18
          }}
        >
          {[
            { id: 'general', label: '1. General Settings', icon: Settings },
            { id: 'info', label: '2. Tax Information & Rates', icon: DollarSign },
            { id: 'slab', label: `3. Slab Tax (${enableSlabTax ? 'Aktif' : 'Non-Aktif'})`, icon: Sliders },
            { id: 'simulator', label: '4. Kalkulator & Simulasi', icon: Play },
            { id: 'history', label: `5. Riwayat & Audit Log (${historyList.length})`, icon: Clock }
          ].map(tab => {
            const IconComp = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 18px',
                  fontSize: 13,
                  fontWeight: isSelected ? 700 : 500,
                  color: isSelected ? 'var(--brand)' : 'var(--text-sub)',
                  borderBottom: isSelected ? '2px solid var(--brand)' : '2px solid transparent',
                  background: 'transparent',
                  borderTop: 'none',
                  borderLeft: 'none',
                  borderRight: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.15s'
                }}
              >
                <IconComp size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── TAB 1: GENERAL SETTINGS ────────────────────────── */}
        {activeTab === 'general' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* KPI Overview Strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              <div className="erp-card" style={{ padding: '14px 16px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                  Pajak Aktif
                </div>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
                  {activeTaxCount} / 4
                </div>
                <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 2, fontWeight: 600 }}>
                  Entitas Pajak Diberlakukan
                </div>
              </div>

              <div className="erp-card" style={{ padding: '14px 16px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                  Model Perhitungan
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main)', marginTop: 8 }}>
                  {enableSlabTax ? 'Slab Tax (Bertingkat)' : 'Flat Rate Standar'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  {enableSlabTax ? `${slabs.length} tingkatan tier nominal` : 'Tarif persentase / nominal flat'}
                </div>
              </div>

              <div className="erp-card" style={{ padding: '14px 16px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                  Status Konfigurasi
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
                  <span className={`chip ${isNightAuditPending ? 'chip-warning' : 'chip-success'}`} style={{ fontSize: 12 }}>
                    {isNightAuditPending ? 'Pending Night Audit' : 'Aktif Resmi'}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                  Tanggal Efektif: {effectiveDate}
                </div>
              </div>
            </div>

            {/* General Settings Form Table Card */}
            <div className="erp-card">
              <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Settings size={15} />
                  <span>Pengaturan Umum Pajak Kamar (General Settings)</span>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  Pajak yang tidak digunakan cukup nonaktifkan atau kosongkan labelnya.
                </span>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 80, textAlign: 'center' }}>Aktif</th>
                      <th style={{ width: 100 }}>Kode</th>
                      <th style={{ minWidth: 220 }}>Tax Caption (Nama Pajak)</th>
                      <th style={{ minWidth: 160 }}>Exempt After (Hari)</th>
                      <th style={{ minWidth: 200, textAlign: 'center' }}>Apply Tax On (Biaya Tambahan)</th>
                      <th style={{ minWidth: 140 }}>Matriks Lanjutan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {taxes.map(tax => (
                      <tr key={tax.code} style={{ opacity: tax.is_active ? 1 : 0.65 }}>
                        <td style={{ textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={tax.is_active}
                            onChange={e => updateTax(tax.code, { is_active: e.target.checked })}
                            style={{ cursor: 'pointer', width: 16, height: 16 }}
                          />
                        </td>
                        <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                          {tax.code}
                        </td>
                        <td>
                          <input
                            className="erp-input"
                            value={tax.caption}
                            onChange={e => updateTax(tax.code, { caption: e.target.value })}
                            placeholder={`Contoh: ${tax.code === 'TAX1' ? 'Pajak Daerah PB1' : tax.code === 'TAX2' ? 'Service Charge' : 'Luxury Tax'}`}
                            disabled={!tax.is_active}
                          />
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <input
                              className="erp-input"
                              type="number"
                              min={0}
                              style={{ width: 80 }}
                              value={tax.exempt_after_days}
                              onChange={e => updateTax(tax.code, { exempt_after_days: parseInt(e.target.value) || 0 })}
                              disabled={!tax.is_active}
                            />
                            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                              {tax.exempt_after_days > 0 ? `Hari ke-${tax.exempt_after_days + 1} bebas` : 'Tanpa bebas'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'center', gap: 14, alignItems: 'center' }}>
                            <label
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                fontSize: 12,
                                cursor: tax.is_active ? 'pointer' : 'default'
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={tax.apply_on_extra_adult}
                                onChange={e => updateTax(tax.code, { apply_on_extra_adult: e.target.checked })}
                                disabled={!tax.is_active}
                              />
                              Extra Adult
                            </label>
                            <label
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                fontSize: 12,
                                cursor: tax.is_active ? 'pointer' : 'default'
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={tax.apply_on_extra_child}
                                onChange={e => updateTax(tax.code, { apply_on_extra_child: e.target.checked })}
                                disabled={!tax.is_active}
                              />
                              Extra Child
                            </label>
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ height: 28, fontSize: 11, padding: '0 10px', display: 'flex', alignItems: 'center', gap: 6 }}
                            onClick={() => setEditingAdvanceTaxCode(tax.code)}
                            disabled={!tax.is_active}
                          >
                            <Sliders size={12} />
                            <span>Advance Matrix</span>
                            {tax.advance.cascade_after_taxes.length > 0 && (
                              <span className="chip chip-purple" style={{ fontSize: 9, padding: '1px 5px' }}>
                                Cascading ({tax.advance.cascade_after_taxes.join(', ')})
                              </span>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Enable Slab Tax Toggle Card */}
            <div className="erp-card" style={{ padding: '16px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        fontSize: 14,
                        fontWeight: 700,
                        color: 'var(--text-main)',
                        cursor: 'pointer'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={enableSlabTax}
                        onChange={e => setEnableSlabTax(e.target.checked)}
                        style={{ width: 18, height: 18, cursor: 'pointer' }}
                      />
                      Aktifkan Skema Tarif Bertingkat (Enable Slab Tax)
                    </label>
                    <span className={`chip ${enableSlabTax ? 'chip-success' : 'chip-warning'}`}>
                      {enableSlabTax ? 'Slab Tax Aktif' : 'Non-Aktif'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 6, maxWidth: 680 }}>
                    Centang jika regulasi daerah atau hotel Anda menerapkan tarif pajak yang berbeda berdasarkan nominal harga kamar (contoh: Kamar &le; Rp 500.000 tarif 5%, di atas Rp 500.000 tarif 10%). Anda dapat mengatur rentang harga pada tab <strong>3. Slab Tax</strong>.
                  </div>
                </div>

                {enableSlabTax && (
                  <button
                    className="erp-btn erp-btn-primary"
                    style={{ fontSize: 11, padding: '6px 14px' }}
                    onClick={() => setActiveTab('slab')}
                  >
                    Kelola Rentang Slab &rarr;
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: TAX INFORMATION & RATES ─────────────────── */}
        {activeTab === 'info' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Start Date & Night Audit Advisory */}
            <div className="erp-card" style={{ padding: '16px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Calendar size={18} color="var(--brand)" />
                  <div>
                    <label className="erp-label" style={{ marginBottom: 2 }}>
                      Start Date (Tanggal Mulai Berlaku) *
                    </label>
                    <input
                      type="date"
                      className="erp-input"
                      style={{ width: 180 }}
                      value={effectiveDate}
                      onChange={e => setEffectiveDate(e.target.value)}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 14px',
                    background: 'var(--surface)',
                    border: '1px dashed var(--border)',
                    borderRadius: 8,
                    maxWidth: 520
                  }}
                >
                  <Info size={18} color="var(--brand)" style={{ flexShrink: 0 }} />
                  <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                    <strong>Ketentuan Night Audit PMS:</strong> Perubahan konfigurasi pajak bersifat delayed dan baru akan aktif efektif setelah proses Night Audit dijalankan pada tanggal berlaku.
                  </div>
                </div>
              </div>
            </div>

            {/* Rates Table */}
            <div className="erp-card">
              <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <DollarSign size={15} />
                  <span>Daftar Nilai Tarif Pajak Kamar (Flat Rates)</span>
                </div>
                {enableSlabTax && (
                  <span className="chip chip-purple" style={{ fontSize: 11 }}>
                    Slab Tax Aktif: Tarif di bawah menjadi fallback jika harga kamar di luar rentang slab
                  </span>
                )}
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 80 }}>Kode</th>
                      <th style={{ minWidth: 200 }}>Nama Pajak (Caption)</th>
                      <th style={{ width: 160 }}>Tipe Tarif</th>
                      <th style={{ width: 160 }}>Nilai Tarif</th>
                      <th style={{ width: 130, textAlign: 'center' }}>Apply On Pax</th>
                      <th style={{ minWidth: 200 }}>Advance Settings Summary</th>
                      <th style={{ width: 100, textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {taxes.map(tax => (
                      <tr key={tax.code} style={{ opacity: tax.is_active ? 1 : 0.6 }}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                          {tax.code}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                            {tax.caption || <span style={{ color: 'var(--text-faint)' }}>(Belum diberi nama)</span>}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                            {tax.is_active ? 'Aktif' : 'Non-Aktif'} &middot;{' '}
                            {tax.exempt_after_days > 0 ? `Bebas hari ke-${tax.exempt_after_days + 1}` : 'Tidak pernah exempt'}
                          </div>
                        </td>
                        <td>
                          <select
                            className="erp-select"
                            value={tax.rate_type}
                            onChange={e => updateTax(tax.code, { rate_type: e.target.value as any })}
                            disabled={!tax.is_active}
                          >
                            <option value="PERCENT">% (Persentase)</option>
                            <option value="AMOUNT">Fixed Amount (Nominal Rp)</option>
                          </select>
                        </td>
                        <td>
                          <div style={{ position: 'relative' }}>
                            <input
                              className="erp-input"
                              type="number"
                              step="0.01"
                              min="0"
                              value={tax.rate_value}
                              onChange={e => updateTax(tax.code, { rate_value: parseFloat(e.target.value) || 0 })}
                              disabled={!tax.is_active}
                              style={{ paddingRight: 32 }}
                            />
                            <span
                              style={{
                                position: 'absolute',
                                right: 10,
                                top: '50%',
                                transform: 'translateY(-50%)',
                                fontSize: 11,
                                color: 'var(--text-sub)',
                                fontWeight: 700
                              }}
                            >
                              {tax.rate_type === 'PERCENT' ? '%' : 'Rp'}
                            </span>
                          </div>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: tax.is_active ? 'pointer' : 'default', fontSize: 12 }}>
                            <input
                              type="checkbox"
                              checked={tax.apply_on_pax}
                              onChange={e => updateTax(tax.code, { apply_on_pax: e.target.checked })}
                              disabled={!tax.is_active}
                            />
                            Per Tamu
                          </label>
                        </td>
                        <td>
                          <div style={{ fontSize: 11, display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <div>
                              Basis: <strong>{tax.advance.apply_on_rack_rate ? 'Rack Rate' : 'Room Rate'}</strong> &middot;{' '}
                              <strong>{tax.advance.apply_after_discount ? 'After Disc' : 'Before Disc'}</strong>
                            </div>
                            {tax.advance.cascade_after_taxes.length > 0 ? (
                              <div style={{ color: 'var(--brand)', fontWeight: 600 }}>
                                + Cascading dari: {tax.advance.cascade_after_taxes.join(', ')}
                              </div>
                            ) : (
                              <div style={{ color: 'var(--text-faint)' }}>Tanpa cascading</div>
                            )}
                          </div>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ height: 28, fontSize: 11, padding: '0 8px' }}
                            onClick={() => setEditingAdvanceTaxCode(tax.code)}
                            disabled={!tax.is_active}
                          >
                            <Sliders size={12} /> Ubah
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 3: SLAB TAX (BERTINGKAT) ────────────────────── */}
        {activeTab === 'slab' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {!enableSlabTax ? (
              <div
                className="erp-card"
                style={{ padding: 48, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    background: 'rgba(245, 158, 11, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#f59e0b'
                  }}
                >
                  <Sliders size={24} />
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                  Fitur Slab Tax Saat Ini Sedang Non-Aktif
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-sub)', maxWidth: 460 }}>
                  Aktifkan fitur Slab Tax untuk mengonfigurasi tingkatan tarif pajak kamar bertingkat berdasarkan rentang nominal harga kamar per malam.
                </div>
                <button
                  className="erp-btn erp-btn-primary"
                  style={{ marginTop: 8 }}
                  onClick={() => setEnableSlabTax(true)}
                >
                  Aktifkan Skema Slab Tax
                </button>
              </div>
            ) : (
              <div className="erp-card">
                <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Sliders size={15} />
                    <span>Tingkatan Rentang Harga Kamar (Slab Tiers)</span>
                  </div>
                  <button className="erp-btn erp-btn-primary" style={{ fontSize: 11, height: 28 }} onClick={addSlabTier}>
                    <Plus size={13} /> Tambah Tier Slab
                  </button>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th style={{ width: 60, textAlign: 'center' }}>Tier</th>
                        <th style={{ width: 160 }}>Dari Nominal (From Rp)</th>
                        <th style={{ width: 180 }}>Sampai Nominal (To Rp)</th>
                        {taxes.filter(t => t.is_active && t.caption).map(t => (
                          <th key={t.code} style={{ minWidth: 120 }}>
                            {t.caption} ({t.rate_type === 'PERCENT' ? '%' : 'Rp'})
                          </th>
                        ))}
                        <th style={{ width: 70, textAlign: 'center' }}>Hapus</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slabs.length === 0 ? (
                        <tr>
                          <td colSpan={3 + taxes.filter(t => t.is_active && t.caption).length + 1} style={{ textAlign: 'center', padding: 36, color: 'var(--text-faint)' }}>
                            Belum ada rentang slab yang ditentukan. Klik <strong>+ Tambah Tier Slab</strong> untuk membuat rentang pertama.
                          </td>
                        </tr>
                      ) : (
                        slabs.map((slab, idx) => (
                          <tr key={idx}>
                            <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--brand)' }}>
                              #{idx + 1}
                            </td>
                            <td>
                              <input
                                className="erp-input"
                                type="number"
                                min={0}
                                value={slab.from_amount}
                                onChange={e => updateSlabField(idx, 'from_amount', parseFloat(e.target.value) || 0)}
                              />
                            </td>
                            <td>
                              <input
                                className="erp-input"
                                type="number"
                                placeholder="Kosongkan untuk Tak Hingga"
                                value={slab.to_amount ?? ''}
                                onChange={e => updateSlabField(idx, 'to_amount', e.target.value)}
                              />
                              <span style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                                {slab.to_amount === '' || slab.to_amount === null || Number(slab.to_amount) === -1
                                  ? 'Batas Tak Hingga (Infinite Limit)'
                                  : `Hingga Rp ${Number(slab.to_amount).toLocaleString('id-ID')}`}
                              </span>
                            </td>
                            {taxes.filter(t => t.is_active && t.caption).map(t => (
                              <td key={t.code}>
                                <input
                                  className="erp-input"
                                  type="number"
                                  step="0.01"
                                  value={slab.tax_rates?.[t.code] ?? t.rate_value}
                                  onChange={e => updateSlabTaxRate(idx, t.code, parseFloat(e.target.value) || 0)}
                                />
                              </td>
                            ))}
                            <td style={{ textAlign: 'center' }}>
                              <button
                                type="button"
                                className="erp-btn-icon"
                                style={{ color: '#ef4444' }}
                                onClick={() => removeSlabTier(idx)}
                                title="Hapus tier slab ini"
                              >
                                <Trash2 size={13} />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="erp-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                    Tips: Sistem mengevaluasi rentang secara urut. Untuk tier tertinggi, kosongkan kolom batas atas.
                  </span>
                  <button className="erp-btn" style={{ fontSize: 11, height: 28 }} onClick={addSlabTier}>
                    <Plus size={13} /> Tambah Tier
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 4: INTERACTIVE SIMULATOR & TESTER ───────────── */}
        {activeTab === 'simulator' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 420px) 1fr', gap: 16 }}>
            {/* Left Column: Inputs Form */}
            <div className="erp-card" style={{ padding: '16px 20px', height: 'fit-content' }}>
              <div className="erp-card-header" style={{ margin: '-16px -20px 16px -20px', padding: '12px 18px' }}>
                <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Play size={15} color="var(--brand)" />
                  <span>Parameter Simulasi Kamar</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Rack Rate (Harga Dasar Resmi) Rp</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={simRackRate}
                    onChange={e => setSimRackRate(parseFloat(e.target.value) || 0)}
                  />
                </div>

                <div>
                  <label className="erp-label">Room Rate Aktual (Sebelum Diskon) Rp</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={simRoomRate}
                    onChange={e => setSimRoomRate(parseFloat(e.target.value) || 0)}
                  />
                </div>

                <div>
                  <label className="erp-label">Potongan Harga / Diskon Rp</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={simDiscount}
                    onChange={e => setSimDiscount(parseFloat(e.target.value) || 0)}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="erp-label">Hari Menginap (Stay Day)</label>
                    <input
                      type="number"
                      min={1}
                      className="erp-input"
                      value={simStayDay}
                      onChange={e => setSimStayDay(parseInt(e.target.value) || 1)}
                    />
                  </div>
                  <div>
                    <label className="erp-label">Jumlah Tamu Dewasa</label>
                    <input
                      type="number"
                      min={1}
                      className="erp-input"
                      value={simPaxAdult}
                      onChange={e => setSimPaxAdult(parseInt(e.target.value) || 1)}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="erp-label">Biaya Extra Adult Rp</label>
                    <input
                      type="number"
                      min={0}
                      className="erp-input"
                      value={simExtraAdult}
                      onChange={e => setSimExtraAdult(parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div>
                    <label className="erp-label">Biaya Extra Child Rp</label>
                    <input
                      type="number"
                      min={0}
                      className="erp-input"
                      value={simExtraChild}
                      onChange={e => setSimExtraChild(parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  style={{ width: '100%', marginTop: 8, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                  onClick={runSimulation}
                  disabled={simulating}
                >
                  <Play size={14} /> {simulating ? 'Menghitung...' : 'Hitung Pajak Sekarang'}
                </button>
              </div>
            </div>

            {/* Right Column: Results & Trace */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Summary KPIs */}
              {simResult && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                  <div className="erp-card" style={{ padding: '12px 14px' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                      Net Room Charge
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
                      Rp {simResult.net_room_charge.toLocaleString('id-ID')}
                    </div>
                  </div>

                  <div className="erp-card" style={{ padding: '12px 14px' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                      Extra Charges
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
                      Rp {simResult.total_extra_charges.toLocaleString('id-ID')}
                    </div>
                  </div>

                  <div className="erp-card" style={{ padding: '12px 14px', background: 'rgba(59, 130, 246, 0.06)', borderColor: 'rgba(59, 130, 246, 0.3)' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--brand)', textTransform: 'uppercase' }}>
                      Total Rental Tax
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--brand)', marginTop: 4 }}>
                      Rp {simResult.total_tax.toLocaleString('id-ID')}
                    </div>
                  </div>

                  <div className="erp-card" style={{ padding: '12px 14px', background: 'rgba(16, 185, 129, 0.06)', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#10b981', textTransform: 'uppercase' }}>
                      Grand Total Folio
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
                      Rp {simResult.grand_total.toLocaleString('id-ID')}
                    </div>
                  </div>
                </div>
              )}

              {/* Table Breakdown per Tax */}
              <div className="erp-card">
                <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Percent size={15} />
                    <span>Breakdown Rincian Pajak per Entitas</span>
                  </div>
                  {simResult?.slab_matched_tier && (
                    <span className="chip chip-purple" style={{ fontSize: 10 }}>
                      Matched Slab Tier: Rp {Number(simResult.slab_matched_tier.from_amount).toLocaleString('id-ID')} -{' '}
                      {simResult.slab_matched_tier.to_amount ? `Rp ${Number(simResult.slab_matched_tier.to_amount).toLocaleString('id-ID')}` : 'Infinite'}
                    </span>
                  )}
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Kode</th>
                        <th>Label Pajak</th>
                        <th>Tarif Diterapkan</th>
                        <th>Nilai Dasar Basis</th>
                        <th>Cascaded In</th>
                        <th style={{ textAlign: 'right' }}>Nominal Pajak</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!simResult || simResult.tax_details.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--text-faint)' }}>
                            Belum ada hasil simulasi. Klik <strong>Hitung Pajak Sekarang</strong>.
                          </td>
                        </tr>
                      ) : (
                        simResult.tax_details.map(item => (
                          <tr key={item.code}>
                            <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                              {item.code}
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{item.caption}</div>
                              {item.is_exempt && (
                                <span className="chip chip-warning" style={{ fontSize: 9, padding: '1px 5px' }}>
                                  Long-Stay Exempt
                                </span>
                              )}
                            </td>
                            <td>
                              {item.applied_rate} {item.rate_type === 'PERCENT' ? '%' : 'Rp'}
                            </td>
                            <td>Rp {item.base_amount.toLocaleString('id-ID')}</td>
                            <td>
                              {item.cascaded_amount > 0 ? (
                                <span style={{ color: 'var(--brand)', fontWeight: 600 }}>
                                  + Rp {item.cascaded_amount.toLocaleString('id-ID')}
                                </span>
                              ) : (
                                '-'
                              )}
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-main)' }}>
                              Rp {item.tax_amount.toLocaleString('id-ID')}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Step-by-Step Calculation Trace */}
              {simResult && simResult.tax_details.length > 0 && (
                <div className="erp-card" style={{ padding: '14px 18px' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Info size={14} color="var(--brand)" />
                    <span>Langkah Kalkulasi Sekuensial (Audit Trace)</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {simResult.tax_details.map(d => (
                      <div
                        key={d.code}
                        style={{
                          fontSize: 11,
                          fontFamily: 'monospace',
                          padding: '6px 10px',
                          background: 'var(--surface)',
                          border: '1px solid var(--border)',
                          borderRadius: 6,
                          color: 'var(--text-main)'
                        }}
                      >
                        <strong style={{ color: 'var(--brand)' }}>[{d.code}] {d.caption}:</strong> {d.calculation_trace} &rarr; <strong>Rp {d.tax_amount.toLocaleString('id-ID')}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── TAB 5: RIWAYAT & AUDIT LOG ──────────────────────── */}
        {activeTab === 'history' && (
          <div className="erp-card">
            <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={15} />
                <span>Riwayat Perubahan Skema Pajak &amp; Eksekusi Night Audit ({historyList.length})</span>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 170 }}>Waktu Eksekusi</th>
                    <th style={{ width: 130 }}>Tanggal Efektif</th>
                    <th style={{ width: 180 }}>Aksi</th>
                    <th style={{ width: 150 }}>Operator</th>
                    <th>Keterangan / Remarks</th>
                    <th style={{ width: 90, textAlign: 'center' }}>Snapshot</th>
                  </tr>
                </thead>
                <tbody>
                  {historyList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                        Belum ada riwayat tercatat.
                      </td>
                    </tr>
                  ) : (
                    historyList.map(h => {
                      let chipClass = 'chip-info';
                      if (h.action.includes('NIGHT_AUDIT')) chipClass = 'chip-purple';
                      else if (h.action.includes('MANUAL')) chipClass = 'chip-success';
                      else if (h.action.includes('PENDING')) chipClass = 'chip-warning';

                      return (
                        <tr key={h.id}>
                          <td style={{ fontSize: 11, fontFamily: 'monospace' }}>
                            {new Date(h.executed_at).toLocaleString('id-ID')}
                          </td>
                          <td style={{ fontWeight: 600 }}>{h.effective_date}</td>
                          <td>
                            <span className={`chip ${chipClass}`} style={{ fontSize: 10 }}>
                              {h.action}
                            </span>
                          </td>
                          <td style={{ fontSize: 12 }}>{h.executed_by || 'System'}</td>
                          <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>{h.remarks || '-'}</td>
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              className="erp-btn-icon"
                              onClick={() => setInspectHistory(h)}
                              title="Lihat detail snapshot JSON"
                            >
                              <Eye size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ── ADVANCE SETTINGS MODAL ────────────────────────────── */}
      {editingAdvanceTaxCode && (
        <div className="erp-overlay" onClick={() => setEditingAdvanceTaxCode(null)} style={{ zIndex: 10000 }}>
          <div className="erp-modal" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sliders size={16} color="var(--brand)" />
                <span>Advance Settings &middot; {editingAdvanceTaxCode} ({taxes.find(t => t.code === editingAdvanceTaxCode)?.caption})</span>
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
                onClick={() => setEditingAdvanceTaxCode(null)}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>

            {(() => {
              const currentTax = taxes.find(t => t.code === editingAdvanceTaxCode);
              if (!currentTax) return null;

              // Prior taxes for cascading checkboxes
              const order = ['TAX1', 'TAX2', 'TAX3', 'TAX4'];
              const currentIndex = order.indexOf(currentTax.code);
              const priorTaxes = taxes.filter(t => order.indexOf(t.code) < currentIndex && t.is_active && t.caption);

              return (
                <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* 1. Base Rate Option */}
                  <div>
                    <label className="erp-label" style={{ fontWeight: 700, marginBottom: 8 }}>
                      1. Nilai Dasar Pengenaan Pajak (Base Rate)
                    </label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="base_rate"
                          checked={!currentTax.advance.apply_on_rack_rate}
                          onChange={() => updateTaxAdvance(currentTax.code, { apply_on_rack_rate: false })}
                        />
                        <span><strong>Net Room Rate</strong> (Dikenakan pada harga aktual sewa kamar)</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="base_rate"
                          checked={currentTax.advance.apply_on_rack_rate}
                          onChange={() => updateTaxAdvance(currentTax.code, { apply_on_rack_rate: true })}
                        />
                        <span><strong>Rack Rate</strong> (Dikenakan pada harga publish dasar kamar)</span>
                      </label>
                    </div>
                  </div>

                  {/* 2. Timing Option */}
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                    <label className="erp-label" style={{ fontWeight: 700, marginBottom: 8 }}>
                      2. Waktu Perhitungan Terhadap Diskon (Timing)
                    </label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="discount_timing"
                          checked={currentTax.advance.apply_after_discount}
                          onChange={() => updateTaxAdvance(currentTax.code, { apply_after_discount: true })}
                        />
                        <span><strong>After Discount</strong> (Setelah potongan diskon dikurangkan)</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="discount_timing"
                          checked={!currentTax.advance.apply_after_discount}
                          onChange={() => updateTaxAdvance(currentTax.code, { apply_after_discount: false })}
                        />
                        <span><strong>Before Discount</strong> (Sebelum diskon dikurangkan)</span>
                      </label>
                    </div>
                  </div>

                  {/* 3. Cascading Tax Option */}
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                    <label className="erp-label" style={{ fontWeight: 700, marginBottom: 4 }}>
                      3. Pajak Berganda (Cascading Tax)
                    </label>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 10 }}>
                      Pilih pajak pendahulu yang akan ditambahkan ke nilai basis sebelum persentase pajak ini diaplikasikan:
                    </div>

                    {priorTaxes.length === 0 ? (
                      <div style={{ fontSize: 11, color: 'var(--text-faint)', fontStyle: 'italic' }}>
                        Tidak ada pajak pendahulu yang aktif untuk {currentTax.code}. Cascading hanya dapat diterapkan pada TAX2, TAX3, atau TAX4 terhadap pajak sebelumnya.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {priorTaxes.map(prior => {
                          const isChecked = currentTax.advance.cascade_after_taxes.includes(prior.code);
                          return (
                            <label
                              key={prior.code}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                fontSize: 12,
                                cursor: 'pointer',
                                padding: '6px 10px',
                                background: isChecked ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
                                borderRadius: 6,
                                border: `1px solid ${isChecked ? 'var(--brand)' : 'var(--border)'}`
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={e => {
                                  const currentList = currentTax.advance.cascade_after_taxes;
                                  const updatedList = e.target.checked
                                    ? [...currentList, prior.code]
                                    : currentList.filter(c => c !== prior.code);
                                  updateTaxAdvance(currentTax.code, { cascade_after_taxes: updatedList });
                                }}
                              />
                              <span>
                                Dikenakan setelah menambahkan <strong>[{prior.code}] {prior.caption}</strong>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="erp-modal-footer">
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => setEditingAdvanceTaxCode(null)}
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── SAVE CONFIRMATION MODAL ───────────────────────────── */}
      {isSaveModalOpen && (
        <div className="erp-overlay" onClick={() => setIsSaveModalOpen(false)} style={{ zIndex: 10000 }}>
          <div className="erp-modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Save size={16} color="var(--brand)" />
                <span>Simpan Konfigurasi Pajak Kamar</span>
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
                onClick={() => setIsSaveModalOpen(false)}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                Tentukan mode pemberlakuan perubahan tarif pajak pada sistem PMS:
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: 12,
                    borderRadius: 8,
                    border: `1px solid ${saveApplyMode === 'night_audit' ? 'var(--brand)' : 'var(--border)'}`,
                    background: saveApplyMode === 'night_audit' ? 'rgba(59, 130, 246, 0.06)' : 'var(--surface)',
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="radio"
                    name="apply_mode"
                    checked={saveApplyMode === 'night_audit'}
                    onChange={() => setSaveApplyMode('night_audit')}
                    style={{ marginTop: 2 }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                      Terapkan Melalui Night Audit (Standar PMS Direkomendasikan)
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                      Perubahan disimpan sebagai <em>pending</em> dan baru akan aktif secara otomatis saat proses Night Audit berjalan pada tanggal <strong>{effectiveDate}</strong>.
                    </div>
                  </div>
                </label>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: 12,
                    borderRadius: 8,
                    border: `1px solid ${saveApplyMode === 'immediate' ? '#10b981' : 'var(--border)'}`,
                    background: saveApplyMode === 'immediate' ? 'rgba(16, 185, 129, 0.06)' : 'var(--surface)',
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="radio"
                    name="apply_mode"
                    checked={saveApplyMode === 'immediate'}
                    onChange={() => setSaveApplyMode('immediate')}
                    style={{ marginTop: 2 }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                      Terapkan Langsung (Immediate Override)
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                      Langsung mengaktifkan tarif baru saat ini juga tanpa menunggu Night Audit. Cocok untuk initial setup atau koreksi darurat.
                    </div>
                  </div>
                </label>
              </div>

              <div>
                <label className="erp-label">Catatan / Alasan Perubahan (Audit Notes)</label>
                <textarea
                  className="erp-textarea"
                  rows={2}
                  placeholder="Contoh: Penyesuaian Perda Pajak Hotel No. 12 Tahun 2026..."
                  value={formNotes}
                  onChange={e => setFormNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setIsSaveModalOpen(false)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleSaveConfig}
                disabled={saving}
              >
                <Save size={14} /> {saving ? 'Menyimpan...' : 'Konfirmasi & Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── INSPECT HISTORY SNAPSHOT MODAL ────────────────────── */}
      {inspectHistory && (
        <div className="erp-overlay" onClick={() => setInspectHistory(null)} style={{ zIndex: 10000 }}>
          <div className="erp-modal" style={{ maxWidth: 600 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">
                Snapshot Riwayat &middot; {inspectHistory.action} ({new Date(inspectHistory.executed_at).toLocaleString('id-ID')})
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
                onClick={() => setInspectHistory(null)}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body">
              <div style={{ marginBottom: 12, fontSize: 12 }}>
                <strong>Eksekutor:</strong> {inspectHistory.executed_by || 'System'} &middot;{' '}
                <strong>Tanggal Efektif:</strong> {inspectHistory.effective_date}
              </div>
              <pre
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: 12,
                  fontSize: 11,
                  maxHeight: 350,
                  overflowY: 'auto',
                  fontFamily: 'monospace'
                }}
              >
                {JSON.stringify(inspectHistory.snapshot_json, null, 2)}
              </pre>
            </div>

            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setInspectHistory(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
